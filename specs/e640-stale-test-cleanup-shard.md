# e640-stale-test-cleanup-shard

## Problem Statement
The stale-test audit (`docs/discussions/2026-12-03-stale-test-audit.md`, rulings R4, R7, R9, R10, R12, R15) found tests in 29 files (shard T3, e435 … e607) that pin duplicated facts (gate, pipeline, prompt and schema-version counts), compare source-comment text, freeze bytes, line counts or a closed ticket's scope, test their own constants, assert that removed things are absent, or carry outdated titles. E640 removes or corrects them per the ticket's per-file action list. Test-only: no product code changes.

## User Stories
- As a maintainer, I want each fact pinned by exactly one canonical test, so that a legitimate count or version bump turns one test red, not a dozen.
- As a maintainer, I want no test to depend on comment text, line positions, file hashes or a frozen copy of a closed ticket's text, so that the suite only fails on behaviour.

## Acceptance Criteria
Ticket: docs/tickets/E640.md

Scenarios: S1, S2, S3, S4.

The ticket's `## 逐檔動作` per-file action list is the contract for which tests and assertions change; this spec does not restate or re-litigate it.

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
- The canonical tests the ticket keeps (R4): `test/e466-prompt.test.mjs:118` `PROMPT_REGISTRY.length, 11` stays; every canonical file outside the allowed paths.
- `test/e557-short-review-report.test.mjs:290` (the 16466-byte bundle cap for `content/skill-code-reviewer.md`): not on the ticket list, and the fan-out manifest names it as e643's size guard. Untouched.
- `test/e517-coord-batch-stop-lease.test.mjs` S3 :100 bundle cap: the ticket says keep.
- Tests and assertions not on the ticket's per-file list.

## Dependencies / Prerequisites
- Line numbers in the ticket are references at `main` @ `110342d0`. The lane base is `9b22a636`, but `git diff 110342d0 HEAD` over all 29 owned files is empty, so the ticket's line numbers still hold at the lane base. qa-engineer still confirms each action by test title and assertion text. Spot-checked: e466:118 and :132, e557:290, e517:100, 8 `BASE_SOP` hits in e445, and every S2 grep hit today (e435:196/326, e443b-config-ancestry:94, e448:232/339, e465:81, e481:333, e489:250, e498:123, e509:197, e591:88/123/279, e592:259/261) is on the ticket's action list.
- S2's command lists 28 files: `test/e466-prompt.test.mjs` is the canonical file it excepts; S3 covers e466 (exactly one literal prompt count, line 118, after :132 is changed to compare with `PROMPT_REGISTRY.length`).
- After deleting a test, delete imports, helpers, constants and explanatory comments in the same file that become unused (ticket Context). The ticket names the constants to drop and the ones to keep (e.g. e492 `swapE516Clause`, e449 `SEC7_HEAD`/`C_E449` where AC6 uses them); confirm "no other use" before each removal.
- Items marked `刪除（裁定 15）` are part of the action list (delete); the item marked `保留` in e517 is kept.
- Task cut: six ≤ 5-file qa-engineer tasks in owned-file order (T-E640-01..06); T-E640-06 also runs command scenarios S2–S4 across all owned files and depends on T-E640-01..05. T-E640-07: sr-engineer confirms there is nothing to build and runs `npm test` (S1). Touch sets are pairwise disjoint.
- Chain: pm → qa-engineer (T-E640-01..06) → sr-engineer (T-E640-07) → code-reviewer judges. Round 2 (after the R19–R21 ruling): pm → qa-engineer (T-E640-08..10) → sr-engineer (T-E640-07, T-E640-11) → code-reviewer judges. No expected-red manifest: the change only deletes or loosens assertions; every scenario is green on a correct edit.
- No external references (Resource Audit: zero hits beyond in-repo paths). No design file.
- No option choice and no needs-human-ruling item: the ticket fixes every action.
- Round-1 review (`review_reports/review_T-E640-01.md`) found the test edits correct (S1–S4 pass, `npm test` green) but `node scripts/check-scenario-tests.mjs --results <file>` exits 1 with 19 "test not found" problems: done tickets' `Verification: test` lines name titles this ticket renamed or deleted. Human ruling: fan-out manifest `specs/fanout-e631-e692.md` Decisions row 7 (2026-12-21), per `docs/discussions/2026-12-03-stale-test-audit.md` R19–R21. The 15 done-ticket files are now in E640's allowed paths; the work list is the ticket section `### 已完成票的 Verification 行（R19–R21）` (19 lines).
- Verification-line rules (R19–R21): change only the listed line of each ticket, nothing else in the file. Renamed test → the new title, copied byte-for-byte from the test file. Deleted test → a kept canonical test that covers the same fact if one exists, else `Verification: command <the check the old test did>`; a command form never contains `rm` or `rmdir`. Relocate each line by scenario id and test title (line numbers are at `main` @ `d5088492`). Every changed ticket must pass `node scripts/check-tickets.mjs <file>`.
- Shared ticket files (R21): `docs/tickets/E607.md` is shared with lane e638 and `docs/tickets/E615.md` with lane e639; change only the line E640's list names (E607 S4, E615 S13).
- Commit disclosure: R19 asks for the Verification-line update in the same commit as the test edits. The test edits (T-E640-01..06) are already committed on this branch and history is not rewritten, so the Verification-line update lands as its own commit(s); each such commit message says so.
- Re-run decision: T-E640-01..07 stay as they are (unchecked); code-reviewer re-covers them in its next review. The new tasks T-E640-08..10 are qa-engineer's (it made the renames and knows the titles; ticket files are not test files, so no §2 issue). Each runs `node scripts/check-tickets.mjs` on its five files. T-E640-11 (sr-engineer) confirms nothing to build and runs `npm test` plus `node scripts/check-scenario-tests.mjs --results <file>` per `docs/lane-protocol-addendum.md:24`, expecting exit 0. The final gate is code-reviewer running the addendum's full sequence, including `check-scenario-tests.mjs` exit 0.
- No option choice and no needs-human-ruling item after the ruling: for each deleted-test line (E499 S2, E591 S1, E592 S6, E592 S8) R20 fixes the order (a canonical kept test if one exists, else a command form). Choosing which test or command fits is an execution detail.

