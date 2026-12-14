// Coded by @qa-engineer: tests for the bookkeeping checker scripts/check-bookkeeping.mjs (T-E299-05).
// Spec of record: specs/e299-check-bookkeeping.md — every case below carries the AC it proves in its name.
// Pattern follows test/check-md-tables.test.mjs: each fixture is a real throwaway git repo with the real
// script copied into `<fixture>/scripts/`, spawned for real; assertions are on exit code and message
// CLASS (stable text fragments), never on docs/backlog.md line numbers of this repository.
// Creation of this file was pre-authorized in the T-E299-05 dispatch brief (Test-file placement).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT_SRC = fs.readFileSync(path.join(PROJECT_ROOT, "scripts", "check-bookkeeping.mjs"), "utf-8");

const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "t",
  GIT_AUTHOR_EMAIL: "t@example.invalid",
  GIT_COMMITTER_NAME: "t",
  GIT_COMMITTER_EMAIL: "t@example.invalid",
};
const git = (cwd, ...args) => execFileSync("git", args, { cwd, env: GIT_ENV, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });

// ---------------------------------------------------------------------------
// Fixture builders.
// ---------------------------------------------------------------------------

const TICKET_HEAD =
  "| id | desc | priority | depends_on | est. files | design-link |\n|---|---|---|---|---|---|\n";
const ORDER_HEAD = "| order | ticket | intake | why here |\n|---|---|---|---|\n";
const DEC_HEAD = "| 日期 | 裁決者 | 內容 | 出處 |\n|---|---|---|---|\n";
const trow = (id, desc) => `| ${id} | ${desc} | P3 | none | 1 | N/A |\n`;
const backlog = (...rows) => TICKET_HEAD + rows.join("");
const manifest = (decisionsBody) => `# wave\n\n## Decisions\n\n${decisionsBody}\n## Next\n\ntext\n`;

// opts.commit: commit the initial files on branch `main` (default true); opts.branch: initial branch name.
function mkFixture(files, opts = {}) {
  const { commit = true, branch = "main" } = opts;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "check-bookkeeping-"));
  fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
  fs.writeFileSync(path.join(root, "scripts", "check-bookkeeping.mjs"), SCRIPT_SRC);
  git(root, "init", "-q", "-b", branch);
  const all = { "docs/backlog.md": backlog(), ...files };
  for (const [rel, content] of Object.entries(all)) write(root, rel, content);
  git(root, "add", "-A");
  if (commit) git(root, "commit", "-q", "-m", "base");
  return root;
}

