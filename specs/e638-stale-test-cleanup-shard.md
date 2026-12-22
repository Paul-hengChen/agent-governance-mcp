# e638-stale-test-cleanup-shard

## Problem Statement
The stale-test audit (`docs/discussions/2026-12-03-stale-test-audit.md`, rulings R4, R7, R8, R9, R10, R12, R15) found tests in 29 files that pin duplicated facts (gate, prompt and schema-version counts), compare source-comment text, copy the migration chain, freeze bytes or commit ranges, or carry outdated wording. E638 removes or corrects them per the ticket's per-file action list. Test-only: no product code changes.

## User Stories
- As a maintainer, I want each fact pinned by exactly one canonical test, so that a legitimate count or version bump turns one test red, not a dozen.
- As a maintainer, I want no test to depend on comment text, a copied migration chain or an unreachable commit, so that the suite only fails on behaviour.

## Acceptance Criteria
Ticket: docs/tickets/E638.md

Scenarios: S1, S2, S3, S4, S5.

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
- The canonical tests the ticket keeps (R4): `test/error-code-contract.test.mjs`, `test/e35-pipeline-order.test.mjs`, `test/schema-versions.test.mjs`, `test/handoff-versioning.test.mjs`, `test/qa-visual-skill-split.test.mjs`, `test/e466-prompt.test.mjs`.
- `test/fixtures/compose-golden/constitution-monolith.txt` — still used elsewhere, must NOT be deleted.
- Tests and assertions not on the ticket's per-file list.

## Dependencies / Prerequisites
- Line numbers in the ticket are references at `main` @ `110342d0`; `main` has moved. Relocate every action by test title and assertion text, never by line number alone.
- After deleting a test, delete imports, helpers, constants and explanatory comments in the same file that become unused (ticket Context).
- `test/e178b-lane-watch.test.mjs` (3) structural: take the literal R7 action (delete); the ticket's code-anchor alternative is not chosen.
- R8 condition: `test/cut-approval-gate.test.mjs`, `test/dispatch-pins.test.mjs` and `test/e23-evidence-schema.test.mjs` must pass on the real migration chain (S3).
- Chain: qa-engineer edits/deletes the tests in six ≤ 5-file tasks (T-E638-01..06, ticket owned-file order; the task_size budget), the last one also running S2–S5 → sr-engineer confirms there is nothing to build → code-reviewer judges. No expected-red manifest: the change removes or loosens assertions; every scenario is green on a correct edit.
- No external references (Resource Audit: zero hits beyond in-repo paths). No design file.

## Cut

| id | desc | depends_on | est. files | touches |
| --- | --- | --- | --- | --- |
| T-E638-01 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run them with `node --test` | none | 5 | `test/ac-execution.test.mjs`, `test/agc-adapters.test.mjs`, `test/agc-feature-lifecycle.test.mjs`, `test/compose-equivalence.test.mjs`, `test/constitution-deliverable-guard.test.mjs` |
| T-E638-02 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run them with `node --test` | none | 5 | `test/cut-approval-gate.test.mjs`, `test/dispatch-pins.test.mjs`, `test/drift-baseline.test.mjs`, `test/e114-cut-approval-inheritance.test.mjs`, `test/e115-join-precondition.test.mjs` |
| T-E638-03 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run them with `node --test` | none | 5 | `test/e118-reviewer-ac-completeness.test.mjs`, `test/e128-orchestrator-blocked-repair.test.mjs`, `test/e130-lane-default.test.mjs`, `test/e137-rag-render.test.mjs`, `test/e178a-integrator-role.test.mjs` |
| T-E638-04 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run them with `node --test` | none | 5 | `test/e178b-cut-prereview.test.mjs`, `test/e178b-lane-watch.test.mjs`, `test/e18-write-provenance.test.mjs`, `test/e20-e21-crash-resilience.test.mjs`, `test/e22-stale-notify.test.mjs` |
| T-E638-05 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run them with `node --test` | none | 5 | `test/e23-evidence-schema.test.mjs`, `test/e26-gate-stats.test.mjs`, `test/e28-shrink-warning.test.mjs`, `test/e284-fanout-handoff.test.mjs`, `test/e285-integrator-session-handoff.test.mjs` |
| T-E638-06 | qa-engineer: apply the ticket's per-file actions to these 4 files (relocate by title/assertion text), drop orphaned imports/helpers/comments, run them with `node --test`; then run command scenarios S2–S5 across all 29 files | T-E638-01, T-E638-02, T-E638-03, T-E638-04, T-E638-05 | 4 | `test/e289-config-key.test.mjs`, `test/e291-start-link-locations.test.mjs`, `test/e292-config-sister-repos.test.mjs`, `test/e292-external-deps-validate.test.mjs` |
| T-E638-07 | sr-engineer: confirm nothing to build (test-only ticket), run `npm test` (S1) | T-E638-01, T-E638-02, T-E638-03, T-E638-04, T-E638-05, T-E638-06 | 0 | — |
