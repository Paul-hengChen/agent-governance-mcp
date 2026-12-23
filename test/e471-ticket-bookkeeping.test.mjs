import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const FIX = path.join(ROOT, "test", "fixtures", "e471");
const MANIFEST_TEXT = fs.readFileSync(path.join(FIX, "manifest.md"), "utf8");
const WAVE_TABLE = path.join(FIX, "wave-table.md");
const TL = fs.readFileSync(path.join(FIX, "tickets", "TL.md"), "utf8");
const TO = fs.readFileSync(path.join(FIX, "tickets", "TO.md"), "utf8");
const TL_PATH = "docs/tickets/TL.md";
const TO_PATH = "docs/tickets/TO.md";
const LA_BRANCH = "feat/la-fixture";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e471-tb-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

const TICKET_LINE = (files) =>
  `implicit ticket-file bookkeeping: ${files.join(", ")} (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)`;
const IMPLICIT_LA = "implicit lane bookkeeping: .current/la/**, specs/la-*.md, qa_reports|review_reports/*la* (case-insensitive)";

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

const BASE_FILES = { "README.md": "x\n", "src/a.ts": "a\n", "src/b.ts": "b\n", [TL_PATH]: TL, [TO_PATH]: TO };

function laneRepo(overrides, branch = LA_BRANCH) {
  const root = mkRepo();
  const base = commitTree(root, BASE_FILES, [], "base");
  git(["update-ref", "refs/heads/main", base], root);
  const files = { ...BASE_FILES, "src/a.ts": "a changed\n" };
  for (const [p, v] of Object.entries(overrides)) {
    if (v === null) delete files[p];
    else files[p] = v;
  }
  const tip = commitTree(root, files, [base], "branch");
  git(["update-ref", `refs/heads/${branch}`, tip], root);
  return root;
}

function manifestFile(text = MANIFEST_TEXT) {
  const p = path.join(TMP, `manifest-${seq++}.md`);
  fs.writeFileSync(p, text);
  return p;
}

function check(root, lane = "la", manifestText = MANIFEST_TEXT) {
  const r = spawnSync(process.execPath, [FANOUT, "check", manifestFile(manifestText), lane, "--base", "main", "--repo", root], {
    cwd: ROOT,
    encoding: "utf8",
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, lines: r.stdout.split("\n") };
}

const outLines = (r) => r.lines.filter((l) => l.startsWith("OUT  "));
const outFor = (r, p) => outLines(r).filter((l) => l === `OUT  ${p}` || l.startsWith(`OUT  ${p}  `));
const show = (r) => `\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;

function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}
const fillVerification = (text) =>
  text.replaceAll("- Verification: automated test", "- Verification: test test/a-x.test.mjs — A works");

function assertInBounds(r, label) {
  assert.equal(r.status, 0, `${label}: exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `${label}: no OUT line${show(r)}`);
  assert.match(r.stdout, /fanout check: la — \d+ file\(s\) changed, 0 out of bounds/, `${label}: summary${show(r)}`);
}

function assertOut(r, p, label) {
  assert.equal(r.status, 1, `${label}: exit 1${show(r)}`);
  assert.equal(outFor(r, p).length, 1, `${label}: ${p} on an OUT line${show(r)}`);
}

test("S1 — status and verification lines of the own ticket file are in bounds", async (t) => {
  await t.test("status: line and Verification: lines changed → exit 0, no OUT, the ticket-file line printed", () => {
    const branchTL = fillVerification(edit(TL, "status: not started", "status: done"));
    const r = check(laneRepo({ [TL_PATH]: branchTL }));
    assertInBounds(r, "status+verification");
    const i = r.lines.indexOf(IMPLICIT_LA);
    assert.ok(i >= 0, `implicit lane bookkeeping line unchanged${show(r)}`);
    assert.equal(r.lines[i + 1], TICKET_LINE([TL_PATH]), `ticket-file bookkeeping line directly after it${show(r)}`);
    assert.equal(r.lines.filter((l) => l.startsWith("implicit ticket-file bookkeeping:")).length, 1, "printed once");
  });
  await t.test("only the status: line changed (stopped — <reason>) → in bounds", () => {
    const r = check(laneRepo({ [TL_PATH]: edit(TL, "status: not started", "status: stopped — vendor firmware not available yet") }));
    assertInBounds(r, "status only");
  });
  await t.test("a lane with no own ticket file prints no ticket-file line (implicit line still last of the two)", () => {
    const withLx = MANIFEST_TEXT.replace(
      "| lb | TO |",
      "| lx | TX | feat/lx-fixture | ../lanes/lx | `src/a.ts` | `src/b.ts` | 做：x　不做：b | 無 | 1 |\n| lb | TO |",
    );
    const r = check(laneRepo({}, "feat/lx-fixture"), "lx", withLx);
    assert.equal(r.status, 0, `lx in bounds${show(r)}`);
    assert.ok(r.lines.some((l) => l.startsWith("implicit lane bookkeeping: .current/lx/**")), `implicit line${show(r)}`);
    assert.ok(!r.stdout.includes("implicit ticket-file bookkeeping:"), `no ticket-file line without an own ticket file${show(r)}`);
  });
});

