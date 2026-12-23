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

function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

const TM = edit(edit(TL, "id: TL", "id: TM"), "title: Fixture ticket owned by lane la", "title: Second fixture ticket owned by lane la");
const MANIFEST_TWO = edit(MANIFEST_TEXT, "| la | TL |", "| la | TL、TM |");

const unparsable = (text) => `${text}\n## Added during build\n\n## Notes\n\nA section after the last one.\n`;
const statusDone = (text) => edit(text, "status: not started", "status: done");

function unparsedReason(id, p, text) {
  const problems = parseTicketFile(text).problems;
  assert.ok(problems.length > 0, `fixture ${p} does not parse`);
  return `ticket ${id}: ticket file ${p} does not parse: ${problems[0]}`;
}

const TICKET_LINE = (files) =>
  `implicit ticket-file bookkeeping: ${files.join(", ")} (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)`;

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

function assertOnlyOut(r, expected, p, label) {
  assert.equal(r.status, 1, `${label}: exit 1${show(r)}`);
  assert.deepEqual(outLines(r), [expected], `${label}: the one OUT line is check.out-unparsed${show(r)}`);
  const ticketLine = r.lines.find((l) => l.startsWith("implicit ticket-file bookkeeping:")) ?? "";
  assert.ok(!ticketLine.includes(p), `${label}: ${p} is not in the ticket-file bookkeeping line${show(r)}`);
  assert.match(r.stdout, /fanout check: la — \d+ file\(s\) changed, 1 out of bounds/, `${label}: summary${show(r)}`);
}

test("S1 — The second ticket file of a multi-ticket lane does not parse", async (t) => {
  const tmBad = unparsable(TM);
  const tmBranch = statusDone(tmBad);
  const reason = unparsedReason("TM", TM_PATH, tmBranch);

  await t.test("second file unparsable on base and branch, only its status: line changed → exit 1, check.out-unparsed", () => {
    const r = check(laneRepo({ [TM_PATH]: tmBad }, { [TM_PATH]: tmBranch }), MANIFEST_TWO);
    assertOnlyOut(r, `OUT  ${TM_PATH}  ${reason}`, TM_PATH, "unparsed second ticket");
    assert.match(reason, /does not parse: .*## Added during build/, "the reason carries the parse problem");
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

test("S2 — The branch copy decides, not the working tree", async (t) => {
  await t.test("branch copy does not parse, working-tree copy parses → reported as in S1", () => {
    const tlBad = unparsable(TL);
    const tlBranch = statusDone(tlBad);
    const root = laneRepo({ [TL_PATH]: tlBad }, { [TL_PATH]: tlBranch });
    fs.writeFileSync(path.join(root, TL_PATH), statusDone(TL));
    assert.equal(parseTicketFile(fs.readFileSync(path.join(root, TL_PATH), "utf8")).problems.length, 0, "working-tree copy parses");
    const r = check(root, MANIFEST_TEXT);
    assertOnlyOut(r, `OUT  ${TL_PATH}  ${unparsedReason("TL", TL_PATH, tlBranch)}`, TL_PATH, "branch unparsed / tree parses");
  });

  await t.test("reverse: branch copy parses with a bookkeeping-only change, working-tree copy does not parse → not reported", () => {
    const root = laneRepo({}, { [TL_PATH]: statusDone(TL) });
    fs.writeFileSync(path.join(root, TL_PATH), unparsable(statusDone(TL)));
    const r = check(root, MANIFEST_TEXT);
    assert.equal(r.status, 0, `exit 0${show(r)}`);
    assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
    assert.ok(r.lines.includes(TICKET_LINE([TL_PATH])), `the branch copy is an own ticket file${show(r)}`);
  });
});

test("S3 — A multi-ticket lane whose ticket files parse", () => {
  const r = check(laneRepo({}, { [TL_PATH]: statusDone(TL), [TM_PATH]: statusDone(TM) }), MANIFEST_TWO);
  assert.equal(r.status, 0, `exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `no OUT line${show(r)}`);
  assert.ok(r.lines.includes(TICKET_LINE([TL_PATH, TM_PATH])), `both ticket files in 票 order${show(r)}`);
  assert.match(r.stdout, /fanout check: la — 3 file\(s\) changed, 0 out of bounds/, `summary${show(r)}`);
});
