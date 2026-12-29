# Test report: e734-checks-before-approval

Test-file placement: the dispatch brief names the four files and pre-authorizes the two new ones. No fixture file was needed: each test writes its stand-in repository in a temporary directory.

## Scenario → Test Map

| scenario | file | test |
|---|---|---|
| S1 | `test/e734-ticket-checker.test.mjs` | S1: the checker reports each of the ten test scenarios that have a document read, once and with its documents, counts 10 problems and exits 1 |
| S2 | `test/e734-ticket-checker.test.mjs` | S2: the checker reports none of the fifteen scenarios without a document read by a test, and exits 0 |
| S3 | `test/e734-ticket-checker.test.mjs` | S3: the document read stands beside the other problems of a draft without allowed paths, for the one complete scenario whose document exists |
| S4 | `test/e734-ticket-checker.test.mjs` | S4: the checker reports no document read in a ticket that is done, stopped or at an unknown status |
| S5 | `test/e734-ticket-checker.test.mjs` | S5: the batch summary and parseTicketFile see no problem in a ticket whose test scenarios have a document read |
| S6 | none: `command` scenario, the judge runs the command of the ticket | — |
| S7 | none: `command` scenario, the judge runs the command of the ticket | — |
| S8 | `test/e734-spec-workshop-search.test.mjs` | S8: served spec-workshop step 5 has a fresh subagent search each drafted ticket for decided cases without a scenario, once, between the check of the roles and the ticket review |
| S9 | none: `command` scenario, the judge runs the command of the ticket | — |
| S10 | none: `command` scenario, the judge runs the command of the ticket | — |

Also changed, for what S8 and S9 move:

- `test/e481-ticket-reviewer.test.mjs`, S6: the run of sentences of step 5 holds the new ones at their place, and the assertion's message names them. The title is unchanged.
- `test/context-budget.test.mjs`, AC21 (spec-workshop): cap, title and message name 17418 instead of 16469. No finished ticket names the old title. It is green before and after, because the text only grows up to the cap.

The new sentences in both test files were copied from the ticket's fenced block by a script. The size was measured with that block put into step 5 in memory: 16469 before, 17418 after.

S2, S4 and S5 are green already: they hold what stays unreported, and they fail when the new check reports too much or moves into `parseTicketFile`.

No scenario was added under `## Added during build`: every case the Context decides for the checker is a row of its two tables or a line of S3 to S5.

## Open Interface Details

- The order of the problem lines of one ticket is left open: S1 and S3 compare them sorted, and only the summary line has a fixed place, the last.

## Red Reasons

- `test/e734-ticket-checker.test.mjs` | S1: the checker reports each of the ten test scenarios that have a document read, once and with its documents, counts 10 problems and exits 1: check-tickets does not report a test scenario that has a document read yet
- `test/e734-ticket-checker.test.mjs` | S3: the document read stands beside the other problems of a draft without allowed paths, for the one complete scenario whose document exists: check-tickets does not report a test scenario that has a document read yet
- `test/e734-spec-workshop-search.test.mjs` | S8: served spec-workshop step 5 has a fresh subagent search each drafted ticket for decided cases without a scenario, once, between the check of the roles and the ticket review: step 5 of the served spec-workshop text does not hold the search of each drafted ticket yet
- `test/e481-ticket-reviewer.test.mjs` | S6: served spec-workshop step 5 dispatches the ticket reviewer before approval (full and short form), with the no-subagent fallback, fix and ruling handling, the close rule and the review record line: step 5 of the served spec-workshop text does not hold the search of each drafted ticket yet
- `test/e516-spec-workshop-git-grant.test.mjs` | S5: The context caps move by the measured amount only — the five caps this ticket moves equal their re-measured size (zero headroom) and the context-budget suite passes: the cap of the spec-workshop text is the new size, 17418, and the text still measures 16469; neither file is edited, both turn green with the text
- `test/e719-context-budget.test.mjs` | S12: the context budget is stated in characters — every upper cap is the size measured again, the three lower bounds are 960, 6628 and 7136, and no token is counted: the cap of the spec-workshop text is the new size, 17418, and the text still measures 16469; neither file is edited, both turn green with the text
