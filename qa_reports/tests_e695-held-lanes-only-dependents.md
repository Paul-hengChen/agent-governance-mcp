# Tests: e695-held-lanes-only-dependents

## Scenario → Test Map

| scenario | test file | test name | before the build |
|---|---|---|---|
| S1 | `test/e695-launcher.test.mjs` | S1: with t1 of wave 1 stopped on a question and not merged, the launcher starts t5 of wave 3, which depends on nothing, does not start t3, which depends on t1, and prints once that t3 waits on t1 | red |
| S2 | `test/e695-launcher.test.mjs` | S2: with a human-approval lane of wave 1 never opened and the rest of wave 1 finished and merged, the launcher starts the wave-2 lane that does not depend on it, and prints one not-started line for the human lane and one waiting line for its dependent | red |
| S3 | `test/e695-launcher.test.mjs` | S3: with t1 of wave 1 done but not merged, the launcher starts neither its wave-2 dependent t3 nor t5 of wave 3, and prints that wave 3 waits until every lane of wave 2 that can start is finished | red |
| S4 | `test/e695-launcher.test.mjs` | S4: once t5 of wave 3 has merged and t1's ticket is resolved and t1 merged, the launcher starts the released wave-2 lane t3 and not t7 of wave 4 | red |
| S5 | `test/e695-launcher.test.mjs` | S5: with every lane finished except held ones, the launcher prints exactly one line for each held lane, naming the dependency that holds it, starts nothing and exits 0 | red |
| S6 | `test/e695-conductor.test.mjs` | S6: after wave 1 with its ticket stopped, wave-done passes over wave 2, whose lanes all depend on it or wait for the human, and the integrator opened next is wave 3's | red |
| S7 | `test/e695-conductor.test.mjs` | S7: after wave 3, wave-done goes back for the wave-2 lane that never started and whose dependency has merged since, and the integrator opened next is wave 2's, not wave 4's | red |
| S8 | `test/e695-conductor.test.mjs` | S8: when no lane can start after the reported wave and lanes are stopped or held, wave-done prints the no wave can open line naming each such lane and why, does not print all waves done, opens no window and leaves the run at step done | red |
| S9 | `test/e695-conductor.test.mjs` | S9: under pr-open with wave 1's pull request open and no finish record of its lane on the target branch, wave-done does not open wave 1 again and the integrator opened next is wave 2's | green |
| S10 | `test/e695-sop.test.mjs` | S10: the conductor SOP's last-wave step says that on the no wave can open line the conductor tells the human which lanes wait and why and does not report the manifest as done, and its hand-over texts agree with that | red |
| S12 | `test/e695-conductor.test.mjs` | S12: under pr-open after going back to wave 2, wave-done does not open wave 3 again, whose lanes are finished with their worktrees removed and have no finish record on the target branch, and the integrator opened next is wave 4's | red |
| S13 | `test/e695-conductor.test.mjs` | S13: under pr-open a human-approval lane of wave 1 that a person opened by hand and that has a finish record in the primary checkout, none on the target branch and no launch record holds nothing back, and the integrator opened next is wave 2's | green |
| S14 | `test/e695-conductor.test.mjs` | S14: when the launch record file does not parse, wave-done refuses with the reader's error, exits 1, and leaves the integrator open and the run's state file as it is | red |
| S15 | `test/e695-launcher.test.mjs` | S15: a human-approval lane of wave 1 that a person opened by hand, with every ticket done, its lane report sent, no launch record and not merged, counts as finished: it does not hold its wave-2 dependent t3, so the launcher keeps t5 of wave 3 waiting for wave 2 | guard, green when written |
| S16 | `test/e695-launcher.test.mjs` | S16: a lane of wave 1 that a person opened by hand, with its lane report sent, its ticket stopped on a question and no launch record, counts as stopped: it holds its wave-2 dependent t3, and the launcher starts t5 of wave 3 | guard, green when written |
| S17 | `test/e695-conductor.test.mjs` | S17: when two wave-2 lanes depend on each other and one of them also on a stopped wave-1 lane, wave-done after wave 1 ends, holds both, and the integrator opened next is wave 3's | guard, green when written |
| S18 | `test/e695-launcher.test.mjs` | S18: with t1 of wave 1 merged while its ticket still reads stopped — awaiting manual verification, the launcher starts its wave-2 dependent t3 and not t5 of wave 3 | guard, green when written |
| S19 | `test/e695-launcher.test.mjs` | S19: a wave-2 lane that the launcher opened and whose window is gone is resumed though its dependency has stopped again and is not merged, and t5 of wave 3 does not start | guard, green when written |
| S20 | `test/e695-conductor.test.mjs` | S20: with wave 1's lane finished on the target branch while its worktree ticket still reads stopped — awaiting manual verification, the integrator opened next is wave 2's, whose lane depends on it | guard, green when written |
| S21 | `test/e695-conductor.test.mjs` | S21: under pr-open with wave 1's lane stopped and its worktree still there, its wave-2 dependent stays held and the integrator opened next is wave 3's | guard, green when written |
| S22 | `test/e695-conductor.test.mjs` | S22: with wave 1's lane running again while its ticket still reads stopped, it does not hold its wave-2 dependent and the integrator opened next is wave 2's | guard, green when written |
| S23 | `test/e695-launcher.test.mjs` | S23: with one ticket of t1 done and the other at stopped — awaiting manual verification, t1 not merged, the launcher runs wave 3 and prints the line of wave 4, then the line of the held wave-2 lane t3, and nothing yet for t7 of wave 4, which t3 holds | guard, green when written |
| S24 | `test/e695-launcher.test.mjs` | S24: of two wave-1 lanes that a person opened by hand and that sent no lane report, the human-approval one with a finish record and the one with a batch stop both count as finished: neither is opened, the dependent of the first keeps wave 3 waiting | guard, green when written |
| S25 | `test/e695-conductor.test.mjs` | S25: under pr-open a stopped lane with a finish record, named after its branch, in the primary checkout and none on the target branch counts as merged, and the integrator opened next is wave 2's, whose lane depends on it | guard, green when written |
| S26 | `test/e695-conductor.test.mjs` | S26: under waveDoneAt merged a wave-2 lane whose launch record is finished and whose worktree is gone, with no finish record on the target branch, is not finished yet, and the integrator opened next is wave 2's | guard, green when written |
| S27 | `test/e695-conductor.test.mjs` | S27: under pr-open a wave-2 lane whose window is gone before it finished and whose worktree is gone is not finished, and the integrator opened next is wave 2's | guard, green when written |
| S28 | `test/e695-conductor.test.mjs` | S28: a launch record that another manifest has for a lane of the same name does not count, so after wave 3 the wave-2 lane that this manifest never started is gone back for | guard, green when written |
| S29 | `test/e695-conductor.test.mjs` | S29: waveDoneAt and the ticket directory come from the config on the target branch, not from an uncommitted edit in the primary checkout, so the stopped lane's dependent stays held, the finished wave 3 is passed over and the integrator opened next is wave 4's | guard, green when written |
| S30 | `test/e695-conductor.test.mjs` | S30: a wave-2 lane that already runs, with a launch record and a branch, is not held by its stopped dependency and keeps its wave open, and the integrator opened next is wave 2's | guard, green when written |
| S31 | `test/e695-conductor.test.mjs` | S31: a lane of the reported wave 2 itself that never started, has a branch on origin only and whose dependency has merged since opens wave 2 again, and no wave is reported as skipped | guard, green when written |
| S32 | `test/e695-conductor.test.mjs` | S32: with a closed manifest a stopped lane and its held dependent keep nothing waiting: wave-done after the last wave ends with all waves done and prints neither a no wave can open line nor a manifest closed line | guard, green when written |
| S33 | `test/e695-conductor.test.mjs` | S33: lanes with a finish record on the target branch do not keep the run waiting, neither one whose worktree ticket still reads stopped nor a human-approval one opened by hand: wave-done after the last wave prints all waves done | guard, green when written |
| S34 | `test/e695-conductor.test.mjs` | S34: after going back to wave 2, a later wave whose only lane is stopped is passed over, and the integrator opened next is wave 4's | guard, green when written |
| S35 | `test/e695-launcher.test.mjs` | S35: a wave-2 lane whose two dependencies are done and only wait for their merge is not held and keeps one waiting line for each of them | guard, green when written |
| S36 | `test/e695-launcher.test.mjs` | S36: under pr-open, when t1 got another commit after it finished, only the first one merged and its branch is gone, t1 is not merged: its dependent t3 does not start and waits on it | guard, green when written |

