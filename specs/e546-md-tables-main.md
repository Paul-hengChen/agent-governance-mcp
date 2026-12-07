# e546-md-tables-main

## Problem Statement
`npm run check:md-tables` exits 1 on `main` (base `8936553e`) with two malformed-table sites. (1) `docs/ticket-format.md:341-342`: a sentence wraps so that line 342 starts with `| --run)`, which the checker reads as a table block with no delimiter row. (2) `specs/e532-docs-install-arming-http.md:35`: row K10 holds a backticked regular expression whose `|` are not escaped, so the row has 6 cells against a 4-column header. Discussion `docs/discussions/2026-12-07-doc-audit.md` R7 decides: fix both, wording unchanged. Only a line break moves in the first file and only `|` → `\|` escapes are added in the second; the closed e532 spec keeps its meaning (R7 against R1).

## User Stories
- As a maintainer, I want `npm run check:md-tables` to pass on `main`, so that the check flags new table breakage instead of two known sites.
- As a reader of the ticket format, I want the CI command sentence to keep its exact text, so that it still matches the script's usage output.

## Acceptance Criteria
Ticket: docs/tickets/E546.md

- S1: The table check passes.
- S2: The command text in the ticket format is unchanged.

Both scenarios are verified by command. The verification line of each scenario in the ticket file is its proof, and code-reviewer runs both commands verbatim from the worktree root. Both exit 1 on the base tree `8936553e` (checked at cut time: `npm run -s check:md-tables` reports exactly `docs/ticket-format.md:342-342` and `specs/e532-docs-install-arming-http.md:35`; the S2 `node -e` command exits 1 because line 342 starts with `| --run)`). No new test file is expected: no test reads either document as text, and the lane row owns no `test/` path. qa-engineer records the two verification commands as the acceptance checks in `qa_reports/expected-red_e546-md-tables-main.txt` and does not write a test file, unless it judges otherwise and records why.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| ticket-format.ci-command | `node scripts/check-scenario-tests.mjs (--results <file> [--adapter <module>] \| --run) [--tickets <dir>]` — unchanged; only the line break inside the `docs/ticket-format.md:341-342` sentence moves so no line starts with `\| --run)` | docs/tickets/E546.md S2 |
| e532.k10-regex | the `specs/e532-docs-install-arming-http.md:35` K10 cell `grep -nE "since\|v[34]\.\|\bE[0-9]{2,3}\b"` — each `\|` inside the backticks escaped, meaning unchanged | docs/tickets/E546.md S1 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Every other line of `docs/ticket-format.md` and `specs/e532-docs-install-arming-http.md`.
- `scripts/check-md-tables.mjs` and any test file.
- Rewording either sentence or reopening any decision of the discussion record (R1, R7).

## Dependencies / Prerequisites
None. There is no design file (mode = no-design), so Visual Structural Assertions are omitted. Resource Audit: the ticket cites only repo paths, a discussion record and a commit SHA, and no external reference (no URL, Figma or tracker link). Line anchors on base `8936553e`: `docs/ticket-format.md:341-342` and `specs/e532-docs-install-arming-http.md:35`.

PM probe: the full suite was not run. Only two documents change, and no test reads either as text: `node scripts/check-doc-reads.mjs` over the 16 test files under `test/` that mention `ticket-format` or `e532-docs-install-arming` exits 0 on base (the ticket's count). `test/e427-check-scenario-tests.test.mjs` and `test/e513-ticket-rules.test.mjs` hold the same command text but compare it with the script's usage output, not with the document. No red test is expected.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E546-01 | qa-engineer: S1, S2. Run the ticket's two verification commands on the base tree and record them as the acceptance checks in `qa_reports/expected-red_e546-md-tables-main.txt` (both exit 1 on base). No test file: command-verified scenarios, no test reads either document, and the lane owns no `test/` path. | none | 1 | — | — |
| T-E546-02 | sr-engineer: S1, S2, two minimal edits, no other line changed. `docs/ticket-format.md:341-342`: move only the line break so no line starts with `\| --run)`; the command text stays byte-identical. `specs/e532-docs-install-arming-http.md:35` (K10 row): escape each `\|` inside the backticked regex as `\\|`, meaning unchanged. | T-E546-01 | 2 | `docs/ticket-format.md`, `specs/e532-docs-install-arming-http.md` | — |

## Scenario → task map
Each task fits within the `task_size` budget. Every scenario has a qa task and an implementation task: S1, S2 → T-E546-01 + T-E546-02.

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest. This lane has one ticket and runs serially inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. The ticket and R7 fix both edits exactly.
- Cut-Approval: batch lane, manifest tier. This cut has no option for the human to choose and no needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
