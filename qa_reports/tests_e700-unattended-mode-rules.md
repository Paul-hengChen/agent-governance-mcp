# Tests — e700-unattended-mode-rules (E700)

Ticket `docs/tickets/E700.md`. 24 red entries before the build: 10 scenario tests and 14 existing tests that compare a changed text, golden or cap. Test-file placement: the files the dispatch brief names; `test/e700-sop.test.mjs` is new.

## Scenario → Test Map

| scenario | test file | test name | now |
|---|---|---|---|
| S1 | `test/e700-sop.test.mjs` | S1: under a conductor the integrator asks the human in plain text and never with a menu, whether or not unattendedAfterMinutes is set | red |
| S10 | `test/e700-sop.test.mjs` | S10: once a stopped ticket is resolved, and not when it is given up, the integrator sets the tickets of other lanes that waited on it back to not started | red |
| S13 | `test/e700-sop.test.mjs` | S13: the manifest tier takes a fresh 代理 row in unattended mode for a mid-wave manifest change, dates the note by the row that approves the cut, and still needs a 人類 row in the manifest itself | red |
| S18 | `test/e700-sop.test.mjs` | S18: in every repository a ruling may change the cut of a stopped batch ticket: the changed ticket file and manifest row reach the lane before the resume, and the manifest tier approves the new cut | red |
| S23 | `test/e700-sop.test.mjs` | S23: the integrator SOP's section on unattended mode stands before Take-over, says when to read the rules file, and holds none of its rules | red |
| S24 | `test/e700-sop.test.mjs` | S24: 裁決者 is exactly 人類, 代理 or 整合者, and 代理 stands for unattended mode only | red |
| S25 | `test/e700-sop.test.mjs` | S25: in unattended mode only, a lane whose only open scenarios need a person is merged with its ticket's status unchanged, with one exception, and the ticket becomes done once every such scenario has passed | red |
| S26 | `test/e700-sop.test.mjs` | S26: in unattended mode the manifest stays open while a ticket waits for the human, a 留給人類 row has no answer, or a 代理 ruling is neither ratified nor overturned | red |
| S27 | `test/e700-sop.test.mjs` | S27: the conductor SOP says to read the rules file when conductor.mjs state prints that unattendedAfterMinutes is set, and its sentence on where it reads names the exception | red |
| S30 | `test/e700-sop.test.mjs` | S30: the integrator starts a lane itself after the human clears its approval cell, and a run that ended with no wave can open goes on by conductor.mjs open with the wave that state prints | red |

No test, the judge runs them: the commands of S2–S9, S11, S12, S14–S16, S19–S22, S28, S29, S31 and S32. A person runs S17.

## Open Interface Details

- S1, S10, S18 and S30 are read in a workspace without and with `unattendedAfterMinutes`, and their text may not contain "unattended": those rules are for every repository.
- S23 compares the whole section with the spec's paragraph, because only that shows that it holds none of the file's rules.
- The other tests compare whole clauses of the spec's fixed texts, inside the paragraph or section that the scenario names.
- S13 reads the constitution of the sr-engineer prompt, with and without a design source.
- `test/e552-rules-text.test.mjs` keeps a copy of the lane-protocol bullet *裁決後重開* that is compared with nothing in `docs/`. Its new wording is a proposal: when `docs/lane-protocol.md` takes it word for word, copy and document agree.

## Caps and goldens

- Measured on a scratch copy with the spec's constitution text: 9624 (was 9589), 20082 (was 20047), 7935 (was 7899). The lite cap 6241 does not move.
- `test/context-budget.test.mjs` itself is green before the build, because a cap above the size passes; `test/e516-spec-workshop-git-grant.test.mjs` and `test/e517-coord-batch-stop-lease.test.mjs` are red until the size reaches the cap.
- A capture on an unedited copy gives the committed goldens byte for byte. With the constitution text applied exactly five files change: `build-full-design.txt`, `build-full-design-fd.txt`, `build-full-nondesign.txt`, `build-full-nondesign-fd.txt`, `hook-full.txt`.

## Proof that the tests can pass

- With all 15 replacements of the spec applied in a scratch copy, every test file with a red entry passes, together with the other test files of the allowed paths that read these texts.
- With any single one of the 15 replacements left out, at least one test of `test/e700-sop.test.mjs` fails, the one of the scenario it belongs to.

## Red Reasons

