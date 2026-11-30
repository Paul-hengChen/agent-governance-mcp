// Coded by @qa-engineer
// Tests (T-E471-01) for docs/tickets/E471.md S1-S6 (specs/e469-ticket-bookkeeping.md) and (T-E479-01) for
// docs/tickets/E479.md S1-S4 (specs/e479-ticket-decisions.md): a lane's own ticket file is implicit lane
// bookkeeping, limited to five parts — the `status:` line, every `Verification:` line, the `## Open question`
// section, the `## Decisions made during the work` section and the `## Added during build` section (ruling Q3,
// extended by ruling Q4 with the Decisions section).
// WHY: a batch lane must write its ticket's status and decisions, and the test author must fill its verification
// lines, so those edits may not be reported out of bounds (E471 S1, S2; E479 S1) or force the manifest to list
// the ticket file, which `waves` would then reject as outside the ticket's allowed paths (E471 S5). But the
// scenarios are the contract: any other line of the ticket file, also next to a Decisions edit, and any other
// lane's ticket file, must stay out of bounds so the contract cannot be changed silently (E471 S3, S4; E479 S2).
// `check` output and the lane protocol must name the boundary before a lane edits (E471 S6; E479 S3, S4).
// The E471 top-level test titles are kept byte-identical: docs/tickets/E471.md's Verification lines name them.
// Public interface only: `node scripts/fanout.mjs check <manifest> <lane> --base <ref> --repo <dir>` and
// `node scripts/fanout.mjs waves <manifest> <wave-table> --primary <dir>`, run against throwaway git repos under
// os.tmpdir() (committed refs only, built with commit-tree). Fixtures: test/fixtures/e471/ (manifest.md,
// wave-table.md, tickets/TL.md = lane la's ticket, tickets/TO.md = lane lb's ticket); variants are derived in-test.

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

// Copy / Strings check.ticketBookkeeping (specs/e479-ticket-decisions.md): one line after the implicit lane
// bookkeeping line; five parts, in the order the sections appear in a ticket file.
const TICKET_LINE = (files) =>
  `implicit ticket-file bookkeeping: ${files.join(", ")} (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)`;
// The pinned line that must stay byte-identical (test/e177a-check-cli.test.mjs shape).
const IMPLICIT_LA = "implicit lane bookkeeping: .current/la/**, specs/la-*.md, qa_reports|review_reports/*la* (case-insensitive)";

// ---------------------------------------------------------------------------------------------------------------
// Fixture helpers (same commit-tree approach as test/e177a-check-cli.test.mjs)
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

const BASE_FILES = { "README.md": "x\n", "src/a.ts": "a\n", "src/b.ts": "b\n", [TL_PATH]: TL, [TO_PATH]: TO };

/**
 * A repo whose `main` holds BASE_FILES and whose lane-la branch holds BASE_FILES with `overrides` applied
 * (null deletes). The working tree ends on the branch version.
 */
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

/** Replace exactly one occurrence of `from` in `text` (fails loudly when the fixture drifted). */
function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}
/** Replace every Verification: automated test line with a named test. */
const fillVerification = (text) =>
  text.replaceAll("- Verification: automated test", "- Verification: test test/a-x.test.mjs — A works");

/** In bounds: exit 0, no OUT line at all, and the ticket file is not reported. */
function assertInBounds(r, label) {
  assert.equal(r.status, 0, `${label}: exit 0${show(r)}`);
  assert.deepEqual(outLines(r), [], `${label}: no OUT line${show(r)}`);
  assert.match(r.stdout, /fanout check: la — \d+ file\(s\) changed, 0 out of bounds/, `${label}: summary${show(r)}`);
}