const OPEN_QUESTION = "## Open question\n\nShould A retry when the vendor endpoint is down? The ticket does not say.\n\n";
const ADDED_SCENARIO = [
  "### S3 — A handles an empty input",
  "",
  "- Given an empty input",
  "- When A runs",
  "- Then A prints nothing",
  "- Verification: automated test",
  "Added: the test author, 2026-11-30, empty input extends S2",
  "",
].join("\n");

test("S2 — an added ## Open question and scenarios appended under ## Added during build are in bounds", async (t) => {
  await t.test("## Open question added before ## Scenarios + new ## Added during build section with a scenario", () => {
    let branchTL = edit(TL, "status: not started", "status: stopped — retry rule undecided");
    branchTL = edit(branchTL, "## Scenarios\n", `${OPEN_QUESTION}## Scenarios\n`);
    branchTL = `${branchTL}\n## Added during build\n\n${ADDED_SCENARIO}`;
    assertInBounds(check(laneRepo({ [TL_PATH]: branchTL })), "open question + new added section");
  });
  await t.test("scenario appended under an ## Added during build heading the base already has", () => {
    const baseTL = `${TL}\n## Added during build\n`;
    const root = mkRepo();
    const base = commitTree(root, { ...BASE_FILES, [TL_PATH]: baseTL }, [], "base");
    git(["update-ref", "refs/heads/main", base], root);
    const tip = commitTree(root, { ...BASE_FILES, "src/a.ts": "a changed\n", [TL_PATH]: `${baseTL}\n${ADDED_SCENARIO}` }, [base], "branch");
    git(["update-ref", `refs/heads/${LA_BRANCH}`, tip], root);
    const r = check(root);
    assertInBounds(r, "appended under existing heading");
    assert.ok(r.lines.includes(TICKET_LINE([TL_PATH])), `ticket-file line${show(r)}`);
  });
});

test("S3 — any other line of the own ticket file is out of bounds", async (t) => {
  await t.test("a scenario's Then line changed → exit 1, ticket file OUT", () => {
    const branchTL = edit(TL, "- Then A works", "- Then A mostly works");
    assertOut(check(laneRepo({ [TL_PATH]: branchTL })), TL_PATH, "Then line");
  });
  await t.test("the allowed paths field changed → exit 1, ticket file OUT", () => {
    const branchTL = edit(TL, "allowed paths: [src/a.ts, 'test/a-*.test.mjs']", "allowed paths: [src/a.ts, src/b.ts, 'test/a-*.test.mjs']");
    assertOut(check(laneRepo({ [TL_PATH]: branchTL })), TL_PATH, "allowed paths");
  });
  await t.test("a Then line change alongside in-bounds status/verification edits is still OUT", () => {
    const branchTL = fillVerification(edit(edit(TL, "status: not started", "status: done"), "- Then A works", "- Then A mostly works"));
    assertOut(check(laneRepo({ [TL_PATH]: branchTL })), TL_PATH, "mixed");
  });
});

test("S4 — a status: line change to a ticket file the lane's row does not name is out of bounds", () => {
  const r = check(laneRepo({ [TO_PATH]: edit(TO, "status: not started", "status: done") }));
  assertOut(r, TO_PATH, "other lane's ticket");
  assert.equal(outFor(r, TL_PATH).length, 0, `own (unchanged) ticket not reported${show(r)}`);
});

test("S5 — a manifest whose 擁有 cells list no ticket file passes both waves and check on a status-only change", () => {
  assert.ok(!/docs\/tickets/.test(MANIFEST_TEXT.split("## Lanes")[1].split("## Dispatch pins")[0]), "fixture 擁有 cells name no ticket file");
  const root = laneRepo({ [TL_PATH]: edit(TL, "status: not started", "status: done") });
  const w = spawnSync(process.execPath, [FANOUT, "waves", manifestFile(), WAVE_TABLE, "--primary", root], { cwd: ROOT, encoding: "utf8" });
  assert.equal(w.status, 0, `waves exit 0\n--- stdout ---\n${w.stdout}--- stderr ---\n${w.stderr}`);
  assert.ok(!w.stdout.includes("FAIL  "), "no FAIL line");
  const r = check(root);
  assertInBounds(r, "check status-only");
  assert.ok(r.lines.includes(TICKET_LINE([TL_PATH])), `ticket-file line${show(r)}`);
});

