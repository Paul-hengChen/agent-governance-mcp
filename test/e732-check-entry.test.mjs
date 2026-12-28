import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(REPO, ".claude", "skills", "agc-release-engineer", "scripts", "check-entry.mjs");
const OK = "check-entry: OK";
const NO_ENTRY = "check-entry: there is no entry";
const missing = (id) => `check-entry: ticket ${id} is not named in the entry`;
const unlisted = (id) => `check-entry: ticket ${id} is named in the entry but is not in the list`;
const noText = (text) => `check-entry: the entry does not hold the text ${text}`;

const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });

const ENV = {
  ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))),
  GIT_AUTHOR_NAME: "QA Fixture", GIT_AUTHOR_EMAIL: "qa@example.com", GIT_COMMITTER_NAME: "QA Fixture", GIT_COMMITTER_EMAIL: "qa@example.com",
  GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: os.devNull, GIT_TERMINAL_PROMPT: "0",
};
const G = (cwd, ...a) => {
  const r = spawnSync("git", a, { cwd, encoding: "utf-8", env: ENV, timeout: 60_000 });
  if (r.status !== 0) throw new Error(`git ${a.join(" ")}: ${r.stderr}`);
  return r.stdout;
};

const GOOD = "MINOR release.\n\n- one (E1), see `docs/a.md` and `tools/`\n- three more (E2–E4), beside `docs/context.md` (context, not changed)";
const changelog = (entry) => `# Changelog\n\n## [Unreleased]\n\n${entry === "" ? "" : `${entry}\n\n`}## [1.0.0] - 2026-10-01\n\n- older (E99), see \`docs/older.md\`\n`;

function mkRepo(entry = GOOD, { tag = true } = {}) {
  const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e732-entry-")));
  cleanup.push(base);
  const root = path.join(base, "repo");
  const put = (p, t) => { fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true }); fs.writeFileSync(path.join(root, p), t); };
  put("docs/a.md", "a\n");
  put("docs/b.md", "b\n");
  put("docs/context.md", "context\n");
  put("docs/old.md", "a file with a text of its own that a later commit moves\n");
  put("tools/x.mjs", "export const x = 1;\n");
  put("CHANGELOG.md", changelog(""));
  G(root, "init", "-q", "-b", "main");
  G(root, "add", "-A");
  G(root, "commit", "-q", "-m", "init");
  if (tag) G(root, "tag", "-a", "v1.0.0", "-m", "v1.0.0");
  put("docs/a.md", "a, changed\n");
  G(root, "add", "-A");
  G(root, "commit", "-q", "-m", "change a");
  put("tools/x.mjs", "export const x = 2;\n");
  put("CHANGELOG.md", changelog(entry));
  G(root, "add", "-A");
  G(root, "commit", "-q", "-m", "change tools and the change log");
  return { base, root, put };
}

function run(cwd, ...args) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf-8", env: ENV, timeout: 60_000 });
  assert.equal(r.error, undefined);
  return { code: r.status, out: r.stdout, err: r.stderr, lines: r.stdout.split("\n").filter(Boolean) };
}
function assertPasses(r) {
  assert.equal(r.code, 0, r.out + r.err);
  assert.equal(r.out, `${OK}\n`);
}
function assertFaults(r, faults) {
  assert.equal(r.code, 1, r.out + r.err);
  assert.equal(r.lines.at(-1), `check-entry: FAILED (${faults.length})`, r.out + r.err);
  assert.equal(r.lines.length, faults.length + 1, r.out);
  for (const line of r.lines) assert.ok(line.startsWith("check-entry: "), line);
  for (const fault of faults) assert.equal(r.lines.slice(0, -1).filter((l) => l.includes(fault)).length, 1, `one line holds ${fault}:\n${r.out}`);
}
function assertUsage(r, label) {
  assert.equal(r.code, 2, `${label}: ${r.out}${r.err}`);
  assert.ok(r.err.includes("check-entry.mjs --tickets"), `${label}: the usage line is on standard error`);
  assert.ok(!r.out.includes(OK) && !r.err.includes(OK), `${label}: no OK line`);
}