function write(root, rel, content) {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

function run(root, args = [], cwd = root) {
  return spawnSync(process.execPath, [path.join(root, "scripts", "check-bookkeeping.mjs"), ...args], {
    cwd,
    encoding: "utf-8",
  });
}

const assertClean = (r, why = "") => assert.equal(r.status, 0, `expected exit 0 ${why}; stderr: ${r.stderr}`);
const assertViolation = (r, pattern, why = "") => {
  assert.equal(r.status, 1, `expected exit 1 ${why}; stdout: ${r.stdout} stderr: ${r.stderr}`);
  assert.match(r.stderr, pattern);
};

// ============================================================================
// Check (1) — ticket ids unique and monotone (AC1–AC4).
// ============================================================================

test("ID-DUP (AC1): the same id in two ticket-table rows is a violation naming both lines", () => {
  const root = mkFixture({ "docs/backlog.md": backlog(trow("E1", "a"), trow("E2", "b"), trow("E1", "c")) });
  assertViolation(run(root), /docs\/backlog\.md:5 — ticket id E1 appears twice \(first at line 3\)/);
});

test("ID-HEADING-NOT-DUP (AC2): a `## E1 — …` long-form heading beside the E1 table row is not a duplicate — the id-space is table rows only", () => {
  const body = backlog(trow("E1", "a"), trow("E2", "b")) + "\n## E1 — long form\n\ntext\n\n## E2 — long form\n";
  const root = mkFixture({ "docs/backlog.md": body });
  const r = run(root);
  assertClean(r);
  assert.doesNotMatch(r.stderr, /appears twice/);
});

test("ID-MONO-LOWER (AC3): a row added below the base's maximum id is a violation naming the id, the maximum and the base sha", () => {
  const root = mkFixture({ "docs/backlog.md": backlog(trow("E10", "a")) });
  write(root, "docs/backlog.md", backlog(trow("E10", "a"), trow("E9", "late")));
  assertViolation(run(root), /docs\/backlog\.md:4 — new ticket id E9 is not above the previous maximum E10 \(base [0-9a-f]{7}\)/);
});

test("ID-MONO-HIGHER (AC3): a row added above the base's maximum id is accepted", () => {
  const root = mkFixture({ "docs/backlog.md": backlog(trow("E10", "a")) });
  write(root, "docs/backlog.md", backlog(trow("E10", "a"), trow("E11", "new")));
  assertClean(run(root));
});

test("ID-MONO-SPLIT (AC3): a suffixed id whose parent is in the base (E10a beside E10) is a split, not an ordering violation", () => {
  const root = mkFixture({ "docs/backlog.md": backlog(trow("E10", "a"), trow("E12", "b")) });
  write(root, "docs/backlog.md", backlog(trow("E10", "a"), trow("E12", "b"), trow("E10a", "split")));
  assertClean(run(root));
});

test("ID-MONO-NO-BASE-NOTE (AC4, re-pinned by E158 AC-E158-4b): when no base ref resolves the check exits 2 with one stderr line instead of silently skipping the id-ordering half", () => {
  // WHY: a skipped monotone check reads as "no violation" while inspecting nothing. Branch `trunk` + one commit: neither origin/main nor main resolves.
  const root = mkFixture({ "docs/backlog.md": backlog(trow("E10", "a")) }, { branch: "trunk" });
  write(root, "docs/backlog.md", backlog(trow("E10", "a"), trow("E9", "would be late")));
  const r = run(root);
  assert.equal(r.status, 2, `stdout: ${r.stdout} stderr: ${r.stderr}`);
  assert.equal(
    r.stderr,
    "check:bookkeeping — cannot run: no base commit found for the id-ordering check (tried origin/main, main; pass --base <ref>)\n"
  );
  assert.doesNotMatch(r.stdout, /id ordering not checked/);
});

test("ID-MONO-BASE-FLAG (AC4): `--base <ref>` supplies the base that the default lookup cannot find", () => {
  const root = mkFixture({ "docs/backlog.md": backlog(trow("E10", "a")) }, { branch: "trunk" });
  write(root, "docs/backlog.md", backlog(trow("E10", "a"), trow("E9", "late")));
  const r = run(root, ["--base", "trunk"]);
  assertViolation(r, /new ticket id E9 is not above the previous maximum E10 \(base [0-9a-f]{7}\)/);
  assert.doesNotMatch(r.stdout, /id ordering not checked/);
});

// E551: the base copy of docs/backlog.md is read whole however large it is. This repository's backlog passed
// 1 MiB (about 1.4 MB on 2026-12-08); a base read capped at 1 MiB failed and the id-ordering half of check (1)
// was skipped with a "no base commit found" note even though the base resolved. The padding below is prose
// after the ticket table (no ticket rows), so it changes the file size and nothing else the check reads.
const E551_PAD = "\n" + "Filler prose after the ticket table; it holds no ticket row and no id.\n".repeat(24000);
const largeBacklog = (...rows) => backlog(...rows) + E551_PAD;

test("E551-S1: with a base docs/backlog.md over 1 MiB, a row added below the base's maximum id is still a violation naming the id, the maximum and the base sha", () => {
  // WHY: a base read that fails on size must not turn the id-order check into a silent skip; the ordering
  // contract holds at any backlog size, with the base found by --base or by the default lookup alike.
  const root = mkFixture({ "docs/backlog.md": largeBacklog(trow("E10", "a")) });
  assert.ok(fs.statSync(path.join(root, "docs", "backlog.md")).size > 1024 * 1024, "fixture base must exceed 1 MiB");
  write(root, "docs/backlog.md", largeBacklog(trow("E10", "a"), trow("E9", "late")));
  const r = run(root, ["--base", "main"]);
  assertViolation(r, /docs\/backlog\.md:4 — new ticket id E9 is not above the previous maximum E10 \(base [0-9a-f]{7}\)/);
  assert.doesNotMatch(r.stdout + r.stderr, /id ordering not checked/);
});

test("E551-S2: with a base docs/backlog.md over 1 MiB, a row added above the base's maximum id is accepted and the id order is checked, not skipped", () => {
  // WHY: exit 0 alone would also be reached by the skip path; the absent note proves the base copy was read.
  const root = mkFixture({ "docs/backlog.md": largeBacklog(trow("E10", "a")) });
  assert.ok(fs.statSync(path.join(root, "docs", "backlog.md")).size > 1024 * 1024, "fixture base must exceed 1 MiB");
  write(root, "docs/backlog.md", largeBacklog(trow("E10", "a"), trow("E11", "new")));
  const r = run(root);
  assertClean(r);
  assert.doesNotMatch(r.stdout + r.stderr, /id ordering not checked/);
});

// ============================================================================
// Check (2) — evidence citations on closed rows (AC5–AC7): RETIRED by E549.
// Reports are removed when work ships (E547, E548), so backlog rows cite the merged pull request number
// and the script no longer resolves qa_reports/ or review_reports/ paths. The eleven CITE-* tests that
// pinned the resolver are retired; the replacement contract (a dead report citation yields neither a
// violation nor a note) is test/e549-cite-prs-remove-reports.test.mjs S1.
// ============================================================================

const closed = (cite) => `**DONE** (shipped v1.0.0) — evidence \`${cite}\``;

// ============================================================================
// Check (3) — queue <-> backlog (AC8, AC9): RETIRED by E586 (R12).
// The queue file docs/v4.0.0-new-tickets.md is deleted, so check (3) is removed and its six QUEUE-* tests
// with it. The replacement contract: with no queue file the script still runs checks (1) and (4) (E586-S3).
// ============================================================================

test("E586-S3: in a repository with docs/backlog.md and no docs/v4.0.0-new-tickets.md, the check runs checks (1) and (4) and never stops with `cannot run` for the queue file", () => {
  // WHY: release step 7c runs this script; a missing retired queue file must not turn into exit 2 and stop
  // the release. Both halves prove both checks still read their files: the clean run counts ticket and
  // decision rows, and the violation run reports a check (1) and a check (4) finding together.
  const clean = mkFixture({
    "docs/backlog.md": backlog(trow("E1", "a"), trow("E2", "b")),
    "specs/fanout-w.md": manifest(DEC_HEAD + "| 2026-10-14 | 人類 | x | y |\n"),
  });
  // mkFixture writes no queue file since E586, so the fixture holds docs/backlog.md and no queue file.
  let r = run(clean);
  assert.equal(r.status, 0, `expected exit 0; stdout: ${r.stdout} stderr: ${r.stderr}`);
  assert.doesNotMatch(r.stdout + r.stderr, /cannot run/);
  assert.doesNotMatch(r.stdout + r.stderr, /v4\.0\.0-new-tickets/);
  assert.equal(r.stdout.trimEnd(), "check:bookkeeping — OK (2 ticket row(s), 1 decision row(s) checked)");

  const broken = mkFixture({
    "docs/backlog.md": backlog(trow("E1", "a"), trow("E1", "b")),
    "specs/fanout-w.md": manifest(DEC_HEAD + "| 10/14 | 人類 | x | y |\n"),
  });
  r = run(broken);
  assert.equal(r.status, 1, `expected exit 1; stdout: ${r.stdout} stderr: ${r.stderr}`);
  assert.doesNotMatch(r.stderr, /cannot run/);
  assert.match(r.stderr, /docs\/backlog\.md:4 — ticket id E1 appears twice/, "check (1) ran");
  assert.match(r.stderr, /specs\/fanout-w\.md:\d+ — decision row: date cell "10\/14" is not YYYY-MM-DD/, "check (4) ran");
});

// ============================================================================
// Check (4) — fan-out Decisions rows (AC10).
// ============================================================================

const decision = (date, decider, content, source) => `| ${date} | ${decider} | ${content} | ${source} |\n`;
const runDec = (body) => run(mkFixture({ "specs/fanout-w.md": manifest(body) }));

test("DEC-HEADER (AC10): a Decisions table with the wrong header is a violation quoting the required header", () => {
  const body = "| date | who | what | src |\n|---|---|---|---|\n| 2026-10-14 | 人類 | x | y |\n";
  assertViolation(runDec(body), /specs\/fanout-w\.md:5 — Decisions table header must be "日期 \| 裁決者 \| 內容 \| 出處"/);
});

test("DEC-DATE (AC10): a date cell that is not YYYY-MM-DD is a violation", () => {
  assertViolation(runDec(DEC_HEAD + decision("10/14", "人類", "x", "y")), /decision row: date cell "10\/14" is not YYYY-MM-DD/);
});

test("DEC-DECIDER-EMPTY (AC10): an empty decider cell is a violation", () => {
  assertViolation(runDec(DEC_HEAD + decision("2026-10-14", "", "x", "y")), /decision row: decider cell is empty/);
});

test("DEC-DECIDER-EXECUTOR (AC10): a decider other than 人類 / 整合者 (an executor role) is a violation telling the author to name who decided; both legal values pass", () => {
  assertViolation(
    runDec(DEC_HEAD + decision("2026-10-14", "sr-engineer", "x", "y")),
    /decision row: decider cell "sr-engineer" must name who decided \(人類 or 整合者\); who executed belongs in the content cell/,
  );
  assertClean(runDec(DEC_HEAD + decision("2026-10-14", "人類", "x", "y") + decision("2026-10-15", "整合者", "x", "y")));
});

test("DEC-SOURCE-EMPTY (AC10): an empty or `—` source cell, and an empty content cell, are violations", () => {
  const r = runDec(DEC_HEAD + decision("2026-10-14", "人類", "x", "—") + decision("2026-10-15", "人類", "", "y"));
  assertViolation(r, /decision row: source cell is empty/);
  assert.match(r.stderr, /decision row: content cell is empty/);
});

test("DEC-NO-SECTION-OK (AC10): a manifest without a `## Decisions` heading is skipped silently; so is an untracked manifest", () => {
  const root = mkFixture({ "specs/fanout-old.md": "# old wave\n\n## Plan\n\ntext\n" });
  const r = run(root);
  assertClean(r);
  assert.doesNotMatch(r.stderr + r.stdout, /fanout-old/);
  // untracked manifest with a defective Decisions table: not listed by `git ls-files`, so not checked
  write(root, "specs/fanout-untracked.md", manifest(DEC_HEAD + decision("bad", "x", "", "")));
  assertClean(run(root), "(untracked manifests are silently not checked)");
});

test("DEC-NO-TABLE (AC10): a `## Decisions` heading with no table beneath it is a violation", () => {
  assertViolation(runDec("just prose, no table\n"), /specs\/fanout-w\.md:3 — Decisions section has no table/);
});

// ============================================================================
// Root resolution, exit codes, output (AC13–AC15).
// ============================================================================

test("ROOT-FROM-SCRIPT-LOCATION (AC14): the root is the script's own checkout, not cwd — a `.current/<lane>/` dir present and a foreign cwd change nothing", () => {
  const root = mkFixture({
    "docs/backlog.md": backlog(trow("E1", "open")),
    ".current/somelane/handoff.md": "not a table\n| a | b |\n| 1 | 2 | 3 |\n",
  });
  const elsewhere = fs.mkdtempSync(path.join(os.tmpdir(), "check-bookkeeping-cwd-"));
  const r = run(root, [], elsewhere);
  assertClean(r, "(.current/ is never read; cwd is irrelevant)");
  assert.match(r.stdout, /check:bookkeeping — OK \(1 ticket row\(s\)/);
});

test("EXIT-0-CLEAN (AC15, E549 re-pin of EXIT-0-WITH-NOTES, E586 re-pin): a clean run exits 0 with no notes block — the OK line with the two counts of checks (1) and (4), empty stderr, and a predicted-archive citation no longer yields a note", () => {
  // WHY: the only note source was check (2)'s predicted-archive citation; E549 removed check (2), so a
  // closed row citing an archive path the file never reached is now silent, and exit 0 carries just OK.
  // E586 removed check (3), so the OK line counts only ticket rows and decision rows.
  const root = mkFixture({
    "docs/backlog.md": backlog(trow("E5", closed("qa_reports/archive/predicted/review_T-E5-01.md"))),
    "specs/fanout-w.md": manifest(DEC_HEAD + decision("2026-10-14", "人類", "x", "y")),
    "qa_reports/review_T-E5-01.md": "x",
  });
  const r = run(root);
  assertClean(r);
  assert.doesNotMatch(r.stdout, /note\(s\)/, "no notes block remains");
  assert.doesNotMatch(r.stdout, /cites/, "no citation finding");
  assert.equal(r.stdout.trimEnd(), "check:bookkeeping — OK (1 ticket row(s), 1 decision row(s) checked)");
  assert.equal(r.stderr, "");
});

test("EXIT-1 (AC15): violations exit 1 — stderr carries the counted header, two-space `<file>:<line> — ` lines, and a trailing FAILED; stdout has no OK line", () => {
  const root = mkFixture({ "docs/backlog.md": backlog(trow("E1", "a"), trow("E1", "b"), trow("E2", "**DONE** x"), trow("E2", "c")) });
  const r = run(root);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /check:bookkeeping — 2 violation\(s\):/);
  assert.match(r.stderr, /^ {2}docs\/backlog\.md:\d+ — ticket id E[12] appears twice/m);
  assert.match(r.stderr.trimEnd(), /check:bookkeeping — FAILED$/);
  assert.doesNotMatch(r.stdout, /check:bookkeeping — OK/);
});

test("EXIT-2 (AC15, E586 re-pin): an unreadable docs/backlog.md, or no git, exits 2 with one `cannot run` stderr line", () => {
  // WHY: docs/backlog.md (check (1)) is the only required file since E586 removed check (3) and its queue
  // file; git is what check (4) lists the fan-out manifests with.
  const noBacklog = mkFixture({});
  fs.rmSync(path.join(noBacklog, "docs", "backlog.md"));
  let r = run(noBacklog);
  assert.equal(r.status, 2, `stderr: ${r.stderr}`);
  assert.match(r.stderr, /^check:bookkeeping — cannot run: docs\/backlog\.md is unreadable/m);
  assert.equal(r.stderr.trim().split("\n").length, 1, "exactly one stderr line");

  // git unavailable for the manifest listing: run with an empty PATH (node is invoked by absolute path)
  const noGit = mkFixture({});
  r = spawnSync(process.execPath, [path.join(noGit, "scripts", "check-bookkeeping.mjs")], {
    cwd: noGit,
    encoding: "utf-8",
    env: { ...process.env, PATH: "" },
  });
  assert.equal(r.status, 2, `stderr: ${r.stderr}`);
  assert.match(r.stderr, /check:bookkeeping — cannot run: git ls-files failed/);
});

test("WIRING (AC13): package.json's check:bookkeeping script invokes scripts/check-bookkeeping.mjs", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(PROJECT_ROOT, "package.json"), "utf-8"));
  assert.equal(pkg.scripts["check:bookkeeping"], "node scripts/check-bookkeeping.mjs");
});

