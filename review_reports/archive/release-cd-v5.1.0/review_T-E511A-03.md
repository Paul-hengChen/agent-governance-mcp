# Review — T-E511A-03 (e511a-conductor-sop-pins)

## Round 1 — APPROVED — by code-reviewer

Scope of this report: `test/e493-launcher-precheck.test.mjs` and the `Verification: test` line of
`docs/tickets/E493.md`. Base: `git diff origin/main...HEAD` (merge-base `501035a5`).

## Summary
- e493 S5: `SOP_LINES`, `lines[13]` and the frozen `LINE14_BEFORE` are gone; the test slices the `## Loop` section, finds the one Start step by `START_STEP_HEAD`, and asserts sop.precheck appears on it exactly once; the whole-SOP once-only and no-ticket-id asserts stay.
- Renamed (old title named "line 14", "the text it held before", "41 lines"); `docs/tickets/E493.md` changes only its S5 `Verification: test` line (:79), which matches the new title.
- Verdict: APPROVED.

## AC Completeness
- AC S1 — implemented — S1 exit 0 on HEAD; the merge-base turns E493 S5 red under the same trial.
- AC S2 — implemented — `## Reverse check` below.
- AC S3 — implemented — named-test check finds and passes the renamed title (judge report `qa_reports/review_T-E511A-01.md`).

## Correctness
No required findings. test/e493-launcher-precheck.test.mjs:220-225 — the section slice stops at the next `## ` or end of file; the Start step must be inside `## Loop`, so moving sop.precheck elsewhere fails (relocation row below). The "right after the text it held before" half is dropped per R3.

## Quality
- **optional** — test/e493-launcher-precheck.test.mjs:220-223 inlines the same section slice that e490 names `h2Section`; see review_T-E511A-02.md. Not blocking.
- Unused binding check: `lines` (:219) is still used by the slice. No dead code.

## Architecture
No architecture spec; test-only change.

## Security
No findings.

## Performance
No findings.

## Verdict
APPROVED — the line-index and frozen before-line pins are gone and the rewritten assertion fails when sop.precheck is removed or moved out of the Start step.

## Reverse check

Fresh scratch copy (`git archive HEAD` under `$TMPDIR`) per row; only the named test run.

| assertion (file:line) | deleted sentence (content/skill-conductor.md) | failing test | first failing assertion |
|---|---|---|---|
| e493 :225 sop.precheck once on the Start step | `Before any window opens, `open` runs the lane launcher's config and host checks and refuses with each reason; pass them on to the human and stop.` | `E493 S5: content/skill-conductor.md's Loop Start step holds sop.precheck once, and the SOP holds it nowhere else` | sop.precheck appears once on the Start step |
| e493 :225 (relocation) | sop.precheck moved from the Start step to the `## Limits` section (still once in the file) | same E493 S5 | sop.precheck appears once on the Start step |
