// Coded by @qa-engineer
// Scenario tests for docs/tickets/E557.md S1-S10 (spec specs/e557-short-review-report.md, Copy cr.schema,
// cr.rounds, int.summary, int.finish, lp.summary, tf.summary). S11, S12 and S13 are command scenarios: the judge
// runs them.
// WHY: the review report should record findings, not prose — one line per section, the same eight sections as the
// judge's checklist, and no copy of the suite figures the judge report already carries; and the batch summary must
// run per lane, before `agc feature finish` removes a lane's reports, or its qa and visual parts are always empty.
// The served SOPs (content/**) are read through the real prompt builders. The two documents are held here as
// frozen literals (tests never read documents; S13's command checks the documents themselves). The review-report
// gate and scripts/batch-summary.mjs are driven as black boxes over temp directories.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CR_PATH = path.join(ROOT, "content", "skill-code-reviewer.md");
const INT_PATH = path.join(ROOT, "content", "skill-integrator.md");
const SCRIPT = path.join(ROOT, "scripts", "batch-summary.mjs");

const { buildCodeReviewerPrompt } = await import(path.join(ROOT, "dist", "prompts", "code-reviewer.js"));
const { buildIntegratorPrompt } = await import(path.join(ROOT, "dist", "prompts", "integrator.js"));
const { writeHandoffState } = await import(path.join(ROOT, "dist", "tools", "handoff.js"));
const { markStateRead, resetSession } = await import(path.join(ROOT, "dist", "guards", "session.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
const { TOOL_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { forceSeedStamp } = await import("./e148-seed-stamp.mjs");

const cleanup = [];
after(() => { for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true }); });
const tmp = (prefix) => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), `e557-${prefix}-`));
  cleanup.push(d);
  return d;
};
const put = (dir, rel, body) => {
  fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
  fs.writeFileSync(path.join(dir, rel), body);
};
const count = (hay, needle) => hay.split(needle).length - 1;
const norm = (s) => s.replace(/\s+/g, " ").trim();
const bytes = (s) => Buffer.byteLength(s, "utf8");
const BARE_TICKET_ID = /\bE\d{2,4}[a-z]?\b/;

// ------------------------------------------------------------------ frozen literals (spec Copy / Strings, verbatim)

// cr.schema: the whole `## Review Report Schema` section up to (not including) `## SOP`, ending with the example's
// closing fence and one blank line.
const CR_SCHEMA =
  "## Review Report Schema (`review_reports/review_<task-id>.md`)\n" +
  "Every review report MUST contain these eight H2 sections in order:\n" +
  "- **Summary** — one line: what changed and its scope.\n" +
  "- **AC Completeness** — WHEN `specs/<feature>.md` exists → one line per AC in it: `AC<n> — implemented | partial | missing — <evidence, e.g. file:line>`; every `partial`/`missing` is a `required` finding. ELSE → log the single line `AC Completeness: SKIP — no specs/<feature>.md (backlog-row-as-spec mini-chain)` and continue; never STOP, block or request changes on the absence.\n" +
  "- **Correctness** — logic errors, off-by-one, race conditions, missing edge cases.\n" +
  "- **Quality** — naming, dead code, duplication, convention drift vs the surrounding codebase.\n" +
  "- **Architecture** — layering, separation of concerns, fit with `specs/<feature>-architecture.md`. Reject if the implementation contradicts the architecture spec without justification.\n" +
  // E603 re-baseline: the parenthesis naming the sr-engineer security checklist (moved to the repository's role guide) is deleted.
  "- **Security** — injection vectors, hardcoded secrets, unvalidated boundaries.\n" +
  // E606 re-baseline (docs/tickets/E606.md change 4, R7): the Performance line ends "regressions only.".
  "- **Performance** — O(n²) loops in hot paths, unbatched I/O (loops that should be batch queries / pipelined fetches), obvious memory leaks (event listeners not removed, caches with no eviction), and any algorithmic regression vs the prior implementation. PASS criterion: no performance regression vs base; new code carries no obvious complexity-class issues. This is review for *obvious* regressions only.\n" +
  "- **Verdict** — `APPROVED` or `CHANGES_REQUESTED`, with one sentence.\n" +
  "\n" +
  "Correctness, Quality, Architecture, Security and Performance each hold one line `ok`, or one line per finding: `<tier> — <where> — <finding>`, where `<where>` is a `file:line`, a path, or `—` for a finding with no location (a missing test, a scope gap). The report does not repeat the test command or the passed and failed counts: `qa_suite_result` carries them.\n" +
  "\n" +
  "Finding tiers: tag every finding `required` (blocks `APPROVED`), `recommended`, or `optional` (neither blocks `APPROVED`). A defect this diff introduced is `required`; `recommended` and `optional` findings are report-only, never proposed as tickets.\n" +
  "\n" +
  "### Example — minimal complete passing report\n" +
  "\n" +
  "```markdown\n" +
  "# Review — T42\n" +
  "\n" +
  "## Summary\n" +
  "Adds a `--version` flag to the CLI entry point (2 files, 14 lines); scope is AC1 only.\n" +
  "\n" +
  "## AC Completeness\n" +
  "AC1 — implemented — src/cli.ts:18\n" +
  "\n" +
  "## Correctness\n" +
  "ok\n" +
  "\n" +
  "## Quality\n" +
  "optional — src/cli.ts:20 — the flag name could reuse the existing `FLAGS` constant.\n" +
  "\n" +
  "## Architecture\n" +
  "ok\n" +
  "\n" +
  "## Security\n" +
  "ok\n" +
  "\n" +
  "## Performance\n" +
  "ok\n" +
  "\n" +
  "## Verdict\n" +
  "APPROVED — AC1 is implemented and no finding blocks it.\n" +
  "```\n" +
  "\n";
