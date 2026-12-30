# e750-record-of — look up the approved record that holds a ticket

## Acceptance Criteria

Ticket: docs/tickets/E750.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S7, S10, S11 | T-E750-01 | T-E750-03 |
| S3, S4, S5, S6, S8, S9, S12, S13, S19 | T-E750-02 | T-E750-03 |
| S14, S15, S16, S17, S20 | `command` | T-E750-04 |
| S18 | `command` | T-E750-05 |

## Copy / Strings

The reasons that `start` prints already (outside a repository, a fetch that failed, a ticket with no file) and the
target lines are reused as they are and are not listed.

| string id | exact text | source |
|---|---|---|
| usage-tail | ` \| take-answers [--manifest <manifest>] \| record-of --ticket <id>` | ticket Context, *The command* |
| bad-id | `conductor: record-of takes a ticket id of 1 to 64 letters, digits, ".", "_" and "-"` | ticket Context, *The command line* |
| record-line | `record <path>` | ticket Context, result table |
| ticket-line | `ticket <id> — wave <n>, <status>` | ticket Context, result table |
| status-no-file | `no file` | ticket Context, *The command* |
| status-none | `no status` | ticket Context, *The command* |
| reason-status | `ticket <id> has status <status>; a run is started only for a ticket that is not started` | ticket Context, step 4 |
| reason-no-status | `ticket <id> has no status; a run is started only for a ticket that is not started` | ticket Context, step 4 |
| reason-no-record | `no approved record holds ticket <id>` | ticket Context, step 5 |
| reason-several | `ticket <id> is in <n> approved records; name one of them` | ticket Context, step 5 |

The title rule for a tracker item and the wording of the four documents are given in the ticket (Context, *Documents*,
and scenarios S14 to S18 and S20).

## Visual Tokens

| token id | property | value | source |
|---|---|---|---|
| N/A | — | the feature has no visual properties | authored-here: command-line output and documents only |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Visual Structural Assertions

N/A: the ticket has no design file.

## Dependencies / Prerequisites

- No blocking ticket. One lane, one wave.
- Scope of the lane: `record-of` (a look-up that starts nothing) and the four documents. No change to `start`,
  `precheck` or `open`, no run of one ticket alone, no connection to a tracker, no change to the served spec-workshop
  text, and no try with a chat program before the merge.
- The ticket's line numbers are those of `main` at `77b8f04d`. Up to the lane's base only documents changed; code and
  tests are the same.
- Expected red after the usage line of `test/fixtures/e466/harness.mjs` changes and before the build: seven existing
  tests, one in each of `test/e466-window-state.test.mjs`, `test/e488-conductor-target.test.mjs`,
  `test/e490-wave-done-host.test.mjs`, `test/e699-answer.test.mjs`, `test/e704-conductor-precheck.test.mjs`,
  `test/e726-conductor-start.test.mjs` and `test/e736-reply.test.mjs`, plus the new tests. None of the seven files
  changes.
- Risk of a test that is green before the build: today `record-of` prints the usage line, exits 2 and writes nothing.
  The tests of S3 and S19 therefore assert the exit code and the output, not only that nothing was written or opened.
- The id is handed to git in no argument (S11; ticket Context, *The id stays inside the command*).
- The map cites lines of `tools/conductor.ts`, the last of them in the range that ends at line 1160. New code placed
  behind the cited lines, new sentences included, moves no citation; any citation that does move is corrected in
  T-E750-05. The new point in `docs/ticket-format.md` moves the lines the map cites as `docs/ticket-format.md:297-299`.
  The map's entry of the conductor gets no new line citation.
- No architect hop: one source file, no new data model, and the command's interface is fixed by the ticket.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E750-01 | qa-engineer: new usage line in the fixture; tests for S1, S2, S7, S10, S11 (which record is found and where it is read) | none | 2 | `test/fixtures/e466/harness.mjs`, `test/e750-*.test.mjs` |
| T-E750-02 | qa-engineer: tests for S3, S4, S5, S6, S8, S9, S12, S13, S19 (reasons, command line, what is left alone) | T-E750-01 | 2 | `test/e750-*.test.mjs` |
| T-E750-03 | sr-engineer: `record-of --ticket <id>` in the conductor script and its built files | T-E750-02 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E750-04 | sr-engineer: contract part and *Who may start*, title of a created item, sentence in the config document (S14, S15, S16, S17, S20) | T-E750-03 | 3 | `docs/bridge-contract.md`, `docs/ticket-format.md`, `docs/config.md` |
| T-E750-05 | sr-engineer: conductor entry of the architecture map and moved line citations (S18) | T-E750-04 | 1 | `docs/agent-map.md` |
