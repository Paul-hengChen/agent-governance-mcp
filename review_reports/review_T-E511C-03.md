# Review — T-E511C-03 (e511c-integrator-sop-pins-2: e491, e494)

## Round 1 — APPROVED — by code-reviewer

## Summary
- `test/e491-target-branch.test.mjs`: `SOP_LINES` and the S6 line-count assert deleted; frozen `BEFORE_STEP6` / `WAVE_TAIL` / `BEFORE_OVERVIEW6` / `BEFORE_LIFECYCLE6` replaced by rule checks on step 6 (`TARGET_LINE` after `BRANCH_NAMING`, before `**Wave and dependency columns**`, own-wave rule kept) and on Work overview / Lifecycle row 6. Constitution pin `BEFORE_CONST_LINE14` / S5 kept (R1).
- `test/e494-launcher-refusal.test.mjs`: `BEFORE_PREFIX` and `SOP_LINES` deleted; the launcher line (found by `**Render**:` + `**Lane launcher**:` in Stage 3) ends with `those waiting lanes finish. ` + `REFUSAL`.
- Renamed: e491 S1, S6; e494 S1. `docs/tickets/E491.md` :80, :118 and `docs/tickets/E494.md` :43 changed on `Verification:` lines only, byte-equal to the new titles.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — S1 trial-edit command: 16/16 pass on HEAD (base tests: e491 S6 and e494 S1 fail under it).
- S2 — implemented — `## Reverse check` below.
- S3 — implemented — exit 0; 5151 test cases, 0 failures, 3 skipped (pre-existing skips); `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`.

## Correctness
No findings. Pin rows 491-a..e and 494-a..c applied as specified (test/e491-target-branch.test.mjs:56-66, :105-124, :173-185, :210-213; test/e494-launcher-refusal.test.mjs:37-40, :71-93).
- optional — e491 S6 title still says "unchanged"; that word names the retained heading-equality assertion (the heading other tests find Stage 6 by), not a removed one, and the spec's 491-b row rules this title. Not a defect.
- optional — e491 S3 still pins the `STAGE6_HEADING` literal and the `OVERVIEW6_LABEL` prefix; both are headings/labels other tests locate sections by, classified as kept in the spec, and they survive the S1 trial edit.

## Quality
No findings. Comments reworded; no stale "byte-identical"/"line count" claims about the integrator SOP remain (the S5 constitution mention is accurate).

## Architecture
No architecture spec; test-only.

## Security
No findings.

## Performance
No findings.

## Reverse check
Served file `content/skill-integrator.md`, scratch copy of `git archive HEAD`, one deletion per row, test file run alone; control exit 0. Failing test names: e491 S1 = "S1: Stage 1 step 6 holds sop.target-line once, right after the branch-naming sentence and before its wave and dependency sentences"; e491 S3 = "S3: Stage 5b step 2, the lane checks, the lane report, the read-only commands and the Stage 6 intro start from the target, and the Stage 6 names are unchanged"; e494 S1 = "S1: the integrator prompt serves sop.refusal at the end of the Stage 3 launcher paragraph, right after the pr-open watch sentence, in place of the old unconditional sentence".

| assertion | deleted sentence (from the scratch copy) | result |
|---|---|---|
| e491-target-branch.test.mjs: step 6 holds BRANCH_NAMING + TARGET_LINE (content + served) | `` Add a `target: <branch>` line under `base:`, naming the branch the wave merges into (`<ta … `` | exit 1; failing test: S1 |
| e491-target-branch.test.mjs: step 6 holds WAVE_ANCHOR | `` **Wave and dependency columns**: `` | exit 1; failing test: S1 |
| e491-target-branch.test.mjs: step 6 holds WAVE_RULE | `` — a lane never depends on a lane of its own wave `` | exit 1; failing test: S1 |
| e491-target-branch.test.mjs: Work overview row 6 starts with OVERVIEW6_LABEL | `` Bookkeeping, main, teardown `` | exit 1; failing test: S3 |
| e491-target-branch.test.mjs: Work overview row 6 holds 'pull the target branch, prune' | `` pull the target branch, prune; `` | exit 1; failing test: S3 |
| e491-target-branch.test.mjs: Lifecycle row 6 holds 'landed on the target branch by pull request' | `` integration branch landed on the target branch by pull request; `` | exit 1; failing test: S3 |
| e494-launcher-refusal.test.mjs: line endsWith WATCH_TAIL + REFUSAL | `` — your own wave is not done until those waiting lanes finish. `` | exit 1; failing test: S1 |
| e494-launcher-refusal.test.mjs: line includes LAUNCHER_ANCHOR | `` **Lane launcher**: `` | exit 1; failing test: S1 |

## Verdict
APPROVED — every e491/e494 pin in the ticket table is removed or rewritten, the constitution pin stays, each rewritten check fails on deletion of its rule, and S1/S3 pass.

## Expected-Red Diff
Manifest `qa_reports/expected-red_e511c-integrator-sop-pins-2.txt` has zero entries (comment-only). Actual reds in the S3 full-suite run: none. No difference to disposition. (Same section in `qa_reports/review_T-E511C-03.md`.)