// ============================================================================
// F4 (optional, reviewer option): predicate parity. check-bookkeeping.mjs reproduces four helpers from
// check-md-tables.mjs so it can be copied into fixture repos; this fails if the copies drift apart.
// Comments and blank lines are stripped before comparing, so only executable text must match.
// ============================================================================

test("PREDICATE-PARITY (F4): splitRow / findCodeSpanRanges / findCitationQuoteRanges / findGenuineDoneMark and their two regex constants are identical in both scripts", () => {
  const other = fs.readFileSync(path.join(PROJECT_ROOT, "scripts", "check-md-tables.mjs"), "utf-8");
  const norm = (s) =>
    s
      .split("\n")
      .map((l) => l.replace(/^\s*\/\/.*$/, "").replace(/\s+\/\/\s.*$/, "").replace(/\s+$/, ""))
      .filter((l) => l.trim() !== "")
      .join("\n");
  const fn = (src, name) => {
    const m = new RegExp(`^function ${name}\\([^]*?\\n\\}\\n`, "m").exec(src);
    assert.ok(m, `function ${name} not found`);
    return norm(m[0]);
  };
  const konst = (src, name) => {
    const m = new RegExp(`^const ${name} = .*;$`, "m").exec(src);
    assert.ok(m, `const ${name} not found`);
    return m[0];
  };
  for (const name of ["splitRow", "findCodeSpanRanges", "findCitationQuoteRanges", "findGenuineDoneMark"]) {
    assert.equal(fn(SCRIPT_SRC, name), fn(other, name), `${name} drifted between check-bookkeeping.mjs and check-md-tables.mjs`);
  }
  for (const name of ["DONE_MARK_OPEN_RE", "MARK_STAMP_RE"]) {
    assert.equal(konst(SCRIPT_SRC, name), konst(other, name), `${name} drifted`);
  }
});
