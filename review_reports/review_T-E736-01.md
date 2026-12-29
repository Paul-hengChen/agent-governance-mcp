# Review — T-E736-01

covers: T-E736-01, T-E736-02, T-E736-03, T-E736-04, T-E736-05, T-E736-06, T-E736-07, T-E736-08, T-E736-09, T-E736-10, T-E736-11, T-E736-12

## Summary
Adds `conductor.mjs reply`, by which a program outside agc stores a choice of the human as the human's reply, with the config key `conductorAnswers`, the event line `reply`, the marked cell 出處 and the documents; scope is ticket E736, `42ee747c..8512df1f`.

## AC Completeness
S1 — implemented — tools/unattended.ts:613-674 (rows, store line, mail to the integrator)
S2 — implemented — tools/conductor.ts:1362 (manifest of the recorded run), tools/unattended.ts:626
S3 — implemented — tools/unattended.ts:205-210 (cell written and read in both forms)
S4 — implemented — tools/conductor-events.ts:35, tools/conductor.ts:1399
S5 — implemented — tools/unattended.ts:602-611, tools/unattended.ts:628-630
S6 — implemented — tools/unattended.ts:631-639
S7 — implemented — tools/unattended.ts:640-651
S8 — implemented — `replySwitchReasons` in tools/conductor.ts, tools/config.ts:391-394
S9 — implemented — tools/conductor-events.ts:125-138, tools/unattended.ts:581-593
S10 — implemented — tools/unattended.ts:620-621, tools/unattended.ts:659-669
S11 — implemented — tools/unattended.ts:622-624
S12 — implemented — tools/unattended.ts:595-600
S13 — implemented — `parseOutside`, `outsideAnswer` and `replyFormProblem` in tools/conductor.ts
S14 — implemented — `markedDeps` and `runReply` in tools/conductor.ts, tools/unattended.ts:662
S15 — implemented — docs/config.md, row and part of `conductorAnswers`
S16 — implemented — docs/bridge-contract.md, *Answering from your program*
S17 — implemented — docs/bridge-contract.md, *The types*, *Before the first start*, *Nothing is answered through this file*
S18 — implemented — docs/unattended-mode.md, the four parts that the scenario names
S19 — implemented — docs/architecture.md:455, docs/agent-map.md; the citation `docs/unattended-mode.md:203-205` was checked by hand and still holds the ways in which an answer comes
S20 — implemented — `conductorReply` in tools/conductor.ts
S21 — implemented — tools/unattended.ts:662, last lines of `conductorReply` in tools/conductor.ts
S22 — implemented — the `mailIntegrator` that `conductorReply` passes in tools/conductor.ts

## Correctness
optional — tools/unattended.ts:410-412 — a stored row now holds the whole text of the question, and the list takes an open question on the topic `reply #<n>` off when any later row of the human holds the words `reply #<n>`; so a choice for another question whose text only mentions that reply takes it off too. The ticket leaves `list` as it is.

Two points checked in the code on request:
- Two `reply` commands for one mail at the same moment: the store and the manifest are read, every reason is judged and the line is added in one synchronous callback under `replies-<manifest>.jsonl.lock` (tools/unattended.ts:659-669), the lock file that `answer` and `take-answers` take. With the read moved in front of the lock in a scratch copy, the test of S10 goes red.
- Every path on which `reply` fails is before the write: the command line, its form, the repository, the switch, the state file, the question's line, the manifest, the lock, the reasons and the line for no open integrator all come before `fs.appendFileSync` (tools/unattended.ts:666). A write that throws is refused with exit 1. After the write, a failed mail and a failed event line are each caught and print one line, the release of the lock swallows its errors, and the exit code is 0.

Negative control: 52 single changes of the built code in scratch copies outside the worktree, among them the refusals that this ticket adds, the switch lines, the argument forms, the order of the reasons, the lock, the mark in the cell, the label, the event line and S22; each turned the test of its scenario red, and the unchanged copy was green.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario S1 to S22 is implemented and verified, and no finding blocks it.
