# e633-delete-comment-tools-transitions

## Problem Statement
`tools/transitions.ts` carries 180 comments, most of them change history (ticket ids, version tags, what an earlier
version did), and one cites a file that does not exist. The human ruled that every comment in this file goes (R8–R10 of
`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md`). Four test assertions match that comment text and
`docs/agent-map.md` cites the file by line number, so both change with it.

## User Stories
- As a maintainer or agent that opens `tools/transitions.ts`, I want only the code, so that I read the routing rules and
  not their history.
- As a reader of `docs/agent-map.md`, I want each citation to land on the code it names, so that I can check a claim in
  one step.

## Acceptance Criteria
Ticket: docs/tickets/E633.md

Scenarios: S1, S2, S3, S4, S5, S6.

S6 was added at the cut. S1's command does not see a comment that stands before a `|` or a closing bracket: on a trial
copy it exited 0 with 53 comments left. S6 reads every token and compares the code with the base.

### `tools/transitions.ts`
- Every comment goes: line, trailing and doc comments, and the file header with its `Coded by` line.
- The code does not change. A line that held only a comment disappears; where that leaves two blank lines together, keep
  one, and the file does not start with a blank line.
- `npm run build` rewrites the four `dist/tools/transitions.*` files. No other `dist/` file may change.

### Assertions to remove
qa-engineer removes these before the comments go. They pass today and fail once the comments are deleted.

| file | goes | stays |
|---|---|---|
| `test/e431-test-first-server-path.test.mjs` (`:853-859`) | the `comment` slice and its four assertions | the `HOP_CAP_EXPORTED` check and the lookup of `const HOP_CAP = 14;` |
| `test/e462-stale-comments-wording.test.mjs` (`:316-321`) | the `tools/transitions.ts` half | the `tools/registry.ts` half |
| `test/e462-stale-comments-wording.test.mjs` (`:324-335`) | the head line, the slice and the two phrase assertions | the lookup of `const HOP_CAP = 14;`, the visual-cap absence check and the whole mapping-comment part |
| `test/visual-gate-e2e.test.mjs` (`:410-411`) | the `v3.16.0` comment assertion and the comment line above it | the `VISUAL_BASELINES_REQUIRED` source check at `:409` |

- A title or test comment that would now claim a removed check is corrected. Keep the `AC1 kept text` prefix: another
  comment in the same file refers to it.
- No other clean-up in these files: E642 edits them in the next wave.
- Every scenario is checked by a command, so no new test is needed and nothing is red at qa-engineer's hand-off.
  qa-engineer writes `qa_reports/no-new-test_e633-delete-comment-tools-transitions.txt`, one line per scenario. Without
  it the server rejects sr-engineer's first write (`REPRO_MANIFEST_MISSING`).

### Citations in `docs/agent-map.md`
Take the new line numbers from the edited file. S4's command only rejects old numbers, so code-reviewer reads each
citation against the file.

| map line | cited today | must point at |
|---|---|---|
| 130 | `:164` | the `ALLOWED` declaration |
| 130, 190 | `:317-333` | the three cap constants, `REVIEW_ROUND_CAP` to `SR_RETURN_CAP` |
| 145, 190 | `:164-265` | the `ALLOWED` declaration to the closing line of its last entry, not the `]);` below it |
| 147 | `:164-167` | the `null:null` entry |
| 148 | `:180-185` | the `pm:In_Progress` entry |
| 167 | `:164-332` | the `ALLOWED` declaration to `SR_RETURN_CAP` |
| 190 | `:227-230` | the `code-reviewer:PASS` entry |
| 190 | `:254-265` | the three `release-engineer` entries |
| 194 | `:223-224` | the `code-reviewer:Blocked` key and its `code-reviewer:In_Progress` successor |
| 216 | `:317-326` | the `hopBase` line in `computeNewRound` |
| 137 | `bin/agent-governance-usage-hook.mjs:169` | the `appendUsageRecord` call |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature changes no user-facing string |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Comments in any other file, test comments that cite old line numbers of this file included.
- Dated records (backlog, discussion records, tickets, specs) that cite its old lines.
- Stale-test clean-up in the three test files (E642).

## Dependencies / Prerequisites
- E631 and E632 are merged into this lane's base `90fc0da8`.
- Fan-out manifest `specs/fanout-e631-e692.md`, lane `e633`, wave 3.
- The planner's choices are in the ticket under `## Decisions made during the work`; no open question.
- No external reference and no design file; Visual Structural Assertions omitted. No schema change.
- S2's command is meaningful only on the committed lane head.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E633-01 | qa-engineer: remove the assertions that match comment text of `tools/transitions.ts`, keep the code checks of the same tests, and write the no-new-test record (S3) | none | 3 | `test/e431-test-first-server-path.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/visual-gate-e2e.test.mjs` |
| T-E633-02 | sr-engineer: delete every comment in `tools/transitions.ts` with the code unchanged, and build the compiled output (S1, S2, S5, S6) | T-E633-01 | 5 | `tools/transitions.ts`, `dist/tools/transitions.js`, `dist/tools/transitions.js.map`, `dist/tools/transitions.d.ts`, `dist/tools/transitions.d.ts.map` |
| T-E633-03 | sr-engineer: re-point the map's citations of `tools/transitions.ts` and of the usage hook's `appendUsageRecord` call to the edited files (S4) | T-E633-02 | 1 | `docs/agent-map.md` |
