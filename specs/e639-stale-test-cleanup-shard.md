# e639-stale-test-cleanup-shard

## Problem Statement
The stale-test audit (`docs/discussions/2026-12-03-stale-test-audit.md`, rulings R4, R7, R9, R10, R12, R15) found tests in 31 files (shard T2, e295 … e434) that pin duplicated facts (gate, pipeline, prompt and schema-version counts), compare source-comment text, freeze bytes, line numbers or fixed-commit ranges, assert that removed things are absent, or carry outdated wording and file names. E639 removes or corrects them per the ticket's per-file action list, including two `git mv` renames to the reviewer-visual names. It also updates the `Verification: test` lines of two finished tickets that name the renamed e426 AC3 test (R19–R21). No product code changes.

## User Stories
- As a maintainer, I want each fact pinned by exactly one canonical test, so that a legitimate count or version bump turns one test red, not a dozen.
- As a maintainer, I want no test to depend on comment text, line positions, file hashes or an unreachable commit, so that the suite only fails on behaviour.

## Acceptance Criteria
Ticket: docs/tickets/E639.md

Scenarios: S1, S2, S3, S4, S5, S6, S7.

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
- The canonical tests the ticket keeps (R4), including the kept R4 lines in `test/e35-pipeline-order.test.mjs` (60–63, 78–94 at `110342d0`) and every file outside the ticket's allowed paths (`test/error-code-contract.test.mjs` etc.).
- The historical references to the old file names in `docs/backlog.md` and `docs/tickets/E606.md` (ticket: may stay; not in allowed paths).
- Tests and assertions not on the ticket's per-file list.
- Every line of `docs/tickets/E612.md` and `docs/tickets/E615.md` other than the one `Verification: test` line each (S8, S11) that names the e426 AC3 test.