- `test/compose-equivalence.test.mjs` — compose-equivalence: buildPromptForRole(skill-sr-engineer.md, design=false, fullDetail=false) matches the current golden snapshot build-full-nondesign.txt: the goldens hold the new manifest-tier text; content/const-08-chain-31-mid.md still has the old one
- `test/compose-equivalence.test.mjs` — compose-equivalence: buildPromptForRole(skill-sr-engineer.md, design=true, fullDetail=false) matches the current golden snapshot build-full-design.txt: the goldens hold the new manifest-tier text; content/const-08-chain-31-mid.md still has the old one
- `test/compose-equivalence.test.mjs` — compose-equivalence: buildPromptForRole(skill-sr-engineer.md, design=false, fullDetail=true) matches the current golden snapshot build-full-nondesign-fd.txt: the goldens hold the new manifest-tier text; content/const-08-chain-31-mid.md still has the old one
- `test/compose-equivalence.test.mjs` — compose-equivalence: buildPromptForRole(skill-sr-engineer.md, design=true, fullDetail=true) matches the current golden snapshot build-full-design-fd.txt: the goldens hold the new manifest-tier text; content/const-08-chain-31-mid.md still has the old one
- `test/compose-equivalence.test.mjs` — compose-equivalence: SessionStart hook (AGC_DEFAULT_SKILL=full) matches the current golden snapshot hook-full.txt: the goldens hold the new manifest-tier text; content/const-08-chain-31-mid.md still has the old one
- `test/e425-stop-ticket-batch.test.mjs` — AC2: C-C08 is served once, directly after the Manifest-tier line, on both arms; lite does not carry it: the literals hold the new manifest-tier line and the new stopped-lane rule; content/const-08-chain-31-mid.md and content/skill-integrator.md still have the old ones
- `test/e425-stop-ticket-batch.test.mjs` — AC4: integrator stage text carries C-IN1, C-IN2, C-IN3 as sub-bullets; once-approval sentence kept; no Escalation Routes: the literals hold the new manifest-tier line and the new stopped-lane rule; content/const-08-chain-31-mid.md and content/skill-integrator.md still have the old ones
- `test/e425-stop-ticket-batch.test.mjs` — AC14: every string this lane adds under content/** names no repo-only path and no bare ticket id: the literals hold the new manifest-tier line and the new stopped-lane rule; content/const-08-chain-31-mid.md and content/skill-integrator.md still have the old ones
- `test/e447-served-text.test.mjs` — AC11: C-C08K served once directly after the Batch-lane line on both design arms, not in lite; C-CO3K ends coord-03's bookkeeping line; C-IN-R4 ends Stage 1 step 3; all portable: the literal of the local-knowledge bullet names no decider any more; content/const-08-chain-31-mid.md still says 人類
- `test/e474-question-relay.test.mjs` — S1 — The integrator also sends its question to the conductor: the Output rule sends every question for the human to the conductor's mailbox as type: question holding the question text, and restates an unanswered one in plain text before stopping: the literal says that the question is plain text and never a menu; content/skill-integrator.md does not yet
- `test/e516-spec-workshop-git-grant.test.mjs` — S5: The context caps move by the measured amount only — the five caps this ticket moves equal their re-measured size (zero headroom) and the context-budget suite passes: not edited: it wants each cap equal to the measured size, and the caps are already those of the new constitution text
- `test/e517-coord-batch-stop-lease.test.mjs` — E517 S3: the coordinator bundle cap moves by the measured amount only — title cap = assertion cap = re-measured size: not edited: the same check on the coordinator bundle cap
- `test/e552-rules-text.test.mjs` — S4: the rules say a mid-batch human ruling is recorded as a 人類 Decisions row and resumes the stopped ticket through --resume-ruled — the integrator SOP 5a paragraph and sub-bullets, and the lane-protocol bullet: the literal of the resume paragraph lets a ruling change the cut; content/skill-integrator.md still excludes it
- `test/e573-capture-stand-in.test.mjs` — S1: a capture on a scratch copy of the checkout leaves every committed golden byte-identical: not edited: a fresh capture gives the old constitution text, the committed goldens hold the new one
- `test/e700-sop.test.mjs` — S1: under a conductor the integrator asks the human in plain text and never with a menu, whether or not unattendedAfterMinutes is set: the question rule does not say plain text and never a menu
- `test/e700-sop.test.mjs` — S10: once a stopped ticket is resolved, and not when it is given up, the integrator sets the tickets of other lanes that waited on it back to not started: the stopped-lane rule does not say that released tickets go back to not started
- `test/e700-sop.test.mjs` — S13: the manifest tier takes a fresh 代理 row in unattended mode for a mid-wave manifest change, dates the note by the row that approves the cut, and still needs a 人類 row in the manifest itself: the manifest tier names only the 人類 row
- `test/e700-sop.test.mjs` — S18: in every repository a ruling may change the cut of a stopped batch ticket: the changed ticket file and manifest row reach the lane before the resume, and the manifest tier approves the new cut: the resume paragraph excludes a ruling that needs a new cut approval
- `test/e700-sop.test.mjs` — S23: the integrator SOP's section on unattended mode stands before Take-over, says when to read the rules file, and holds none of its rules: the integrator SOP has no section on unattended mode
- `test/e700-sop.test.mjs` — S24: 裁決者 is exactly 人類, 代理 or 整合者, and 代理 stands for unattended mode only: the rule on 裁決者 allows only 人類 and 整合者
- `test/e700-sop.test.mjs` — S25: in unattended mode only, a lane whose only open scenarios need a person is merged with its ticket's status unchanged, with one exception, and the ticket becomes done once every such scenario has passed: the stopped-lane rule has no exception for a check by a person
- `test/e700-sop.test.mjs` — S26: in unattended mode the manifest stays open while a ticket waits for the human, a 留給人類 row has no answer, or a 代理 ruling is neither ratified nor overturned: the closing step does not name the conditions of unattended mode
- `test/e700-sop.test.mjs` — S27: the conductor SOP says to read the rules file when conductor.mjs state prints that unattendedAfterMinutes is set, and its sentence on where it reads names the exception: the conductor SOP has no section on unattended mode and no exception on where it reads
- `test/e700-sop.test.mjs` — S30: the integrator starts a lane itself after the human clears its approval cell, and a run that ended with no wave can open goes on by conductor.mjs open with the wave that state prints: no text says who starts a lane whose approval cell was cleared, or how a run that ended with no wave can open goes on

## Suite Result

Full suite before the build, 450 test files and the new one: 5314 tests, 5290 passed, 24 failed. The 24 are the entries of `qa_reports/expected-red_e700-unattended-mode-rules.txt`; no other test is red. It runs headless.
