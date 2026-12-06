// Coded by @qa-engineer
// Tests (T-E500-01) for docs/tickets/E500.md S8-S10, S12 and S13 (specs/e500-rebaseline-unowned.md):
// `fanout.mjs check --cut` applies the re-baseline rule of `check` to a cut. It reads this lane's ticket files from
// the working tree holding the spec (the nearest ancestor of the spec with a `.git` entry, a directory or a linked
// worktree's file, found without git) and the ticket directory there, and lets a `touches` path through as a
// re-baseline when an `## Added during build` scenario of the lane's own ticket names it, no lane of the same 波次
// owns it and no forbidden token equals it (rulings R5, R10, R11, R15, R3).
// WHY: a non-zero `check --cut` fails condition (3) of the Manifest tier and stops the lane for a person, so a cut
// naming a re-baseline the rulings allow must pass. It must still run no git (the cut check is a cheap, read-only
// pre-commit check, R10), and every case that cannot be decided from a readable own ticket (a glob token, a
// failed ticket lookup, no `.git` entry) must give exactly today's report.
// Public interface only: `node scripts/fanout.mjs check --cut <manifest> <lane> <spec>`. Fixtures are inline,
// written to directories under os.tmpdir() (test/e447-cut-reseed.test.mjs and test/e447-mode-off.test.mjs
// patterns: a git shim first on PATH logs every git call; `git worktree add` / `agc feature start` for lanes).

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

// Copy / Strings out.rebaseline (docs/tickets/E500.md).
const REBASELINE = (p) => `re-baseline (named by an added scenario): ${p}`;

// ---------------------------------------------------------------------------------------------------------------
// Inline fixtures
// ---------------------------------------------------------------------------------------------------------------

/** Lane la owns src/a.ts and forbids only the glob test/**; lane lb owns src/b.ts; both in 波次 1; one 人類 row. */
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
    "| id | desc | depends_on | est. files | touches | design-link |",
    "|---|---|---|---|---|---|",
    `| T-TL-01 | x | none | 2 | ${touches} | — |`,
    "",
  ].join("\n");
/** S8's cut: names src/a.ts (owned) and test/x.test.mjs (in no lane's owned set). */
const SPEC = spec(`\`src/a.ts\`、\`${X}\``);

/** The lane's ticket with an added scenario whose verification runs test/x.test.mjs (S1's added scenario). */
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
// Fixture sanity: the ticket parses, so a negative result is never a parse failure in disguise.
assert.deepEqual(parseTicketFile(TL).problems, [], "TL fixture parses");

// ---------------------------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------------------------

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
const writeFile = (abs, content) => {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
};
const writeAll = (root, files) => {
  for (const [rel, body] of Object.entries(files)) writeFile(path.join(root, rel), body);
};

/** True when no directory at or above `dir` has a `.git` entry (the S13 / "today" precondition). */
function noGitEntryAbove(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, ".git"))) return false;
    if (path.dirname(d) === d) return true;
  }
}

/** A plain (non-linked) git checkout holding `files` in its working tree. */
function plainCheckout(files) {
  const root = mkTmp("e500-cut-repo-");
  git(root, ["-c", "init.defaultBranch=main", "init", "-q"]);
  writeAll(root, files);
  return root;
}

const BASE_FILES = { [MANIFEST_REL]: MANIFEST, [SPEC_REL]: SPEC, [TL_REL]: TL, "src/a.ts": "a\n", [X]: "// pinned count: 3\n" };

/** check --cut with repo-relative operands, run from `cwd` (the lane-protocol call form). */
const cut = (cwd, env = process.env) => {
  const r = spawnSync(process.execPath, [FANOUT, "check", "--cut", MANIFEST_REL, "la", SPEC_REL], { cwd, encoding: "utf-8", env });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, lines: r.stdout.split("\n") };
};

/** "Today": the same manifest and spec bytes checked in a directory with no `.git` entry and no ticket file. */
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

/** Replace exactly one occurrence of `from` (fails loudly when the fixture drifted). */
function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

