# Review — T-E548-01

covers: T-E548-01, T-E548-02, T-E548-03, T-E548-04, T-E548-05, T-E548-06, T-E548-07, T-E548-08, T-E548-09

## Round 1 — APPROVED — by code-reviewer

## Summary
- Step 7a of `scripts/release.mjs prepare` now removes every first-level file of `qa_reports/` and `review_reports/` and stages the removal of the tracked ones itself. It makes no archive folder, derives no `<CODES>`, and no longer stops with exit 20 `EMPTY_BASELINE`. Exit 20 is retired and not reused (41 classes, 30 manual).
- The release-engineer SOP and `docs/release-cd.md` describe the removal. *Record integrity* now cites the ticket's merged pull request number (R7).
- Tests: one new scenario file covers S1, S1a, S2, S3 and S4. The re-baselines in six owned test files drive the removal end to end.
- The fan-out check reports 16 changed files and 0 out of bounds. No compose golden and no `test/context-budget.test.mjs` change.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — scripts/release.mjs `step7a` (`r.remove` on each first-level file, then a literal-pathspec `git add --update`). Test: e548 S1.
- S1a — implemented — `ctx.removedReports` feeds the "nothing to stage" branch and `covered` in `step8aStage`. Test: e548 S1a.
- S2 — implemented — 7a reads no `prevTag`, and the `EMPTY_BASELINE` class and its throw are gone. Test: e548 S2.
- S3 — implemented — absent folders and folders with only subfolders give an empty `onDisk` and `tracked`, so 7a plans no action. Test: e548 S3.
- S4 — implemented — content/skill-release-engineer.md: Persona, *Record integrity*, Artifact, step 12, and the exit-20 row removed. Test: e548 S4.
- S5 — implemented — docs/release-cd.md `prepare` row. The judge ran the command: exit 0.
- S6 — implemented — the judge ran `node scripts/test-lock.mjs -- npm test`: 5248/5251 pass, 0 fail, 3 skipped, exit 0.

## Correctness
- Every scenario has a test on the public interface (`rel.main` against a real git repo, plus the SOP text), and each assertion would fail on a wrong result. For example, S1 compares the release commit's `--name-status` set exactly and checks the archive file's blob id. S5 and S6 are command scenarios, and the judge ran both.
- Re-baselines checked for weakening:
  - The T-E76-02 sanity check moved from `> 200` to `> 50` characters. It only guards that `fnSrc` extracted a real body: the new `step7a` is about 900 characters, and the class assertions that follow are unchanged. Accepted.
  - Archive seeds were dropped from the e394, e405 and e463 fixtures, as the ticket asks. Without them those suites would have stopped at exit 20 before the build.
  - The counts 42→41 and 31→30 match the one retired class. A new assertion pins that code 20 is not reused.
  - The old L:E53 "no write before the stop" snapshot went away with the stop.
  - The derivation-helper tests were replaced by end-to-end removal tests: L:E36, E37/E38, E45/E46, E49, E50 ×2, E142, E125c and E406-3. These are stronger than before: they check real commit content instead of a pure planner.
- sr-engineer's deviations, all accepted:
  - (1) Staging uses the already-allowed `git add --update -- :(literal)<path>` argv (ALLOWED rule, release.mjs:78), not a new `git rm` rule. This keeps the allow-list unchanged, and the literal pathspec keeps glob characters in a name as data (L:E71b test).
  - (2) The runner `move` op and `renameSync` were removed. They had no remaining caller, so this is dead-code removal.
  - (3) The usage text now reads "cannot name a spec file". `safeSegment` still guards `specs/<feature>.md`, so the message is accurate.
- Dry-run path: `mutate` returns `{status: 0}` under dry-run, so the `add.status` check is safe. `step8aStage` converts a recorded `remove` into a tracked change or a gone untracked file.
- KEEP UNCHANGED items verified:
  - `planStage` and its `exists` filter are unchanged.
  - The `git add -- …` and `git add --update -- …` staging in 8a-1 is intact (release.mjs:628, :632), and so is close-out `["add", "--", ...plan]` (:1102).
  - SOP step 12 still starts `12. Prepare (` and still contains `staging and citation checks, release commit` and `check:bookkeeping`.
  - `safeSegment` is kept.
- No findings.

## Quality
- `agc check — comments` gives two advisories:
  - `test/e548-release-removes-reports.test.mjs:1`: a 14-line header block.
  - `test/release-staging.test.mjs:1152`: an 11-line section header.
  - Kept: both state the scenario-to-test map, the fixture harness and why the archive pins were superseded. That is WHAT and WHY, not a narration of the code. `recommended`: trim both toward 7 lines the next time those files are touched.
- The comments added to scripts/release.mjs are short, present tense, and carry no ticket chatter.
- No absolute local paths appear in the diff, the evidence or the comments (grep for home and tmp prefixes found nothing).

