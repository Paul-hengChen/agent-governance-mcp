# Tests — e714-served-rules

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S1 | `test/e714-served-rules.test.mjs` | S1: a PASS names the evidence the server asks for, and says that a report written by hand does not count |
| S2 | `test/e714-served-rules.test.mjs` | S2: the constitution's example of a task id in a report's file name is the name the server reads, and both review SOPs point to it |
| S3 | `test/e714-served-rules.test.mjs` | S3: the suite-run rule asks for at least one failure, all of them listed, and fires with or without a verdict |
| S4 | `test/e714-served-rules.test.mjs` | S4: tw_complete_task asks for no evidence, and the completion gate is not called the PASS evidence check |
| S5 | `test/e714-served-rules.test.mjs` | S5: the visual gates arm as described, and a failed or unlisted Region Diff row makes the report incomplete |
| S6 | `test/e714-served-rules.test.mjs` | S6: a routing rejection returns the object and an evidence rejection is plain text, and the server lists build exemptions without applying them |
| S7 | `test/e714-served-rules.test.mjs` | S7: the document order names every file agc init writes its block to, and every data block a prompt can carry |
| S8 | `test/e714-served-rules.test.mjs` | S8: the coordinator's lane start, hop-cap row and manifest-tier date hold in any workspace |
| S9 | `test/compose-equivalence.test.mjs` | compose-equivalence: the head of constitution-rationale.md names the one constitution bullet that points back to it |
| S10 | `test/e714-served-rules.test.mjs` | S10: the conductor opens another record after a finished run, and three config keys come from the primary checkout |
| S11 | `test/e714-served-rules.test.mjs` | S11: every example write in the pm and architect SOPs names the role that writes |
| S12 | `test/e714-served-rules.test.mjs` | S12: the header of a first manifest can be written from the integrator SOP alone |
| S13 | `test/e714-served-rules.test.mjs` | S13: with local artifacts and local knowledge the integrator SOP says what stays on primary and what goes with the worktree |
| S14 | `test/e714-served-rules.test.mjs` | S14: a human who merges a wave is asked for a merge commit, because the handoff check finds a wave only by its commits |
| S15 | `test/e714-served-rules.test.mjs` | S15: a lane at the weekly limit wakes only on request, and an abandoned lane counts as finished for the lanes after it |
| S16 | `test/e714-served-rules.test.mjs` | S16: the integrator's CI check names a full sha and a run that exists, and the SOP points only to what its reader has |
| S17 | `test/e714-served-rules.test.mjs` | S17: the introduction asks for iTerm2 to be installed, which is what the launcher checks |

Every scenario is an automated test; none needs a command or a person. The tests run without a person: they use temporary folders, a local git and stand-in terminal drivers. The new file was authorized by the dispatch brief and the spec.

## Open Interface Details

None: the ticket changes texts only.

## Red Reasons

Run on f0bb8720 with no untracked file: 5374 tests, 5314 passed, 60 failed, none skipped. The 60 are in `qa_reports/expected-red_e714-served-rules.txt`, each group with its reason; each failure message names a sentence, a copy, a golden file or a size limit that waits for the texts.

- The behaviour half of the sixteen tests in the new file was run apart, with the text checks switched off and the header lines of S12 given: every server and tool check passes on today's code.
- `test/e568-close-old-manifests.test.mjs` is green before and after: its pin now asks for the order of two sentences instead of direct neighbours, because the header lines of a first manifest go between them.

## Corrections to the ready tests patch

Listed in the ticket under *Decisions made during the work*. No size limit, pin or golden file differs from the patch.

## Not covered by behaviour

- S16: no test proves that a push to a `docs/` branch starts no CI run. That is a setting of the repository's CI host, and the sentence is conditional on it.
- S10: that two parts of `wave-done` use the manifest in this checkout is checked in the text only; the scenario's starting situation does not name it.
