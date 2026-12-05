# Tests — e511b-integrator-sop-pins-1 (T-E511B-01, T-E511B-02)

Test-file placement: dispatch brief line (existing files only, no new test file). Ticket `docs/tickets/E511b.md`; rulings R2, R3, R6, R11, R13, R14 of `docs/discussions/2026-12-05-e511.md`.

## Changes per file
- `test/e410-task-alias-content-tail.test.mjs` (T-E511B-01): deleted the whole `AC2: each edited file keeps its line count` test (all seven files, R6). `ROWS` drops its line-number column and the five re-pin comments; each row is now `[file, old span, new span]`. `AC2: each site carries its new span, the old span is gone, the line has no `Task` alias` (title unchanged, still accurate) now searches the whole file: old span absent from the file, at least one line holds the new span, and every such line has no alias occurrence. AC3 still counts 16 pairs (destructuring updated). AC5's const-05 line index is outside this ticket's table (R1) and stays.
- `test/e443a-integrator-sop.test.mjs`: deleted the :90 line-count compare against the reverted text and its comment; header comment no longer says other tests pin the file's line numbers. No title renamed.
- `test/e466-integrator-sop.test.mjs`: deleted `SOP_LINES` and the :57 line-count assert; header comment updated. S8 title unchanged (carries no line count).
- `test/e472-integrator-merge.test.mjs`: deleted `SOP_LINES` and the :129 assert; header comment updated. Renamed `S1, S2 in-place: content/skill-integrator.md replaces the old step 3 on the same line, keeps 269 lines, and the new line carries no bare ticket id` -> `S1, S2 in-place: content/skill-integrator.md replaces the old step 3 with the new step 3 as one whole line in Stage 6, and the new line carries no bare ticket id` (what it still checks: old line absent, new line present once as a whole line inside `## Stage 6`, old line absent from the composed prompt, no bare ticket id).
- `test/e473-close-before-finish.test.mjs`: deleted `SOP_LINES` and the :84 assert. S1 title unchanged.

## Ticket-file edits
None. The only renamed title (e472) is not named on any `Verification: test` line of `docs/tickets/E472.md` (which names only its S1 and S2 tests); E466 S8 and E473 S1-S4 titles are unchanged.

## Scenario -> Test Map
- S1 (command): the five files run on a mutated copy of the tree. Run on a scratch copy of the working tree (rsync, no commit yet), with S1's node mutation applied to the three served files: 14/14 pass, exit 0. The verbatim `git archive HEAD` form needs the coordinator's commit; sr-engineer / code-reviewer run it.
- S2 (command, judge): reverse check is code-reviewer's; self-checks below.
- S3 (command): full suite + named-test check; run by sr-engineer / code-reviewer.

## Self reverse-checks (scratch copy, one mutation at a time, restored after each)
| mutation of content/skill-integrator.md | failing test |
|---|---|
| new span `is not a subagent,` removed | e410 `AC2: each site carries its new span, ...` |
| old span `dispatch PM (Task) to write` restored | e410 AC1 and AC2 |
| alias `(Task)` added on the `**Subagent-dispatch PM**` line | e410 AC1 and AC2 |
| Stage 6 step 3 line deleted | e472 S1, S2 and `S1, S2 in-place: ...` |
| close-before-finish sentence pair deleted | e473 S1 |
| integrator.relaunch text deleted | e466 S8 |

## Open Interface Details
None — test-only rewrite.

## Red Reasons
None — no new red test; the five files are green on the working tree (14/14).