/** Out of bounds: exit 1 and `p` on an OUT line. */
function assertOut(r, p, label) {
  assert.equal(r.status, 1, `${label}: exit 1${show(r)}`);
  assert.equal(outFor(r, p).length, 1, `${label}: ${p} on an OUT line${show(r)}`);
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — status and verification lines are in bounds
// ---------------------------------------------------------------------------------------------------------------

test("S1 — status and verification lines of the own ticket file are in bounds", async (t) => {
  // WHY: writing `status:` and filling `Verification:` lines is what every batch lane does; reporting it out of
  // bounds makes the integrator accept a false alarm on every run.
  await t.test("status: line and Verification: lines changed → exit 0, no OUT, the ticket-file line printed", () => {
    const branchTL = fillVerification(edit(TL, "status: not started", "status: done"));
    const r = check(laneRepo({ [TL_PATH]: branchTL }));
    assertInBounds(r, "status+verification");
    // The existing implicit line stays byte-identical, and the new line follows it directly.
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
    // WHY: the pinned full-output tests (fixtures with no ticket directory) must stay byte-for-byte green.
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

// ---------------------------------------------------------------------------------------------------------------
// S2 — open question and added scenarios are in bounds
// ---------------------------------------------------------------------------------------------------------------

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
  // WHY: a stop writes its question into `## Open question`, and the planner or test author appends cases under
  // `## Added during build`; both are the documented way a lane records them (docs/ticket-format.md).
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

// ---------------------------------------------------------------------------------------------------------------
// S3 — any other line of the own ticket file is out of bounds
// ---------------------------------------------------------------------------------------------------------------

test("S3 — any other line of the own ticket file is out of bounds", async (t) => {
  // WHY: the scenarios and the field block are the agreed contract; a lane changing them must be visible.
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

// ---------------------------------------------------------------------------------------------------------------
// S4 — another lane's ticket file is out of bounds
// ---------------------------------------------------------------------------------------------------------------

test("S4 — a status: line change to a ticket file the lane's row does not name is out of bounds", () => {
  // WHY: only the lane's own ticket is its bookkeeping; writing another lane's status would fake that lane's result.
  const r = check(laneRepo({ [TO_PATH]: edit(TO, "status: not started", "status: done") }));
  assertOut(r, TO_PATH, "other lane's ticket");
  assert.equal(outFor(r, TL_PATH).length, 0, `own (unchanged) ticket not reported${show(r)}`);
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — a manifest need not list the ticket file
// ---------------------------------------------------------------------------------------------------------------

test("S5 — a manifest whose 擁有 cells list no ticket file passes both waves and check on a status-only change", () => {
  // WHY: listing the ticket file in 擁有 makes `waves` fail (outside allowed paths); leaving it out must therefore
  // be enough for `check` too, with no per-batch exception.
  assert.ok(!/docs\/tickets/.test(MANIFEST_TEXT.split("## Lanes")[1].split("## Dispatch pins")[0]), "fixture 擁有 cells name no ticket file");
  const root = laneRepo({ [TL_PATH]: edit(TL, "status: not started", "status: done") });
  const w = spawnSync(process.execPath, [FANOUT, "waves", manifestFile(), WAVE_TABLE, "--primary", root], { cwd: ROOT, encoding: "utf8" });
  assert.equal(w.status, 0, `waves exit 0\n--- stdout ---\n${w.stdout}--- stderr ---\n${w.stderr}`);
  assert.ok(!w.stdout.includes("FAIL  "), "no FAIL line");
  const r = check(root);
  assertInBounds(r, "check status-only");
  assert.ok(r.lines.includes(TICKET_LINE([TL_PATH])), `ticket-file line${show(r)}`);
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — the lane protocol says so
// ---------------------------------------------------------------------------------------------------------------

test("S6 — docs/lane-protocol.md §3 lists the own ticket file as lane bookkeeping and names the four parts", () => {
  // WHY: a lane reads the protocol before it edits; the boundary must be written there, not only enforced.
  const text = fs.readFileSync(path.join(ROOT, "docs", "lane-protocol.md"), "utf8");
  const s3 = text.split(/^## 3\. /m)[1]?.split(/^## 4\. /m)[0];
  assert.ok(s3, "lane-protocol has §3");
  const bullet = s3.split("\n").find((l) => l.startsWith("- **lane 自己的票檔也是 lane bookkeeping**"));
  assert.ok(bullet, "§3 has the own-ticket-file bookkeeping bullet");
  for (const part of ["`status:`", "`Verification:`", "`## Open question`", "`## Added during build`"]) {
    assert.ok(bullet.includes(part), `bullet names ${part}`);
  }
  assert.ok(bullet.includes("越界"), "bullet says any other line / other lane's ticket is still out of bounds");
});

// ===============================================================================================================
// E479 (docs/tickets/E479.md, ruling Q4): `## Decisions made during the work` is the fifth part
// ===============================================================================================================

const DECISIONS = "## Decisions made during the work\n\n- the builder, 2026-11-30: kept A quiet on a second run — S2\n\n";
const DECISIONS_EDITED =
  "## Decisions made during the work\n\n- the builder, 2026-11-30: kept A quiet on a second run, also on retry — S2\n- the builder, 2026-11-30: no retry on vendor errors — S1\n\n";
/** TL with the Decisions section between ## Context and ## Scenarios (the ticket-format section order). */
const TL_WITH_DECISIONS = edit(TL, "## Scenarios\n", `${DECISIONS}## Scenarios\n`);

/** A repo whose `main` holds BASE_FILES with TL = `baseTL` and whose lane-la branch holds TL = `branchTL`. */
function laneRepoFromBase(baseTL, branchTL) {
  const root = mkRepo();
  const base = commitTree(root, { ...BASE_FILES, [TL_PATH]: baseTL }, [], "base");
  git(["update-ref", "refs/heads/main", base], root);
  const tip = commitTree(root, { ...BASE_FILES, "src/a.ts": "a changed\n", [TL_PATH]: branchTL }, [base], "branch");
  git(["update-ref", `refs/heads/${LA_BRANCH}`, tip], root);
  return root;
}

test("E479 S1 — the Decisions section of the own ticket file is in bounds", async (t) => {
  // WHY: the ticket format (Batch summary) asks the lane to record its decisions in this section; an edit there
  // reported out of bounds made the integrator accept a false alarm by hand (lanes e468, e469).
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
  // WHY: the Decisions section must not become cover for changing the scenario contract; the section ends at the
  // next `## ` heading, so a line after it is ordinary ticket content again.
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
  // WHY: a lane reads `check` output to learn what it may touch; the printed boundary must match the enforced one.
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

test("E479 S4 — docs/lane-protocol.md §3 own-ticket-file bullet names five parts incl. ## Decisions made during the work and keeps 越界", () => {
  // WHY: the protocol is where a lane learns the boundary before it edits; it must name the same five parts that
  // `check` enforces and still say every other line is out of bounds.
  const text = fs.readFileSync(path.join(ROOT, "docs", "lane-protocol.md"), "utf8");
  const s3 = text.split(/^## 3\. /m)[1]?.split(/^## 4\. /m)[0];
  assert.ok(s3, "lane-protocol has §3");
  const bullets = s3.split("\n").filter((l) => l.startsWith("- **lane 自己的票檔也是 lane bookkeeping**"));
  assert.equal(bullets.length, 1, "§3 has exactly one own-ticket-file bookkeeping bullet");
  const bullet = bullets[0];
  for (const part of ["`status:`", "`Verification:`", "`## Open question`", "`## Decisions made during the work`", "`## Added during build`"]) {
    assert.ok(bullet.includes(part), `bullet names ${part}`);
  }
  assert.ok(bullet.includes("五個部分") && !bullet.includes("四個部分"), "bullet counts five parts, not four");
  assert.ok(bullet.includes("改到這個票檔的其他任何一行，或改到別條 lane 的票檔，仍算越界。"), "every other line still out of bounds");
  // Copy / Strings lp.ownTicketFile, byte for byte.
  assert.equal(
    bullet,
    "- **lane 自己的票檔也是 lane bookkeeping**：派工清單裡這條 lane 的票，在票檔目錄（`ticketDir`，預設 `docs/tickets/`）裡的票檔，lane 可以改，但只限五個部分：`status:` 行、`Verification:` 行、`## Open question` 一節、`## Decisions made during the work` 一節、`## Added during build` 一節（`fanout.mjs check` 與 `fanout.mjs waves` 都照這條，清單的擁有欄不必列票檔）。改到這個票檔的其他任何一行，或改到別條 lane 的票檔，仍算越界。",
    "Copy / Strings lp.ownTicketFile",
  );
});
