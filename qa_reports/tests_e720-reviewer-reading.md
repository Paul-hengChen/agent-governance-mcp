# Tests of e720-reviewer-reading

Placement: the dispatch brief named `test/e720-reviewer-reading.test.mjs` and authorized its creation, and named the older `test/e481-ticket-reviewer.test.mjs`.

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S1 | `test/e720-reviewer-reading.test.mjs` | S1: The served SOP tells the reviewer how much of a file to open |
| S2 | none | the ticket's command, run by the judge |

The older test S4 of `test/e481-ticket-reviewer.test.mjs` pins the SOP byte for byte. Only the element of `SOP_COPY` that holds line 16 of the SOP changed: it takes the same two sentences and one space. Its title and `S4.why` are as they were.

The `Verification:` line of S1 in `docs/tickets/E720.md` still reads `automated test`: the ticket file is not among the files the brief allows this step to change. The line that maps S1 to its test, for whoever may edit it:

`- Verification: test test/e720-reviewer-reading.test.mjs — S1: The served SOP tells the reviewer how much of a file to open`

## Open Interface Details

None. The ticket gives the wording and its place.

## Red Reasons

- S1 of `test/e720-reviewer-reading.test.mjs`: the paragraph that opens the checks does not hold the two sentences yet.
- S4 of `test/e481-ticket-reviewer.test.mjs`: the copy of the SOP holds the two sentences and `content/skill-ticket-reviewer.md` does not yet.