// cr.rounds: the `## Artifact` paragraph's rounds rule. E606 re-pin (docs/tickets/E606.md change 9, finding R3): the
// rule moves to the Review report line (only the review report is appended by the judge; the server appends the
// judge report).
const CR_ROUNDS_LINE =
  "- Review report `review_reports/review_<task-id>.md` — the schema below; append-only: later rounds append a `## Round N — <verdict> — by code-reviewer` section to the same file, never overwrite, and need not restate earlier open findings.";
const CR_ROUNDS_OLD_TAIL = "section, never overwrite.";
// The example report before this ticket (content/skill-code-reviewer.md at e2f37666, the fenced block's content).
const OLD_EXAMPLE =
  "# Review — T42\n" +
  "\n" +
  "## Summary\n" +
  "- Adds a `--version` flag to the CLI entry point (2 files, 14 lines).\n" +
  "- Scope matches specs/cli-version-flag.md AC1 exactly — no extras.\n" +
  "- Verdict: APPROVED.\n" +
  "\n" +
  "## AC Completeness\n" +
  "AC1 — implemented — src/cli.ts:18\n" +
  "\n" +
  "## Correctness\n" +
  "No findings. `--version` is parsed before subcommand dispatch (src/cli.ts:18); exit code 0 verified.\n" +
  "\n" +
  "## Quality\n" +
  "No findings. Naming and structure match the surrounding code.\n" +
  "\n" +
  "## Architecture\n" +
  "No architecture spec exists for this feature; layering unchanged.\n" +
  "\n" +
  "## Security\n" +
  "No findings. No new input crosses a trust boundary; no secrets introduced.\n" +
  "\n" +
  "## Performance\n" +
  "No findings. One synchronous package.json read at startup; no hot-path change.\n" +
  "\n" +
  "## Verdict\n" +
  "APPROVED — implementation matches AC1 with zero findings in any category.";
// Size of content/skill-code-reviewer.md before this ticket (post-E556) and after cr.schema + cr.rounds applied
// byte for byte: 14679 - 100 (schema section 2836 -> 2736) + 61 (cr.rounds) = 14640.
// E606 re-baseline (docs/tickets/E606.md Test impact): SIZE_AFTER is the byte size of test/fixtures/e606/expected-core.md
// (E606 S1 pins the file to it); S6 checks the file is at or under that re-baselined cap.
const SIZE_BEFORE = 14679; // the E557 before-size, kept for the record; no longer asserted (E606)
const SIZE_AFTER = 16466;

