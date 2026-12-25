# e720-reviewer-reading

## Problem Statement
The ticket reviewer's SOP says what the reviewer may read and has it open each cited line, but not how much of a file to open. In the measured reviews, files read through the shell were a quarter to two fifths of the cache-read, and files already read were printed again after a compaction. The SOP gains two sentences that say what is read in full and how everything else is opened. What the reviewer checks does not change. Contract, reasons and measurements: the ticket file.

## User Stories
- As the ticket reviewer, I want my SOP to say how much of a file to open, so that my context holds what my judgement needs and nothing more.
- As the human who pays for the review, I want it to read less without checking less, so that it finds the same problems for fewer tokens.

## Acceptance Criteria
Ticket: docs/tickets/E720.md

S1, S2

| scenario | test task | build task |
|---|---|---|
| S1 | T-E720-01 | T-E720-02 |
| S2 | none: command in the ticket, run by code-reviewer | T-E720-02 (no line of the SOP moves) |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.reviewer-reading | `Read the record, the ticket files and the design file in full. Of every other file, open the cited lines and as much around them as your judgement needs: search for a name before you open a file, and never print a whole file, a whole diff or a whole log.` | E720, the fenced block of *The change* |

Place: the start of line 16 of `content/skill-ticket-reviewer.md`, followed by one space and then by the line as it is today ("Ask of every ticket why it is cut this way: …"). It adds no line break.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- What the ticket's Context names under *Out of scope*: a round limit, a new context from round 2 on, a script that prints cited lines, any change to what the reviewer checks or to the rule for an agent ruling, `docs/agent-map.md`.
- The subagent template, the compose goldens and `test/context-budget.test.mjs`: none of them holds this SOP's text.

## Dependencies / Prerequisites
No external reference and no design source. No architect step: one Markdown line changes.

Points for the test author, the builder and the judge:

- **Checked at the lane's base** (`6272c845`): line 16 is where the ticket says, and its opening words occur once in the SOP, which has 47 lines.
- **Tried on scratch copies.** With the wording in place, the 20 test files that name this role, or that hold the context budget, give one new red test: S4 of `test/e481-ticket-reviewer.test.mjs`. With the same sentences in its `SOP_COPY` it is green again. This run did not repeat the whole suite; the ticket reports that run. "AC16: the paths tracked under .claude/ …" is red in any scratch copy, the unchanged one included, and green in the worktree.
- **`test/e481-ticket-reviewer.test.mjs`**: only the element of `SOP_COPY` that holds line 16 changes. The sentence also stands in `S4.why`, which finds the checks and stays as it is. No test title changes; the done ticket E481 names S4 by its title.
- **S1** covers both ways the SOP is served, the `ticket-reviewer` prompt and `tw_switch_role`.
- **Expected-red**: the new S1 test and S4 of `test/e481-ticket-reviewer.test.mjs`, both until T-E720-02.
- **S2** exits 0 before and after the change. After it, the command also prints one `check by hand` line, for `docs/agent-map.md:157`, which cites lines 16 to 39 of the SOP, because line 16 has new text. The judge reads that citation: it stands for the challenge list and `close`, which the change leaves alone.
- No `dist/` file changes: the SOP is read from `content/` when it is served. A difference after a build is reported, not committed.
- No code comments, no amended commit, no absolute local path in a tracked file.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E720-01 | qa-engineer: test for S1 on both ways the SOP is served, and the same sentences in the SOP copy of the older test | none | 2 | `test/e720-reviewer-reading.test.mjs`, `test/e481-ticket-reviewer.test.mjs` |
| T-E720-02 | sr-engineer: the two sentences at the start of line 16, copied literally, no line moved (S1, S2) | T-E720-01 | 1 | `content/skill-ticket-reviewer.md` |