const DECISIONS = "## Decisions made during the work\n\n- the builder, 2026-11-30: kept A quiet on a second run — S2\n\n";
const DECISIONS_EDITED =
  "## Decisions made during the work\n\n- the builder, 2026-11-30: kept A quiet on a second run, also on retry — S2\n- the builder, 2026-11-30: no retry on vendor errors — S1\n\n";
const TL_WITH_DECISIONS = edit(TL, "## Scenarios\n", `${DECISIONS}## Scenarios\n`);

function laneRepoFromBase(baseTL, branchTL) {
  const root = mkRepo();
  const base = commitTree(root, { ...BASE_FILES, [TL_PATH]: baseTL }, [], "base");
  git(["update-ref", "refs/heads/main", base], root);
  const tip = commitTree(root, { ...BASE_FILES, "src/a.ts": "a changed\n", [TL_PATH]: branchTL }, [base], "branch");
  git(["update-ref", `refs/heads/${LA_BRANCH}`, tip], root);
  return root;
}

test("E479 S1 — the Decisions section of the own ticket file is in bounds", async (t) => {
  await t.test("branch adds a ## Decisions made during the work section before ## Scenarios → exit 0, no OUT", () => {
    const r = check(laneRepo({ [TL_PATH]: TL_WITH_DECISIONS }));
    assertInBounds(r, "decisions added");
    assert.equal(outFor(r, TL_PATH).length, 0, `ticket file not reported${show(r)}`);
  });
  await t.test("base already has the section, branch edits an item and adds another → exit 0, no OUT", () => {
    const branchTL = edit(TL_WITH_DECISIONS, DECISIONS, DECISIONS_EDITED);
    assertInBounds(check(laneRepoFromBase(TL_WITH_DECISIONS, branchTL)), "decisions edited");
  });
  await t.test("base has the section, branch removes it → exit 0, no OUT", () => {
    assertInBounds(check(laneRepoFromBase(TL_WITH_DECISIONS, TL)), "decisions removed");
  });
  await t.test("section added at the end of the file (no next ## heading) → exit 0, no OUT", () => {
    assertInBounds(check(laneRepo({ [TL_PATH]: `${TL}\n${DECISIONS}` })), "decisions at end of file");
  });
  await t.test("Decisions section added together with the other four parts → exit 0, no OUT", () => {
    let branchTL = fillVerification(edit(TL_WITH_DECISIONS, "status: not started", "status: done"));
    branchTL = edit(branchTL, DECISIONS, `${OPEN_QUESTION}${DECISIONS}`);
    branchTL = `${branchTL}\n## Added during build\n\n${ADDED_SCENARIO}`;
    assertInBounds(check(laneRepo({ [TL_PATH]: branchTL })), "all five parts");
  });
});

test("E479 S2 — a Decisions edit plus any other line of the own ticket file is out of bounds", async (t) => {
  await t.test("Decisions edit plus one ## Context line → exit 1, ticket file OUT", () => {
    const branchTL = edit(
      edit(TL_WITH_DECISIONS, DECISIONS, DECISIONS_EDITED),
      "Synthetic ticket for test/e471-ticket-bookkeeping.test.mjs.",
      "Synthetic ticket (edited) for test/e471-ticket-bookkeeping.test.mjs.",
    );
    assertOut(check(laneRepoFromBase(TL_WITH_DECISIONS, branchTL)), TL_PATH, "decisions + context");
  });
  await t.test("Decisions section added plus a Then line in the ## Scenarios section right after it → exit 1, OUT", () => {
    const branchTL = edit(TL_WITH_DECISIONS, "- Then A works", "- Then A mostly works");
    assertOut(check(laneRepo({ [TL_PATH]: branchTL })), TL_PATH, "decisions + then line");
  });
});

test("E479 S3 — check prints the ticket-file bookkeeping line naming ## Decisions made during the work with the other four parts", () => {
  const r = check(laneRepo({ [TL_PATH]: TL_WITH_DECISIONS }));
  const i = r.lines.indexOf(IMPLICIT_LA);
  assert.ok(i >= 0, `implicit lane bookkeeping line byte-identical${show(r)}`);
  assert.equal(
    r.lines[i + 1],
    "implicit ticket-file bookkeeping: docs/tickets/TL.md (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)",
    `Copy / Strings check.ticketBookkeeping directly after it${show(r)}`,
  );
  assert.equal(r.lines.filter((l) => l.startsWith("implicit ticket-file bookkeeping:")).length, 1, "printed once");
});