## Cut

| id | desc | depends_on | est. files | touches |
| --- | --- | --- | --- | --- |
| T-E640-01 | qa-engineer: apply the ticket's per-file actions to these 5 files (relocate by title/assertion text), drop orphaned imports/helpers/constants/comments, run each with `node --test` | none | 5 | `test/e435-remove-old-path.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/e440-current-rule-wording.test.mjs`, `test/e441-tool-description-contracts.test.mjs`, `test/e443b-config-ancestry.test.mjs` |
| T-E640-02 | qa-engineer: apply the ticket's per-file actions to these 5 files (incl. e445 `BASE_SOP` removal, S4), drop orphans, run each with `node --test` | none | 5 | `test/e443b-served-text.test.mjs`, `test/e443b-window.test.mjs`, `test/e445-spec-workshop-questioning.test.mjs`, `test/e448-judge-evidence-checks.test.mjs`, `test/e449-verify-before-asserting.test.mjs` |
| T-E640-03 | qa-engineer: apply the ticket's per-file actions to these 5 files (incl. e466:132 compare with `PROMPT_REGISTRY.length`, keep :118, S3), drop orphans, run each with `node --test` | none | 5 | `test/e453-served-text-v5.test.mjs`, `test/e465-config.test.mjs`, `test/e466-prompt.test.mjs`, `test/e476-origin-main-reads.test.mjs`, `test/e481-ticket-reviewer.test.mjs` |
| T-E640-04 | qa-engineer: apply the ticket's per-file actions to these 5 files, drop orphans, run each with `node --test` | none | 5 | `test/e489-pr-host.test.mjs`, `test/e492-stage6-any-host.test.mjs`, `test/e497-raw-text-tests.test.mjs`, `test/e498-pr-auto-merge.test.mjs`, `test/e499-batch-rebaseline.test.mjs` |
| T-E640-05 | qa-engineer: apply the ticket's per-file actions to these 5 files (e557: leave :290 bundle cap untouched; e517: keep S3 :100), drop orphans, run each with `node --test` | none | 5 | `test/e509-batch-stop-lease.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`, `test/e517-coord-batch-stop-lease.test.mjs`, `test/e543-coord-lease-pm-path-rule.test.mjs`, `test/e557-short-review-report.test.mjs` |
| T-E640-06 | qa-engineer: apply the ticket's per-file actions to these 4 files, drop orphans, run each with `node --test`; then run command scenarios S2–S4 across all owned files | T-E640-01, T-E640-02, T-E640-03, T-E640-04, T-E640-05 | 4 | `test/e562-agent-map-index.test.mjs`, `test/e591-retire-visual-round.test.mjs`, `test/e592-fold-lease-scope-codes.test.mjs`, `test/e607-pm-core.test.mjs` |
| T-E640-07 | sr-engineer: confirm nothing to build (test-only ticket), run `npm test` (S1) | T-E640-01, T-E640-02, T-E640-03, T-E640-04, T-E640-05, T-E640-06 | 0 | — |
| T-E640-08 | qa-engineer: update the R19–R21 Verification lines in these 5 done tickets (E466 S1, E476 S3, E481 S1, E489 S5, E492 S4: renamed → new title); only those lines; `node scripts/check-tickets.mjs` each | T-E640-06 | 5 | `docs/tickets/E466.md`, `docs/tickets/E476.md`, `docs/tickets/E481.md`, `docs/tickets/E489.md`, `docs/tickets/E492.md` |
| T-E640-09 | qa-engineer: update the R19–R21 Verification lines in these 5 done tickets (E498 S1, E499 S4/S6, E516 S1, E517 S1, E550 S5: renamed → new title; E499 S2: deleted → canonical test or command form per R20); only those lines; `node scripts/check-tickets.mjs` each | T-E640-06 | 5 | `docs/tickets/E498.md`, `docs/tickets/E499.md`, `docs/tickets/E516.md`, `docs/tickets/E517.md`, `docs/tickets/E550.md` |
| T-E640-10 | qa-engineer: update the R19–R21 Verification lines in these 5 done tickets (E552 S6, E592 S9, E607 S4, E615 S13: renamed → new title; E591 S1, E592 S6/S8: deleted → canonical test or command form per R20); E607/E615 shared with e638/e639, so change only E640's lines; `node scripts/check-tickets.mjs` each | T-E640-06 | 5 | `docs/tickets/E552.md`, `docs/tickets/E591.md`, `docs/tickets/E592.md`, `docs/tickets/E607.md`, `docs/tickets/E615.md` |
| T-E640-11 | sr-engineer: confirm nothing to build; run `npm test` (S1) and `node scripts/check-scenario-tests.mjs --results <file>` (addendum §3) expecting exit 0 | T-E640-07, T-E640-08, T-E640-09, T-E640-10 | 0 | — |