## Architecture
- There is no architecture spec (architect skipped, as the spec records).
- The change stays inside step 7a and the 8a-1 handshake (`ctx.removedReports`). The runner gains a `remove` fs op through the same `inside()` path guard and dry-run recording as `writeFile` and `mkdir`. No layering change.

## Security
- `remove` resolves through `inside()`, which refuses paths outside the repository.
- File names reach git only as `:(literal)` pathspecs in an argv array, never through a shell.
- `isRootReport` uses `safeSegment` to reject subpaths from the `ls-files` output.
- `npm audit --audit-level=high`: exit 0, with 7 low or moderate advisories. They predate this change: the lockfile did not change.

## Performance
- One `ls-files` read, one `readdirSync` per tree, and at most one `git add`. This replaces the old per-tree `ls-tree`, the covers-line file reads and the per-file moves, so there is no regression.

## Verdict
APPROVED — every scenario is built and tested or run, all 61 expected-red entries are green, the re-baselines add no weakening beyond what E548 requires, and there are no `required` findings.

## Round 2 — APPROVED — by code-reviewer

## Summary
- Reopen after CI red: on newer git, step 8a-1 ran `git add --update -- review_reports/` after step 7a had staged the deletion of that folder's only tracked file, and git exited 128 ("pathspec 'review_reports/' did not match any file(s) known to git").
- T-E548-09 fix (a897db5b): `step8aStage` passes `planStage` the tracked changes minus `ctx.removedReports`, so a report folder whose only change is 7a's staged removal is no longer a plan member. One line in `scripts/release.mjs`, plus a two-line WHY comment.
- qa test (476db588): "E548 S1a (CI git)" wraps the spawn. Before each real `git add --update -- <pathspecs>`, it runs real `git ls-files --error-unmatch` and returns 128 with git's own error text when a pathspec matches no index entry.
- Full range `5c048714...HEAD` re-checked. The fan-out check reports 25 changed files, 0 out of bounds.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — unchanged since Round 1. It also passes under the CI-git model (judge probe, scratch only).
- S1a — implemented — scripts/release.mjs `step8aStage` (`changed: [...tracked].filter((p) => !removed.has(p))`). Tests: e548 S1a and e548 S1a (CI git).
- S2, S3 — implemented — the dry-run tests are green. `covered` and the `changed` list given to `checkStagingCompleteness` still include the removed reports, so the staged/leftover accounting is unchanged.
- S4 — implemented — SOP unchanged since Round 1.
- S5 — implemented — the command exits 0.
- S6 — implemented — the full suite exits 0.

## Correctness
- Stand-in fidelity (question 1): the model is index-based, not implementation-based. It asks real git whether each pathspec matches a tracked file, which is the condition CI's git enforces, and it reproduces CI's exact message. It is stricter than local git 2.39, which also accepts an emptied folder that is still on disk. Negative control: with the filter reverted in a scratch copy outside the worktree, the test fails with `RELEASE_STOP MUTATION_FAILED: git add --update exited 128 — error: pathspec 'review_reports/' did not match any file(s) known to git`. With the fix it is green.
- Guarantee (question 2): every remaining plan member contains a tracked status entry other than 7a's removals. Judge probes under the CI-git spawn, scratch only, all green:
  - (a) the S1 fixture, where `qa_reports/archive/old/` is tracked;
  - (b) a report folder whose only other change is a modified tracked `review_reports/archive/old/r.md`, so the member stays in the plan and its pathspec matches that index entry; the commit carries `D` for the root report and `M` for the archive file;
  - (c) both report folders deleted from disk after 7a.
  Step 7a's own add uses literal paths from `git ls-files`, so it always matches. Non-report STAGE_PATHS members only enter the plan when a status entry lies under them.
- optional: a user who `git rm`s every file of a STAGE_PATHS directory before `prepare`, leaving the folder on disk, would still hand 8a-1 a pathspec with no index entry. This predates E548 and the SOP flow never pre-stages, so it is not a defect of this diff.

## Quality
- No findings. The WHY comment at scripts/release.mjs:623-624 is two lines and explains the non-obvious constraint. The test's six-line header comment explains the model; kept because the model's fidelity is the point of the test.

## Architecture
- Fits: the fix lives in the stage-plan input. planStage, its `exists` filter, the `git add --` and `git add --update --` forms, close-out's `["add","--",...plan]`, safeSegment, SOP step 12 and the check:bookkeeping mention are unchanged (KEEP UNCHANGED pins intact; the diff since 6f3059cd touches one line of `scripts/release.mjs`).

## Security
- No findings. No new input crosses a trust boundary, the argv arrays stay arrays, and no shell is involved.

## Performance
- No findings. One extra Set lookup per status entry.

## Verdict
APPROVED — the fix closes the CI failure at its cause (no pathspec without an index entry), the CI-git model fails without it and passes with it, and the full suite is green.
