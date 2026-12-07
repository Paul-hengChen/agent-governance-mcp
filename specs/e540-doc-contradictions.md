# e540-doc-contradictions

## Problem Statement
Two contradictions survived the v5 documentation refresh. `CONTRIBUTING.md`'s opening paragraph says `tasks.md` "sits at the root", which reads as if the root file is the task list; the task list of a lane is `.current/<lane>/tasks.md`, and the root `tasks.md` is an index the `tw_*` tools never write. `docs/install.md` gives two thresholds for the SessionStart hook's `timeout`: 60 seconds at line 7 and in the checklist at line 428, but "< 30" at line 407. The guide should give 60 everywhere.

## User Stories
- As a contributor, I want the contributor guide to name the real task list, so that I read and edit the lane ledger rather than the root index.
- As an adopter installing the SessionStart hook, I want one timeout threshold, so that I do not set a value that makes the first install look broken.

## Acceptance Criteria
Ticket: docs/tickets/E540.md

- S1 — The contributor guide names the lane task list.
- S2 — The install guide gives one hook timeout threshold.

Each scenario's verification line in the ticket file is its proof; code-reviewer runs both commands verbatim. Both exit 1 on the base tree (checked at cut time).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| contributing.opening | the `CONTRIBUTING.md` opening paragraph, reworded per S1 | docs/tickets/E540.md S1 |
| install.timeout-sentence | the `docs/install.md` line beginning `` `timeout` is **seconds** ``, reworded per S2 | docs/tickets/E540.md S2 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Every other sentence of `CONTRIBUTING.md` and `docs/install.md`.
- The install pins (`#vX.Y.Z`) in `docs/install.md`; the release script owns them.
- The PostToolUse usage hook's `"timeout": 10` (`docs/install.md:499`).
- The example `"timeout": 60` (`:400`), the first-pull note (`:7`) and the checklist item `timeout` ≥ 60 (`:428`); they already say 60 and stay unchanged.
- The `tasks.md` files themselves (root and lane), and `CLAUDE.md`.
- Any test file: the manifest's lane row owns no `test/` path, and no test reads either document (ticket Context: `check-doc-reads.mjs` exits 0). The ticket's verification commands are the tests.

## Dependencies / Prerequisites
None. No design file (mode = no-design), so Visual Structural Assertions are omitted. Grep of `docs/install.md` for SessionStart `timeout` thresholds: `:7` (< 60s), `:407` (< 30, the one to change), `:428` (≥ 60). The `30–60s` at `:7` is the pull duration, not a threshold. `:499` is the PostToolUse hook.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E540-01 | qa-engineer: S1, S2 — run the ticket's two verification commands on the base tree and write `qa_reports/expected-red_e540-doc-contradictions.txt` listing both (each exits 1 on base); no test file (the lane owns no `test/` path and the ticket commands are the proof) | none | 1 | — | — |
| T-E540-02 | sr-engineer: S1 — reword the `CONTRIBUTING.md` opening paragraph: the task list is `.current/<lane>/tasks.md` beside the handoff; the root `tasks.md` is an index the `tw_*` tools never write, which gets one pointer line under `## Closed Lanes` when a lane closes; drop "sits at the root"; no other sentence changes | T-E540-01 | 1 | `CONTRIBUTING.md` | — |
| T-E540-03 | sr-engineer: S2 — reword the `docs/install.md` line beginning `` `timeout` is **seconds** `` (`:407`) so it says a value below 60 can make the first cold-start `npx` install time out, the most common cause of a hook that does nothing; no `30` left on that line; `"timeout": 60`, the checklist `is ≥ 60?`, the PostToolUse `"timeout": 10` and every install pin unchanged | T-E540-01 | 1 | `docs/install.md` | — |

## Scenario → task map
Each task is within the `task_size` budget. Each scenario has a qa task and an implementation task: S1 → T-E540-01 + T-E540-02; S2 → T-E540-01 + T-E540-03.

## PM probe
Full suite `node scripts/test-lock.mjs -- npm test` on the base tree (`2e0fa883`): exit 0 — 5237 tests, 5234 pass, 0 fail, 3 skipped. Red test files: none. No re-baseline needed.

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest; this lane is one ticket, serial inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none — S1 and S2 fix the wording; the exact sentences are an implementation detail inside the scenarios.
- Cut-Approval: batch lane, manifest tier; this cut has no option for the human to choose and no needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
