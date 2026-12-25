# Tests — e713-served-texts

Placement: the dispatch brief authorized the new file `test/e713-served-texts.test.mjs`; the moved pins stay in the eight existing files. The ready tests patch was applied once. The implementation patch was not opened.

## Scenario → Test Map

All in `test/e713-served-texts.test.mjs`:

| scenario | test |
|---|---|
| S1 | S1: The sr-engineer prompt says that it builds until qa-engineer's tests pass |
| S2 | S2: The texts state the suite-run rule as the server applies it |
| S3 | S3: The routing fields say which write gets a warning and which is rejected |
| S4 | S4: The texts on roles name the roles that the server accepts |
| S5 | S5: tw_sync and tw_detect_drift ask for no repair of a task that passed in an earlier feature |
| S6 | S6: A hint names everything that its gate checks |
| S7 | S7: A path of agc's own files reads as agc's in every served text |
| S8 | S8: The descriptions of tw_detect_drift and tw_switch_role say what they return and who calls them |
| S10 | S10: The texts name every judge field that makes a task id necessary |
| S11 | S11: The rejection for a missing scenario record names the form that the server accepts |
| S12 | S12: The texts say that pm records the scope decision and the coordinator the split |
| S13 | S13: HTTP mode that cannot load better-sqlite3 says how to repair the install |
| S14 | S14: tw_index_prd without its embedding package says how to repair the install |

S9, S15, S16 and S17 are verified by the commands in the ticket and have no test.

Moved pins in existing tests: S1 in e178a; S11 in the two e424 files; S6 and S7 in e434; S8 in e441; S2 and S6 in e448; S6 in e452 and e459.

## Changes to the ready tests

| scenario | change | why |
|---|---|---|
| S1 | the pattern now includes "build the ticket" | the Then line says that the role builds the ticket; only the end of the sentence was checked |
| S4 | a number before "roles" or "role names" is checked in both fields | only `dispatch_pins` was checked, and only with "role names" |
| S7 | every file name in agc's content, docs, gates, prompts, scripts and tools folders counts as a bare name | only four name prefixes were checked |
| S8 | the description must also name the number and the first and last id | the Then line asks for it; only "share one line" was checked |
| S13 | the advice must stand before the raw error, and no advice after it | "the error ends with the raw error" was not checked |
| S14 | the test calls the tool `tw_index_prd` on a SQLite store in the damaged install | it called an internal function; the scenario names the tool |

S13 and S14 were also tried on a scratch copy with stand-in messages written from the ticket: both turned green, so the stricter checks can be met.

## Open Interface Details

None of its own. The exact words that the tests ask for come from the ready tests patch.

## Red Reasons

29 red tests of 87 in the nine files, all for texts that are not changed yet. The first missing statement of each new test:

- S1: the list still says "Load constitution, skill, state. Run first."
- S2: the rejection does not ask for failed ≥ 1
- S3: next_role does not mention the warning
- S4: dispatch_pins names no role and counts 7
- S5: the tw_sync message sends the reader to qa-engineer for a PASS
- S6: the hint gives no file name for the id T-01a
- S7: tw_gate_stats names docs/gate-retro-procedure.md without "agc's"
- S8: tw_detect_drift says one line per finding
- S10: the rejection names only qa_review
- S11: the rejection does not name the field ac_execution_log
- S12: the rejection offers pm the split file
- S13: the error advises npm install better-sqlite3 and nothing for npx
- S14: the error advises npm install @xenova/transformers only

The 16 moved pins compare a whole text; their reasons are in `qa_reports/expected-red_e713-served-texts.txt`.

## Checks

- The suite runs headless. S13 and S14 copy `dist/` and `content/` to a temporary folder and start node there; they need no network.
- `npm run build` and `npm run check:no-comments` pass; `npm audit --audit-level=high` finds nothing high or critical.
- Full suite on the committed tests: 5370 tests, 5341 pass, 29 fail, none skipped. The 29 are exactly the entries of the red-test list. The tests that need git, which the scratch run before this one could not judge, are green.
- The `Verification:` lines of the ticket are not updated to name the tests: the dispatch brief kept the ticket file out of this hop. The map above holds the names.