S11 is a command scenario: code-reviewer runs its command. S14 to S36 were added by the test author (`## Added during build`).

Test-file placement: the three new files were pre-authorized in the dispatch brief. In `test/e466-wave-done.test.mjs`, `test/e488-read-location.test.mjs` and `test/e515-state-fields.test.mjs` only launch records were added, for lanes of the reported or an earlier wave, each written just before that wave's report; no assertion or title changed. `test/e506-integrator-rotation.test.mjs` S1 pins the new last-wave text under its old title.

## Open Interface Details

- The `no wave can open` line names lanes in the order of the manifest's lane table, and a lane's stopped tickets in the order of its ticket cell. Recorded in the ticket.
- S5: a lane with a dependency that only waits for its merge and another that is stopped is named with the stopped one, as the ticket's decision says, whatever the order in its cell.
- S8 also fixes the cases next to the scenario that the spec decides: a dependency that is finished is not listed as a reason; a lane of the reported wave with a launch record, or with only a branch, does not count as never started.
- S7 also has a wave-1 lane with no dependency and no launch record: it does not make wave-done go back to wave 1.
- S10 also checks the two hand-over texts of the spec's Copy table, which the old wording would contradict.

## Red Reasons

- S1: the launcher stays on wave 2, whose only lane t3 waits, and does not start t5 (T-E695-04).
- S2: the launcher stays on wave 1 because its human lane counts as unfinished, and does not start t4 (T-E695-04).
- S3: nothing starts, as expected; the line about wave 3 still has the old text, without "that can start" (T-E695-04).
- S4: its middle step fails: while t1 is stopped, t5 of wave 3 does not start (T-E695-04).
- S5: t3 prints one line per unmet dependency, and the held lanes of waves 3 and 4 print none (T-E695-04).
- S6: wave 2's integrator is opened, though its lanes are all held (T-E695-05).
- S7: wave 4's integrator is opened; wave-done never looks at an earlier wave (T-E695-05).
- S8: a conductor window is opened to hand over to wave 3, though all its lanes are held (T-E695-05).
- S12: wave 3's integrator is opened again, because only a finish record on the target branch counts (T-E695-05).
- S14: wave-done does not read the launch record file: it closes the integrator and exits 0 (T-E695-05).
- S10: the last-wave step is built; step 3 still has the hand-over wording "with a lane released since", which the spec replaced (T-E695-06, after the sr-engineer return).
- E506 S1: the SOP does not have the new last-wave text yet (T-E695-06).

