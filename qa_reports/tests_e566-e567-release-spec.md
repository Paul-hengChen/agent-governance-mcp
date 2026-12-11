# Tests — e566-e567-release-spec (E567, T-E567-01)

Test-file placement: dispatch brief `Test-file placement` line — new file `test/e567-release-spec-removal.test.mjs`
(creation pre-authorized, name fixed at the cut). No existing test file was changed.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e567-release-spec-removal.test.mjs | E567 S1: prepare's release commit deletes the tracked release spec specs/<active_feature>.md together with the root report |
| S2 | test/e567-release-spec-removal.test.mjs | E567 S2: after Step 7a removes the tracked release spec, step 8a-3 does not stop SPEC_UNCLASSIFIABLE and prepare continues to the release commit |
| S3 | test/e567-release-spec-removal.test.mjs | E567 S3: the removed spec is named from active_feature, not from the version — release-cd-v1.2.4-r2 at version 1.2.4 |
| S4 | test/e567-release-spec-removal.test.mjs | E567 S4: a prepare dry-run lists the removal of the tracked release spec with the report removals in step 7a, and changes nothing |
| S5 | test/e567-release-spec-removal.test.mjs | E567 S5: an untracked release spec on disk is handled as today — 7a removes the reports only, the release commit adds the spec, and 8a-3 passes |
| S6 (SOP half) | test/e567-release-spec-removal.test.mjs | E567 S6 (SOP half): the release-engineer SOP's Step 7a removal list and step 12 name the release's own spec; step 12 keeps its `12. Prepare (` prefix |
| S7 (added) | test/e567-release-spec-removal.test.mjs | E567 S7: a prepare re-run after the release commit makes no second commit and Step 7a removes no spec — the spec removed by the first run (S1 shape) and the spec added by it (S5 shape) |
| S8 (added) | test/e567-release-spec-removal.test.mjs | E567 S8: a tracked release spec outside the release range still stops SPEC_REQUIRE — Step 7a's own removal of it does not put it in the range |
| S9 (added, re-baseline) | test/e394-release-script.test.mjs | AC-R10 one exit code per manual-phase failure class (AC-S2) — STAGING_INCOMPLETE trigger fixture only |
| S10 (added) | test/e567-release-spec-removal.test.mjs | E567 S10: a prepare re-run after a post-7a stop (S1 shape) reaches the release commit, which deletes the tracked release spec; 8a-3 does not stop SPEC_UNCLASSIFIABLE |
| S11 (added) | test/e567-release-spec-removal.test.mjs | E567 S11: the SPEC_REQUIRE stop for the release spec Step 7a removed says to commit a change to it on the release branch and re-run, staging alone is not enough — on the first run and on a plain re-run |
| S12 (added) | test/e567-release-spec-removal.test.mjs | E567 S12: after a committed change to the out-of-range release spec, the prepare re-run exits 0 and the release commit deletes the spec with the report |
| S13 (added, re-baseline) | test/e394-release-script.test.mjs | AC-S6 REQUIRE remedy is stage-and-re-run, UNCLASSIFIABLE is the base string, and neither leaves a commit — expected string only |
| S6 (whole) | command (judge runs) | the ticket's S6 `Verification: command` line verbatim: runs this test file, then the `node -e` check of `docs/release-cd.md` line 10 |

The test file reads no `.md` outside `content/` (`node scripts/check-doc-reads.mjs test/e567-release-spec-removal.test.mjs` exit 0).

## Open Interface Details

- Fixture: the harness of `test/e548-release-removes-reports.test.mjs` (in-process `rel.main`, real git, local bare
  origin, canned gh/node). The release gate's pull request is modelled as one commit after the previous tag that
  adds `qa_reports/review_T-E7-01.md` and (tracked case) `specs/<active_feature>.md`; the untracked case writes the
  spec on the release branch only.
