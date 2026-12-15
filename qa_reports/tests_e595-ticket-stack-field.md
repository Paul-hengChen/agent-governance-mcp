# Tests — e595-ticket-stack-field (qa-engineer, T-E595-01, T-E595-02)

Placement branch: dispatch brief `Test-file placement` line (create `test/e595-ticket-stack-field.test.mjs`,
re-baseline `test/e422-ticket-file.test.mjs` AC1). One file holds all e595 scenario tests; every fixture is built
in os.tmpdir() at runtime (no fixture directory, no document read).

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e595-ticket-stack-field.test.mjs | S1: with no defaultStack, the active ticket's stack: fixture puts the fixture pack's marker text in the sr-engineer, qa-engineer and code-reviewer SOPs on both paths |
| S2 | test/e595-ticket-stack-field.test.mjs | S2: with defaultStack fixture-a and the active ticket's stack: fixture-b, the sr-engineer SOP holds the fixture-b marker text and not the fixture-a text on both paths |
| S3 | test/e595-ticket-stack-field.test.mjs | S3: with defaultStack fixture-a, an active_feature with no ticket id, an active ticket with no stack: field, and no ticket file with that id each give the sr-engineer SOP the fixture-a marker text on both paths |
| S4 | test/e595-ticket-stack-field.test.mjs | S4: a ticket with stack: default (built-in pack) and one with stack: fixture (workspace .current/stack-fixture.md) are both reported ok and the checker exits 0 |
| S5 | test/e595-ticket-stack-field.test.mjs | S5: stack: appel (no pack anywhere) and stack: a/../../x (not a stack name) each get a problem line naming the value and the checker exits 1 |
| S6 | — (command scenario) | judge runs `node scripts/check-tickets.mjs templates/ticket.md` (exit 0) |
| S7 | test/e595-ticket-stack-field.test.mjs | S7: with the primary's .current/ git-ignored, agc feature start copies .current/stack-fixture.md into the lane byte for byte; with it not ignored, no stack file is copied |
| re-baseline | test/e422-ticket-file.test.mjs | AC1 the exported field list names the nine documented fields and only source and stack are optional (renamed from "...eight documented fields and only source is optional") |

Ticket `docs/tickets/E595.md`: the `Verification: automated test` line of S1–S5 and S7 now names its test
(verification lines only; precedent E594's qa commit 17cbf8c0). S6 keeps its command line.

## Open Interface Details
- Workspace for both render paths is a git-less temp dir, so the handoff is written by `FileHandoffStorage.writeState`
  at the primary-lane path; active_feature `e900-demo` matches ticket id `E900` (case-insensitive per change 3).
- Ticket files live in the default ticket directory `docs/tickets/` of the temp workspace (no `ticketDir` key).
- Checker scenarios run `scripts/check-tickets.mjs` with `cwd` = the temp workspace (D4: the workspace is the cwd),
  passing the ticket files as relative paths; problem lines are asserted as `check-tickets: <file>: <Copy string>`
  using check.stack-name / check.stack-no-pack verbatim.
- S5 plants `.current/stack-a/` and a root `x.md` so a path lookup of the bad value would find a file; the test
  requires exactly one problem (the name-rule line) for that ticket and a summary of 2 problems.
- S7 reuses the e429 fixture shape (`agc feature start e9-x --path <tmp>`), checks the start.stack-copied line and a
  clean lane status; the not-ignored repo leaves the stack file untracked.

## Red Reasons
- e422 AC1: `TICKET_FIELDS` has eight names, no `stack` (D2 not built).
- S1, S2: no `resolveTicketStack`; both paths read only `defaultStack`, so the ticket's pack markers are absent (D5/D6).
- S3: GREEN now — the fallback to `defaultStack` already exists (E594); kept as the regression guard for D5/D6
  (each case holds a fixture-b ticket that a non-active-ticket lookup would wrongly pick). Not in the manifest.
- S4, S5: checker reports `unknown field "stack"` (D2–D4 not built).
- S7: `agc feature start` copies only `.current/.config.json` (D7 not built).

## CI Runnability
Headless: node --test, temp dirs, local git only; no human interaction.