/** The positive cut shape: exit 0, no OUT line, the summary counts 0 out of bounds, out.rebaseline printed last. */
function assertCutRebaseline(r, label) {
  assert.equal(r.status, 0, `${label}: exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `${label}: no OUT line${show(r)}`);
  assert.ok(r.lines.some((l) => /^fanout check --cut: la — 1 ticket\(s\), 2 token\(s\), 0 out of bounds$/.test(l)), `${label}: summary${show(r)}`);
  assert.deepEqual(rebaselineLines(r), [REBASELINE(X)], `${label}: one out.rebaseline line${show(r)}`);
  // Copy / Strings out.rebaseline: `check --cut` prints these lines after all of its other lines.
  assert.equal(nonEmpty(r).at(-1), REBASELINE(X), `${label}: re-baseline line is the last line${show(r)}`);
}

/** A git shim first on PATH that logs every invocation to the returned log file. */
function gitShim() {
  const shimDir = mkTmp("e500-cut-shim-");
  const log = path.join(shimDir, "git-calls.log");
  const realGit = execFileSync("git", ["--exec-path"], { encoding: "utf-8" }).trim();
  writeFile(path.join(shimDir, "git"), `#!/bin/sh\necho "$@" >> '${log}'\nexec '${path.join(realGit, "git")}' "$@"\n`);
  fs.chmodSync(path.join(shimDir, "git"), 0o755);
  const env = { ...process.env, PATH: `${shimDir}${path.delimiter}${process.env.PATH}` };
  // Shim sanity: a git call through this PATH is logged and still works.
  const probe = spawnSync("git", ["--version"], { encoding: "utf-8", env });
  assert.equal(probe.status, 0, probe.stderr);
  assert.match(fs.readFileSync(log, "utf-8"), /--version/, "fixture sanity: the shim logs git calls");
  fs.rmSync(log);
  return { env, calls: () => (fs.existsSync(log) ? fs.readFileSync(log, "utf-8") : "") };
}

// ---------------------------------------------------------------------------------------------------------------
// S8 — `check --cut` applies the same rule to the cut
// ---------------------------------------------------------------------------------------------------------------

test("S8 — check --cut lets a named, unowned test through outside a linked worktree and runs no git", () => {
  // WHY: the cut is checked before any commit; the same rule as `check` keeps the manifest tier open for a cut
  // that names an allowed re-baseline, and finding the ticket must not add a git call to a read-only check.
  const repo = plainCheckout(BASE_FILES);
  const shim = gitShim();
  const r = cut(repo, shim.env);
  assertCutRebaseline(r, "plain checkout");
  assert.equal(shim.calls(), "", "no git command");
});

// ---------------------------------------------------------------------------------------------------------------
// S9 — `check --cut` inside a lane's linked worktree
// ---------------------------------------------------------------------------------------------------------------

test("S9 — check --cut inside a lane's linked worktree lets the named test through as outside a worktree", async (t) => {
  // WHY: the lane PM runs the cut check in its own linked worktree, whose `.git` entry is a file; the ticket must
  // be read from that worktree just as from a plain checkout.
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
    // The workspace keeps specs/ and docs/tickets/ untracked; the lane holds the seeded copies.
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

// ---------------------------------------------------------------------------------------------------------------
// S10 — `check --cut` keeps the negative cases
// ---------------------------------------------------------------------------------------------------------------

test("S10 — check --cut reports the test outside the owned set when another same-wave lane owns it or the forbidden cell names it", async (t) => {
  // WHY: R11 and R3 hold at the cut as at merge; a cut that would collide with a concurrent owner, or that names
  // a file the manifest forbids by name, must still stop for a person.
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

// ---------------------------------------------------------------------------------------------------------------
// S12 — `check --cut` with a glob in `touches` or a failed ticket lookup
// ---------------------------------------------------------------------------------------------------------------

test("S12 — check --cut reports exactly as today with a glob touches token or a failed ticket lookup", async (t) => {
  // WHY: a glob token is never contained in an exact path (the cut check never infers containment), and a
  // duplicated ticket id leaves no single ticket to speak for the lane; neither may open the boundary, and the
  // report must stay byte-identical so existing readers of the output see no change.
  await t.test("touches lists the glob test/x*.test.mjs instead of the path", () => {
    const GLOB = "test/x*.test.mjs";
    const globSpec = spec(`\`src/a.ts\`、\`${GLOB}\``);
    // The added scenario names both the path and the glob, so only the glob rule can keep it out.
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

// ---------------------------------------------------------------------------------------------------------------
// S13 — `check --cut` with no ticket file to read
// ---------------------------------------------------------------------------------------------------------------

test("S13 — check --cut with no .git entry above the spec reports the test outside the owned set as today", () => {
  // WHY: without a `.git` entry there is no working tree to take the lane's ticket from; the tool must not guess
  // one (not even a docs/tickets/ next to the spec), so the report stays today's.
  const d = mkTmp("e500-cut-nogit-");
  assert.ok(noGitEntryAbove(d), "fixture sanity: no .git entry above the temp dir");
  writeAll(d, BASE_FILES); // includes docs/tickets/TL.md with the added scenario, which must not be read
  const r = cut(d);
  assert.equal(r.status, 1, `exit 1${show(r)}`);
  assert.deepEqual(outLines(r), [`OUT  \`${X}\`  (T-TL-01)  (禁止: test/**)`], `the OUT line of today${show(r)}`);
  assert.ok(r.lines.includes("fanout check --cut: la — 1 ticket(s), 2 token(s), 1 out of bounds"), `summary of today${show(r)}`);
  assert.deepEqual(rebaselineLines(r), [], `no re-baseline line${show(r)}`);
});
