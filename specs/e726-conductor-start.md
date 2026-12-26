# e726-conductor-start

## Problem Statement
A run starts only when a person opens a window in the primary checkout, invokes the `conductor` prompt and sends the record's path. The human wants to start an approved run from a chat program with nobody at the computer. That program is outside agc, so the conductor's script needs one command for it to call, `start`, that makes the checks, opens the conductor's window, gives it the record and says what happened.

## User Stories
- As the owner of an approved record, I want to start its run from a program of mine, so that I need not be at the computer.
- As the author of that program, I want one command with three results and a written contract, so that I can pass the answer on without reading agc's code.

## Acceptance Criteria
Ticket: docs/tickets/E726.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22, S23, S24, S25, S26, S27, S28

The ticket is the contract. Every scenario carries its own verification line. This cut appends S20, S21 and S22 under `## Added during build`; qa-engineer appended S23 to S28 there, S25 to S28 after the first review.

| scenario | tests by | built by |
|---|---|---|
| S1 | T-E726-01 | T-E726-11 |
| S2 | T-E726-02 | T-E726-08 |
| S3 | T-E726-02 | T-E726-08 |
| S4 | T-E726-03 | T-E726-09 |
| S5 | T-E726-03 | T-E726-11 |
| S6 | T-E726-04 | T-E726-09 |
| S7 | T-E726-05 | T-E726-10 |
| S8 | T-E726-05 | T-E726-10 |
| S9 | T-E726-01 | T-E726-09 |
| S10 | T-E726-03 | T-E726-11 |
| S11 | T-E726-06 | T-E726-07, T-E726-11 |
| S12 | T-E726-05 | T-E726-07, T-E726-09 |
| S13 | command | T-E726-12 |
| S14 | command | T-E726-12 |
| S15 | command | T-E726-13 |
| S16 | command | T-E726-14 |
| S17 | T-E726-04 | T-E726-09 |
| S18 | T-E726-04 | T-E726-09 |
| S19 | T-E726-02 | T-E726-08 |
| S20 | T-E726-03 | T-E726-11 |
| S21 | T-E726-04 | T-E726-09, T-E726-10 |
| S22 | T-E726-05 | T-E726-10 |
| S23 | T-E726-03 | T-E726-09, T-E726-11 |
| S24 | T-E726-05 | T-E726-09 |
| S25 | T-E726-05 | T-E726-10 |
| S26 | T-E726-05 | T-E726-09 |
| S27 | T-E726-03 | T-E726-11 |
| S28 | T-E726-03 | T-E726-09 |

## Copy / Strings
Sentences that `precheck` already prints are reused and do not change.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| usage.startPart | `\| start --record <record> [--by <label>]` (between the `precheck` part and `\| close`) | ticket E726, Context |
| start.started | `started conductor — window <id>, record <record>` | ticket E726, table of results |
| start.badPath | `conductor: start takes a record path of letters, digits, ".", "_", "-" and "/", relative to the repository root` | ticket E726, Context |
| start.badLabel | `conductor: start takes a label of 1 to 64 letters, digits, ".", "_", "-", "@" and ":"` | ticket E726, Context |
| reason.notRepo | `this directory is not inside a git repository` | ticket E726, table of reasons |
| reason.underWay | `a run is under way — record <record>, wave <n>, step <step>` | ticket E726, table of reasons |
| reason.earlierStart | `an earlier start is not finished — conductor window <id>, record <record>` (without the window while the note names none) | ticket E726, table of reasons |
| reason.sameRecord | `<record> is the record of the run that ended last; a conductor does not open it a second time` | ticket E726, table of reasons |
| reason.notClosed | `the run before is not closed — <manifest>; something there still waits for the human` | ticket E726, Context |
| reason.laneWaits | `a lane of the run before still waits — <manifest>, lane <lane>: <id> <status>` (tickets of one lane separated by `; `) | ticket E726, Context |
| reason.noFastForward | `the checkout cannot be fast-forwarded to origin/<branch>: <git's first line>` | ticket E726, Context |
| reason.notInCheckout | `<record> is not in this checkout; fix: bring the checkout up to date with origin/<branch>, or merge the record into <branch>` | ticket E726, table of record reasons |
| reason.noApproval | `<record> holds no approval row decided by human` | ticket E726, table of record reasons |
| reason.noTicketFile | `ticket <id> has no file in <ticket directory>` | ticket E726, table of record reasons |
| reason.allDone | `every ticket of <record> is done` | ticket E726, table of record reasons |
| reason.window | `conductor window <id>: <why>` | ticket E726, Context |
| event.runStartedBy | `run started — record <record>, target <branch>, by <label>` (the `, by <label>` part only when a label was given) | ticket E726, Context |
| start.note | `agc-conductor-start.json` | ticket E726, Context |
| state.startedBy | `startedBy` | ticket E726, Context |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The program that calls the command, and every check of who may call it.
- Answering a question or ratifying a ruling from outside; `claude -p`; a start without iTerm2.
- `precheck`, the text served to the conductor and the description of its prompt.
- The hand-over that spec-workshop gives the human after an approval.
- Closing the last conductor's window of a finished run.
- Any edit of `tools/lane-launch.ts`, `tools/fanout-*.ts` or any other source file outside the two the lane owns.