## Dependencies / Prerequisites
- Line numbers in the ticket are references at `main` @ `110342d0`. `main` has moved (lane base `9b22a636`), but `git diff 110342d0 HEAD` over all 31 owned files is empty, so the ticket's line numbers still hold at the lane base. qa-engineer still confirms each action by test title and assertion text. Spot-checked present: e43:82 `assert.match(c, /qa_review/`, e419 AC1/AC2/AC3/AC7/AC8/boundary titles, e393 `AC-B11`, the `BASE_SHA`/`END_SHA`/`LANE_END_SHA`/`doc-file mapping` hits in e433 and e434. No targeted test is missing.
- Renames (S5): `git mv test/e360-qa-visual-review-task-ids.test.mjs test/e360-reviewer-visual-review-task-ids.test.mjs` and `git mv test/e412-qa-visual-template.test.mjs test/e412-reviewer-visual-template.test.mjs`. No code, config or test file in the repo references the old names (grep over `*.mjs`, `*.ts`, `*.json` outside `dist/` is empty).
- After deleting a test, delete imports, helpers, constants and explanatory comments in the same file that become unused (ticket Context). For e433 confirm `spawnSync` has no other use before dropping its import; for e432 `BASE` stays (used by AC9).
- Task cut: six ≤ 5-file qa-engineer tasks in owned-file order (T-E639-05..10; each `git mv` rename pair goes with the task holding that file), then the four large files (e428, e432, e433, e434) in T-E639-11, which also runs S2–S7. T-E639-01..04 were voided after the integrator pre-review (task_size). Touch sets are pairwise disjoint.
- Chain: pm → qa-engineer (T-E639-05..11; T-E639-11 also runs command scenarios S2–S7 across all owned files) → sr-engineer confirms there is nothing to build and runs `npm test` (S1) → code-reviewer judges. No expected-red manifest: the change removes or loosens assertions; every scenario is green on a correct edit. After code-reviewer round 1, pm does T-E639-13 (two ticket lines, no test or code change) and the chain resumes at code-reviewer.
- No external references (Resource Audit: zero hits beyond in-repo paths). No design file.
- No option choice and no needs-human-ruling item: the ticket fixes every action, including the e391/e409 duplicate side (delete e409) and the e43 rewrite target. The one question raised during the work (the finished tickets' `Verification: test` lines) was ruled on 2026-12-21: option (a), R19–R21.
- T-E639-13 lands in a follow-up commit: the e426 title change was committed before the ruling, and amending is forbidden.

## Cut

| id | desc | depends_on | est. files | touches |
| --- | --- | --- | --- | --- |
| T-E639-05 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run each with `node --test` | none | 5 | `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/e296-manifest-tier.test.mjs`, `test/e297-main-protected-sop.test.mjs`, `test/e308-single-source-tier-enum.test.mjs`, `test/e316-cut-heading-variants.test.mjs` |
| T-E639-06 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run each with `node --test` | none | 5 | `test/e32-e33-gate-hardening.test.mjs`, `test/e322-owners.test.mjs`, `test/e329-integrator-sop-followups.test.mjs`, `test/e337-subitem-order.test.mjs`, `test/e340-task-list-exception.test.mjs` |
| T-E639-07 | qa-engineer: apply the ticket's per-file actions to these 5 files, including `git mv` of e360 to the reviewer-visual name; drop orphaned imports/helpers/comments, run each with `node --test` | none | 5 | `test/e35-pipeline-order.test.mjs`, `test/e355-integrator-generic-wording.test.mjs`, `test/e360-qa-visual-review-task-ids.test.mjs`, `test/e360-reviewer-visual-review-task-ids.test.mjs`, `test/e38-next-role-lookahead.test.mjs`, `test/e380-qa-suite-result-sop.test.mjs` |
| T-E639-08 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run each with `node --test` | none | 5 | `test/e391-prompt-audit-stale-facts.test.mjs`, `test/e392-subagent-templates.test.mjs`, `test/e393-builder-judge-core.test.mjs`, `test/e408-core-task-alias-tail.test.mjs`, `test/e409-lite-write-tool-facts.test.mjs` |
| T-E639-09 | qa-engineer: apply the ticket's per-file actions to these 5 files, including `git mv` of e412 to the reviewer-visual name; drop orphaned imports/helpers/comments, run each with `node --test` | none | 5 | `test/e412-qa-visual-template.test.mjs`, `test/e412-reviewer-visual-template.test.mjs`, `test/e413-pm-question-batch-inline.test.mjs`, `test/e419-retired-write-mechanisms.test.mjs`, `test/e422-ticket-dir-config.test.mjs`, `test/e423-spec-workshop.test.mjs` |
| T-E639-10 | qa-engineer: apply the ticket's per-file actions to these 2 files, including the e43 rewrite (S4); drop orphaned imports/helpers/comments, run each with `node --test` | none | 2 | `test/e426-ticket-scenarios-fixed.test.mjs`, `test/e43-test-file-ask-at-dispatch.test.mjs` |
| T-E639-11 | qa-engineer: apply the ticket's per-file actions to e428, e432, e433, e434 (large helper/constant removals); drop orphaned imports/helpers/comments; run each with `node --test`; then run command scenarios S2–S7 across all owned files | T-E639-05, T-E639-06, T-E639-07, T-E639-08, T-E639-09, T-E639-10 | 4 | `test/e428-tracker-mirror.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e434-reviewer-visual.test.mjs` |
| T-E639-12 | sr-engineer: confirm nothing to build (test-only ticket), run `npm test` (S1) | T-E639-05, T-E639-06, T-E639-07, T-E639-08, T-E639-09, T-E639-10, T-E639-11 | 0 | — |
| T-E639-13 | pm: change the `Verification: test` lines of E612 S8 and E615 S11 to the current e426 AC3 title (R19–R21); no other line changes | T-E639-10 | 2 | `docs/tickets/E612.md`, `docs/tickets/E615.md` |
