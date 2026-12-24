# Test report: e706-named-merge

Test-file placement: the dispatch brief names the new test file (creation pre-authorized) and the files whose pins move. No other test file is changed.

## Scenario → Test Map

All in `test/e706-named-merge.test.mjs`:

- S1 → S1: in every dispatch mode section 6 lets sr-engineer make the one merge that a human-approved ticket names, forbids every other merge, and undoes one that cannot be finished
- S2 → S2: in every dispatch mode section 6 counts only what was resolved by hand and the lane's other commits as the role's own change, and lets sr-engineer resolve conflicts in test files
- S3 → S3: git show --remerge-diff on a merge commit lists the file whose conflict was resolved by hand, and no file that the merge only brought in
- S4 → S4: for a ticket with a Merge: line the code-reviewer SOP reads the remerge diff and the lane's other commits instead of the diff against the base
- S5 → no test: a `command` scenario, code-reviewer runs its command.
- S6 → S6: the ticket checker reports no problem for a ticket whose Context has a Merge: line

Pins moved: four caps in `test/context-budget.test.mjs` (6228 → 6681, 9611 → 10064, 20308 → 20761, 7921 → 8374; four titles change with the number, and no ticket file names one of them), the byte limit in `test/e556-fields-schema.test.mjs` (16811 → 17019), step 3 in `test/fixtures/e606/expected-core.md`, and ten golden files under `test/fixtures/compose-golden/`, two new lines each, captured in an `agc trial` copy with Text 1 applied.

## Open Interface Details

None: the spec holds the final texts. Choices made in the tests:

- S1 also asks that no other line of section 6 names `git merge --no-ff` or `git merge --abort`, so that a later grant of a merge to another role turns it red.
- S2 also asks that the three overridden sentences still stand, with those words, in *Test ownership* and in the sr-engineer SOP; otherwise the override would name nothing.
- S1 and S2 tell the design modes from the others by the *Self-converge relaxation* bullet, which both design modes serve; section 3.2 is in the chain mode only.
- S4 does not ask for the words "here and in steps 4 to 5d": the scenario speaks of step 3 only. `test/e606-code-reviewer-core.test.mjs` compares them with the whole file.

No boundary-input or permission tests: the change is text and takes no input. The tests run headlessly with `npm test`. S3 needs git 2.36 or later.

## Red Reasons

- `test/e706-named-merge.test.mjs` S1: section 6 has no line on a merge that a ticket names yet.
- `test/e706-named-merge.test.mjs` S2: section 6 does not say yet what counts as the role's own change in such a ticket.
- `test/e706-named-merge.test.mjs` S4: step 3 of the code-reviewer SOP does not name the remerge diff yet.
- `test/compose-equivalence.test.mjs`, 10 tests: the golden files hold the two new lines of section 6, `content/const-15-core-tail.md` does not yet.
- `test/e573-capture-stand-in.test.mjs`, 1 test: a capture of the present text still gives the golden files without the two new lines.
- `test/e516-spec-workshop-git-grant.test.mjs`, 1 test: the caps are the sizes after the texts are in; the present texts are 453 ~tok smaller.
- `test/e517-coord-batch-stop-lease.test.mjs`, 1 test: the cap of the coordinator bundle is its size after the texts are in.
- `test/e606-code-reviewer-core.test.mjs`, 1 test: the expected copy has the new step 3, `content/skill-code-reviewer.md` does not yet.
- Green from the start: S3 and S6 (git and the ticket checker already behave so, and the texts rely on it), the four caps and the byte limit (the present texts are below the new limits).

## Suite after the commits

At 91fecd7b, clean tree, `node scripts/test-lock.mjs -- npm test`: 5,344 tests, 5,327 passed, 17 failed, 0 skipped, exit 1. The 17 failures are exactly the 17 entries of the list; no other test is red.

## Check that the tests can go green

With Texts 1 to 5 of the spec applied in an `agc trial` scratch copy that holds these test files (made a git repository there, because some tests need one), the whole suite ran: 5,344 tests, 5,343 passed, 0 failed, 1 skipped, exit 0. The skipped test is the one named AC9 that needs an old commit, which the copy does not have. `check-tickets` on E706 and the command of S5 exited 0 there. The copy is removed; no content or document change is in the tree.

## Check that the assertions catch a missing point

In the same kind of copy each clause of the two new lines of section 6 and of the new sentence of step 3 was taken out alone, and the scenario's test was run. S1, S2 and S4 were green before each removal. 57 of 58 changes turned the test red, among them a widened integrator grant, a third line that grants a merge, and an overridden sentence that no longer stands. The one that did not is "here and in steps 4 to 5d" (see above).

## Second round: no new test

The review asked for one correction: the point on the allowed paths in *A ticket that merges* of `docs/ticket-format.md` named a command that leaves out renamed files. The spec (at ce26a49e) corrects that point of Text 3. No scenario of `docs/tickets/E706.md` changed, and Texts 1, 2, 4 and 5 did not either.

Checked scenario by scenario; no automated test is missing:

- S1, S2, S3, S4, S6: each still has its one test, and the text or behaviour that it covers did not change. The review found the tests sound.
- S5: the only scenario that the correction touches. It is a `command` scenario on documents, and no test here reads `docs/ticket-format.md`: the tests that name the file only compare the path in a role text. So it gets no test.

The command of S5 does not show the correction: it looks for the words `allowed paths` only, so it exits 0 with the old point too. That is for code-reviewer to check by hand, as the spec says: compare the section with Text 3, and run its two commands in a scratch repository with a file renamed on each side.

No test, pin, golden file or `Verification` line changed in this round. `qa_reports/expected-red_e706-named-merge.txt` stays as it is, with its 17 entries, as the record of the first round; no file for "no new test" is written beside it, because the feature has new tests and one of the two files is enough.

Run at 4c7831bc: the six test files that the list names, with `test/context-budget.test.mjs` and `test/e556-fields-schema.test.mjs`: 93 tests, 93 passed, exit 0. So all 17 entries are green. The whole suite was not run in this round, because only this report changed; code-reviewer runs it.
