# e691-delete-test-comments

## Problem Statement
Constitution §6 says code carries no comments. The source files have none since E647, but 448 of the 452 `.mjs` files
under `test/` still hold 19,387, the check leaves `test/` out, and every lane that edits such a test can fail its review on
it. Among the tests are 59 that are out of date or check nothing of their own and 27 whose title does not say what they
check, and the cleanup left some unused code and wrong citations behind. This feature clears all of that in one lane.

## User Stories
- As an agent working in this repository, I want test files without comments and with true titles, so that a test's name
  and code tell me what it checks.
- As a maintainer, I want `npm test` and CI to fail on a new comment in a test file, so that the files stay that way.

## Acceptance Criteria
Ticket: docs/tickets/E691.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16

No scenario is added at the cut.

## Behaviour Contract
The two tables, the names that go with the tests, the done tickets' new `Verification` lines and the source changes are in
the ticket's Context and are not copied here. Line numbers there and here are those of `a6a245c9`; no file under `test/`,
`tools/`, `scripts/`, `dist/` or `content/` has changed since, so they hold at the start of the lane. After the first edit
of a file, find the next row by its title, not by its line.

### Who does what
- **qa-engineer, T-E691-01 to T-E691-14**: every change under `test/`, whole-file deletions included: the test file
  `test/e166-template-defers-staging.test.mjs`, the snapshot
  `test/fixtures/compose-golden/constitution-monolith.txt`, and the three files of unread test data
  (`test/fixtures/e602/qa-guide/SKILL.md`, `test/fixtures/e463/doc-paragraphs.json`,
  `test/fixtures/e612/content-changes.patch`). Also the `Verification` lines of the 12 done tickets, and no other line of
  them.
- **sr-engineer, T-E691-15 to T-E691-19**: `scripts/`, `tools/`, `dist/` and the documents. It edits no file under `test/`;
  a test that is wrong goes back to qa-engineer.

### Hand edits (T-E691-01 to T-E691-13)
- A done ticket's line changes in the task and the commit that changes its test. E587 is the one exception in place: its
  test goes in T-E691-04, but its line names E607 S1 by the title T-E691-02 gives it, so T-E691-04 comes after.
- Comments are not cleaned by hand: a comment block above a deleted test may go with it, the script takes the rest. No edit
  adds a comment.
- S6 compares the opening lines of all tests, so no other test's opening line changes, not even its spacing.
- `test/feature-lease.test.mjs` alone comes to more than 300 changed lines, so its rows are split: the eight from `:386` to
  `:537` in T-E691-06, the five from `:574` to `:698` and the new title at `:738` in T-E691-07. `readContentFile` stays, S6 of
  that file uses it.
- `test/e296-manifest-tier.test.mjs:160` becomes stricter in the same task that deletes
  `test/e297-main-protected-sop.test.mjs:119`, so the check is never without a holder.

### Expected red (until T-E691-15)
`qa_reports/expected-red_e691-delete-test-comments.txt` lists exactly five tests, one per line, each with its reason in a
`#` line above it:
- the three `E90 class guard` tests of `test/e90-golden-capture-completeness.test.mjs`, the first under its new title, and
  S1 of `test/e573-capture-stand-in.test.mjs`: the capture script still writes the snapshot. Entered in T-E691-01.
- `E646 S11` of `test/check-no-comments.test.mjs`: the check still leaves `test/` out. Entered in T-E691-09.

Any other red test is a mistake in the hand edits and is fixed before T-E691-14. The file is committed before T-E691-14,
because that commit takes nothing outside `test/` but files under `.current/`.

### The deletion commit (T-E691-14)
- The script follows the ticket's section "The comments go by script". It stays outside the repository.
- Everything else is committed first. Then the script runs, and the check of the ticket's step 2 must exit 0 before the
  commit. A file that fails is fixed in the script, and the script runs again; the result is not patched by hand.
- The first line of the commit is exactly `test(e691): every comment in the test files is deleted by script`, once in the
  branch. The commit cannot be repeated: no amend, no reset.