test("S7 — check-entry.mjs passes an entry that is in order", () => {
  const { root } = mkRepo();
  const before = G(root, "rev-parse", "HEAD");
  assertPasses(run(root, "--tickets", "E1,E2,E3,E4", "--has", "MINOR"));
  assert.equal(G(root, "status", "--porcelain", "--ignored"), "", "the script changes nothing");
  assert.equal(G(root, "rev-parse", "HEAD"), before);
});

test("S8 — It names every fault and exits 1", () => {
  const { root } = mkRepo("MINOR release.\n\n- one (E1) and nine (E9), see `docs/b.md`");
  assertFaults(run(root, "--tickets", "E1,E2", "--has", "MAJOR"),
    [missing("E2"), unlisted("E9"), noText("MAJOR"), "`docs/b.md` is cited but not changed"]);
});

test("S9 — A draft outside the change log, and a path that does not exist yet", () => {
  const { base, root } = mkRepo(""), draft = path.join(base, "draft.md");
  fs.writeFileSync(draft, "- one (E1), see `specs/release-cd-v9.9.9.md`\n");
  assertFaults(run(root, "--file", draft, "--tickets", "E1"), ["`specs/release-cd-v9.9.9.md` is cited but not changed"]);
  const second = run(root, "--file", draft, "--tickets", "E1", "--also", "specs/release-cd-v9.9.9.md");
  assertPasses(second);
  assertFaults(run(root, "--tickets", "E1"), [NO_ENTRY]);
});

test("S10 — With none the ids are not checked, and a wrong command line exits 2", () => {
  const { base, root } = mkRepo();
  assertPasses(run(root, "--tickets", "none"));
  assertUsage(run(root), "no --tickets");
  assertUsage(run(root, "--tickets", "none", "--nonsense", "x"), "an unknown option");
  assertUsage(run(root, "--tickets", "none", "--file", path.join(base, "no-such-file.md")), "a --file that is no file");
});

test("S15 — Which words of an entry count as ticket ids", () => {
  const { root } = mkRepo("- one (E1), E2 - E4, E5a–E7 and E9–E8");
  assertPasses(run(root, "--tickets", "E1,E2,E3,E4,E5a,E7,E9,E8"));
});

test("S16 — No tag, a missing context file, and a run from a subdirectory", () => {
  const { root } = mkRepo("- see `docs/a.md`, beside `docs/gone.md` (context, not changed)", { tag: false });
  assertFaults(run(path.join(root, "tools"), "--tickets", "none"),
    ["`docs/a.md` is cited but not changed", "`docs/gone.md` (context, not changed) does not exist"]);
});

test("S17 — An option without its value is a wrong command line", () => {
  const { root } = mkRepo();
  assertUsage(run(root, "--tickets"), "--tickets without a value");
  assertUsage(run(root, "--tickets", "E1", "--has"), "--has without a value");
});

test("S19 — Words that only look like a ticket id are not one", () => {
  const { root } = mkRepo("- one (E1), beside E12ab, FE3, E4B and e5");
  assertPasses(run(root, "--tickets", "E1"));
});

test("S20 — --has and --also count each time, a text is no pattern, and both names of a renamed file are changed files", () => {
  const { root, put } = mkRepo();
  G(root, "mv", "docs/old.md", "docs/new.md");
  put("CHANGELOG.md", changelog("MINOR release (E1), see `docs/old.md`, `docs/new.md`, `specs/one.md` and `specs/two.md`"));
  G(root, "add", "-A");
  G(root, "commit", "-q", "-m", "rename");
  assertFaults(run(root, "--tickets", "E1", "--also", "specs/one.md", "--also", "specs/two.md", "--has", "M.NOR", "--has", "MINOR", "--has", "MAJOR"),
    [noText("M.NOR"), noText("MAJOR")]);
});

