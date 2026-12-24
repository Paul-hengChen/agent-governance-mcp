# Test report: e705-role-check-and-start

Test-file placement: the dispatch brief names the new test file (creation pre-authorized) and the four files whose pins move. No other test file is changed.

## Scenario → Test Map

- S1 → `test/e705-role-check-and-start.test.mjs` — S1: spec-workshop asks before approval whether the chain's roles can carry out every ticket: git grants, the Build gate, the task_size budget and who may write each file
- S2 → `test/e705-role-check-and-start.test.mjs` — S2: ticket-reviewer reads the constitution and the SOPs of the chain's roles, and its eighth check blocks a ticket that the chain's roles cannot carry out
- S3 → `test/e705-role-check-and-start.test.mjs` — S3: the last section of the spec-workshop SOP brings main up to date, runs precheck, and gives the human the window command and two messages for each way to start the run
- S4 → no test: a `command` scenario, code-reviewer runs its command.

Existing tests moved to the new behaviour (S1, S2): `test/e481-ticket-reviewer.test.mjs` S1, S4 and S6, `test/e559-premise-check.test.mjs` S1, `test/e622-ticket-reviewer-docs.test.mjs` S3, and the size limit AC21 of `test/context-budget.test.mjs` (3432 → 3936). Three titles change with the number; the verification lines of E481, E559 and E622 that name them change with them.

## Open Interface Details

None: the spec holds the final texts. The new tests ask for the phrases that carry the rule, not for whole paragraphs; the whole texts are compared by `test/e481-ticket-reviewer.test.mjs`, `test/e559-premise-check.test.mjs` and `test/e622-ticket-reviewer-docs.test.mjs`, except *Start of the run*, which only the new S3 reads.

The window command in S3 is a literal; that it is the one of `docs/config.md` is for code-reviewer to compare, because a test reads no document.

No boundary-input or permission tests: the change is text and takes no input. The tests run headlessly with `npm test`.

## Red Reasons

- `test/e705-role-check-and-start.test.mjs` S1: the done condition of the spec-workshop SOP does not ask yet whether the chain's roles can carry out the ticket.
- `test/e705-role-check-and-start.test.mjs` S2: the read list of the ticket-reviewer SOP does not name the constitution yet, and there is no eighth check.
- `test/e705-role-check-and-start.test.mjs` S3: the last section of the spec-workshop SOP is still Governance state, there is no Start of the run.
- `test/e481-ticket-reviewer.test.mjs` S1: the served read list does not name the constitution and the roles' SOPs yet.
- `test/e481-ticket-reviewer.test.mjs` S4: the SOP file still has the old read list, says seven and holds seven checks.
- `test/e481-ticket-reviewer.test.mjs` S6: the check of what the roles may do does not stand yet between the verification sentence and the review dispatch.
- `test/e559-premise-check.test.mjs` S1: the opening still says seven, and there are seven checks.
- `test/e622-ticket-reviewer-docs.test.mjs` S3: the served read list does not name the constitution yet, and there are seven checks.
- `test/e516-spec-workshop-git-grant.test.mjs` S5: the cap in test/context-budget.test.mjs is 3936, the size after the texts are in; the SOP measures 3432 until then (this file is not edited).
- AC21 of `test/context-budget.test.mjs` is green now: 3432 is below the new limit.

## Suite after the commits

At 8dd0ea4e, clean tree, `node scripts/test-lock.mjs -- npm test`: 5,339 tests, 5,330 passed, 9 failed, 0 skipped, exit 1. The nine failures are exactly the nine entries of the list; no other test is red.

## Check that the tests can go green

With Texts 1 to 4 of the spec applied in an `agc trial` scratch copy of 8dd0ea4e (made a git repository there, because some tests need one), the whole suite ran: 5,339 tests, 5,338 passed, 0 failed, 1 skipped, exit 0. The skipped test is the one named AC9 that needs an old commit, which the copy does not have; it passes in the lane. `check-scenario-tests` on its results, `check-agent-map`, `check-no-comments`, `check-tickets` on E705 and the command of S4 all exited 0. The copy is removed; no content change is in the tree.
