# Review — T-E511D-01

## Round 1 — APPROVED — by code-reviewer

Base `501035a5`, reviewed tree HEAD `290df16a` (qa commit `36ae0198`). Files: `test/e495-same-wave-deps.test.mjs`,
`test/e496-checks-wait.test.mjs`, `docs/tickets/E495.md`, `docs/tickets/E496.md`.

## Summary
- e495 S5: drops `SOP_LINES = 269` and the frozen `BEFORE_STEP6` whole-line equality; step 6 (found by `stage1Step6`
  in `## Stage 1`) must hold `sop.deps` once, no old phrase, and three rule anchors (`STEP6_ANCHORS`). Renamed.
- e496 S1: drops `SOP_LINES = 269`, `BEFORE_STEP3`, its fixture sanity, `expected` and both whole-line equalities;
  step 3 keeps `WAIT_CLAUSE + WAIT_LIMIT` and must hold the two clean-status retry anchors; composed prompt holds
  `WAIT_CLAUSE + WAIT_LIMIT` once. Renamed.
- E495.md / E496.md: only the `Verification: test` line changed, each equal to the new title byte for byte.
- Verdict: APPROVED.

## AC Completeness
AC (ticket S1) — implemented — S1 command exit 0 on `git archive HEAD` with the trial edit, 27/27 (base `501035a5` under the same edit: 7 fail, incl. e495 S5 and e496 S1)
AC (ticket S2) — implemented — `## Reverse check` below, 8 rows, every row red
AC (ticket S3) — implemented — full suite + `check-scenario-tests` exit 0 (see T-E511D-03 report)
Pin inventory 495-a..d, 496-a..e — implemented — test/e495-same-wave-deps.test.mjs:50-59,197-214; test/e496-checks-wait.test.mjs:36-40,63-80

## Correctness
No findings.
- 495-a/b/c/d done as specified; file-wide `count(sop, SOP_DEPS/OLD_DEPS/CODE)` checks kept (test/e495-same-wave-deps.test.mjs:211-213).
- 496-a..e done; file-wide counts (:73-74) kept; composed check now `WAIT_CLAUSE + WAIT_LIMIT` once (:79).
- Named tests (4a): `docs/tickets/E495.md:75` and `docs/tickets/E496.md:48` match the renamed titles exactly; `git diff 501035a5..HEAD -- docs/tickets/` shows one line per file, nothing else changed (R11/R14).
- The scenario prose of E495 S5 / E496 S1 ("the file still has 269 lines", "byte-identical") still describes the old pin. Left as-is deliberately: the ticket and R11 allow only the `Verification:` line to change. Not a finding.

## Quality
No findings. Comments reworded to drop line-count / byte-identity wording; the remaining "Re-pinned by E492" comment in e496 (:64) describes the step-3 prefix lookup, still accurate.

## Architecture
No architecture spec; test-only change. No new helper file (R9); each file keeps its own helpers.

## Security
No findings. Test-only; no new input boundary.

## Performance
No findings. Fewer assertions than base; no new I/O.

## Reverse check
Each row: assertion, the rule sentence deleted (or swapped) in a scratch copy of the served file made with
`git archive HEAD` in `$TMPDIR`, and the test that then failed (run with `--test-name-pattern`). Harness:
`/private/tmp/claude-501/s/496411798063/scratchpad/rev/run.mjs` (outside the worktree).

| assertion | sentence deleted from `content/skill-integrator.md` | failing test |
|---|---|---|
| e495 `count(step6, SOP_DEPS) === 1` (content) + served | `each in an earlier wave — a lane never depends on a lane of its own wave` | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase |
| e495 `count(step6, OLD_DEPS) === 0` | sop.deps swapped back to `each in the same or an earlier wave` | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase |
| e495 STEP6_ANCHORS[0] | `**Write the manifest**` | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase |
| e495 STEP6_ANCHORS[1] | `**Wave and dependency columns**` | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase |
| e495 STEP6_ANCHORS[2] | ``Notes go in `範圍切線`, never in `相依` `` | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase |
| e496 RETRY_ANCHORS[0] | `When GitHub refuses that command with *Pull request is in clean status*` | S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause and still holds the clean-status retry rule |
| e496 RETRY_ANCHORS[1] | ``then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human`` | S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause and still holds the clean-status retry rule |
| e496 `line.includes(WAIT_CLAUSE + WAIT_LIMIT)` and composed `count(..., WAIT_CLAUSE + WAIT_LIMIT) === 1` | sop.wait-limit ` (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command)` | S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause and still holds the clean-status retry rule |

## Verdict
APPROVED — every inventory pin for e495/e496 is removed or rewritten to a rule check, each rewritten check goes red when its rule sentence is deleted, and the two done-ticket lines equal the new titles with nothing else changed.
