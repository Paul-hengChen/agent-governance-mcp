# e511a-conductor-sop-pins

## Problem Statement
Six test files that read `content/skill-conductor.md` and `content/skill-integrator.md` pin more than the rule they check: total line counts, fixed line indexes, frozen "before" lines and a whole-file fixture comparison of the conductor SOP. These pins were written to prove that a closed ticket edited its own line in place; now they only detect that the file changed, so any later edit to the served files (waves 2–5 of `specs/fanout-merged-waves.md`: e505, e507, e506, e501) turns them red. This ticket rewrites those assertions to locate text by content or section heading, keeps every rule check, and makes no change outside `test/` and the listed done-ticket verification lines (rulings R1–R15, `docs/discussions/2026-12-05-e511.md`).

## User Stories
- As a lane that edits the conductor or integrator SOP, I want these tests to check the rule sentences and not the line layout, so that an edit elsewhere in the file does not turn them red.
- As the code reviewer, I want every rewritten assertion to still fail when its rule sentence is removed, so that the rewrite did not weaken a rule check.

## Acceptance Criteria
Ticket: docs/tickets/E511a.md

| scenario | task |
|---|---|
| S1 — an edit at the top and the end of each served file breaks none of these tests | T-E511A-01, T-E511A-02, T-E511A-03, T-E511A-04 |
| S2 — every rewritten assertion still fails when its rule is removed (`## Reverse check` in `review_reports/review_T-E511A-*.md`, done by code-reviewer) | T-E511A-01, T-E511A-02, T-E511A-03, T-E511A-04 |
| S3 — the full suite passes and every done ticket's named tests are found | T-E511A-01, T-E511A-02, T-E511A-03, T-E511A-04 |

Each scenario carries its own `Verification:` line in the ticket file; code-reviewer runs them verbatim. S1 runs on `git archive HEAD`, so the test changes must be committed before it runs.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string; renamed test titles are qa-engineer interface detail, and each done ticket's `Verification: test` line is updated to the new title in the same change (ticket Context, R11/R14) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any edit to `content/**`, `docs/lane-protocol.md`, or any served file (R4).
- Pins on any file other than the three served files (R1) — e.g. `content/const-*.md`, spec-workshop / ticket-reviewer SOPs, `CLAUDE.md` line counts.
- Any test file not in the ticket's allowed paths (the other E511b–f lanes own theirs).
- Any change in a done-ticket file other than its `Verification: test` line naming a renamed test; `docs/tickets/E466.md` is not touched (R12: e466-prompt titles stay).
- Re-opening rulings R1–R15 (or R16) of `docs/discussions/2026-12-05-e511.md`.
- Adding a helper file for the S1 trial edit (R9); adding a "do not pin line counts" rule to any SOP (R4).
- Release bookkeeping (version, CHANGELOG, backlog) — release-engineer, post-PASS, outside this lane.

## Dependencies / Prerequisites
- Base: `cfe73efd` (`.current/e511a/base-sha`). No dependency lanes (wave 1).
- Merged base: the integrator merged `origin/main` at `501035a5` into this branch (merge commit `7ba50cf8`), which brought `specs/fanout-merged-waves.md` onto the branch; the cut check now reads that branch copy by relative path. Scope checks (allowed paths, `touches`) run against the merge-base: `git diff origin/main...HEAD` (merge-base `501035a5`), not against `cfe73efd`.
- Chain (test-only ticket, per the manifest's PM brief): qa-engineer rewrites the tests, deletes the fixture, renames tests and updates the done-ticket `Verification: test` lines → sr-engineer confirms there is nothing to build (no code change) → code-reviewer judges, runs S1–S3, writes the `## Reverse check` section (R10) and PASS.
- No expected-red set is anticipated: the rewritten tests are green on the base tree; qa-engineer records an empty or absent `qa_reports/expected-red_e511a-conductor-sop-pins.txt` per its SOP.
- S3 uses `scripts/scenario-results-node.mjs` as on the base; the E483 update lands at the integration layer after wave 1 (manifest note, review A5).
- Allowed paths (exactly the ticket's, plus lane bookkeeping):
  - `test/e474-question-relay.test.mjs`
  - `test/e476-origin-main-reads.test.mjs`
  - `test/e488-sop-reads.test.mjs`
  - `test/e490-wave-done-host.test.mjs`
  - `test/e493-launcher-precheck.test.mjs`
  - `test/e466-prompt.test.mjs`
  - `test/fixtures/e466/skill-conductor.expected.md` (deleted)
  - `docs/tickets/E474.md`, `docs/tickets/E476.md`, `docs/tickets/E488.md`, `docs/tickets/E490.md`, `docs/tickets/E493.md` (`Verification: test` lines only)
  - bookkeeping: `specs/e511a-*.md`, `.current/e511a/**`, `qa_reports/`, `review_reports/`
- External refs: none (Resource Audit: the ticket and record cite only repo paths).

## Gate Summary
- Visual State-Count / Geometric-Density / Scope Decision: not armed (no design file). Scope: single feature (`scope_decision: single-feature`).
- Parallel-Lane Cut: this spec is already one lane of `specs/fanout-merged-waves.md` (wave 1); no further split.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: zero questions. The ticket fixes each pin to change, the replacement shape (R2, R3, R13), the rename rule (R11, R14) and the e466 scope (R12).
- Option choice: none. needs-human-ruling item: none.
- Cut revision (integrator pre-review): the original T-E511A-01 (10 files) exceeded the task_size budget (≤ 5 files / 300 lines); it is split into T-E511A-01..03 by test file, and the former T-E511A-02 (e466) is now T-E511A-04. Ledger rows T-E511A-01/02 were unchecked and had their descriptions edited in place (ids and checkboxes unchanged); T-E511A-03/04 were added.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E511A-01 | qa-engineer: in the e474 and e476 conductor test files, delete line-count asserts, replace fixed `lines[n]` indexes and frozen before-lines (`SOP_LINE_10`) with heading/text lookups that keep the rule check, rename tests whose titles name removed pins, update the matching done-ticket `Verification: test` lines | none | 4 | `test/e474-question-relay.test.mjs`, `test/e476-origin-main-reads.test.mjs`, `docs/tickets/E474.md`, `docs/tickets/E476.md` | — |
| T-E511A-02 | qa-engineer: same rewrite in the e488 and e490 test files (`LINE_10_HEAD`, `LINE14_BEFORE`, `LINE17_BEFORE`), update the matching done-ticket `Verification: test` lines | none | 4 | `test/e488-sop-reads.test.mjs`, `test/e490-wave-done-host.test.mjs`, `docs/tickets/E488.md`, `docs/tickets/E490.md` | — |
| T-E511A-03 | qa-engineer: same rewrite in the e493 test file (`LINE14_BEFORE`), update the matching done-ticket `Verification: test` lines | none | 2 | `test/e493-launcher-precheck.test.mjs`, `docs/tickets/E493.md` | — |
| T-E511A-04 | qa-engineer: remove the whole-file conductor SOP fixture comparison from `test/e466-prompt.test.mjs` (other assertions and titles stay) and delete the fixture | none | 2 | `test/e466-prompt.test.mjs`, `test/fixtures/e466/skill-conductor.expected.md` | — |
