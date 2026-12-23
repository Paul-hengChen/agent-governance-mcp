import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseTicketFile } from "../dist/tools/ticket-file.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const X = "test/x.test.mjs";
const MANIFEST_REL = "specs/fanout-e500-cut.md";
const SPEC_REL = "specs/la-spec.md";
const TL_REL = "docs/tickets/TL.md";

const REBASELINE = (p) => `re-baseline (named by an added scenario): ${p}`;

const MANIFEST = [
  "# Fan-out: e500 cut fixture",
  "base: abc1234    integration branch: integ/e500-cut",
  "mailbox: ../lanes/_mailbox",
  "",
  "## Lanes",
  "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 | 波次 |",
  "|---|---|---|---|---|---|---|---|---|",
  "| la | TL | feat/la-fixture | ../lanes/la | `src/a.ts` | `test/**` | 做：a　不做：b | 無 | 1 |",
  "| lb | TO | feat/lb-fixture | ../lanes/lb | `src/b.ts` | `src/a.ts` | 做：b　不做：a | 無 | 1 |",
  "",
  "## Decisions",
  "| 日期 | 裁決者 | 內容 | 出處 |",
  "|---|---|---|---|",
  "| 2026-12-06 | 人類 | 核准本清單 | 整合者 session |",
  "",
].join("\n");

const spec = (touches) =>
  [
    "# la spec",
    "",
    "## Cut",
    "",
    "| id | desc | depends_on | est. files | touches |",
    "|---|---|---|---|---|",
    `| T-TL-01 | x | none | 2 | ${touches} |`,
    "",
  ].join("\n");
const SPEC = spec(`\`src/a.ts\`、\`${X}\``);

const ticket = (id = "TL", extra = []) =>
  [
    "---",
    `id: ${id}`,
    "title: Fixture ticket owned by lane la",
    "priority: P2",
    "depends on: []",
    "allowed paths: [src/a.ts]",
    "needs device or person: no",
    "status: not started",
    "source:",
    "---",
    "",
    "## Context",
    "",
    "Synthetic ticket for the e500 cut re-baseline tests.",
    "",
    "## Scenarios",
    "",
    "### S1 — A works",
    "",
    "- Given the fixture",
    "- When A runs",
    "- Then A works",
    "- Verification: automated test",
    "",
    "## Added during build",
    "",
    "### S2 — the pinned count follows the new A output",
    "",
    "- Given the new A output",
    "- When the pinned test runs",
    "- Then it passes with the new count",
    ...extra,
    `- Verification: command node --test ${X}`,
    "Added: the test author, 2026-12-06, the A change moves a pinned count",
    "",
  ].join("\n");
const TL = ticket();
assert.deepEqual(parseTicketFile(TL).problems, [], "TL fixture parses");

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const writeAll = (root, files) => {
  for (const [rel, body] of Object.entries(files)) writeFile(path.join(root, rel), body);
};

function noGitEntryAbove(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, ".git"))) return false;
    if (path.dirname(d) === d) return true;
  }
}

function plainCheckout(files) {
  const root = mkTmp("e500-cut-repo-");
  git(root, ["-c", "init.defaultBranch=main", "init", "-q"]);
  writeAll(root, files);
  return root;
}

const BASE_FILES = { [MANIFEST_REL]: MANIFEST, [SPEC_REL]: SPEC, [TL_REL]: TL, "src/a.ts": "a\n", [X]: "// pinned count: 3\n" };

const cut = (cwd, env = process.env) => {
  const r = spawnSync(process.execPath, [FANOUT, "check", "--cut", MANIFEST_REL, "la", SPEC_REL], { cwd, encoding: "utf-8", env });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, lines: r.stdout.split("\n") };
};

function today(manifestText, specText) {
  const d = mkTmp("e500-cut-today-");
  assert.ok(noGitEntryAbove(d), "fixture sanity: no .git entry above the temp dir");
  writeAll(d, { [MANIFEST_REL]: manifestText, [SPEC_REL]: specText });
  return cut(d);
}

const show = (r) => `\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;
const outLines = (r) => r.lines.filter((l) => l.startsWith("OUT  "));
const outFor = (r, token) => outLines(r).filter((l) => l.startsWith(`OUT  \`${token}\`  `));
const rebaselineLines = (r) => r.lines.filter((l) => l.startsWith("re-baseline"));
const nonEmpty = (r) => r.lines.filter((l) => l !== "");

function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

