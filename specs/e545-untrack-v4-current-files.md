# e545-untrack-v4-current-files

## Problem Statement
Two top-level `.current/` files are still tracked in git although the lane rule says top-level `.current/` work files are not committed (`docs/lane-protocol.md:42`). Neither file has changed since the v4.0.0 history reset (`48fb9fe8`). `.current/feature-split.md` is the v4 wave 4 split plan. Because it exists, the scope-decision check passes for every design-armed feature in this repository and in every lane worktree (`gates/scope-decision.ts:15-16`), and the drift check reports a lane split on every run with open tasks (`tools/drift.ts:76-91`). `.current/multi-agent-pipeline.md` is an early draft feature spec that no code or test reads. Ruling R6 (`docs/discussions/2026-12-07-doc-audit.md`): remove both from git. Their content stays in git history at `48fb9fe8`.

## User Stories
- As an agent building a design-armed feature in this repository or a lane worktree, I want the scope-decision check to actually ask me for a scope decision, so that a stale v4 split plan does not clear the gate for me.
- As a maintainer, I want `.current/` to track only the files the lane rule allows, so that a leftover draft is not mistaken for live state.

## Acceptance Criteria
Ticket: docs/tickets/E545.md

- S1: Neither file is tracked.
- S2: The full suite stays green.

Both scenarios are verified by command. The verification line of each scenario in the ticket file is its proof, and code-reviewer runs both commands verbatim from the worktree root. S1 exits 1 on the base tree `8936553e` and 0 in a scratch clone of `8936553e` with both files removed with `git rm` (checked at cut time). S2 is a before/after comparison: see the PM probe under Dependencies / Prerequisites. No new test file is expected. The ticket commands are the proof, the lane row owns no `test/` path, and every test that names `feature-split.md` builds its own workspace in a temporary directory. qa-engineer records both verification commands as the acceptance checks in `qa_reports/expected-red_e545-untrack-v4-current-files.txt`, states that there is no expected-red test, and writes no test file, unless it judges otherwise and records why.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces or changes no user-facing string; it only removes two tracked files (docs/tickets/E545.md) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The scope-decision check (`gates/scope-decision.ts`) and the drift advisory (`tools/drift.ts`) themselves.
- `.gitignore` (no ignore rule is added).
- `.current/history/` and every other tracked `.current/` file, including `.current/.config.json` and `.current/tasks-index-receipt.json`, which S1 requires to stay tracked.
- Every scope decision the integrator has already made (do not reopen R6).

## Dependencies / Prerequisites
None. There is no design file (no `design/` directory, mode = no-design), so Visual Structural Assertions are omitted, and the scope-decision gate does not fire for this feature. `scope_decision: single-feature` is recorded anyway. Resource Audit: the ticket cites only repo paths and commit SHAs, and no external reference (no URL, Figma or tracker link).

Side effect in this worktree: after T-E545-01, `.current/feature-split.md` is gone from the lane worktree. As a result, `tw_detect_drift` no longer prints the lane-split advisory here, and the scope-decision gate would fire for any later design-armed feature. Neither changes this feature's chain.

PM probe (S2, full suite, `npm test`):
- Before, the unmodified lane worktree at `8936553e` (`node scripts/test-lock.mjs -- npm test`): 5238 tests, 5235 pass, 0 fail, 0 cancelled, 3 skipped, exit 0.
- After, a scratch clone of `8936553e` with both files removed by `git rm` (`npm test`): 5238 tests, 5235 pass, 0 fail, 0 cancelled, 3 skipped, exit 0.
- Red tests per file: none, before or after. No test in a forbidden file goes red. This confirms the ticket's claim (444 of 444 at `84895e58` on the 13 related files) on the full suite at this base.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E545-01 | sr-engineer: S1, S2. `git rm` (index and working tree) `.current/feature-split.md` and `.current/multi-agent-pipeline.md`; change nothing else (no `.gitignore` edit, no other `.current/` file). S1 and S2 are command verifications that code-reviewer runs verbatim. qa-engineer records in `qa_reports/expected-red_e545-untrack-v4-current-files.txt` that no new test is warranted and that there is no expected-red test (governance bookkeeping, not a separate row). | none | 2 | `.current/feature-split.md`, `.current/multi-agent-pipeline.md` | — |

## Scenario → task map
Each task fits within the `task_size` budget. S1 → T-E545-01 (code-reviewer runs the ticket's `git ls-files` command). S2 → T-E545-01 (code-reviewer runs `npm test`).

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest. This lane has one ticket and runs serially.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. Ruling R6 fixes what is removed and the ticket fixes what stays out of scope.
- Cut-Approval: batch lane, manifest tier. This cut has no option for the human to choose and no needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
