// Coded by @qa-engineer
// Tests (T-E572-01) for docs/tickets/E572.md S1-S3 (specs/e572-own-ticket-from-branch.md): `fanout.mjs check`
// reads a lane's own ticket files from the lane branch, not from the working tree, and an own ticket file that
// does not parse is reported out of bounds with the parse reason on its `OUT` line (rulings R2, R6 of
// docs/discussions/2026-12-12-wave1-observations.md).
// WHY: the diff `check` judges comes from `git diff <base>...<lane branch>`; reading the ticket files from the
// checkout it runs in made the result depend on where it ran and on uncommitted edits (S2). A file that did not
// parse was dropped silently, so the integrator saw a bare `OUT  <path>` and had to re-run the parser by hand
// (S1, lane e564 / E565.md in wave 1). A lane with two tickets must close like a single-ticket lane (S3).
// Copy / Strings check.out-unparsed: `OUT  <path>  <reason>`, <reason> byte for byte the message
// lookupTicketFiles builds: `ticket <id>: ticket file <path> does not parse: <first parse problem>`.
// check.out-unparsed-forbidden: `OUT  <path>  <reason>  (禁止: <token>)`.
// Public interface only: `node scripts/fanout.mjs check <manifest> <lane> --base main --repo <dir>`, run against
// throwaway git repos under os.tmpdir() built with commit-tree (the test/e471-ticket-bookkeeping.test.mjs
// fixture style). The parse problem text is taken from the exported parseTicketFile (dist/tools/ticket-file.js),
// the parser the ticket names, so the test pins the message shape, not the parser's wording.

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
const FIX = path.join(ROOT, "test", "fixtures", "e471");
const MANIFEST_TEXT = fs.readFileSync(path.join(FIX, "manifest.md"), "utf8");
const TL = fs.readFileSync(path.join(FIX, "tickets", "TL.md"), "utf8");
const TO = fs.readFileSync(path.join(FIX, "tickets", "TO.md"), "utf8");
const TL_PATH = "docs/tickets/TL.md";
const TO_PATH = "docs/tickets/TO.md";
const TM_PATH = "docs/tickets/TM.md";
const LA_BRANCH = "feat/la-fixture";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e572-ot-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

// ---------------------------------------------------------------------------------------------------------------
// Fixture text
// ---------------------------------------------------------------------------------------------------------------

/** Replace exactly one occurrence of `from` in `text` (fails loudly when the fixture drifted). */
function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

/** A second ticket of lane la, derived from TL (same shape, own id). */
const TM = edit(edit(TL, "id: TL", "id: TM"), "title: Fixture ticket owned by lane la", "title: Second fixture ticket owned by lane la");
/** Lane la's 票 cell names two tickets, TL first, TM second. */
const MANIFEST_TWO = edit(MANIFEST_TEXT, "| la | TL |", "| la | TL、TM |");

/** A section after `## Added during build` makes a ticket file unparsable (the E565.md case of wave 1). */
const unparsable = (text) => `${text}\n## Added during build\n\n## Notes\n\nA section after the last one.\n`;
const statusDone = (text) => edit(text, "status: not started", "status: done");

/** check.out-unparsed reason for ticket `id` at `p`, built from the parser's first problem for `text`. */
function unparsedReason(id, p, text) {
  const problems = parseTicketFile(text).problems;
  assert.ok(problems.length > 0, `fixture ${p} does not parse`);
  return `ticket ${id}: ticket file ${p} does not parse: ${problems[0]}`;
}

const TICKET_LINE = (files) =>
  `implicit ticket-file bookkeeping: ${files.join(", ")} (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)`;

