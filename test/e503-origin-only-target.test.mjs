// Coded by @qa-engineer
// Tests (T-E503-01) for docs/tickets/E503.md S1–S8 (specs/e503-origin-only-target.md).
// WHY: an adopting repository may keep its target branch only on origin (no local branch of that name). Rulings
// R1, R2, R5, R8 and R11 say `fanout.mjs handoff` and `fanout.mjs check` must then use the remote-tracking commit
// `origin/<b>` while still naming the branch `<b>`; a target written `origin/<b>` names branch `<b>` and asks for
// the remote-tracking commit even when a local `<b>` exists; `handoff --check` treats `origin/<b>` and `<b>` as one
// branch, and reads the recorded "no local branch" value as MOVED once a local `<b>` exists. A branch missing both
// locally and on origin still fails with today's REF_NOT_FOUND text, and a local branch still wins.
// Fixtures: temp repos under os.tmpdir() (a primary with a bare `origin`), in-test manifests; the public CLI
// (scripts/fanout.mjs) is spawned from the temp primary. Nothing reads a real specs/fanout-*.md and nothing is
// compared with a fixed sha. Every title starts with its scenario id.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { writeHandoffState } from "../dist/tools/handoff.js";
import { resetSession } from "../dist/guards/session.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
// realpath: on some hosts os.tmpdir() sits under a symlink, while git reports resolved worktree paths.
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e503-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