- A test commit after it, for example in a review round, adds no comment.

### Scripts, source files and documents (T-E691-15 to T-E691-19)
- `dist/` is rebuilt with `npm run build` in each task that changes a file in `tools/`, and committed with it. `tsc` does not
  delete the four `dist/tools/comment-tags.*` files; T-E691-16 does.
- The negated condition in `tools/handoff-orchestrator.ts` keeps the body of the old `else` at its indentation, so the diff
  stays small.
- `CLAUDE.md` keeps its number of lines, or the map's citations of it (`docs/agent-map.md:177`, `:217`, `:218`) move in the
  same task. The same goes for `docs/ticket-format.md` (`docs/agent-map.md:117`).
- Citations that move in T-E691-18: `docs/agent-map.md:136` and `:138` (`tools/handoff-orchestrator.ts`), `:164`
  (`tools/storage-sqlite.ts:247`) and `docs/dependency-advisories.md:67`. The last one names `:856` today, the call stands
  at `:844`, and it takes the call's line after the ten lines are gone. The citations of both files above the changed
  lines do not move.
- The generated blocks of `docs/agent-map.md` do not change. If `npm run check:agent-map` calls one stale, run
  `npm run agent-map` and commit its result.

### Review
code-reviewer checks the commit of T-E691-14 with S1 and S2 instead of reading it (R4), and reads every other change in
full.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| commit.deletion | `test(e691): every comment in the test files is deleted by script` | docs/tickets/E691.md, Order and size |
| test.titles | the 27 titles of the table "Tests that stay and get a true title" | docs/tickets/E691.md |
| doc.ticket-format | `fan-out check of the lane's diff` | docs/tickets/E691.md S13 |
| doc.contributing | `cat content/const-*.md` | docs/tickets/E691.md S9 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- A test for the two places R2 names, and one for the untested stop of the release script.
- Text fixtures the ticket does not name, the proof scripts under `.current/history/`, the scenario text of done tickets,
  and the empty `catch` blocks in the source files.
- Any other compose golden, `content/**`, `docs/backlog.md` and `CHANGELOG.md`.

## Dependencies / Prerequisites
- The ticket depends on no other ticket. `typescript` is already a devDependency; the deletion script uses it.
- External references: none in the ticket. No design source.
- No architect hop: the ticket and R1–R6 fix the design; there is no new module, data model or shared API.
- `task_size` (5 files, 300 lines):
  - Only the lines of the commit in T-E691-14 are exempt (R4).
  - Added and deleted lines both count, those of files deleted whole too. The largest of these, the snapshot, has 213
    lines, so no deleted file is over the limit by itself. Earlier tickets let whole-file deletions go past 300 lines
    (E615, E627, E635); this cut does not need that.
  - `dist/` is written by `npm run build` and proved by S15, so its files do not count toward the five, as in E615 and
    E626. The line estimates of T-E691-16 to T-E691-18 include its changed lines, and stay under 300 with them.
  - Estimates come from the test bodies as the TypeScript parser reads them, with the comments above them.
  - The expected-red list and the reports are bookkeeping and are not in `touches`.
- No test outside the lane's files needs a new baseline: every test file under `test/` is in the allowed paths, and the
  ticket's trial ran the full suite after the hand edits and the deletion.
- The sr-engineer tasks run one after the other: they share `CLAUDE.md`, `docs/agent-map.md` and the scanner files. No
  parallel lane.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E691-01 | qa-engineer: the constitution snapshot goes with its comparison, its two list entries and the two counts (12 to 11, 11 to 10); qa_reports/expected-red_e691-delete-test-comments.txt starts with the four tests of e90 and e573 that go red here (S6, S7, S8) | none | 5, about 235 lines | `test/fixtures/compose-golden/constitution-monolith.txt`, `test/compose-equivalence.test.mjs`, `test/e604-core-sop-wins.test.mjs`, `test/e90-golden-capture-completeness.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs` |
