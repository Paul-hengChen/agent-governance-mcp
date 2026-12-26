# e723-conductor-events

## Problem Statement
The conductor's notices exist only as lines in the conductor's window, so a program outside agc cannot pass them on to the human. With `conductorEvents` set to `true`, the conductor's script also writes each notice as one line of an event file in the git common directory. agc sends nothing itself.

## User Stories
- As the owner of a run, I want each of the conductor's notices in a file, so that a program I run can send them to me.
- As the author of such a program, I want a written contract for the file, so that I can read it without reading agc's code.

## Acceptance Criteria
Ticket: docs/tickets/E723.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16

The ticket is the contract. Every scenario carries its own verification line. This cut adds no scenario.

| scenario | tests by | built by |
|---|---|---|
| S1 | T-E723-01 | T-E723-05, T-E723-06 |
| S2 | T-E723-01 | T-E723-07 |
| S3 | T-E723-02 | T-E723-08 |
| S4 | T-E723-02 | T-E723-08 |
| S5 | T-E723-03 | T-E723-07 |
| S6 | T-E723-03 | T-E723-08 |
| S7 | T-E723-03 | T-E723-08 |
| S8 | T-E723-02 | T-E723-08 |
| S9 | T-E723-02 | T-E723-06 |
| S10 | T-E723-03 | T-E723-06 |
| S11 | T-E723-04 | T-E723-06 |
| S12 | command | T-E723-10 |
| S13 | command | T-E723-09 |
| S14 | command | T-E723-11 |
| S15 | command | T-E723-12 |
| S16 | T-E723-01 | T-E723-07 |

## Copy / Strings
The other `text` values of the event file are the lines that the script already prints; they do not change.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| event.notWritten | `conductor: event not written — <why>` | ticket E723, Context |
| event.runStarted | `run started — record <record>, target <branch>` | ticket E723, table of types |
| event.waveClosed | `wave <n> closed — <manifest>, pull request #<number>[, #<number>…]` | ticket E723, table of types |
| event.alive | `conductor alive — step <step>, wave <n>` | ticket E723, table of types |
| event.primaryMark | `<primary>` | ticket E723, Context |
| event.homeMark | `~` | ticket E723, Context |
| event.file | `agc-conductor-events.jsonl` | ticket E723, Context |
| event.prevFile | `agc-conductor-events.prev.jsonl` | ticket E723, Context |
| doc.sendsNothing | `agc itself sends nothing` | ticket E723, S12 and S13 |
| doc.notAnswered | `Nothing is answered through this file` | ticket E723, S13 |
| doc.tracker | `never posted to a tracker item by a tool` | ticket E723, S14 |
| doc.conductorHeading | `### The conductor — what it reads` | ticket E723, S12 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The command that starts a run and what it writes (ticket E726).
- The integrator's rule texts (ticket E725).
- Any program that reads the file, and an answer given through the file.
- A line for each ruling of an agent, a line for a wave whose facts are not met yet, and clearing the conductor's mailbox.
- `content/skill-conductor.md` and the description of its prompt.
- Switching `conductorEvents` on in this repository.

## Dependencies / Prerequisites
- No open question and no option for the human.
- No design file, so no Visual Structural Assertions section. The ticket and the record hold no external reference.
- Chain: architect, then qa-engineer, then sr-engineer, then code-reviewer. The architect hop is needed: the change spans three source modules (`tools/config.ts`, `tools/conductor.ts`, the new `tools/conductor-events.ts`) and adds a persisted data model that a program outside agc reads and that ticket E726 extends.
- No file outside the lane's owned set is needed.
- `dist/` is committed with its source. A build that changes any other `dist/` file is a batch stop.
- S15's `--cites` command runs after the commit.

## Constraints for the architect
- `test/fixtures/e466/harness.mjs` is outside the lane's owned set. Add no required member to `ConductorDeps` and keep the signatures and printed lines of the exported conductor functions.
- Lines can be written by two processes at once. `guards/file-lock.ts` exports an async `withFileLock` (import only). The rename at the start of a run, together with the run's first line, and the check for a question already written each need to happen under one lock.
- With the key not `true`, nothing is created, the lock file included.
- `findQuestions` in `tools/conductor.ts` returns the body with its white space collapsed, and neither the subject nor the time of the mail. The `question` line needs all three.
- `node scripts/check-no-comments.mjs --cites` fails when a changed or added file is cited a different number of times than at the base. The new *Artifact genealogy* entry of `docs/agent-map.md` therefore cites no line of a file this lane changes or adds, and the existing citations are moved, not added or removed.
- Settle in the architecture spec, before the tests are written, what the ticket leaves open: the type of `mail` and of `waiting[].why`, the order of the lines that one `check` adds, and the step an `alive` line names when the same `check` records `integrator-gone`.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E723-01 | qa-engineer: tests for the switch, the start of a run and a second open of the same run (S1, S2, S16) | none | 1 | `test/e723-conductor-events.test.mjs` |
| T-E723-02 | qa-engineer: tests for check, questions, the list and the machine paths (S3, S4, S8, S9) | T-E723-01 | 1 | `test/e723-conductor-events.test.mjs` |
| T-E723-03 | qa-engineer: tests for the waves of a run, problem lines, refusals and a line that cannot be written (S5, S6, S7, S10) | T-E723-02 | 1 | `test/e723-conductor-events.test.mjs` |
| T-E723-04 | qa-engineer: test for writers at the same moment, in a repository it makes in a temporary directory, and the list of expected red tests (S11) | T-E723-03 | 1 | `test/e723-events-concurrency.test.mjs` |
| T-E723-05 | sr-engineer: parse the `conductorEvents` key, only `true` counts (S1) | T-E723-04 | 5 | `tools/config.ts`, `dist/tools/config.*` |
| T-E723-06 | sr-engineer: new event file module: the switch, the two files, one whole numbered line under a lock, the path marks, the not-written line (S1, S9, S10, S11) | T-E723-05 | 5 | `tools/conductor-events.ts`, `dist/tools/conductor-events.*` |
| T-E723-07 | sr-engineer: the lines of a run: its start, the integrator, a closed wave, the fresh conductor, the reminder, its end (S2, S5, S16) | T-E723-06 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E723-08 | sr-engineer: the lines of check, questions, the list, problems and refusals (S3, S4, S6, S7, S8) | T-E723-07 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E723-09 | sr-engineer: the contract document, its part about the event file (S13) | T-E723-08 | 1 | `docs/bridge-contract.md` |
| T-E723-10 | sr-engineer: the config document: the key's row and part, the conductor's part and its three links (S12) | T-E723-09 | 1 | `docs/config.md` |
| T-E723-11 | sr-engineer: the tracker sentence, the source layout line and the link (S14) | T-E723-09 | 3 | `docs/ticket-format.md`, `docs/architecture.md`, `README.md` |
| T-E723-12 | sr-engineer: the architecture map: the new artifact and every moved line citation, last build task (S15) | T-E723-10, T-E723-11 | 1 | `docs/agent-map.md` |
