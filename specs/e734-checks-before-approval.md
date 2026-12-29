# e734-checks-before-approval

## Acceptance Criteria

Ticket: docs/tickets/E734.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10

| scenario | tested by | built by |
|---|---|---|
| S1, S3 | T-E734-01 | T-E734-03 |
| S2, S4, S5 | T-E734-01 | holds already (T-E734-03 keeps them) |
| S6, S7 | `command` | T-E734-04 |
| S8 | T-E734-02 | T-E734-04 |
| S9 | `command` | T-E734-02 (the cap), T-E734-04 (the text) |
| S10 | `command` | T-E734-05 |

## Copy / Strings

The three longer texts are the blocks of the ticket's Context that are fenced with four backticks. They are copied out of the ticket file by a command and never retyped, so they are named here and not quoted again.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| checker-problem | `scenario <id> is verified by a test but reads <documents>; a test never reads a document, verify it by a command` | ticket E734, Context part 1 |
| format-checker-paragraph | the first four-backtick block of the ticket | ticket E734, Context part 1 |
| format-decided-case-section | the second four-backtick block of the ticket | ticket E734, Context part 2 |
| format-interface-detail | `the ticket leaves open` (in place of `the scenarios leave open`) | ticket E734, Context part 2 |
| sw-step5-sentences | the third four-backtick block of the ticket | ticket E734, Context part 3 |
| map-four-lines | the four replacements of the ticket's list | ticket E734, Context part 4 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | feature has no visual literals | authored-here: no design source |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- Batch lane `e734` of `specs/fanout-e734.md`, wave 1; it waits for no other lane.
- Line numbers in the ticket are of `main` @ `331dbe09`. The four map lines of Context part 4 and the lines of the ticket format that the ticket cites still hold what the ticket says at the lane's base `5e3339a8`.
- The new cap is 17418 characters, up from 16469. Both were measured at the base, the new one with the third block put into step 5 in memory.
- The run of sentences in `test/e481-ticket-reviewer.test.mjs` gets the new sentences; the title of that test stays, because a finished ticket names it.
- S5 of `test/e516-spec-workshop-git-grant.test.mjs` and S12 of `test/e719-context-budget.test.mjs` are red from the commit of the tests until the text is changed. They go on the expected-red list and neither file is edited.
- In `docs/agent-map.md` only the four handwritten lines change; `npm run agent-map` produces no diff.
- Out of this lane: a ninth check of ticket-reviewer, how pm and qa-engineer add a scenario in the lane, the ticket that an agent ruling writes, and any rewrite of a finished ticket.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E734-01 | qa-engineer: tests of the ticket checker (S1, S2, S3, S4, S5) | none | 1 | `test/e734-ticket-checker.test.mjs` |
| T-E734-02 | qa-engineer: test of the served step 5 (S8), the new cap, title and message (S9), the run of sentences, the expected-red list | T-E734-01 | 3 | `test/e734-spec-workshop-search.test.mjs`, `test/context-budget.test.mjs`, `test/e481-ticket-reviewer.test.mjs` |
| T-E734-03 | sr-engineer: `check-tickets` reports a test scenario that has a document read (S1, S3), build | T-E734-02 | 5 | `tools/ticket-file.ts`, `dist/tools/ticket-file.*` |
| T-E734-04 | sr-engineer: copy the paragraph, the section and the changed words into the ticket format, and the sentences into step 5 (S6, S7, S8, S9) | T-E734-03 | 2 | `docs/ticket-format.md`, `content/skill-spec-workshop.md` |
| T-E734-05 | sr-engineer: the four lines of the architecture map (S10) | T-E734-04 | 1 | `docs/agent-map.md` |