// ---------------------------------------------------------------------------------------------------------------
// Fixture helpers (commit-tree approach of test/e471-ticket-bookkeeping.test.mjs)
// ---------------------------------------------------------------------------------------------------------------

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function mkRepo() {
  const root = path.join(TMP, `repo-${seq++}`);
  fs.mkdirSync(root);
  execFileSync("git", ["-c", "init.defaultBranch=main", "init", "-q"], { cwd: root });
  git(["config", "user.email", "a@b.c"], root);
  git(["config", "user.name", "t"], root);
  git(["config", "commit.gpgsign", "false"], root);
  return root;
}

/** Wipe the tree, write exactly `files`, return a commit with `parents` (never checkout/commit). */
function commitTree(root, files, parents, message) {
  if (parents.length > 0) git(["rm", "-rq", "--ignore-unmatch", "-f", "."], root);
  for (const [p, content] of Object.entries(files)) {
    const full = path.join(root, p);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  git(["add", "-A"], root);
  const tree = git(["write-tree"], root);
  return git(["commit-tree", tree, ...parents.flatMap((p) => ["-p", p]), "-m", message], root);
}

/**
 * A repo whose `main` holds the base files with `baseOverrides` and whose lane-la branch holds them with
 * `branchOverrides` plus an owned change (src/a.ts). The working tree ends on the branch version; the caller
 * may then write an uncommitted working-tree copy.
 */
function laneRepo(baseOverrides, branchOverrides) {
  const root = mkRepo();
  const baseFiles = { "README.md": "x\n", "src/a.ts": "a\n", "src/b.ts": "b\n", [TL_PATH]: TL, [TO_PATH]: TO, [TM_PATH]: TM, ...baseOverrides };
  const base = commitTree(root, baseFiles, [], "base");
  git(["update-ref", "refs/heads/main", base], root);
  const tip = commitTree(root, { ...baseFiles, "src/a.ts": "a changed\n", ...branchOverrides }, [base], "branch");
  git(["update-ref", `refs/heads/${LA_BRANCH}`, tip], root);
  return root;
}

function manifestFile(text) {
  const p = path.join(TMP, `manifest-${seq++}.md`);
  fs.writeFileSync(p, text);
  return p;
}

function check(root, manifestText) {
  const r = spawnSync(process.execPath, [FANOUT, "check", manifestFile(manifestText), "la", "--base", "main", "--repo", root], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, lines: r.stdout.split("\n") };
}

const outLines = (r) => r.lines.filter((l) => l.startsWith("OUT  "));
const outFor = (r, p) => outLines(r).filter((l) => l === `OUT  ${p}` || l.startsWith(`OUT  ${p}  `));
const show = (r) => `\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;

/** Exit 1, exactly one OUT line overall, and it is `expected` byte for byte; the file is no bookkeeping. */
function assertOnlyOut(r, expected, p, label) {
  assert.equal(r.status, 1, `${label}: exit 1${show(r)}`);
  assert.deepEqual(outLines(r), [expected], `${label}: the one OUT line is check.out-unparsed${show(r)}`);
  const ticketLine = r.lines.find((l) => l.startsWith("implicit ticket-file bookkeeping:")) ?? "";
  assert.ok(!ticketLine.includes(p), `${label}: ${p} is not in the ticket-file bookkeeping line${show(r)}`);
  assert.match(r.stdout, /fanout check: la — \d+ file\(s\) changed, 1 out of bounds/, `${label}: summary${show(r)}`);
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — The second ticket file of a multi-ticket lane does not parse
// ---------------------------------------------------------------------------------------------------------------

test("S1 — The second ticket file of a multi-ticket lane does not parse", async (t) => {
  // WHY: the integrator must learn from the OUT line why the file is out of bounds; the reason lookupTicketFiles
  // already builds was dropped, leaving a bare `OUT  <path>` (E565.md on lane e564, wave 1).
  const tmBad = unparsable(TM);
  const tmBranch = statusDone(tmBad);
  const reason = unparsedReason("TM", TM_PATH, tmBranch);

  await t.test("second file unparsable on base and branch, only its status: line changed → exit 1, check.out-unparsed", () => {
    const r = check(laneRepo({ [TM_PATH]: tmBad }, { [TM_PATH]: tmBranch }), MANIFEST_TWO);
    assertOnlyOut(r, `OUT  ${TM_PATH}  ${reason}`, TM_PATH, "unparsed second ticket");
    assert.match(reason, /does not parse: .*## Added during build/, "the reason carries the parse problem");
    // The first ticket parses and is unchanged: no OUT line for it, and it stays an own ticket file.
    assert.equal(outFor(r, TL_PATH).length, 0, `first ticket not reported${show(r)}`);
  });

  await t.test("the same path also matches a 禁止 token → check.out-unparsed-forbidden (禁止 suffix last)", () => {
    const forbidding = edit(MANIFEST_TWO, "| `src/b.ts` | 做：a　不做：b |", "| `src/b.ts`、`docs/tickets/TM.md` | 做：a　不做：b |");
    const r = check(laneRepo({ [TM_PATH]: tmBad }, { [TM_PATH]: tmBranch }), forbidding);
    assertOnlyOut(r, `OUT  ${TM_PATH}  ${reason}  (禁止: docs/tickets/TM.md)`, TM_PATH, "unparsed + forbidden");
  });

  await t.test("an unparsed own ticket file the branch does not change prints nothing", () => {
    const r = check(laneRepo({ [TM_PATH]: tmBad }, {}), MANIFEST_TWO);
    assert.equal(r.status, 0, `exit 0${show(r)}`);
    assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — The branch copy decides, not the working tree
// ---------------------------------------------------------------------------------------------------------------

test("S2 — The branch copy decides, not the working tree", async (t) => {
  // WHY: `check` judges the committed branch; an uncommitted working-tree copy in the --repo checkout must change
  // neither the verdict nor the reason, in either direction.
  await t.test("branch copy does not parse, working-tree copy parses → reported as in S1", () => {
    const tlBad = unparsable(TL);
    const tlBranch = statusDone(tlBad);
    const root = laneRepo({ [TL_PATH]: tlBad }, { [TL_PATH]: tlBranch });
    fs.writeFileSync(path.join(root, TL_PATH), statusDone(TL)); // uncommitted, parses
    assert.equal(parseTicketFile(fs.readFileSync(path.join(root, TL_PATH), "utf8")).problems.length, 0, "working-tree copy parses");
    const r = check(root, MANIFEST_TEXT);
    assertOnlyOut(r, `OUT  ${TL_PATH}  ${unparsedReason("TL", TL_PATH, tlBranch)}`, TL_PATH, "branch unparsed / tree parses");
  });

  await t.test("reverse: branch copy parses with a bookkeeping-only change, working-tree copy does not parse → not reported", () => {
    const root = laneRepo({}, { [TL_PATH]: statusDone(TL) });
    fs.writeFileSync(path.join(root, TL_PATH), unparsable(statusDone(TL))); // uncommitted, does not parse
    const r = check(root, MANIFEST_TEXT);
    assert.equal(r.status, 0, `exit 0${show(r)}`);
    assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
    assert.ok(r.lines.includes(TICKET_LINE([TL_PATH])), `the branch copy is an own ticket file${show(r)}`);
  });
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — A multi-ticket lane whose ticket files parse
// ---------------------------------------------------------------------------------------------------------------

test("S3 — A multi-ticket lane whose ticket files parse", () => {
  // WHY: a lane with two tickets writes the status of both; both files are its bookkeeping, named in 票 order.
  const r = check(laneRepo({}, { [TL_PATH]: statusDone(TL), [TM_PATH]: statusDone(TM) }), MANIFEST_TWO);
  assert.equal(r.status, 0, `exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
  assert.ok(r.lines.includes(TICKET_LINE([TL_PATH, TM_PATH])), `both ticket files in 票 order${show(r)}`);
  assert.match(r.stdout, /fanout check: la — 3 file\(s\) changed, 0 out of bounds/, `summary${show(r)}`);
});