const INT_SUMMARY =
  "   - **Batch summary**: for a batch, the final report carries the output of `node <agc install>/scripts/batch-summary.mjs <the batch's ticket files>`, the only run that shows a ticket never dispatched, then each lane's output of `node <agc install>/scripts/batch-summary.mjs --reports <lane worktree>/qa_reports <the ticket files the manifest's Lanes table gives that lane>`, run before that lane's `agc feature finish` (step 1) for a merged lane and at the final report for a stopped lane, which is not merged and keeps its worktree. In both runs read a stopped lane's ticket files from its kept worktree and every other ticket file from the integration branch. After a takeover, run the per-lane summary only for lanes whose worktree is still present; mark each other lane's output missing, which is not a failure. This is where the human steps in for the batch, besides the rulings recorded mid-batch to resume a stopped ticket (5a); the script reads ticket files and reports and writes nothing.";
const INT_FINISH =
  "   - **Per-lane batch summary**: for a batch, run a merged lane's per-lane batch summary (step 7, *Batch summary*) before its finish.";
const INT_SUMMARY_OLD =
  "   - **Batch summary**: for a batch, the final report carries the output of `node <agc install>/scripts/batch-summary.mjs <the batch's ticket files>` — where the human steps in for the batch, besides the rulings recorded mid-batch to resume a stopped ticket (5a); it reads ticket files and reports and writes nothing.";

// lp.summary: the new tail of docs/lane-protocol.md §3's `- **整合者那一側**` bullet (frozen copy).
const LP_SUMMARY =
  "整合者跑 agc 的批次摘要（`node <agc 安裝位置>/scripts/batch-summary.mjs`）兩種：整批一次，在最後報告裡跑、讀這個批次的票檔；每條 lane 一次，`--reports` 指向那條 lane worktree 的 `qa_reports/`、讀清單 Lanes 表給那條 lane 的票檔，merge 的 lane 在它的 `agc feature finish` 之前跑，停下的 lane 在最後報告時跑。兩種都讀停下的 lane 保留的 worktree 裡的票檔，其餘票檔讀整合 branch 上的。最後報告先放整批的輸出，再放每條 lane 的輸出；除了 *裁決後重開* 的裁決，這是人類對這個批次的介入點。";
// The e552 LP_SIDE literal: the sentence the lane-protocol bullet must still end with.
const LP_SIDE = "除了 *裁決後重開* 的裁決，這是人類對這個批次的介入點。";
// tf.summary: the new last paragraph of docs/ticket-format.md `## Batch summary` (frozen copy).
const TF_SUMMARY =
  "In a fan-out batch the integrator runs the summary once over the whole batch, in the final report, and once per\n" +
  "lane, with `--reports` naming that lane worktree's `qa_reports/` and with the lane's ticket files: before a merged\n" +
  "lane's finish, and at the final report for a stopped lane, which keeps its worktree. A stopped lane's ticket files\n" +
  "are read from its worktree, every other one from the integration branch. The final report carries the whole-batch\n" +
  "output first, then each lane's.";

const EIGHT = ["Summary", "AC Completeness", "Correctness", "Quality", "Architecture", "Security", "Performance", "Verdict"];
const FIVE = ["Correctness", "Quality", "Architecture", "Security", "Performance"];
const SKIP_LINE = "AC Completeness: SKIP — no specs/<feature>.md (backlog-row-as-spec mini-chain)";
// The AC Completeness bullet before this ticket (sha256 of the exact line): S2 keeps it byte for byte.
const AC_BULLET_SHA256 = "d6bed4df27ddfa51d64ef5278c12c328ec8b9c9782da14eef74c8ca3649ee961";

// ------------------------------------------------------------------ helpers

const emptyWs = () => tmp("ws");
const servedCodeReviewer = () => buildCodeReviewerPrompt(emptyWs()).messages[0].content.text;
// The builder fills `<agc install>` with the install root; map it back so the frozen text can be compared.
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
const servedIntegrator = () =>
  INSTALL_ROOTS.reduce((t, r) => t.split(r).join("<agc install>"), buildIntegratorPrompt(emptyWs()).messages[0].content.text);