function assertCutRebaseline(r, label) {
  assert.equal(r.status, 0, `${label}: exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `${label}: no OUT line${show(r)}`);
  assert.ok(r.lines.some((l) => /^fanout check --cut: la — 1 ticket\(s\), 2 token\(s\), 0 out of bounds$/.test(l)), `${label}: summary${show(r)}`);
  assert.deepEqual(rebaselineLines(r), [REBASELINE(X)], `${label}: one out.rebaseline line${show(r)}`);
  assert.equal(nonEmpty(r).at(-1), REBASELINE(X), `${label}: re-baseline line is the last line${show(r)}`);
}

function gitShim() {
  const shimDir = mkTmp("e500-cut-shim-");
  const log = path.join(shimDir, "git-calls.log");
  const realGit = execFileSync("git", ["--exec-path"], { encoding: "utf-8" }).trim();
  writeFile(path.join(shimDir, "git"), `#!/bin/sh\necho "$@" >> '${log}'\nexec '${path.join(realGit, "git")}' "$@"\n`);
  fs.chmodSync(path.join(shimDir, "git"), 0o755);
  const env = { ...process.env, PATH: `${shimDir}${path.delimiter}${process.env.PATH}` };
  const probe = spawnSync("git", ["--version"], { encoding: "utf-8", env });
  assert.equal(probe.status, 0, probe.stderr);
  assert.match(fs.readFileSync(log, "utf-8"), /--version/, "fixture sanity: the shim logs git calls");
  fs.rmSync(log);
  return { env, calls: () => (fs.existsSync(log) ? fs.readFileSync(log, "utf-8") : "") };
}

test("S8 — check --cut lets a named, unowned test through outside a linked worktree and runs no git", () => {
  const repo = plainCheckout(BASE_FILES);
  const shim = gitShim();
  const r = cut(repo, shim.env);
  assertCutRebaseline(r, "plain checkout");
  assert.equal(shim.calls(), "", "no git command");
});

test("S9 — check --cut inside a lane's linked worktree lets the named test through as outside a worktree", async (t) => {
  await t.test("tracked ticket, manifest and spec (git worktree add)", () => {
    const primary = mkTmp("e500-cut-primary-");
    git(primary, ["-c", "init.defaultBranch=main", "init", "-q"]);
    git(primary, ["config", "user.email", "a@b.c"]);
    git(primary, ["config", "user.name", "t"]);
    git(primary, ["config", "commit.gpgsign", "false"]);
    writeAll(primary, BASE_FILES);
    git(primary, ["add", "-A"]);
    git(primary, ["commit", "-qm", "base"]);
    const lane = path.join(mkTmp("e500-cut-lane-"), "la");
    git(primary, ["worktree", "add", "-q", "-b", "feat/la-fixture", lane]);
    assert.ok(fs.statSync(path.join(lane, ".git")).isFile(), "fixture sanity: a linked worktree");
    assert.ok(fs.readFileSync(path.join(lane, MANIFEST_REL)).equals(fs.readFileSync(path.join(primary, MANIFEST_REL))), "manifest copy matches");
    const r = cut(lane);
    assert.ok(!(r.stdout + r.stderr).includes("MANIFEST_CHANGED"), `no MANIFEST_CHANGED${show(r)}`);
    assertCutRebaseline(r, "linked worktree");
  });
  await t.test("knowledge files kept local, seeded by agc feature start", () => {
    const primary = mkTmp("e500-cut-primary-");
    git(primary, ["init", "-q", "-b", "main"]);
    git(primary, ["config", "user.email", "a@b.c"]);
    git(primary, ["config", "user.name", "t"]);
    git(primary, ["config", "commit.gpgsign", "false"]);
    writeAll(primary, { "README.md": "x\n", "src/a.ts": "a\n", [X]: "// pinned count: 3\n" });
    fs.appendFileSync(
      path.join(primary, ".git", "info", "exclude"),
      ["/.current/", "/tasks.md", "/qa_reports/", "/review_reports/", "/specs/", "/design/", "/research/", "/docs/tickets/", "/docs/backlog.md"].join("\n") + "\n",
    );
    git(primary, ["add", "-A"]);
    git(primary, ["commit", "-qm", "init"]);
    writeAll(primary, {
      ".current/.config.json": JSON.stringify({ schema_version: 2, artifacts: "local", knowledge: "local" }, null, 2) + "\n",
      [MANIFEST_REL]: MANIFEST,
      [SPEC_REL]: SPEC,
      [TL_REL]: TL,
    });
    const lane = path.join(mkTmp("e500-cut-lane-"), "la");
    const start = spawnSync(process.execPath, [AGC_INIT, "feature", "start", "e9-la", "--path", lane], { cwd: primary, encoding: "utf-8" });
    assert.equal(start.status, 0, start.stdout + start.stderr);
    for (const rel of [MANIFEST_REL, SPEC_REL, TL_REL]) {
      assert.ok(fs.existsSync(path.join(lane, rel)), `fixture sanity: start seeded ${rel}`);
    }
    const r = cut(lane);
    assert.ok(!(r.stdout + r.stderr).includes("MANIFEST_CHANGED"), `no MANIFEST_CHANGED${show(r)}`);
    assertCutRebaseline(r, "seeded lane");
  });
});

test("S10 — check --cut reports the test outside the owned set when another same-wave lane owns it or the forbidden cell names it", async (t) => {
  const cases = [
    ["another lane of the same 波次 owns it", edit(MANIFEST, "| `src/b.ts` | `src/a.ts` |", `| \`src/b.ts\`、\`${X}\` | \`src/a.ts\` |`)],
    ["the forbidden cell holds the exact token", edit(MANIFEST, "| `src/a.ts` | `test/**` |", `| \`src/a.ts\` | \`test/**\`、\`${X}\` |`)],
  ];
  for (const [label, manifest] of cases) {
    await t.test(label, () => {
      const r = cut(plainCheckout({ ...BASE_FILES, [MANIFEST_REL]: manifest }));
      assert.notEqual(r.status, 0, `${label}: non-zero exit${show(r)}`);
      assert.equal(outFor(r, X).length, 1, `${label}: ${X} on an OUT line${show(r)}`);
      assert.deepEqual(rebaselineLines(r), [], `${label}: no re-baseline line${show(r)}`);
    });
  }
});

test("S12 — check --cut reports exactly as today with a glob touches token or a failed ticket lookup", async (t) => {
  await t.test("touches lists the glob test/x*.test.mjs instead of the path", () => {
    const GLOB = "test/x*.test.mjs";
    const globSpec = spec(`\`src/a.ts\`、\`${GLOB}\``);
    const tl = ticket("TL", [`- And \`${GLOB}\` is re-run`]);
    assert.deepEqual(parseTicketFile(tl).problems, [], "glob-case ticket parses");
    const r = cut(plainCheckout({ ...BASE_FILES, [SPEC_REL]: globSpec, [TL_REL]: tl }));
    const was = today(MANIFEST, globSpec);
    assert.equal(outFor(was, GLOB).length, 1, `fixture sanity: today the glob is out of bounds${show(was)}`);
    assert.equal(r.status, was.status, `exit as today${show(r)}`);
    assert.equal(r.stdout, was.stdout, `stdout as today${show(r)}`);
    assert.equal(r.stderr, was.stderr, "stderr as today");
    assert.deepEqual(rebaselineLines(r), [], `no re-baseline line${show(r)}`);
  });
  await t.test("the ticket directory holds two files with the lane's ticket id", () => {
    const r = cut(plainCheckout({ ...BASE_FILES, "docs/tickets/TL-copy.md": TL }));
    const was = today(MANIFEST, SPEC);
    assert.equal(outFor(was, X).length, 1, `fixture sanity: today the path is out of bounds${show(was)}`);
    assert.equal(r.status, was.status, `exit as today${show(r)}`);
    assert.equal(r.stdout, was.stdout, `stdout as today${show(r)}`);
    assert.equal(r.stderr, was.stderr, "stderr as today");
    assert.deepEqual(rebaselineLines(r), [], `no re-baseline line${show(r)}`);
  });
});

test("S13 — check --cut with no .git entry above the spec reports the test outside the owned set as today", () => {
  const d = mkTmp("e500-cut-nogit-");
  assert.ok(noGitEntryAbove(d), "fixture sanity: no .git entry above the temp dir");
  writeAll(d, BASE_FILES);
  const r = cut(d);
  assert.equal(r.status, 1, `exit 1${show(r)}`);
  assert.deepEqual(outLines(r), [`OUT  \`${X}\`  (T-TL-01)  (禁止: test/**)`], `the OUT line of today${show(r)}`);
  assert.ok(r.lines.includes("fanout check --cut: la — 1 ticket(s), 2 token(s), 1 out of bounds"), `summary of today${show(r)}`);
  assert.deepEqual(rebaselineLines(r), [], `no re-baseline line${show(r)}`);
});