function git(cwd, ...args) {
  return execFileSync("git", ["-c", "user.name=qa", "-c", "user.email=qa@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 30_000,
  }).trim();
}
/** The public CLI, run from the temp primary so nothing can fall back to this checkout. */
const cli = (cwd, args) => {
  const r = spawnSync(process.execPath, [FANOUT, ...args], { cwd, encoding: "utf8", timeout: 60_000 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
};
const sha7 = (w, ref) => git(w.primary, "rev-parse", "--short=7", ref);

// Copy / Strings (docs/tickets/E503.md), verbatim.
const ORIGIN_ONLY = (b) => `本機無 ${b}，以 origin/${b} 為準`;
const LOCAL_CREATED = (b) => `（本機已建 ${b}）`;
// Today's REF_NOT_FOUND texts for a target named by the `target:` line (S7: unchanged, byte for byte).
const COPY_CHECK_TARGET = (b, repo) =>
  `base "${b}" is the target branch named by the manifest's target: line and does not resolve (git rev-parse --verify) in ${repo} — pass --base <ref> to check against another ref`;
const COPY_HANDOFF_TARGET = (b) =>
  `target branch "${b}" named by the manifest's target: line does not resolve to a commit (git rev-parse --verify) — pass --target <branch> to use another branch`;
const refNotFound = (msg) => `fanout: error: REF_NOT_FOUND: ${msg}\n`;

const OPEN_STATUS = "**狀態：人類核准 2026-10-13。**";
const CLOSED_STATUS = "**狀態：已結案 2026-10-17。**";

/** A manifest; `target` inserts the `target:` header line, `lanes` adds rows `feat/<id>` owning `tools/<id>.ts`. */
const manifestText = ({ target, lanes = [], status = OPEN_STATUS } = {}) =>
  [
    "# Fan-out: fixture",
    "base: abc1234    integration branch: integ/fx",
    ...(target === undefined ? [] : [`target: ${target}`]),
    "",
    status,
    "",
    "## Lanes",
    "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 |",
    "|---|---|---|---|---|---|---|---|",
    ...lanes.map((l, i) => `| ${l} | E${i + 1} | feat/${l} | ../lanes/${l} | \`tools/${l}.ts\` | \`docs/**\` | 做：x。　不做：y | 無 |`),
    "",
    "## Dispatch pins",
    ...lanes.map((l) => `- ${l}：\`sr-engineer=opus\`。`),
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    "| 2026-10-13 | 人類 | 開波 | s |",
    "",
  ].join("\n");

async function writeState(ws, { feature, status = "In_Progress", lastAgent = "sr-engineer", hop = 3 }) {
  resetSession();
  await writeHandoffState({ workspacePath: ws, activeFeature: feature, status, completedTasks: [], pendingNotes: [], lastAgent, hopCount: hop });
}

let n = 0;
/**
 * A primary whose integration trunk is `trunk`, pushed to a bare origin, with the manifest committed at
 * specs/fanout-fx.md. `local`:
 *   "none"   — no local `trunk`: the primary sits on `integ/fx` (equal to origin/trunk) and `trunk` is deleted;
 *   "behind" — the primary is on a local `trunk` one commit behind origin/trunk;
 *   "absent" — origin has no `trunk` either (only `main` exists, locally and on origin).
 */
function makeRepo(text, { local = "none" } = {}) {
  const root = path.join(TMP, `r${n++}`);
  const primary = path.join(root, "primary");
  const first = local === "absent" ? "main" : "trunk";
  fs.mkdirSync(path.join(primary, "specs"), { recursive: true });
  git(root, "init", "-q", "--bare", "-b", first, "origin.git");
  git(primary, "init", "-q", "-b", first);
  fs.writeFileSync(path.join(primary, ".gitignore"), ".current/\n");
  const M = path.join(primary, "specs", "fanout-fx.md");
  fs.writeFileSync(M, text);
  git(primary, "add", "-A");
  git(primary, "commit", "-q", "-m", "base");
  git(primary, "remote", "add", "origin", path.join(root, "origin.git"));
  git(primary, "push", "-q", "origin", first);
  if (local === "none") {
    git(primary, "checkout", "-q", "-b", "integ/fx");
    git(primary, "branch", "-q", "-D", "trunk");
  } else if (local === "behind") {
    fs.writeFileSync(path.join(primary, "ahead.txt"), "a\n");
    git(primary, "add", "ahead.txt");
    git(primary, "commit", "-q", "-m", "on origin only");
    git(primary, "push", "-q", "origin", "trunk");
    git(primary, "reset", "-q", "--hard", "HEAD~1");
  }
  return { root, primary, M };
}
/** A local lane branch feat/<id> off `from` with one in-bounds commit (tools/<id>.ts); `worktree` puts it at ../lanes/<id>. */
function addLane(w, id, from, { worktree = false } = {}) {
  let cwd = w.primary;
  if (worktree) {
    cwd = path.join(w.root, "lanes", id);
    git(w.primary, "worktree", "add", "-q", "-b", `feat/${id}`, cwd, from);
  } else {
    git(w.primary, "branch", "-q", `feat/${id}`, from);
    cwd = path.join(w.root, `wt-${id}`);
    git(w.primary, "worktree", "add", "-q", cwd, `feat/${id}`);
  }
  fs.mkdirSync(path.join(cwd, "tools"), { recursive: true });
  fs.writeFileSync(path.join(cwd, "tools", `${id}.ts`), "x\n");
  git(cwd, "add", "-A");
  git(cwd, "commit", "-q", "-m", `lane ${id}`);
  if (!worktree) git(w.primary, "worktree", "remove", "--force", cwd);
  return cwd;
}

/** `- <key>：<value>` lines of a section, as a Map. */
function facts(text) {
  const m = new Map();
  for (const l of text.split("\n")) {
    const f = /^- ([^：]+)：(.*)$/.exec(l);
    if (f && !f[1].startsWith("<待填")) m.set(f[1], f[2]);
  }
  return m;
}
const diffLines = (r) => r.stdout.split("\n").filter((l) => l.startsWith("DIFF  "));
const movedLines = (r) => r.stdout.split("\n").filter((l) => l.startsWith("MOVED  "));
const keyOf = (line) => /^(?:DIFF|MOVED)  (.+?): handoff「/.exec(line)?.[1];

// ---------------------------------------------------------------------------------------------------------------

test("S1 handoff resolves an origin-only target: exit 0, 目標分支 trunk @ origin/trunk, 本機無 trunk, lane commits vs origin/trunk", async () => {
  // WHY (R1, R5): with no local `trunk` the command must use origin/trunk's commit, still name the branch `trunk`,
  // say the local branch is missing instead of `一致`, and count lane commits against the commit it actually used.
  const w = makeRepo(manifestText({ target: "trunk", lanes: ["a"] }));
  await writeState(w.primary, { feature: "wave-fx", status: "PASS", lastAgent: "qa-engineer", hop: 7 });
  const wt = addLane(w, "a", "origin/trunk", { worktree: true });
  await writeState(wt, { feature: "f-a", hop: 3 });
  const r = cli(w.primary, ["handoff", w.M]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const f = facts(r.stdout);
  assert.equal(f.get("目標分支"), `trunk @ ${sha7(w, "origin/trunk")}`, r.stdout);
  assert.equal(f.get("目標分支對 origin"), ORIGIN_ONLY("trunk"), r.stdout);
  const ls = f.get("lane-status") ?? "";
  const laneRow = ls.split("；").find((row) => row.startsWith("a（feat/a）"));
  assert.ok(laneRow, `lane a has a lane-status row: ${ls}`);
  assert.match(laneRow, /，commits 1，/, `lane a's one commit is counted against origin/trunk: ${laneRow}`);
  assert.match(ls, /^primary（integ\/fx）[^；]*，commits 0，/, `primary equals origin/trunk: ${ls}`);
});

test("S2 check resolves an origin-only target: diffs origin/trunk...feat/a instead of exiting 2 with REF_NOT_FOUND", () => {
  // WHY (R1): the default base comes from the `target:` line; with only origin/trunk present it must still resolve.
  // Open detail (qa-engineer): `check` prints the ref it diffs, origin/trunk, so the printed git command runs as is.
  const w = makeRepo(manifestText({ target: "trunk", lanes: ["a"] }));
  addLane(w, "a", "origin/trunk");
  const r = cli(w.primary, ["check", w.M, "a"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.includes("git diff --no-renames --name-only origin/trunk...feat/a"), r.stdout);
  assert.ok(!r.stdout.includes("REF_NOT_FOUND") && !r.stderr.includes("REF_NOT_FOUND"), r.stderr);
});

test("S3 a target written origin/trunk names branch trunk and no line contains origin/origin/", () => {
  // WHY (R2): `origin/<b>` names branch `<b>`; prefixing `origin/` again produced the bogus `origin/origin/<b>`.
  const w = makeRepo(manifestText({ target: "trunk" }));
  const r = cli(w.primary, ["handoff", w.M, "--target", "origin/trunk"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(facts(r.stdout).get("目標分支"), `trunk @ ${sha7(w, "origin/trunk")}`, r.stdout);
  const bad = (r.stdout + r.stderr).split("\n").filter((l) => l.includes("origin/origin/"));
  assert.deepEqual(bad, [], r.stdout);
});

test("S4 a local trunk still wins: 目標分支 carries the local commit and 目標分支對 origin reads 本機落後 1", () => {
  // WHY (R1): the origin fallback only applies when no local branch exists; with one, nothing changes.
  const w = makeRepo(manifestText({ target: "trunk" }), { local: "behind" });
  assert.notEqual(sha7(w, "trunk"), sha7(w, "origin/trunk"), "fixture: local trunk is behind origin/trunk");
  const r = cli(w.primary, ["handoff", w.M]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const f = facts(r.stdout);
  assert.equal(f.get("目標分支"), `trunk @ ${sha7(w, "trunk")}`, r.stdout);
  assert.equal(f.get("目標分支對 origin"), "本機落後 1", r.stdout);
});

/**
 * The wave's close: primary on integ/fx (one wave commit on top of origin/trunk, no local trunk), the --closing
 * section generated and pasted into the closed manifest and committed; `rewrite` edits the section text first.
 */
async function closeWave(target, args, rewrite = (s) => s) {
  const w = makeRepo(manifestText({ target }));
  await writeState(w.primary, { feature: "wave-fx", status: "PASS", lastAgent: "qa-engineer", hop: 7 });
  const old7 = sha7(w, "origin/trunk");
  fs.writeFileSync(path.join(w.primary, "work.txt"), "w\n");
  git(w.primary, "add", "work.txt");
  git(w.primary, "commit", "-q", "-m", "wave work");
  const head7 = sha7(w, "HEAD");
  const g = cli(w.primary, ["handoff", w.M, "--closing", ...args]);
  assert.equal(g.status, 0, `the --closing section is generated: ${g.stderr}`);
  const section = rewrite(g.stdout, { old7, head7 });
  fs.writeFileSync(w.M, manifestText({ target, lanes: ["a"], status: CLOSED_STATUS }) + "\n" + section);
  git(w.primary, "add", "-A");
  git(w.primary, "commit", "-q", "-m", "close wave");
  return { ...w, old7, head7, section };
}
/** The integration branch merges into trunk on origin; primary moves onto a local trunk at that merge; integ/fx is gone. */
function mergeOnOrigin(w) {
  git(w.primary, "checkout", "-q", "-b", "trunk", "origin/trunk");
  git(w.primary, "merge", "-q", "--no-ff", "-m", "merge wave", "integ/fx");
  git(w.primary, "push", "-q", "origin", "trunk");
  git(w.primary, "branch", "-q", "-D", "integ/fx");
  assert.equal(sha7(w, "trunk"), sha7(w, "origin/trunk"), "fixture: local trunk equals origin/trunk at the merge");
}

test("S5 handoff --check after the merge: 目標分支, worktree, lane-status MOVED; 目標分支對 origin MOVED （本機已建 trunk）; exit 0", async () => {
  // WHY (R8): the closing section recorded `本機無 trunk，以 origin/trunk 為準`; after the merge a local trunk exists,
  // which is the expected course of a wave's close, not a broken handoff — so it is MOVED, not DIFF.
  const w = await closeWave("trunk", []);
  const f = facts(w.section);
  assert.equal(f.get("目標分支"), `trunk @ ${w.old7}`, w.section);
  assert.equal(f.get("目標分支對 origin"), ORIGIN_ONLY("trunk"), w.section);
  assert.ok((f.get("worktree") ?? "").startsWith(`primary（trunk ← integ/fx @ ${w.head7}）`), w.section);
  mergeOnOrigin(w);
  const r = cli(w.primary, ["handoff", "--check", w.M]);
  assert.deepEqual(diffLines(r), [], r.stdout + r.stderr);
  assert.deepEqual(movedLines(r).map(keyOf).sort(), ["lane-status", "worktree", "目標分支", "目標分支對 origin"].sort(), r.stdout);
  const originLine = movedLines(r).find((l) => keyOf(l) === "目標分支對 origin");
  assert.ok(originLine.endsWith(LOCAL_CREATED("trunk")), originLine);
  assert.equal(r.status, 0, r.stdout + r.stderr);
});

test("S6 a section recorded as origin/trunk is the same branch: 目標分支, worktree, lane-status MOVED; origin/origin/ value DIFF; exit 1", async () => {
  // WHY (R2): a section written before this change spells the branch `origin/trunk`; after the merge the current
  // target is `trunk`, the same branch. The legacy `origin/origin/trunk 不存在` value is not covered and stays DIFF.
  // The pre-change section shape is rebuilt from a generated one (only the branch spelling and that value differ).
  const toPreChange = (s) => {
    const out = s
      .replace(/^- 目標分支：(?:origin\/)?trunk @ /m, "- 目標分支：origin/trunk @ ")
      .replace(/^- 目標分支對 origin：.*$/m, "- 目標分支對 origin：origin/origin/trunk 不存在")
      .replace(/（(?:origin\/)?trunk ← integ\/fx @ /g, "（origin/trunk ← integ/fx @ ");
    return out;
  };
  const w = await closeWave(undefined, ["--target", "origin/trunk"], toPreChange);
  const f = facts(w.section);
  assert.equal(f.get("目標分支"), `origin/trunk @ ${w.old7}`, w.section);
  assert.equal(f.get("目標分支對 origin"), "origin/origin/trunk 不存在", w.section);
  assert.ok((f.get("worktree") ?? "").startsWith(`primary（origin/trunk ← integ/fx @ ${w.head7}）`), w.section);
  assert.ok((f.get("lane-status") ?? "").startsWith(`primary（origin/trunk ← integ/fx @ ${w.head7}）`), w.section);
  mergeOnOrigin(w);
  const r = cli(w.primary, ["handoff", "--check", w.M]);
  assert.deepEqual(movedLines(r).map(keyOf).sort(), ["lane-status", "worktree", "目標分支"].sort(), r.stdout + r.stderr);
  assert.deepEqual(diffLines(r).map(keyOf), ["目標分支對 origin"], r.stdout);
  assert.equal(r.status, 1, r.stdout + r.stderr);
});

test("S7 a branch missing everywhere: handoff and check exit 2 with today's REF_NOT_FOUND text, unchanged", () => {
  // WHY: the origin fallback must not swallow a real typo; REF_NOT_FOUND fires only when neither ref resolves.
  const w = makeRepo(manifestText({ target: "trunk", lanes: ["a"] }), { local: "absent" });
  addLane(w, "a", "main");
  const h = cli(w.primary, ["handoff", w.M]);
  assert.equal(h.status, 2, h.stdout + h.stderr);
  assert.equal(h.stderr, refNotFound(COPY_HANDOFF_TARGET("trunk")));
  const c = cli(w.primary, ["check", w.M, "a"]);
  assert.equal(c.status, 2, c.stdout + c.stderr);
  assert.equal(c.stderr, refNotFound(COPY_CHECK_TARGET("trunk", path.dirname(path.resolve(w.M)))));
});

test("S8 origin/trunk with a local trunk present: 目標分支 trunk @ origin/trunk, 目標分支對 origin 本機落後 1", () => {
  // WHY (R11): an explicit `origin/<b>` asks for the remote-tracking commit even when a local `<b>` exists, and the
  // origin relation still compares the local `<b>` with `origin/<b>` as usual.
  const w = makeRepo(manifestText({ target: "trunk" }), { local: "behind" });
  const r = cli(w.primary, ["handoff", w.M, "--target", "origin/trunk"]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const f = facts(r.stdout);
  assert.equal(f.get("目標分支"), `trunk @ ${sha7(w, "origin/trunk")}`, r.stdout);
  assert.equal(f.get("目標分支對 origin"), "本機落後 1", r.stdout);
});