function schemaSection(text) {
  const a = text.indexOf("## Review Report Schema");
  assert.ok(a >= 0, "## Review Report Schema heading present");
  const b = text.indexOf("\n## SOP\n", a);
  assert.ok(b >= 0, "## SOP heading after the schema");
  return text.slice(a, b + 1);
}
const rulesPart = (section) => section.slice(0, section.indexOf("### Example"));
function exampleOf(section) {
  const m = section.match(/```markdown\n([\s\S]*?)\n```/);
  assert.ok(m, "a ```markdown example block in the schema section");
  return m[1];
}
const bulletNames = (s) => [...s.matchAll(/^- \*\*(.+?)\*\* — /gm)].map((m) => m[1]);
const bullet = (s, name) => (s.match(new RegExp(`^- \\*\\*${name}\\*\\* — .*$`, "m")) || [null])[0];
// Map of H2 heading -> non-blank body lines of a markdown report.
function sections(report) {
  const out = new Map();
  let cur = null;
  for (const line of report.split("\n")) {
    const h = /^## (.+)$/.exec(line);
    if (h) { cur = h[1]; out.set(cur, []); continue; }
    if (cur !== null && line.trim() !== "") out.get(cur).push(line);
  }
  return out;
}

// ------------------------------------------------------------------ S1

test("S1: the composed code-reviewer prompt's schema lists the eight sections in order, Summary one line, the five review sections one line ok or one `<tier> — <where> — <finding>` line per finding, Verdict one value with one sentence", () => {
  const served = servedCodeReviewer();
  const section = schemaSection(served);
  assert.equal(section, CR_SCHEMA, "the served Review Report Schema section is cr.schema byte for byte");
  const rules = rulesPart(section);
  assert.match(rules, /these eight H2 sections in order/, "still eight sections, in order");
  assert.deepEqual(bulletNames(rules), EIGHT, "the eight section bullets in today's order");
  assert.ok(bullet(rules, "Summary").includes("one line"), "Summary is one line");
  assert.ok(!rules.includes("3-5 bullets"), "the bulleted Summary is gone");
  const fiveRule = rules.split("\n").find((l) => l.startsWith("Correctness, Quality, Architecture, Security and Performance each hold"));
  assert.ok(fiveRule, "one rule line names the five review sections");
  assert.ok(fiveRule.includes("one line `ok`, or one line per finding: `<tier> — <where> — <finding>`"), "ok or one line per finding");
  assert.ok(fiveRule.includes("`<where>` is a `file:line`, a path, or `—` for a finding with no location"), "<where> may be —");
  for (const n of FIVE) assert.ok(bullet(rules, n), `${n} bullet kept (what it asks to look for)`);
  const verdict = bullet(rules, "Verdict");
  assert.ok(verdict.includes("`APPROVED` or `CHANGES_REQUESTED`, with one sentence"), "Verdict is one of two values with one sentence");
  assert.ok(rules.includes("Finding tiers: tag every finding `required` (blocks `APPROVED`), `recommended`, or `optional`"), "tiers as today");
  assert.ok(!BARE_TICKET_ID.test(CR_SCHEMA), "no bare ticket id in served text");
});

// ------------------------------------------------------------------ S2

test("S2: the AC Completeness rule keeps one line per AC with implemented, partial or missing and evidence, and the one SKIP line without a spec", () => {
  const rules = rulesPart(schemaSection(servedCodeReviewer()));
  const ac = bullet(rules, "AC Completeness");
  assert.ok(ac, "AC Completeness bullet present");
  assert.ok(ac.includes("one line per AC in it: `AC<n> — implemented | partial | missing — <evidence, e.g. file:line>`"), "one line per AC, three states, evidence");
  assert.ok(ac.includes(SKIP_LINE), "the single SKIP line when there is no spec");
  assert.ok(ac.includes("never STOP, block or request changes on the absence"), "absence never blocks");
  assert.equal(crypto.createHash("sha256").update(ac, "utf8").digest("hex"), AC_BULLET_SHA256, "the AC Completeness bullet is byte-identical to before");
});

// ------------------------------------------------------------------ S3

test("S3: neither the schema nor the example asks for or shows the test command or the passed and failed counts; the schema says qa_suite_result carries them", () => {
  const section = schemaSection(servedCodeReviewer());
  const rules = rulesPart(section);
  const example = exampleOf(section);
  assert.ok(rules.includes("The report does not repeat the test command or the passed and failed counts: `qa_suite_result` carries them."),
    "the schema says the report does not repeat them and qa_suite_result carries them");
  for (const name of EIGHT) {
    const b = bullet(rules, name);
    assert.doesNotMatch(b, /\b(passed|failed|command|exit code|npm test)\b/i, `${name} bullet asks for no suite figure`);
  }
  assert.doesNotMatch(example, /\b(passed|failed|npm test|node --test|exit code|\d+\s*\/\s*\d+|tests? (?:ran|run))\b/i,
    "the example shows no test command and no counts");
});

