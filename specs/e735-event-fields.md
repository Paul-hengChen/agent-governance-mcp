# e735-event-fields

## Acceptance Criteria

Ticket: docs/tickets/E735.md

S1, S2, S3, S4, S5, S6, S7

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S3 | T-E735-01 | T-E735-03, T-E735-05 |
| S4 | T-E735-02 | T-E735-03, T-E735-04, T-E735-05 |
| S5, S6 | `command` | T-E735-06 |
| S7 | `command` | T-E735-07 |

## Copy / Strings

No line that `check` or `list` prints changes. The strings below are names in the event file and words in the subject of a mail.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| question-fields | `asked`, `manifest`, `ticket`, `topic` | ticket E735, Context, the `question` line |
| list-fields | `rulings`, `checks` | ticket E735, Context, the `list` line |
| check-entry-keys | `ticket`, `scenarios` | ticket E735, Context, the `list` line |
| subject-manifest | `manifest=<path>` | ticket E735, Context, the subject of a question's mail |
| subject-ticket | `ticket=<id>` | ticket E735, Context, the subject of a question's mail |
| subject-topic | `topic=<topic>` | ticket E735, scenario S6 |
| subject-example | `question timed manifest=specs/fanout-e745.md ticket=E745` | ticket E735, Context, the subject of a question's mail |
| subject-stop | `question` | ticket E735, Context, the mail of a stop with no question to put |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | feature has no visual literals | authored-here: no design source |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- Batch lane `e735` of `specs/fanout-e735-e737.md`, wave 1. The lane holds E735, E736 and E737 one after the other; this spec is E735 only. It waits for no other ticket.
- Line numbers in the ticket are of `main` @ `de414745`. No file under `tools/` or `test/`, and neither `docs/bridge-contract.md` nor `docs/unattended-mode.md`, differs between that commit and the lane's base `67489c23`. `docs/agent-map.md` gained lines in between: find its citations by searching, not by the line of the map.
- `conductor.mjs` reads and writes the primary checkout from any worktree. Never run its `reply`, `answer`, `check` or `list` in this worktree or in the primary checkout: run them only in the fixture repositories of the tests or in a scratch git repository.
- The citations of changed files in `docs/agent-map.md` change their line numbers only. None is added and none is removed, and a new sentence that mentions such a file carries no line number.
- Expected red from the commit of the tests until the code is built: the new tests for S1 to S4, and S3, S4, S8 and S9 of `test/e723-conductor-events.test.mjs`. The titles of those four stay, because the finished ticket E723 names them.
- The new test file may import `test/fixtures/e466/harness.mjs` and does not change it: that file is not among the ticket's allowed paths.
- The note on `deadline` below the table of types in `docs/bridge-contract.md` says today that the word `timed` is looked for in the subject. T-E735-06 makes it say that the word is read in front of `topic=` only, so that the note stays true.
- The text served to the integrator (`content/**`) does not change.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E735-01 | qa-engineer: tests of the question line (S1, S2, S3) | none | 1 | `test/e735-event-fields.test.mjs` |
| T-E735-02 | qa-engineer: test of the list line (S4), the new fields in the whole-line expectations of the E723 tests, the expected-red list | T-E735-01 | 2 | `test/e735-event-fields.test.mjs`, `test/e723-conductor-events.test.mjs` |
| T-E735-03 | sr-engineer: the four question fields and the two list fields in the types of the lines, optional until T-E735-05 writes them so that each task builds; build | T-E735-02 | 5 | `tools/conductor-events.ts`, `dist/tools/conductor-events.*` |
| T-E735-04 | sr-engineer: `list` hands the ruling numbers and the waiting checks to its caller, printed text unchanged (S4); build | T-E735-03 | 5 | `tools/unattended.ts`, `dist/tools/unattended.*` |
| T-E735-05 | sr-engineer: `check` reads the words of the subject into the question line, and the list line carries `rulings` and `checks` (S1, S2, S3, S4); build | T-E735-04 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E735-06 | sr-engineer: the two rows and the notes of the contract document, and the subject rule in *Asking and waiting* (S5, S6) | T-E735-05 | 2 | `docs/bridge-contract.md`, `docs/unattended-mode.md` |
| T-E735-07 | sr-engineer: correct the citations of the architecture map that the change moved (S7) | T-E735-06 | 1 | `docs/agent-map.md` |
