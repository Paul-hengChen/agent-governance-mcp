# e637-ticket-format-scenario-never

## Problem Statement
Ticket scenarios keep asking that text outside the change stay as it was: a line count, byte equality with an earlier
version, a hash. The test author writes the scenario as a test, the test stays in the suite after the ticket is done, and
it fails on the next change to the same file while protecting no rule. The ticket format says nothing against it. Ruling
11 of `docs/discussions/2026-12-03-stale-test-audit.md` adds the rule: a scenario states only what the change does.

## User Stories
- As a ticket writer, I want the ticket format to say that a scenario never freezes text outside the change, so that I do
  not write one that turns into a stale test.
- As a reader of the architecture map, I want its citation of the ticket format to point at the batch summary's status
  rows after the new text moved them, so that I land on the lines the map talks about.

## Acceptance Criteria
Ticket: docs/tickets/E637.md

Scenarios: S1, S2, S3.

All three are verified by a command, so no test is written: a test may not read a document (`docs/ticket-format.md`,
*Tests never read documents*), and `test/**` is outside this lane.

S1's command looks for the heading's position and one sentence. The whole subsection is the contract, so the build and
the review compare it word for word with `tf.state-change-only` below.

### The two edits
They go in together: the first moves the lines the second cites.

1. `docs/ticket-format.md`: insert `tf.state-change-only` and one blank line directly before
   `### Filling in the test name later` (line 135 today). The file gains 8 lines and no existing line changes.
2. `docs/agent-map.md:117`: `docs/ticket-format.md:268-270` becomes `map.status-rows`. The rest of the line stays, the
   citations `:8-10` and `:49` included: they sit above the insertion. No generated block changes, so
   `npm run agent-map` is not needed.

### What reads the two documents
Checked at `463161f7`, with both edits applied to a scratch copy where a result after the change is given.

| question | result |
|---|---|
| Does a test read `docs/ticket-format.md`? | No. `node scripts/check-doc-reads.mjs test/*.test.mjs` exits 0, and a full suite run that logged every Node file read of the two documents (5144 passed, 0 failed) shows none. |
| Does a test read `docs/agent-map.md`? | Three do, through the server and not directly: `test/e562-agent-map-index.test.mjs`, `test/e607-pm-core.test.mjs` and `test/render-structure.test.mjs` render a prompt or role SOP that carries the map's section index. The index holds the `## ` headings and their line ranges; edit 2 changes neither, so they stay green. |
| `npm run check:agent-map` after the change | Exits 0 on the edited map. |
| Does another file cite a line of `docs/ticket-format.md` below the insertion? | No live one: `docs/agent-map.md:117` is the only current document that cites its lines. The others are dated discussion records, ticket files and closed lane ledgers, which describe the file as it was then and stay as they are. |
| Do verification commands of finished tickets still hold? | Yes. The four that search the document's text (E536, E546, E557, E625) exit 0 on the edited copy. E601's S1 compares it with commit `8ea7111c` and has not held since later tickets edited the file; this change makes no difference to it. |

No file outside the lane's owned set turns red or stale. `content/**` does not change, so no compose golden and no
context-budget cap moves.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| tf.state-change-only | the fenced block below, without the fence | `docs/tickets/E637.md`, *Context* |
| map.status-rows | `docs/ticket-format.md:276-278` | authored-here — the three status rows' lines after the 8 added lines; S2 checks them |

```text
### Scenarios state the change only

A scenario states what the change does. It never requires text outside the change to stay as it was: no line
count, no byte-for-byte comparison with an earlier version, no hash of a file or of a section. Such a check
outlives the ticket: it stays in the suite and fails on the next change to the same file, while protecting no
rule. Whether the work stayed inside its allowed paths is checked on the diff instead, by the code reviewer and,
when the work runs as lanes, by the fan-out check of the cut.
```

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The *Batch summary* text that lists "a new frozen hash" among re-baselines, and the frozen tests already in the suite
  (the ticket's Context).
- The map's other citations on line 117 and elsewhere.
- Any change to `content/**`, to a checker, or to a gate: the rule is text only.

## Dependencies / Prerequisites
- E633 is merged (wave 3).
- Fan-out manifest `specs/fanout-e631-e692.md`, lane `e637`, wave 4; the lane owns `docs/agent-map.md` in this wave.
- The planner's one decision is recorded in the ticket under `## Decisions made during the work`; no open question.
- No external reference and no design file; Visual Structural Assertions omitted. No schema change.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E637-01 | qa-engineer: run the S1–S3 commands of the ticket on the unchanged documents and record each command with its result in `qa_reports/no-new-test_e637-ticket-format-scenario-never.txt` (S1 is red before the change; S2 and S3 pass before it and must pass again after it); no test file | none | 1 | — |
| T-E637-02 | sr-engineer: insert the new subsection into the ticket format word for word before *Filling in the test name later*, and re-point the map's citation of the batch summary's status rows in the same commit (S1, S2); `npm test` exits 0 (S3) | T-E637-01 | 2 | `docs/ticket-format.md`, `docs/agent-map.md` |