// ------------------------------------------------------------------ S4

test("S4: the example report has the eight headings in order, every section but AC Completeness is one line, and it is shorter in bytes than the one it replaces", () => {
  const example = exampleOf(schemaSection(servedCodeReviewer()));
  const secs = sections(example);
  assert.deepEqual([...secs.keys()], EIGHT, "eight H2 headings in schema order");
  for (const name of EIGHT.filter((n) => n !== "AC Completeness")) {
    assert.equal(secs.get(name).length, 1, `${name} is one line`);
  }
  for (const name of FIVE) {
    const line = secs.get(name)[0];
    assert.ok(line === "ok" || /^(required|recommended|optional) — \S.* — \S/.test(line), `${name}: \`ok\` or \`<tier> — <where> — <finding>\`; got: ${line}`);
  }
  assert.match(secs.get("Verdict")[0], /^(APPROVED|CHANGES_REQUESTED) — [^.]+\.$/, "Verdict: one value, one sentence");
  assert.ok(secs.get("AC Completeness").every((l) => /^AC\d+ — (implemented|partial|missing) — \S/.test(l)), "AC lines in the kept form");
  assert.ok(bytes(example) < bytes(OLD_EXAMPLE), `example ${bytes(example)} bytes < the replaced ${bytes(OLD_EXAMPLE)} bytes`);
});

// ------------------------------------------------------------------ S5

test("S5: the rounds rule says a later round appends its own section to the same file and need not restate earlier open findings", () => {
  const served = servedCodeReviewer();
  assert.equal(count(served, CR_ROUNDS_LINE), 1, "the Artifact rounds line (cr.rounds) is served once, verbatim");
  const artifact = served.slice(served.indexOf("## Artifact"), served.indexOf("## Review Report Schema"));
  assert.ok(artifact.includes(CR_ROUNDS_LINE), "it sits in the ## Artifact paragraph");
  assert.ok(!served.includes(CR_ROUNDS_OLD_TAIL), "the old ending is gone");
  assert.equal(count(fs.readFileSync(CR_PATH, "utf8"), CR_ROUNDS_LINE), 1, "the line is one line of the SOP file");
});

// ------------------------------------------------------------------ S6

test("S6: content/skill-code-reviewer.md is smaller than before this ticket, at or under its lowered byte cap", () => {
  const size = fs.statSync(CR_PATH).size;
  // E606: "smaller than before" becomes "at or under the re-baselined cap" (the title is quoted by docs/tickets/E557.md).
  assert.ok(size <= SIZE_AFTER, `size ${size} <= the re-baselined cap ${SIZE_AFTER}`);
});

// ------------------------------------------------------------------ S7

const UPDATE = TOOL_REGISTRY.find((e) => e.name === "tw_update_state");
const CLEAN = { passed: 12, total: 12, failed: 0, exit_code: 0, command: "npm test" };
// A review report written in the new form (the cr.schema example, for task T-1).
const NEW_FORM_REPORT = "# Review — T-1\n\n" + exampleOf(CR_SCHEMA).split("\n").slice(2).join("\n") + "\n";

async function judgeWs(feature, withReport) {
  const ws = tmp("s7");
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  await writeHandoffState({
    workspacePath: ws, activeFeature: feature, status: "In_Progress", completedTasks: [],
    pendingNotes: ["seed"], lastAgent: "code-reviewer", cutApproved: true, evidenceSchema: 4,
  });
  forceSeedStamp(ws);
  if (withReport) put(ws, "review_reports/review_T-1.md", NEW_FORM_REPORT);
  return ws;
}
async function pass(ws, feature) {
  setActiveStorage(new FileHandoffStorage());
  resetSession(ws);
  markStateRead(ws);
  const r = await UPDATE.run({
    workspace_path: ws, active_feature: feature, status: "PASS", agent_id: "code-reviewer", review_verdict: "APPROVED",
    completed_tasks: ["T-1"], review_task_ids: ["T-1"], qa_review: "Looks good.", qa_suite_result: CLEAN,
    pending_notes: ["e557"],
  });
  return { isError: Boolean(r.isError), text: r?.content?.[0]?.text ?? "" };
}

