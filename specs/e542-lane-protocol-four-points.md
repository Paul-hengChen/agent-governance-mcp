# e542-lane-protocol-four-points

## Problem Statement
The lane rulebook (`docs/lane-protocol.md`) and this repo's addendum (`docs/lane-protocol-addendum.md`) contain four sentences that no longer match the code on `main`. (1) The addendum says the only top-level `.current/` file a lane commits is `.current/tasks-index-receipt.json`, but `.current/.config.json` is tracked as well and lanes have committed changes to it. (2) The addendum's list of agc tools called by repo-relative path is missing `node scripts/conductor.mjs`. (3) The batch-lane definition says a wave the launcher refuses is still started by a person. Under a conductor the integrator asks the conductor's mailbox instead, so the clause becomes a pointer to the integrator SOP. (4) The lane-name step says the name parsed from `feat/<ticket-id>-<slug>` is `<ticket-id>`, but the code lower-cases it. Each fix is the smallest possible edit, and neither document is rewritten.

## User Stories
- As a lane agent, I want the addendum to list every top-level `.current/` file a lane commits, so that I do not treat a `.current/.config.json` change as out of bounds.
- As an integrator or coordinator, I want the addendum's tool list to include the conductor script, so that I call it by its repo-relative path in this repo.
- As a batch-lane integrator, I want the rulebook to send me to the integrator SOP for a refused wave, so that I follow the case that applies (with or without a conductor) and not an outdated rule.
- As a lane agent, I want the rulebook to say the lane name is the lower-cased ticket id, so that I look for my state under the right `.current/<lane>/` directory.

## Acceptance Criteria
Ticket: docs/tickets/E542.md

- S1: The addendum names the config file as a committed top-level file.
- S2: The addendum lists the conductor tool.
- S3: A refused wave points at the integrator SOP.
- S4: The lane name is the lower-cased ticket id.

All four scenarios are verified by command. The verification line of each scenario in the ticket file is its proof, and code-reviewer runs the four commands verbatim from the worktree root. All four exit 1 on the base tree `8936553e` (checked at cut time). No new test file is expected: no test reads either document as text (ticket Context: `node scripts/check-doc-reads.mjs` exits 0), and the lane row owns no `test/` path. qa-engineer records the four verification commands as the acceptance checks in `qa_reports/expected-red_e542-lane-protocol-four-points.txt` and does not write a test file, unless it judges otherwise and records why.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| addendum.top-level-current | the `docs/lane-protocol-addendum.md` line containing `tasks-index-receipt.json` (`:20`), adding `.current/.config.json` as a second committed exception | docs/tickets/E542.md S1 |
| addendum.tool-list | the `docs/lane-protocol-addendum.md` line containing `node scripts/mailbox-watch.mjs` (`:31`), with `node scripts/conductor.mjs` added | docs/tickets/E542.md S2 |
| protocol.batch-lane-definition | the `docs/lane-protocol.md` `**什麼是批次 lane**` bullet (`:61`): `啟動器拒絕的波次照舊由人類開` replaced by a pointer such as `啟動器拒絕的波次怎麼處理見整合者 SOP` | docs/tickets/E542.md S3 |
| protocol.lane-name | the `docs/lane-protocol.md` step 2 line containing `feat/<ticket-id>-<slug>` (`:25`), saying the lane name is the ticket id in lower case (`小寫`) | docs/tickets/E542.md S4 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Every other sentence of `docs/lane-protocol.md` and `docs/lane-protocol-addendum.md`.
- `.current/feature-split.md` and `.current/multi-agent-pipeline.md`. E545 removes them, so they are not listed (R5).
- `content/skill-integrator.md` and the conductor case itself. S3 points to the SOP and does not restate it (R3).
- The tools (`tools/lane-paths.ts` and the scripts) and any test file.
- Every scope decision the integrator has already made (do not reopen): only `.current/.config.json` is added, and the refused-wave clause becomes a pointer, not a restatement.

## Dependencies / Prerequisites
None. There is no design file (mode = no-design), so Visual Structural Assertions are omitted. Resource Audit: the ticket cites only repo paths and commit SHAs, and no external reference (no URL, Figma or tracker link). Line anchors on base `8936553e`: addendum `:20` (top-level `.current/` exception) and `:31` (tool list); rulebook `:25` (lane-name step) and `:61` (batch-lane definition). The rulebook's own `:50` already says the lane name is lower-cased, and S4 aligns `:25` with it.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E542-01 | qa-engineer: S1–S4. Run the ticket's four verification commands on the base tree and record them as the acceptance checks in `qa_reports/expected-red_e542-lane-protocol-four-points.txt` (each exits 1 on base). No test file: no test reads either document, the lane owns no `test/` path, and the ticket commands are the proof. | none | 1 | — | — |
| T-E542-02 | sr-engineer: S1–S4, four minimal edits, no other sentence changed. Addendum `:20`: add `.current/.config.json` as a committed top-level exception (only that file). Addendum `:31`: add `node scripts/conductor.mjs` to the tool list. Rulebook `:61`: replace `啟動器拒絕的波次照舊由人類開` with a pointer to the integrator SOP (e.g. `啟動器拒絕的波次怎麼處理見整合者 SOP`). Rulebook `:25`: say the lane name is the ticket id lower-cased (`<ticket-id>` 的小寫). | T-E542-01 | 2 | `docs/lane-protocol.md`, `docs/lane-protocol-addendum.md` | — |

## Scenario → task map
Each task fits within the `task_size` budget. Every scenario has a qa task and an implementation task: S1–S4 → T-E542-01 + T-E542-02.

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest. This lane has one ticket and runs serially inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. The integrator fixed the scope of all four edits, and the exact wording is an implementation detail inside the scenarios.
- Cut-Approval: batch lane, manifest tier. This cut has no option for the human to choose and no needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
