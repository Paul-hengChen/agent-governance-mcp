# e641-stale-test-cleanup-shard

## Problem Statement
The stale-test audit (`docs/discussions/2026-12-03-stale-test-audit.md`, rulings R4, R7, R8, R9, R10, R12, R15) found tests in 29 files (shard T4, e608-drop-design-link … writestate-options-object) that pin duplicated facts (gate, pipeline, prompt and schema-version counts), compare source-comment text, copy the migration chain, test local truth tables or their own constants, assert that removed things are absent, duplicate another test, or carry outdated titles and rationale comments. E641 removes or corrects them per the ticket's per-file action list. Test-only: no product code changes.

## User Stories
- As a maintainer, I want each fact pinned by exactly one canonical test, so that a legitimate count or version bump turns one test red, not a dozen.
- As a maintainer, I want no test to depend on comment text, a hand-copied migration chain or a local truth table, so that the suite only fails on behaviour.

## Acceptance Criteria
Ticket: docs/tickets/E641.md

Scenarios: S1, S2, S3, S4, S5, S6.

The ticket's `## 逐檔動作` per-file action list is the work list and the contract for which tests and assertions change; this spec does not restate or re-litigate it. Its line numbers were taken at `main` @ `110342d0`; relocate every action by test title and assertion text, the line numbers are references only.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only change; no user-facing string introduced or changed |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any product code (`tools/`, `gates/`, `schema/`, `prompts/`, `bin/`, `scripts/`, `content/`, `dist/`).
- The canonical tests the ticket keeps (R4), all outside the owned set except `test/qa-visual-skill-split.test.mjs:104` (qa SOP byte cap), which stays.
- `test/error-code-contract.test.mjs:545, 583`: left for the repo-wide comment cleanup (R7).
- Tests and assertions not on the ticket's per-file list, including the ones it marks keep (e612 S1 incl. `!existsSync` and S4; e613 S1/S3; e615 S1/S6; e616 S1/S3; handoff-migration real-chain tests; qa-visual-skill-split :80 steps 1..8; pixel-perfect-visual-compare :112; visual-round-transitions 70–79 and 81–89; release-staging's remaining tests).

## Dependencies / Prerequisites
- Line numbers in the ticket are references at `main` @ `110342d0`. The lane base is `9b22a636`; `git diff 110342d0 HEAD` over all 29 owned files is empty, so the line numbers still hold at the lane base. qa-engineer still confirms each action by test title and assertion text. Every S2 grep hit today (e612:109/263, e613:89, e615:104, e616:87, repro-first-gate:309, stale-dispatch-detection:672, success-metrics:179) is on the ticket's action list.
- `test/release-staging.test.mjs` has 47 tests today; the ticket deletes one (E548 step 7a), leaving S5's floor of 40 met.
- The pixel-perfect-visual-compare AC-3/AC-4 merge into qa-visual-skill-split AC-1 spans both files, so both sit in the same task (T-E641-04).
- After deleting a test, delete imports, helpers, constants and explanatory comments in the same file that become unused (ticket Context); confirm "no other use" before each removal (e.g. success-metrics `runMigrations`).
- Items marked `刪除（裁定 15）` / `刪除（裁定 10，同類）` are part of the action list (delete).
- Task cut: six ≤ 5-file qa-engineer tasks in owned-file order (T-E641-01..06); T-E641-06 also runs command scenarios S2–S6 across the owned files and depends on T-E641-01..05. T-E641-07: sr-engineer confirms there is nothing to build and runs `npm test` (S1). Touch sets are pairwise disjoint.
- Chain: pm → qa-engineer (T-E641-01..06) → sr-engineer (T-E641-07) → code-reviewer judges. No architect hop (test-only). No expected-red manifest: the change only deletes, merges or retitles assertions; every scenario is green on a correct edit.
- No external references (Resource Audit: zero hits beyond in-repo paths). No design file.
- No option choice and no needs-human-ruling item: the ticket fixes every action.

## Cut

| id | desc | depends_on | est. files | touches |
| --- | --- | --- | --- | --- |
| T-E641-01 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text; keep e612 S1/S4, e613 S1/S3, e615 S1/S6), drop orphans, run each with `node --test` | none | 5 | `test/e608-drop-design-link.test.mjs`, `test/e611-design-file.test.mjs`, `test/e612-delete-design-auditor.test.mjs`, `test/e613-delete-researcher.test.mjs`, `test/e615-remove-releases.test.mjs` |
| T-E641-02 | qa-engineer: apply the ticket's per-file actions to these 5 files (keep e616 S1/S3), drop orphans, run each with `node --test` | none | 5 | `test/e616-remove-doc-writer.test.mjs`, `test/e618-coordinator-post-split.test.mjs`, `test/feature-rollup.test.mjs`, `test/feature-split-lifecycle.test.mjs`, `test/gates-expected-red.test.mjs` |
| T-E641-03 | qa-engineer: apply the ticket's per-file actions to these 5 files (handoff-migration: keep real-chain tests), drop orphans, run each with `node --test` | none | 5 | `test/handoff-migration.test.mjs`, `test/hop-count-transitions.test.mjs`, `test/p0-onboarding-lite-default.test.mjs`, `test/phase-0-5-sop.test.mjs`, `test/pixel-perfect-design-coverage.test.mjs` |
| T-E641-04 | qa-engineer: apply the ticket's per-file actions to these 5 files (merge pixel-perfect-visual-compare AC-3/AC-4 unique assertions into qa-visual-skill-split AC-1; keep qa-visual-skill-split :104 and :80; qa-flow AC-11/AC-12 removal, S6; release-staging ≥ 40 tests, S5), drop orphans, run each with `node --test` | none | 5 | `test/pixel-perfect-visual-compare.test.mjs`, `test/qa-visual-skill-split.test.mjs`, `test/qa-flow.test.mjs`, `test/qa-review-scoped-append.test.mjs`, `test/release-staging.test.mjs` |
| T-E641-05 | qa-engineer: apply the ticket's per-file actions to these 5 files, drop orphans, run each with `node --test` | none | 5 | `test/repro-first-gate.test.mjs`, `test/reviewer-completed-tasks-gate.test.mjs`, `test/skill-evolution-v3.11.test.mjs`, `test/stale-dispatch-detection.test.mjs`, `test/subagent-templates.test.mjs` |
| T-E641-06 | qa-engineer: apply the ticket's per-file actions to these 4 files (success-metrics: drop copied migration chain, S3; visual-round-transitions AC-9 removal, S6), drop orphans, run each with `node --test`; then run command scenarios S2–S6 across the owned files | T-E641-01, T-E641-02, T-E641-03, T-E641-04, T-E641-05 | 4 | `test/success-metrics.test.mjs`, `test/visual-round-transitions.test.mjs`, `test/widget-shape-spec.test.mjs`, `test/writestate-options-object.test.mjs` |
| T-E641-07 | sr-engineer: confirm nothing to build (test-only ticket), run `npm test` (S1) | T-E641-01, T-E641-02, T-E641-03, T-E641-04, T-E641-05, T-E641-06 | 0 | — |
