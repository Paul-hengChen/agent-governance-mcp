# Test comments and leftovers of the comment cleanup

Spec-workshop run, 2026-12-22. Source: the open items of the closed plan `specs/fanout-e631-e692.md`
(`### 待人類決定`), the optional findings of the E647 review, and backlog E691 and E693. The previous record is
`docs/discussions/2026-12-21-repo-comment-cleanup.md`.

## Survey (main @ `a6a245c9`)

Counts and trials ran in scratch copies; nothing was changed in the repository.

- `test/` holds 452 `.mjs` files, ten of them under `test/fixtures/`; 448 have comments: 19,387 comments on 19,857
  lines (`scripts/check-no-comments.mjs` with the files as targets). Backlog E691 said about 10,515 lines.
- The check leaves `test/` out (`scripts/check-no-comments.mjs:11-12`), but reads the files when they are named: about 1
  second for all of them.
- Why it matters now: the first E647 review sent the ticket back only because three test files had reworded five old
  comment lines (commit `57788e8f`). Every lane that edits a test with comments can hit this.
- Trial, comments only: a script deleted all of them; the code tokens of all files stayed equal, and of 5,143 tests one
  failed, E517 S3 (`test/e517-coord-batch-stop-lease.test.mjs:105`), which counts a history comment.
- No tool reads the 14 `eslint-disable` comments in the test files: no linter is in `package.json` or in CI.
- Tests that read other test files as text: seven read one or two named files
  (`test/e122-state-render-injection.test.mjs:78`, `test/e269-budget-title-sync.test.mjs:55`,
  `test/e292-integrator-sop.test.mjs:110`, `test/e392-subagent-templates.test.mjs:190`,
  `test/e516-spec-workshop-git-grant.test.mjs:282`, `test/e517-coord-batch-stop-lease.test.mjs:94`,
  `test/e90-golden-capture-completeness.test.mjs:48-49`), and `test/e538-no-doc-reads.test.mjs:30` reads all of them.
  Only E517 S3 looks for a comment.
- Trial, the whole ticket: a reference version showed one test backlog E693 did not name,
  `test/e516-spec-workshop-git-grant.test.mjs:129`, which counts the fixtures that hold one sentence.
- Only qa-engineer writes test files (`content/const-05-core-standards.md:5`, *Test ownership*), and the `task_size`
  budget has been applied to its tasks too (`.current/history/2026-12/e639/tasks.md:6-7`). So the large deletion needs an
  exception, as E647 did (R28 of the previous record): R4.
- The title of E543 S1 (`test/e543-coord-lease-pm-path-rule.test.mjs:71`) is as untrue as that of S2: both name a clause
  E615 removed. Only a comment above S1 says so, and it goes with the others.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-22 | Q30 — The seven small leftovers go into one ticket: the doc-tag rules nothing reads (`tools/comment-tags.ts`, `tools/comment-lang-js.ts:122`, `tools/comment-types.ts:20`), two parameters of `planMoves` that always get the same value (`tools/lane-migrate.ts:77`, only caller `:198`), the empty `if` branch at `tools/handoff-orchestrator.ts:247`, ten SQL comment lines that point at a deleted comment (`tools/storage-sqlite.ts:110-119`), the wrong check named in `docs/ticket-format.md:140-141`, three citations that were off before the cleanup (`docs/dependency-advisories.md:67`, `docs/agent-map.md:118`, `docs/agent-map.md:125`), and the title at `test/e543-coord-lease-pm-path-rule.test.mjs:89`, which names a clause the test no longer checks? | Yes. | — |