| T-E691-02 | qa-engineer: E607 S1 gets its true title and loses the line count and linesOf; the four done tickets that name it follow (S6, S7) | none | 5, about 15 lines | `test/e607-pm-core.test.mjs`, `docs/tickets/E607.md`, `docs/tickets/E611.md`, `docs/tickets/E612.md`, `docs/tickets/E615.md` |
| T-E691-03 | qa-engineer: rows of e517 (S1 title, S3 title and history part), e543 and e549 with their orphaned names; both lines of E543 name E517 S1 (S5, S6, S7) | none | 5, about 95 lines | `test/e517-coord-batch-stop-lease.test.mjs`, `docs/tickets/E517.md`, `test/e543-coord-lease-pm-path-rule.test.mjs`, `docs/tickets/E543.md`, `test/e549-cite-prs-remove-reports.test.mjs` |
| T-E691-04 | qa-engineer: rows of e437, e438, e439 and e453; the line of E587 names E607 S1 by its new title (S6, S7) | T-E691-02 | 5, about 80 lines | `test/e439-rationale-fenced-stories.test.mjs`, `docs/tickets/E587.md`, `test/e437-repo-only-paths.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/e453-served-text-v5.test.mjs` |
| T-E691-05 | qa-engineer: E602 S7 keeps its sr-engineer half under its true title; the three files of unread test data go (S6, S7, S8) | none | 5, about 210 lines | `test/e602-role-guides.test.mjs`, `docs/tickets/E602.md`, `test/fixtures/e602/qa-guide/SKILL.md`, `test/fixtures/e463/doc-paragraphs.json`, `test/fixtures/e612/content-changes.patch` |
| T-E691-06 | qa-engineer: rows :386 to :537 of feature-lease, the rows of feature-scope-gate and subagent-templates; the line of E618 follows (S6) | none | 4, about 155 lines | `test/feature-lease.test.mjs`, `docs/tickets/E618.md`, `test/feature-scope-gate.test.mjs`, `test/subagent-templates.test.mjs` |
| T-E691-07 | qa-engineer: rows :574 to :738 of feature-lease (SQ4 included), the rows of e416, e423, e448 and e350 (S6, S7) | T-E691-06 | 5, about 200 lines | `test/feature-lease.test.mjs`, `test/e416-filing-bar.test.mjs`, `test/e423-spec-workshop.test.mjs`, `test/e448-judge-evidence-checks.test.mjs`, `test/e350-fanout-call-form.test.mjs` |
| T-E691-08 | qa-engineer: rows of e481, e497 and e391; the lines of E481 and E497 follow (S6, S7) | none | 5, about 45 lines | `test/e481-ticket-reviewer.test.mjs`, `docs/tickets/E481.md`, `test/e497-raw-text-tests.test.mjs`, `docs/tickets/E497.md`, `test/e391-prompt-audit-stale-facts.test.mjs` |
| T-E691-09 | qa-engineer: row of e557 with its two sizes, the line of E557; e259 and its fixture lose the d marks; E646 S11 moves the test/ files to the first list and adds S3 of the ticket; the expected-red file gets its fifth entry (S3, S6, S10) | T-E691-01 | 5, about 35 lines | `test/e557-short-review-report.test.mjs`, `docs/tickets/E557.md`, `test/e259-comment-scan-brace.test.mjs`, `test/fixtures/e259/js-baseline.fixture.txt`, `test/check-no-comments.test.mjs` |
| T-E691-10 | qa-engineer: e296 becomes stricter and gets its true title, then the rows of e297, e295, e292 and e392 (S6, S7) | none | 5, about 75 lines | `test/e296-manifest-tier.test.mjs`, `test/e297-main-protected-sop.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/e292-integrator-sop.test.mjs`, `test/e392-subagent-templates.test.mjs` |
| T-E691-11 | qa-engineer: rows of stale-dispatch-detection, e434, pixel-gate-attestation, cut-approval-gate and e115 with their orphaned names (S6) | none | 5, about 255 lines | `test/stale-dispatch-detection.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/pixel-gate-attestation.test.mjs`, `test/cut-approval-gate.test.mjs`, `test/e115-join-precondition.test.mjs` |
| T-E691-12 | qa-engineer: rows of qa-flow, qa-visual-skill-split, skill-evolution-v3.11, release-staging and verify-release (S6, S7) | none | 5, about 235 lines | `test/qa-flow.test.mjs`, `test/qa-visual-skill-split.test.mjs`, `test/skill-evolution-v3.11.test.mjs`, `test/release-staging.test.mjs`, `test/verify-release.test.mjs` |
| T-E691-13 | qa-engineer: rows of context-budget, dispatch-log, e5 and e164-e167, e166 is deleted whole; then the commands of S6 and S7 on the commit, and the full suite is red only on the five expected tests (S6, S7) | T-E691-01, T-E691-02, T-E691-03, T-E691-04, T-E691-05, T-E691-06, T-E691-07, T-E691-08, T-E691-09, T-E691-10, T-E691-11, T-E691-12 | 5, about 70 lines | `test/context-budget.test.mjs`, `test/dispatch-log.test.mjs`, `test/e5-intake-tiering.test.mjs`, `test/e164-e167-content.test.mjs`, `test/e166-template-defers-staging.test.mjs` |
| T-E691-14 | qa-engineer: the uncommitted script deletes every comment in the test files, in one commit that holds nothing else, after the check of step 2 exits 0; then the command of S2, the first and third part of S1, and the full suite is red only on the five expected tests (S1, S2) | T-E691-13 | 447, by script | `test/*.mjs`, `test/eval/*.mjs`, `test/eval/lib/*.mjs`, `test/fixtures/*/*.mjs` |
| T-E691-15 | sr-engineer: the check covers test/, the capture script drops the snapshot, CLAUDE.md:156-157, the npm lifecycle entry of the map and CONTRIBUTING.md follow; the five expected-red tests turn green (S1, S3, S4, S8, S9, S14) | T-E691-14 | 5, about 45 lines | `scripts/check-no-comments.mjs`, `scripts/capture-constitution-golden.mjs`, `CLAUDE.md`, `docs/agent-map.md`, `CONTRIBUTING.md` |
| T-E691-16 | sr-engineer: the documentation-tag rules go, with the four dist/tools/comment-tags files and the words in CLAUDE.md:108; dist rebuilt (S10, S15) | T-E691-15 | 5 and `dist/`, about 200 lines | `tools/comment-tags.ts`, `tools/comment-types.ts`, `tools/comment-lang-js.ts`, `tools/comment-langs.ts`, `CLAUDE.md`, `dist/tools/comment-*` |
| T-E691-17 | sr-engineer: the scanner fields body, docstring and delimiterOnly go with the helpers that only compute them; dist rebuilt (S10, S15) | T-E691-16 | 3 and `dist/`, about 130 lines | `tools/comment-types.ts`, `tools/comment-lex.ts`, `tools/comment-lang-js.ts`, `dist/tools/comment-*` |
| T-E691-18 | sr-engineer: planMoves loses two parameters, the lease check its empty branch, the schema text its ten comment lines; dist rebuilt; the citations of both documents follow and the three wrong ones are corrected (S11, S12, S15) | T-E691-17 | 5 and `dist/`, about 70 lines | `tools/lane-migrate.ts`, `tools/handoff-orchestrator.ts`, `tools/storage-sqlite.ts`, `docs/dependency-advisories.md`, `docs/agent-map.md`, `dist/tools/lane-migrate.*`, `dist/tools/handoff-orchestrator.*`, `dist/tools/storage-sqlite.*` |
| T-E691-19 | sr-engineer: docs/ticket-format.md names the check of the lane's diff; every command scenario runs on the committed branch, the build changes nothing in dist, the full suite is green (S13, S15, S16) | T-E691-18 | 1, about 4 lines | `docs/ticket-format.md` |
