# Tests — e572-own-ticket-from-branch (T-E572-01)

Placement: new file `test/e572-own-ticket-unparsed.test.mjs`, per the dispatch brief's Test-file placement line
(creation pre-authorized). `test/e471-ticket-bookkeeping.test.mjs` and `test/e500-check-rebaseline.test.mjs` left
unedited: their OUT matchers accept `OUT  <path>  …`, and their working trees equal the branch tip.

## Scenario → Test Map
- S1 → test/e572-own-ticket-unparsed.test.mjs — `S1 — The second ticket file of a multi-ticket lane does not parse`
- S2 → test/e572-own-ticket-unparsed.test.mjs — `S2 — The branch copy decides, not the working tree`
- S3 → test/e572-own-ticket-unparsed.test.mjs — `S3 — A multi-ticket lane whose ticket files parse`

## Open Interface Details
- Two-ticket 票 cell written `TL、TM` (`ticketIds` splits on `,，、`); TM is a fixture ticket derived from TL.
- Unparsable form: a `## Notes` section after `## Added during build` (the E565.md case). The expected reason's
  parse problem is taken from the exported `parseTicketFile` (dist/tools/ticket-file.js), so the test pins the
  check.out-unparsed shape and the `lookupTicketFiles` message prefix, not the parser's wording.
- S1 also pins check.out-unparsed-forbidden (TM.md added to la's 禁止 cell) and that an unparsed own ticket file
  the branch does not change prints nothing (both from the spec's fixed behaviour).
- S1/S2 assert the unparsed file is absent from the `implicit ticket-file bookkeeping:` line and the summary counts
  1 out of bounds.

## Red Reasons
- S1: bare `OUT  docs/tickets/TM.md` (and `OUT  docs/tickets/TM.md  (禁止: docs/tickets/TM.md)`) — the parse reason
  is not printed. The "branch does not change it" subtest is green (today's behaviour, kept as a pin).
- S2: own ticket files read from the --repo working tree — branch-unparsed/tree-parsing gives exit 0; the reverse
  gives exit 1 with a bare OUT line.
- S3: green now — the fixture's working tree equals the branch tip and both files parse, so today's working-tree
  read gives the same result; kept as the regression pin for T-E572-02's switch to branch reads.

CI runnability: headless, temp repos under os.tmpdir(), no human interaction.