| R2 | 2026-12-22 | Q31 — No new test for the two places the integrator listed as untested? The order at `docs/lane-protocol.md:119` is tested in the integrator's own rules (`test/e262-architect-hop-order.test.mjs:29`), and the server allows only that role order (`tools/transitions.ts:105-109`). The scan deleted with AC10 of `test/e445-spec-workshop-questioning.test.mjs` has a replacement: `test/e423-spec-workshop.test.mjs:245` scans the whole file, and it failed on a scratch copy with a repository-only path planted in step 3. | Yes, none. | — |
| R3 | 2026-12-22 | Q32 — Delete the comments in `test/` next, before the unattended-mode tickets, and let `check:no-comments` cover `test/` too? | Yes. | R11 of the previous record (a later run; the check does not scan `test/` yet) |
| R4 | 2026-12-22 | Q33 (the ticket-reviewer showed that the previous plan applied the size limit to test tasks too: two tasks of 17 and 10 files were cut again, `.current/history/2026-12/e639/tasks.md:6-7`) — For E691 only, the lines the script deletes do not count toward the limit of 5 files and 300 lines per task (`content/const-01-core-head.md:18`), and the judge checks them by command instead of reading them line by line; edits made by hand count and are read as usual? | Yes. | — (an exception to the constitution's `task_size` budget, for E691 only; the same as R24 and R28 of the previous record gave E647) |
| R5 | 2026-12-22 | Q34 — 38 more tests in 27 files carry a title that does not say what the test checks (E543 S1 among them); correct the titles in E691? | Not as asked: assess each of these tests first. A test that is out of date or does not matter is deleted; only the others get a true title. | R1, for the title at `test/e543-coord-lease-pm-path-rule.test.mjs:89` |
| R6 | 2026-12-22 | Q35 — Removing the tag rules leaves three fields of the comment scanner without a reader in the code (`tools/comment-types.ts:5-7`) and helpers that only compute them; delete those too, in `tools/comment-lex.ts` and `tools/comment-lang-js.ts` as well? | Yes. | — (widens R1's first item) |

## Assessment of the tests with an untrue title (R5)

The list grew from 39 tests (the 38 of Q34 and E543 S2) to 83, all of the same kind:

- reading all 4,594 test names gave 14 more;
- the ticket-reviewer found 7 whose title speaks of the release manual, which their test does not read;
- a script then compared every title with the code its test reaches and with the names the product still has, and
  listed the tests that assert nothing. Reading its hits gave 23 more, 17 of them about the release exception that E615
  removed from the lease and from the stale-dispatch advisory.

Each of the 83 was read against what it checks and against the tests that check the same.

- **58 go.** A test goes when it checks only that something already removed is absent (ruling 10 of
  `docs/discussions/2026-12-03-stale-test-audit.md`), reads only frozen fixtures or checks no rule at all (ruling 6), or
  repeats a check another test makes (ruling 12). 25 of them are from the first 39.
- **25 stay with a true title**, 14 of them from the first 39: the rule they check is current and no other test checks it.
  Seven of them also lose a line on something that is gone, or a repeated check, and
  `test/e296-manifest-tier.test.mjs:160` becomes stricter, so that nothing is lost with
  `test/e297-main-protected-sop.test.mjs:119`.
- The two tables of `docs/tickets/E691.md` hold every test with its reason. They also hold three rows that do not come
  from R5: the comparison with the constitution snapshot (E693), the title of E517 S3 and the count in the title of
  `test/e90-golden-capture-completeness.test.mjs:81`.
- **How "another test checks it" was tested.** In scratch copies the text or the code behind each of these tests was
  broken, 65 breaks in all; every test the table names failed for its break.
- One more break went unnoticed by every test, the one that goes (`test/e166-template-defers-staging.test.mjs:21`)
  included: the release script no longer stopping on an incomplete stage
  (`.claude/skills/agc-release-engineer/scripts/release.mjs:563`). Nothing is lost with the deletion, and no ticket is
  cut for it.
- 14 `Verification` lines in 12 finished tickets name one of the 83 tests. They change in the same task (rulings 19 and
  20 of the audit): to the new title, or to the test that checks the same.
- Three files of test data that no test reads go with them (ruling 6).
- **The limit of the search.** It finds a title that names something its test does not touch or that is gone. A title
  that is untrue in another way can still be there. Tests with a true title were not assessed again; the audit of
  2026-12-03 did that.

## Tickets

| ticket | content | rulings |
|---|---|---|
| E691 | The comments in `test/`, the check's scope, 58 outdated tests and 25 titles, the constitution snapshot of E693, and the leftovers | R1–R6; rulings 4, 6, 10, 12 and 18–20 of `docs/discussions/2026-12-03-stale-test-audit.md` |

One ticket holds everything because the parts share files: the script changes every test file, so any other ticket that
edits a test would need a wave of its own. E693 gets no ticket file; its backlog line says it is covered by E691.

The hand edits touch 51 files under `test/` and 12 finished tickets, and count toward the task limit (R4), so the lane
gets about 17 tasks: 13 for the hand edits, one for the deletion, three for the rest. Basis for the time: in lane E640,
six tasks of the same kind took 8 minutes, and the lane went from the cut to its first review in 22 minutes (commits of
2026-12-21, 18:53 to 19:15); lane E647, a single large deletion, took one hour from the plan to the merge.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E691 | — |

## Review

2026-12-22 to 2026-12-23, ticket-reviewer run as a subagent, 3 rounds, 18 challenges.

- Round 1, 12 challenges: 1 (the task limit counts test files) became Q33 and R4; 9 and 10 (untrue titles) became Q34 and
  R5; 11 (scanner fields nobody reads) became Q35 and R6; 2–8 and 12 were factual and are corrected in the ticket and in
  this record.
- Round 2, 6 challenges, one blocking, all factual and corrected: 13 (the check before the deletion commit let a blank
  pass that S2 rejects afterwards), 14 (S6 did not count nested tests), 15 (seven more untrue titles, which led to the
  wider search), 16 (a fixture left without a reader), 17 (two numbers in the survey), 18 (one check made stricter, three
  rows completed).
- Round 3: `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-23 | human | Rulings R1–R6; ticket file E691, with the list of R5 grown from the 38 tests of Q34 to 83 (58 go, 25 get a true title) and three test data files no test reads; no ticket for the untested stop of the release script (`.claude/skills/agc-release-engineer/scripts/release.mjs:563`), named in the approval request; backlog lines E691 and E693; the wave table (one ticket, one wave) | this spec-workshop session ("核准") |