## Dependencies / Prerequisites
- E723 and E724 are merged into the base. No open question and no option for the human.
- No design file, so no Visual Structural Assertions section. The ticket and the record hold no external reference to fetch.
- Chain: qa-engineer, then sr-engineer, then code-reviewer. Architect is not needed: the change stays in two existing source modules (`tools/conductor.ts`, `tools/conductor-events.ts`); the two things it persists (a short-lived note and one optional state field) have their fields and life cycle fixed by the ticket. The note's JSON key names are an interface detail that qa-engineer pins and records.
- `dist/` is committed with its source. A build that changes any other `dist/` file is a batch stop.
- Run `npm run build` in the worktree first, and `npm audit --audit-level=high` after a build.

### Lane notes from the fan-out manifest
- **Path.** The v5 chain, with no ready patch. qa-engineer first writes the tests from the scenarios and writes `qa_reports/expected-red_e726-conductor-start.txt`; sr-engineer builds to the tests and changes none of them; code-reviewer judges, runs the ticket's command scenarios, writes PASS and calls `tw_complete_task`. Where the ticket gives exact text, copy it.
- **Task size.** At most 5 files and 300 lines a task; larger new code or test files are split over several tasks, each checked. Every acceptance criterion has a build task.
- **Test fixture.** `test/fixtures/e466/harness.mjs` is a test file and belongs to qa-engineer. The new usage line goes there, and the existing tests that turn red because of it go on the expected-red list: `test/e466-window-state.test.mjs`, `test/e488-conductor-target.test.mjs`, `test/e490-wave-done-host.test.mjs`, `test/e699-answer.test.mjs`, `test/e704-conductor-precheck.test.mjs`.
- **Windows and repositories.** Every test uses a stand-in window driver and temporary repositories. No test opens a real iTerm2 window, and none reads or writes this machine's `.git/agc-conductor*`: a run is using them.
- **Line numbers.** The ticket's numbers are those of `06eb4875`; E723 moved `tools/conductor.ts` and `docs/config.md`, so find the code by content.
- **E723 interfaces (merged).** `openConductorEvents`, `ConductorEventLog.begin` / `.add`, `runStartedEvent`. `beginsRun` (`tools/conductor.ts`) and `pathMarker` (`tools/conductor-events.ts`) are not exported, and `RunStarted` has no `by` or `window` field; this lane handles both.
- **Config document.** The sentence that says who reads `unattendedAfterMinutes` also names `check`, which reads the key when `conductorEvents` is on.
- **Architecture map.** Its line citations are corrected in the last build task; S16's `--cites` runs after the commit.
- **Cut approval.** The `approval` cell of the lane is empty (manifest tier): after the integrator's mailbox pre-review returns `close` on the cut, the coordinator writes `cut_approved: true` with the `pending_notes` line `cut-approved: manifest-tier (specs/fanout-e723-e726.md, Decisions <date of the row that approves the cut>)`. The Gate Summary holds no option and no needs-human-ruling item; if one turns up, the ticket stops.
- **Mail.** The cut pre-review mail is `type: proposal` and its `re:` holds `cut` (for example `re: cut e726`). No progress mail for each hop: mail only for a problem, the cut, a stop and the final report.
- **Comments and git.** No comments in code or tests (`check:no-comments`). No `git commit --amend`; add a follow-up commit. Every commit title carries E726.
- **Trial edits** go through `node bin/agc-init.mjs trial`, never `git checkout --`.
- **Before the end.** grep the evidence files for absolute paths. Before the final report run `node scripts/lane-status.mjs --lanes e726` and confirm that the `covers:` line of the last PASS evidence lists only the completed task ids, with no explanation after them.
- **Full suite** runs after the commit, with no untracked file, as `node scripts/test-lock.mjs -- npm test` (the addendum gives code-reviewer's three-step form).

### Constraints for the build
- Both source files are already there; no new source file is inside the ticket's allowed paths.
- Add no required member to `ConductorDeps`, and keep the signatures and printed lines of the exported conductor functions: existing tests build their own deps.
- `startedBy` is left out of the state file when there is none.
- The form of the path and of the label is checked before anything is read or written, and the form of the record's path from the repository root before `loadConfig` or the event log is touched (`loadConfig` can upgrade an old config file).
- `start` reads nothing of a remote branch before its fetch, the run's config for the pull-request host and the launch options included. `precheck` reads the host's config before it fetches, so its order cannot be taken over as it is.
- The note is created exclusively and is never half written. Checking that it is still there and writing the window's id into it cannot interleave with an `open --record` that reads and removes it (`withFileLock` of `guards/file-lock.ts`, import only).
- No exception leaves `start`: an unexpected error is a `not ready — …` line with exit 1, its paths marked like every other line.
- `start` is not one of the commands that write a `refused` event.
- In `docs/bridge-contract.md` the existing part about the event file also changes: `run-started` is written by a passed `start` as well and can carry `window` and `by`; a start begins a new file; and after a start the conductor's own `list` line goes into the new file, not into that of the run before.
- In `docs/agent-map.md` citations of a changed file are moved, never added or removed (`check-no-comments.mjs --cites` counts them). The event file's entry says its writer writes at the conductor's commands; it now writes at `start` too.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E726-01 | qa-engineer: the new usage line and shared start helpers in the fixture; tests for a start that passes and for a wrong command line (S1, S9) | none | 2 | `test/fixtures/e466/harness.mjs`, `test/e726-conductor-start.test.mjs` |
| T-E726-02 | qa-engineer: tests for what `open --record` does with a start, a hand start and a second open (S2, S3, S19) | T-E726-01 | 1 | `test/e726-conductor-start.test.mjs` |
| T-E726-03 | qa-engineer: tests for a run under way, an earlier start and a window or session that fails (S4, S5, S10, S20) | T-E726-02 | 1 | `test/e726-conductor-start.test.mjs` |
| T-E726-04 | qa-engineer: tests for the run before, the same record and local knowledge files (S6, S17, S18, S21) | T-E726-03 | 1 | `test/e726-conductor-start.test.mjs` |
| T-E726-05 | qa-engineer: tests for the record, the fast-forward and the machine paths (S7, S8, S12, S22) | T-E726-04 | 1 | `test/e726-conductor-start.test.mjs` |
| T-E726-06 | qa-engineer: tests for the event file of a start, and the expected-red list with the five existing test files (S11) | T-E726-05 | 1 | `test/e726-conductor-start-events.test.mjs` |
| T-E726-07 | sr-engineer: event module: `run-started` takes a window and a label, and the path marker is exported (S11, S12) | T-E726-06 | 4 | `tools/conductor-events.ts`, `dist/tools/conductor-events.*` |
| T-E726-08 | sr-engineer: the start note and `startedBy`; `open --record` takes a start over, sets the window fields anew or continues the run (S2, S3, S19) | T-E726-07 | 4 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E726-09 | sr-engineer: the `start` command: usage line, path and label forms, marked output, the fetch and the first table of reasons (S4, S6, S9, S12, S17, S18, S21) | T-E726-08 | 4 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E726-10 | sr-engineer: the fast-forward and the reasons about the record (S7, S8, S21, S22) | T-E726-09 | 4 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E726-11 | sr-engineer: claim the note, open the window, start the session, handle a failed or overtaken start, write the first event and report (S1, S5, S10, S11, S20) | T-E726-10 | 4 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E726-12 | sr-engineer: contract document: starting a run, before the first start, and the event-file part (S13, S14) | T-E726-11 | 1 | `docs/bridge-contract.md` |
| T-E726-13 | sr-engineer: config document: the conductor's part and the part about windows (S15) | T-E726-12 | 1 | `docs/config.md` |
| T-E726-14 | sr-engineer: architecture map: the second entry of the conductor and every moved citation, last build task (S16) | T-E726-13 | 1 | `docs/agent-map.md` |