test("S7: a review report in the new form clears the review-evidence gate on a clean PASS; with no review report the PASS is refused MISSING_REVIEW_EVIDENCE", async () => {
  // Why: the gate checks only that the review report exists, never its sections, so the shorter form changes no gate.
  assert.deepEqual([...sections(NEW_FORM_REPORT).keys()], EIGHT, "fixture sanity: the report has the eight sections");
  const F = "e557-s7";
  const ok = await pass(await judgeWs(F, true), F);
  assert.equal(ok.isError, false, `new-form report: PASS accepted; got: ${ok.text}`);
  const missing = await pass(await judgeWs(F, false), F);
  assert.equal(missing.isError, true, "no review report: PASS refused");
  assert.ok(missing.text.startsWith("⛔ MISSING_REVIEW_EVIDENCE: "), `refused MISSING_REVIEW_EVIDENCE; got: ${missing.text}`);
});

// ------------------------------------------------------------------ S8

test("S8: the composed integrator prompt runs the batch summary for the whole batch and per lane — kept whole-batch run, ticket-file copies, per-lane --reports run before finish or at the final report, output order, takeover", () => {
  const raw = fs.readFileSync(INT_PATH, "utf8");
  const ls = raw.split("\n");
  assert.equal(ls.filter((l) => l === INT_SUMMARY).length, 1, "int.summary is one line of the SOP file");
  assert.equal(ls.filter((l) => l === INT_FINISH).length, 1, "int.finish is one line of the SOP file");
  assert.ok(!raw.includes(INT_SUMMARY_OLD), "the old batch-summary sub-bullet is replaced");
  // Placement: int.summary is a sub-bullet of Stage 6 step 7; int.finish is the last sub-bullet of Stage 6 step 1.
  const s6 = ls.indexOf("## Stage 6 — `main` and teardown");
  assert.ok(s6 >= 0, "Stage 6 heading present");
  const step = (n) => ls.findIndex((l, i) => i > s6 && l.startsWith(`${n}. `));
  const at7 = step(7);
  const sumAt = ls.indexOf(INT_SUMMARY);
  assert.ok(at7 > s6 && sumAt > at7 && ls.slice(at7 + 1, sumAt).every((l) => l.startsWith("   - ")), "int.summary is a sub-bullet of step 7");
  const finAt = ls.indexOf(INT_FINISH);
  const at1 = step(1), at2 = step(2);
  assert.ok(at1 > s6 && finAt > at1 && finAt < at2, "int.finish is under step 1");
  assert.ok(ls.slice(finAt + 1, at2).every((l) => l.trim() === ""), "int.finish is step 1's last sub-bullet");
  // Served verbatim.
  const served = servedIntegrator();
  assert.equal(count(served, INT_SUMMARY), 1, "int.summary served verbatim");
  assert.equal(count(served, INT_FINISH), 1, "int.finish served verbatim");
  for (const [id, s] of [["int.summary", INT_SUMMARY], ["int.finish", INT_FINISH]]) {
    assert.ok(!BARE_TICKET_ID.test(s), `${id}: no bare ticket id`);
    assert.ok(!/(?<!<agc install>\/)scripts\//.test(s), `${id}: scripts named only through <agc install>/`);
  }
  // S8's statements, one each.
  for (const w of [
    "the final report carries the output of `node <agc install>/scripts/batch-summary.mjs <the batch's ticket files>`, the only run that shows a ticket never dispatched", // whole-batch run kept
    "then each lane's output of", // whole-batch first, each lane's after
    "`node <agc install>/scripts/batch-summary.mjs --reports <lane worktree>/qa_reports <the ticket files the manifest's Lanes table gives that lane>`", // per-lane --reports run
    "run before that lane's `agc feature finish` (step 1) for a merged lane", // merged lane: before finish
    "at the final report for a stopped lane, which is not merged and keeps its worktree", // stopped lane: at the final report
    "In both runs read a stopped lane's ticket files from its kept worktree and every other ticket file from the integration branch", // ticket-file copies
    "After a takeover, run the per-lane summary only for lanes whose worktree is still present; mark each other lane's output missing, which is not a failure", // takeover
    "besides the rulings recorded mid-batch to resume a stopped ticket (5a)", // e552 statement kept
    "the script reads ticket files and reports and writes nothing",
  ]) {
    assert.ok(INT_SUMMARY.includes(w), `int.summary states: ${w}`);
  }
  assert.ok(INT_FINISH.includes("run a merged lane's per-lane batch summary (step 7, *Batch summary*) before its finish"), "step 1 points to the per-lane run before finish");
});

// ------------------------------------------------------------------ S9

function ticketFile(id) {
  return [
    "---", `id: ${id}`, "title: CSV export", "priority: P2", "depends on: []", "allowed paths: [src/export/csv.ts]",
    "needs device or person: no", "status: done", "---", "", "## Scenarios", "",
    "### S1 — Works", "", "- Given a report", "- When it is exported", "- Then the file is written",
    "- Verification: automated test", "",
  ].join("\n");
}

test("S9: the batch summary run with --reports naming a lane's qa_reports/ carries its open interface details under the ticket; a missing directory yields none and still exits 0", () => {
  // The integrator runs from the primary checkout; the lane is another directory (its worktree).
  const primary = tmp("s9-primary");
  const lane = tmp("s9-lane");
  put(lane, "docs/tickets/E9557.md", ticketFile("E9557"));
  put(lane, "qa_reports/tests_e9557-csv-export.md", [
    "# tests", "", "## Open Interface Details", "", "- exit code 2 on an unknown option — follows check-tickets", "",
    "## Red Reasons", "", "- not part of the summary", "",
  ].join("\n"));
  const ticketPath = path.join(lane, "docs", "tickets", "E9557.md");
  const run = (reports) => spawnSync(process.execPath, [SCRIPT, "--reports", reports, ticketPath], { cwd: primary, encoding: "utf-8" });

  const r1 = run(path.join(lane, "qa_reports"));
  assert.equal(r1.status, 0, `exit 0; stderr: ${r1.stderr}`);
  const out1 = r1.stdout;
  assert.match(out1, /^qa interface decisions \(1\):$/m, `one qa interface decision; got:\n${out1}`);
  const detail = out1.split("\n").find((l) => l.includes("exit code 2 on an unknown option — follows check-tickets"));
  assert.ok(detail && /^ {2}E9557 \S*tests_e9557-csv-export\.md: /.test(detail), `the detail is listed under the ticket; got: ${detail}`);
  assert.ok(!out1.includes("not part of the summary"), "only the Open Interface Details section is read");

  const r2 = run(path.join(lane, "no-such-dir", "qa_reports"));
  assert.equal(r2.status, 0, `a missing reports directory still exits 0; stderr: ${r2.stderr}`);
  assert.match(r2.stdout, /^qa interface decisions \(0\):$/m, `no qa interface decisions; got:\n${r2.stdout}`);
  assert.match(r2.stdout, /^done \(1\):\n {2}E9557 — CSV export$/m, "the ticket itself is still listed");
});

// ------------------------------------------------------------------ S10

test("S10: the lane-protocol and ticket-format text (frozen copies) say the integrator runs the batch summary once over the whole batch and once per lane, the per-lane run before a merged lane's finish", () => {
  for (const w of [
    "整批一次，在最後報告裡跑", // once over the whole batch
    "每條 lane 一次，`--reports` 指向那條 lane worktree 的 `qa_reports/`", // once per lane, --reports
    "merge 的 lane 在它的 `agc feature finish` 之前跑", // before a merged lane's finish
    "停下的 lane 在最後報告時跑",
    "兩種都讀停下的 lane 保留的 worktree 裡的票檔，其餘票檔讀整合 branch 上的",
    "最後報告先放整批的輸出，再放每條 lane 的輸出",
  ]) {
    assert.ok(LP_SUMMARY.includes(w), `lp.summary states: ${w}`);
  }
  assert.ok(LP_SUMMARY.endsWith(LP_SIDE), "the bullet still ends with the e552 *裁決後重開* sentence");
  assert.ok(!LP_SUMMARY.includes("唯一的介入點"), "no 'only touchpoint' wording");
  const tf = norm(TF_SUMMARY);
  for (const w of [
    "the integrator runs the summary once over the whole batch, in the final report",
    "and once per lane, with `--reports` naming that lane worktree's `qa_reports/`",
    "before a merged lane's finish",
    "at the final report for a stopped lane, which keeps its worktree",
    "A stopped lane's ticket files are read from its worktree, every other one from the integration branch",
    "The final report carries the whole-batch output first, then each lane's.",
  ]) {
    assert.ok(tf.includes(w), `tf.summary states: ${w}`);
  }
});
