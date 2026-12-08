# Review — T-E511C-02 (e511c-integrator-sop-pins-2: e482, e486)

## Round 1 — APPROVED — by code-reviewer

## Summary
- Rewrites the integrator-SOP pins in `test/e482-integrator-test-impact.test.mjs` and `test/e486-insertion-lane.test.mjs`: both 269-line-count asserts deleted; e482 step 1 / step 4 found by their own prefixes (`1. **Full file surface per ticket**`, `4. **On conflict**`) instead of `steps[0]` / `steps[3]`; e486 frozen `BEFORE_FIRST_LINE`, `BEFORE_CONDITIONS`, `BEFORE_STEP7`, `BEFORE_DECISION_ROW`, `BEFORE_CLOSE_REST` replaced by rule-sentence checks on lines found by section heading.
- e486 S1/S2/S3 renamed; `docs/tickets/E486.md` changes only on those three `Verification:` lines, each byte-equal to the new title. e482's title unchanged, `docs/tickets/E482.md` untouched.
- Scope (`git diff origin/main...HEAD`): only test files, `docs/tickets/E486/E491/E492/E494.md` Verification lines, `specs/e511c-*`, `.current/e511c`, `qa_reports`; no served file, no `dist/`, no absolute worktree path.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — S1 trial-edit command on the committed tree: 16/16 pass (all five files); same command on origin/main tests fails 5 (e482 S1, e486 S1, e491 S6, e492 S1, e494 S1), so the command discriminates.
- S2 — implemented — `## Reverse check` below: every rewritten e482/e486 assertion fails its test when its rule sentence is deleted.
- S3 — implemented — full suite with scenario-results reporter + `check-scenario-tests.mjs`: exit 0; 5151 test cases, 0 failures, 3 skipped (pre-existing skips); `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`.

## Correctness
No findings. Every pin row 482-a..d, 486-a..g of the spec's Pin inventory is applied as written (test/e482-integrator-test-impact.test.mjs:50-54, :101-124; test/e486-insertion-lane.test.mjs:40-59, :95-151). No remaining line count, line index, hash or frozen before-text of a served file in either file (grep for `BEFORE_`, `269`, `SOP_LINES`, `split("\n")[` is empty). Loose-assertion check: each new `includes`/`startsWith` anchor is specific to the rule it names (Reverse check proves each one fails on deletion).
- optional — e486 S2's "last cell" assertion (test/e486-insertion-lane.test.mjs:135) is proven only by deletion of the phrase; a mutation that moves the phrase into the first cell was not exercised. The assertion is correct by reading.

## Quality
No findings. Header comments reworded consistently (no line-count / byte-identity claims left); constants named for their rule.

## Architecture
No architecture spec; test-only change, each file keeps its own helpers (R9: no shared helper added).

## Security
No findings. Test-only, no new input boundary.

## Performance
No findings. Same file reads as before.

## Reverse check
Served file: `content/skill-integrator.md`, scratch copy of `git archive HEAD`; one deletion per row, test file run alone; unmodified control run exit 0. Failing test names: e482 S1 = "S1 — Stage 1 finds the tests that compare a changed output whole: …"; e486 S1 = "S1: the integrator prompt serves sop.insertion-lane on the first line of Mid-wave base fix, right after the human-decision sentence"; e486 S2 = "S2: the Mid-wave base fix first line, its five conditions, Stage 6 step 7 and the Decision rights insertion-lane row still hold their rules"; e486 S3 = "S3: Stage 6 step 1 Close the manifest starts with sop.close-manifest after its three-space indent, and the rest of the line still holds the close rules".

| assertion | deleted sentence (from the scratch copy) | result |
|---|---|---|
| e482-integrator-test-impact.test.mjs: step 1 found by prefix, equals STEP1_LINE | `` Also find the tests that read the file's raw text and match part of it (a regex, a substri … `` | exit 1; failing test: S1 |
| e482-integrator-test-impact.test.mjs: step 4 holds 'goes back to PM or to the human' | `` goes back to PM or to the human `` | exit 1; failing test: S1 |
| e482-integrator-test-impact.test.mjs: step 4 holds 'you never edit a ticket yourself' | `` — you never edit a ticket yourself `` | exit 1; failing test: S1 |
| e486-insertion-lane.test.mjs: first line startsWith BASE_FIX_OPENING | `` Getting a shared-base fix into running lanes. `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: first line includes HUMAN_DECISION | `` Opening an insertion lane (or any other vehicle for the fix) is the human's decision. `` | exit 1; failing test: S1, S2 |
| e486-insertion-lane.test.mjs: first line includes ALL_FIVE | `` All five must hold before you merge the target branch into a lane — checked per lane, one … `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: condition 1 anchor git merge-base --is-ancestor | `` : after `git fetch`, `git merge-base --is-ancestor <fix sha> origin/<target>` exits 0 `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: condition 2 anchor fanout.mjs owners | `` : `node <agc install>/scripts/fanout.mjs owners <manifest> --range <lane branch>...origin/ … `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: condition 3 anchor status --porcelain | `` `git -C <worktree> status --porcelain` is empty and `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: condition 4 anchor git merge-tree --write-tree | `` `git merge-tree --write-tree <lane branch> origin/<target>` exits 0 on git 2.38 or newer. … `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: condition 5 anchor merge --no-ff origin/<target> | `` Then `git -C <worktree> merge --no-ff origin/<target>`; `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: Stage 6 step 7 holds STEP7_RULE | `` ; a later `波次` of this approved manifest is not a next wave: re-run the lane launcher for … `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: one Decision rights row names opening an insertion lane, in its last cell | `` opening an insertion lane, or a base-fix `` | exit 1; failing test: S2 |
| e486-insertion-lane.test.mjs: close line holds the status-line literal | `` `**狀態：已結案 <日期>。…**` — `` | exit 1; failing test: S3 |
| e486-insertion-lane.test.mjs: close line holds the validate-closed rule | `` treats a manifest as closed only when the status text starts `已結案` right after `狀態：`, so … `` | exit 1; failing test: S3 |
| e486-insertion-lane.test.mjs: close line holds 'exits 0 before step 2's push' | `` `node <agc install>/scripts/fanout.mjs validate <manifest>` exits 0 before step 2's push. … `` | exit 1; failing test: S3 |

## Verdict
APPROVED — every pin in the ticket table for e482/e486 is removed or rewritten to a rule check, each rewritten check fails when its rule is deleted, and S1/S3 pass.

## Expected-Red Diff
Manifest `qa_reports/expected-red_e511c-integrator-sop-pins-2.txt` has zero entries (comment-only). Actual reds in the S3 full-suite run: none. No difference to disposition. (Same section in `qa_reports/review_T-E511C-02.md`.)