## Green before the build

- S9 and S13: today's conductor only looks forward and reads no lane state, so it opens wave 2 in both. They guard the new rule: in a scratch copy with an implementation of the spec, S9 goes red when a missing finish record alone reopens a wave, and S13 goes red when the finish record in the primary checkout is not read.
- The scratch implementation (`agc trial`, not kept) turned all 13 scenario tests and E506 S1 green. Twelve one-line faults in it each turned at least one scenario test red.

## Second pass (sr-engineer return, 2026-12-23)

- S10: the hand-over text it pinned collided with S6 of `test/e615-remove-releases.test.mjs`, which keeps "releas" out of the role SOPs. The spec's Copy row `sop.hand-over-when` changed, and S10 pins the new words. It is red until the SOP phrase changes; in a scratch copy with the new phrase S10 and E615 S6 are both green.
- S15, S16 and S17 guard rules that were already built, so they are not on the expected-red list. In scratch copies (`agc trial`) each fails when its rule is broken:
  - S15: a lane counts as finished only with a launch record.
  - S16: a lane counts as stopped only with a launch record.
  - S17: a recursion without a visited set overflows the stack; one that treats a lane still being visited as not held opens wave 2; a work list that adds a lane every time does not end (killed after 45 s). That last fault shows as a run that hangs, not as a failed assertion.
- S17's cycle lies inside one wave: the manifest parser drops a lane that depends on a later wave, so no other cycle reaches the rule.
- To place these faults the held-lane function and its two callers were read after the tests' expectations were set, except S17's: its first fixture used a cycle across two waves, which the parser drops, and it was rewritten after that reading.

## Third pass (code-reviewer round 1, 2026-12-23)

S18 to S22 close the review's four findings, the first one for both programs. S23 to S36 close further facts of the rule or of the spec's fact table that no test guarded. S12 also asserts now that a wave without finish records on the target branch is not reported as skipped. All of them were green when written, so the expected-red list has no new entry.

Each fault below was put into a scratch copy (`agc trial`) on its own and run against `test/e695-launcher.test.mjs` and `test/e695-conductor.test.mjs`. R marks the review's faults, L the launcher, C the conductor.

