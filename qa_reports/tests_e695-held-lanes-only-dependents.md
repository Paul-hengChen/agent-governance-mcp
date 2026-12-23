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

S11 is a command scenario: code-reviewer runs its command. S14 to S17 were added by the test author (`## Added during build`).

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