- S2 asserts the Given as well as the Then: the spec is gone from disk and deleted in the release commit, so the
  test cannot pass while 7a still leaves the spec in place. It also asserts 8a-3 logged a classification that is
  neither SKIP nor UNCLASSIFIABLE (the spec counts as present) — the exact branch name is not pinned.
- S3 adds a decoy `specs/release-cd-v1.2.4.md` tracked before the previous tag (outside the release range, so it
  does not arm 8a-3's multi-feature branch); it must survive, proving the name is not built from the version.
- S4 "nothing is changed": HEAD sha and full `git status --porcelain=v1 -uall` are equal before and after the
  dry-run; spec and report still on disk. The plan is read from the `release: DRY-RUN [7a] ` lines (as E548 S2).
- S5 runs a dry-run on one fixture (7a plans no `specs/` path) and a real `prepare` on a second (commit has
  `D` report and `A` spec, exit 0, no SPEC_UNCLASSIFIABLE / SPEC_REQUIRE).
- S6 SOP half: lines are located by content, not by line number (resident-test hygiene); the removal line is the
  one naming both report trees and `remov` (same locator as `test/e394-release-sop.test.mjs`). Both assertions use
  the Copy / Strings texts verbatim (`sop.artifacts.removal`, `sop.step12.prepare`). Probed against an in-memory copy
  of the SOP with both edits applied: both pass.

- sr-engineer return 1 (2026-12-12): three collisions in `test/e394-release-script.test.mjs`, classified by the
  coordinator as extensions of existing behaviour (batch lane, no human ruling) and appended as S7-S9:
  - S7 asserts exit 0 on the re-run for BOTH shapes. The S1-shape re-run (spec already deleted by the release
    commit, not on disk, not in 7a's set) today stops SPEC_UNCLASSIFIABLE at 8a-3; exit 0 follows from the
    existing resume contract (e394 "AC-S6 commit, push, PR": re-run exit 0, no new commit) together with S2 (a
    release whose 7a removed the spec passes 8a-3). Judgement call, flagged for the judge: if this is read as
    new 8a-3 behaviour, S7's S1 shape goes to pm. The S5 shape matches sr's proposal (7a skips the spec when
    HEAD is already the release commit). "Removes no spec" is asserted as: HEAD sha and its specs/ tree
    unchanged, the spec's on-disk existence unchanged, `git status -- specs` empty.
  - S8 fixture: e567 `mkRepo` gains one switch — naming `specs/<feature>.md` in `beforeTag` commits it before
    the previous tag and skips the release-branch write. Asserted: exit 32, last stderr line
    `RELEASE_STOP SPEC_REQUIRE: ` with the existing remedy text for that spec, HEAD unchanged. Spec state on
    disk after the stop is not pinned.
  - S9 re-baseline (`test/e394-release-script.test.mjs` STAGING_INCOMPLETE trigger only): `workTree(fx)` ->
    `workTree(fx, { noSpec: true })`; the wip commit then holds no release spec, nothing is staged, and 8a-1's
    nothing-to-commit stop fires before 8a-3. Assertions (exit code, stop-record last line, one stop record)
    unchanged. Verified: the AC-R10 loop now passes STAGING_INCOMPLETE (code 30) and fails first at
    SPEC_REQUIRE (code 32, S8).

- T-E567-04 (re-cut after ruling (a), 2026-12-12; placement per dispatch brief):
  - S10: e567 `fakeSpawn` became a factory; `prepare(fx, { failBookkeeping: true })` makes the canned
    `check-bookkeeping.mjs` exit 1, so the first run stops BOOKKEEPING_CHECK (exit 23) in step 7c, after 7a.
    The Given is asserted (spec off disk and out of the index, no commit). "Fix the cause" = re-run with the
    canned script passing. Then: exit 0, no SPEC_UNCLASSIFIABLE, one commit on the branch, commit deletes spec + report.
  - S11: S8 fixture; two runs with nothing in between. Each: exit 32, last stderr line `RELEASE_STOP SPEC_REQUIRE: `
    containing the Copy `release.specRequire.removedSpec` text verbatim for the spec, not the stage-and-re-run
    sentence, no `amend` (case-insensitive), HEAD unchanged.
  - S12: S8 fixture first run (exit 32); remedy = `git restore --source=HEAD --staged --worktree -- <spec>`, edit,
    `git commit -- <spec>` (only the spec; the first run's other staged changes stay staged). Re-run: exit 0, release
    commit's parent is the edit commit, it deletes spec + report, spec gone from disk and from HEAD's specs/ tree.
    Already GREEN on 33cb4831 — behaviour exists (spec: "no new code path beyond S10/S11"); kept as the regression
    guard for the remedy, not on the manifest.
  - S13: only the one expected string in e394 "AC-S6 REQUIRE remedy…" changed, to the S11 text for `specs/feat.md`;
    test name and every other assertion untouched. `test/release-staging.test.mjs` not touched.
  - `node scripts/check-doc-reads.mjs` on both test files: exit 0.

## Red Reasons

Current (sr-engineer return 1, on 758feb46 + this hop's test edits). S1-S5 and the S6 SOP half are green.

- S7: red — S1 shape: the re-run stops `SPEC_UNCLASSIFIABLE` (exit 33); S5 shape: the re-run makes a second commit deleting the spec the first run added.
- e394 "AC-S6 commit, push, PR": red — the re-run makes a second commit (rev-list count 2), S7's S5 shape.
- e394 "AC-S3 verb allow-list and array argv": red — same second commit; the publish run never reaches `gh release view`.
- S8: red — prepare exits 0 (7a's staged removal puts the spec in 8a-2's union), not 32.
- e394 "AC-S6 REQUIRE remedy is stage-and-re-run…": red — same cause as S8 (exit 0, not 32).
- e394 "AC-R10 one exit code per manual-phase failure class (AC-S2)": red — SPEC_REQUIRE trigger, same cause as S8; its STAGING_INCOMPLETE trigger passes after the S9 re-baseline.

T-E567-04 (on 33cb4831 + this hop's test edits; S1-S9 green):

- S10: red — the re-run stops `SPEC_UNCLASSIFIABLE` (exit 33): 7a does not count its earlier staged spec removal as its own.
- S11: red — the stop detail is still "Stage the missing files and re-run." (no `release.specRequire.removedSpec` swap in 8a-3).
- e394 "AC-S6 REQUIRE remedy is stage-and-re-run…" (S13): red — same cause as S11; expected string re-baselined.
- S12: green (not red) — see Open Interface Details.

## CI Runnability

Headless; temp repos under os.tmpdir(), removed in `after`. No network, no real gh.

## T-E567-06 (lane-CI return, to-lane#9): no new test

Decision (PM + integrator ruling): no new test, no changed expectation, `qa_reports/expected-red_e566-e567-release-spec.txt` unchanged.

- Reproduction = existing S10, S11, S12 in `test/e567-release-spec-removal.test.mjs`. Each runs prepare twice; the
  first run's Step 7a stages the removal of the root report `qa_reports/<report>` before stopping (S10: BOOKKEEPING_CHECK
  exit 23; S11: SPEC_REQUIRE exit 32, then a plain re-run; S12: SPEC_REQUIRE exit 32, then `git commit -- <spec>` only,
  so the report removal stays staged). On the re-run `git ls-files` no longer lists the report, ctx.removedReports
  misses it, and step 8a-1 passes `qa_reports/` to `git add --update`.
- Why it can't be made red here: newer git (lane CI) exits 128 `pathspec 'qa_reports/' did not match any file(s)
  known to git` -> `RELEASE_STOP MUTATION_FAILED`; local git 2.39.5 accepts the empty pathspec, so S10-S12 are green
  locally. CI-only reproduction; the judge confirms the fix on lane CI (or newer git), not by a local red->green.
