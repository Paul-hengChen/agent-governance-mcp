# e735-e737-reply-tells-conductor

## Acceptance Criteria

Ticket: docs/tickets/E737.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10

| scenario | tested by | built by |
|---|---|---|
| S1 | T-E737-01 | T-E737-03, T-E737-04 |
| S2, S3 | T-E737-01 | T-E737-04 |
| S4, S5 | T-E737-02 | T-E737-04 |
| S6 | `command` | T-E737-05 |
| S7 | `command` | T-E737-06 |
| S8 | `command` | T-E737-06, T-E737-07 |
| S9, S10 (added during build) | T-E737-02 | T-E737-04 |

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| line-typed | `接手調節 <manifest>，有回覆待處理` | ticket E737, Context, *When the script tells a conductor* |
| told | `told conductor — window <id>, replies of <manifest>` | ticket E737, Context, the table of cases |
| opened | `opened conductor — window <id>, for the replies of <manifest>` | ticket E737, Context, the table of cases |
| not-opened | `conductor not opened — <why>; open a conductor session by hand` | ticket E737, Context, the table of cases (the sentence exists today) |
| why-window | `conductor window <id>: <why>` | ticket E737, scenario S4 (the sentence exists today) |
| being-opened | `conductor being opened — it takes this reply too` | ticket E737, Context, *Two replies close together* |
| state-not-written | `conductor: state not written — <why>` | ticket E737, scenario S9 |
| event-type | `conductor-told` | ticket E737, Context, the table of cases |
| note-file | `agc-conductor-replies.json` | ticket E737, Context, *Two replies close together* |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | feature has no visual literals | authored-here: no design source |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- Batch lane `e735` of `specs/fanout-e735-e737.md`, wave 1; this is the last of its three tickets. E735 and E736 are built and reviewed on this branch.
- Line numbers in the ticket are of `main` @ `de414745`. E735 and E736 moved lines: find a place by its name or its text.
- What E736 left to build on: `conductorReply` in `tools/conductor.ts` ends with the one place that prints the line of `answer`, after the event line, with the lock of the reply store released (`specs/e735-e736-reply-command-architecture.md`, *Where E737 goes on*).
- `tools/unattended.ts` is not in the cut: at step `done` for the recorded run's manifest the stored reply already carries the line of `answer` and no mail has gone out, so the caller only has to leave that line unprinted.
- Never run `conductor.mjs` `reply`, `answer`, `check` or `list` in this worktree or in the primary checkout: they write to the real reply store and event file and can type into real windows. Run them only in the fixture repositories of the tests or in a separate scratch git repository.
- The number of `file:line` citations of each changed file in `docs/agent-map.md` does not change: only line numbers move, and a new sentence names a file without a line number. `npm run agent-map` produces no diff.
- Expected red from the commit of the tests until the code is built: tests of `test/e737-reply-tells-conductor.test.mjs` only. No scenario of E736 fixes what `reply` prints at step `done`, and no test under `test/e736-*` records a run at that step.
- For the blueprint, which settles these before the tests are written: how two `reply` processes can never both decide to open, one that read the state file before the other finished included; the order between recording the window and removing the note, and that a `reply` removes only its own note; what makes a run "the same run"; the form of the note, which the five-minute case of S5 meets; and that a failure after the reply is stored, a file that cannot be written included, still ends with exit 0.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E737-01 | qa-engineer: tests of telling the conductor, starting a fresh one, and telling nobody (S1, S2, S3) | none | 1 | `test/e737-reply-tells-conductor.test.mjs` |
| T-E737-02 | qa-engineer: tests of the failed cases and of two replies close together (S4, S5), the expected-red list | T-E737-01 | 1 | `test/e737-reply-tells-conductor.test.mjs` |
| T-E737-03 | sr-engineer: the `conductor-told` line type of the event file (S1); build | T-E737-02 | 5 | `tools/conductor-events.ts`, `dist/tools/conductor-events.*` |
| T-E737-04 | sr-engineer: at step `done`, `reply` tells the run's conductor or starts one, under the note of an open (S1, S2, S3, S4, S5); build | T-E737-03 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E737-05 | sr-engineer: the rule for the conductor in the unattended rules (S6) | T-E737-04 | 1 | `docs/unattended-mode.md` |
| T-E737-06 | sr-engineer: the answering part and table of types of the contract document, and the two sentences of the config document (S7, S8) | T-E737-05 | 2 | `docs/bridge-contract.md`, `docs/config.md` |
| T-E737-07 | sr-engineer: the conductor's line, the line on the deny rules and the moved citations of the architecture map (S8) | T-E737-06 | 1 | `docs/agent-map.md` |