test("S21 — A draft is read whole, and a blank draft or a missing change log is one fault", () => {
  const { base, root } = mkRepo(), draft = path.join(base, "draft.md");
  fs.writeFileSync(draft, "Before the heading (E1)\n\n## [Unreleased]\n\n- in the middle (E2)\n\n## [1.0.0] - 2026-10-01\n\n- at the end (E3)\n");
  assertPasses(run(root, "--file", draft, "--tickets", "E1,E2,E3"));
  fs.writeFileSync(draft, "\n  \n");
  assertFaults(run(root, "--file", draft, "--tickets", "E1", "--has", "MINOR"), [NO_ENTRY]);
  fs.rmSync(path.join(root, "CHANGELOG.md"));
  assertFaults(run(root, "--tickets", "E1", "--has", "MINOR"), [NO_ENTRY]);
});

test("S22 — A context citation that points out of the repository is a fault", () => {
  const { base, root } = mkRepo("- beside `../outside.md` (context, not changed) and `../` (context, not changed)");
  fs.writeFileSync(path.join(base, "outside.md"), "outside\n");
  assertFaults(run(root, "--tickets", "none"),
    ["`../outside.md` (context, not changed) does not exist", "`../` (context, not changed) does not exist"]);
});

test("S23 — --tickets or --file given twice is a wrong command line", () => {
  const { base, root } = mkRepo(), draft = path.join(base, "draft.md");
  fs.writeFileSync(draft, `${GOOD}\n`);
  assertPasses(run(root, "--tickets", "none", "--file", draft));
  for (const args of [["--tickets", "none", "--tickets", "none"], ["--tickets", "none", "--file", draft, "--file", draft]]) {
    const r = run(root, ...args);
    assertUsage(r, `${args.at(-2)} given twice`);
    assert.equal(r.out, "");
  }
});

test("S24 — An option followed by another option has no value", () => {
  const { root } = mkRepo();
  for (const args of [["--tickets", "none", "--has", "--also"], ["--tickets", "none", "--also", "--has"], ["--tickets", "--has"]]) {
    const r = run(root, ...args);
    assertUsage(r, args.join(" "));
    assert.equal(r.out, "", args.join(" "));
  }
});

test("S25 — Outside a git repository there is nothing to check", () => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e732-no-repo-"))), draft = path.join(dir, "draft.md");
  cleanup.push(dir);
  fs.writeFileSync(draft, "- one (E1)\n");
  const git = spawnSync("git", ["rev-parse", "--show-toplevel"], { cwd: dir, encoding: "utf-8", env: ENV, timeout: 60_000 });
  assert.notEqual(git.status, 0, "no git repository holds the directory");
  assert.notEqual(git.stderr.trim(), "");
  for (const args of [["--tickets", "none"], ["--tickets", "none", "--file", draft]]) {
    const r = run(dir, ...args);
    assert.equal(r.code, 2, r.out + r.err);
    assert.ok(r.err.includes(git.stderr.trim()), r.err);
    assert.equal(r.out, "");
  }
});

test("S27 — Two ids name a range only when neither has a letter and the second is the greater", () => {
  const { root } = mkRepo("- E5–E7a and E12–E9");
  assertPasses(run(root, "--tickets", "E5,E7a,E12,E9"));
});

test("S28 — A run from a subdirectory reads the files from the root of the repository", () => {
  const { root } = mkRepo();
  assertPasses(run(path.join(root, "tools"), "--tickets", "none"));
});

test("S29 — A lightweight tag counts, and a change that is not committed does not", () => {
  const { root, put } = mkRepo("- see `docs/a.md` and `docs/b.md`", { tag: false });
  G(root, "tag", "v1.0.0", "HEAD~2");
  put("docs/b.md", "b, changed and not committed\n");
  G(root, "add", "docs/b.md");
  assertFaults(run(root, "--tickets", "none"), ["`docs/b.md` is cited but not changed"]);
});