| fault | red E695 scenarios |
|---|---|
| R1C merged ignored (conductor) | S20, S25 |
| R1L merged ignored (launcher) | S18 |
| R2C pr-open: worktree need not be gone | S21, S29 |
| R3L launch record ignored (launcher) | S19 |
| R4C any launch record can be stopped | S22 |
| L01 finished ignored in held | S15, S24 |
| L02 human ignored | S6, S8, S2, S5 |
| L03 stopped ignored | S1, S4, S5, S16, S23 |
| L04 stopped without finished | none |
| L05 stopped only when every ticket stopped | S23 |
| L06 stopped only on a question | S23 |
| L07 stopped from any record only | S16 |
| L08 not transitive | S8, S17, S5 |
| L09 finished: lane report only | S24 |
| L10 finish record not counted anywhere | S24 |
| L11 batch stop not counted anywhere | S24 |
| L12 merged against the base | S1, S3, S4, S5, S15, S16, S18, S19, S23, S24, S35, S36 |
| L13 tip not recorded first | S36 |
| L14 waveDoneAt not passed | S36 |
| L15 held lines for every wave | S23 |
| L16 no held lines below | S1, S2, S16, S23 |
| L17 held line from first unmet | S5 |
| L18 human with waiting dep prints not started | S5 |
| L19 only first waiting line when not held | S35 |
| L20 later-wave lines after held lines | S23 |
| L21 held not left out of the wave choice | S1, S2, S4, S5, S16, S23 |
| L22 highest wave | S1, S2, S3, S4, S5, S15, S18, S19, S23, S24, S35, S36 |
| L23 knowledge local not passed | none |
| L24 tickets read in the primary checkout | S6, S8, S17, S21, S29, S34, S1, S4, S5, S16, S23 |
| C01 human ignored | S6, S8 |
| C02 finished ignored in held | S33 |
| C03 launch record ignored in held | S30 |
| C04 stopped ignored in held | S6, S8, S17, S21, S29 |
| C05 merged by target record only | S25 |
| C06 primary record counts under merged | none |
| C07 worktree gone counts under merged | S26 |
| C08 primary record not read | S13, S25 |
| C09 worktree gone not read | S12, S29 |
| C10 worktree gone with any record | S27 |
| C11 worktree gone without a record | S9, S12, S13, S21, S25, S27, S29 |
| C12 target record ignored | S20, S33 |
| C13 records of any manifest | S28 |
| C14 ticket dir of the working tree | S29 |
| C15 waveDoneAt of the working tree | S29 |
| C16 never started needs no dependency | S7 |
| C17 never started ignores the record | S8, S12, S33, S34 |
| C18 never started ignores the branch | S8 |
| C19 origin branch counts too | S31 |
| C20 later wave needs never started without branch | S30 |
| C21 later wave needs no launch record | S26, S27, S30 |
| C22 reported wave counts as later | S8, S9, S12, S22, S26, S27, S33, S34 |
| C23 reported wave left out | S31 |
| C24 earlier waves left out | S7, S28 |
| C25 stopped lane can open its wave | S34 |
| C26 held lane can open its wave | S6, S8, S17, S21, S29 |
| C27 finished lane can open its wave | S12, S29 |
| C28 highest wave | S7, S9, S13, S20, S22, S25, S26, S27, S28, S30, S31 |
| C29 finished lane listed as stopped | S33 |
| C30 stopped lane not listed | S8 |
| C31 held lane not listed | S8 |
| C32 skipped by any finish | S12 |
| C33 skipped for passed-over held waves | S6, S12 |
| C34 skipped for earlier waves too | S12, S31 |
| C35 closed manifest lists waiting lanes | S32 |
| C36 closed line after the last wave | S32 |
| C37 stopped only when every ticket stopped | S8 |
| C38 stopped only on a question | S21 |
| C39 manifest of the working tree | none |
| C40 branch of the integrator checkout ignored unparsable launch file | S14 |
| C41 primary record by lane name only | S25 |

- C06, C39 and L23 leave the E695 tests green, but existing tests catch them: C06 E485 S4, C39 E485 S1 and S4 and E519 S1 and S3, L23 A2-4 of E443b and S2 and S4 of E465.
- L04 cannot be seen from outside, so it has no test. A launched lane that is not finished keeps the launcher on that lane's own wave, which is below the wave of its dependents, and a held lane above the wave that runs prints nothing.
- Two facts were not broken: a dependency on a lane that is not in the manifest, because the parser drops such a row before the rule sees it, and the launch record file being absent, because S13 and the older conductor tests run without one.
- The faults were placed by reading the built rule, after code-reviewer had judged it.
