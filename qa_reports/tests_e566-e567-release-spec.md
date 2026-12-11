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

## Red Reasons

- S1: red — the release commit deletes only the report; `specs/release-cd-v1.2.4.md` is kept (7a does not remove the spec yet).
- S2: red — 7a does not remove the tracked spec, so the Given assertion "Step 7a removed the release spec before 8a-3 ran" fails. (With 7a fixed but 8a-3 not, it goes red on SPEC_UNCLASSIFIABLE / exit 33.)
- S3: red — the release commit keeps `specs/release-cd-v1.2.4-r2.md`.
- S4: red — the dry-run's 7a plan lists only `remove qa_reports/review_T-E7-01.md` and its `git add --update`.
- S5: GREEN now, by design — it pins today's behaviour for an untracked spec (R22) and must stay green after the change.
- S6 (SOP half): red — `content/skill-release-engineer.md:29` and `:48` do not yet name the release's own spec (T-E567-03).

## CI Runnability

Headless; temp repos under os.tmpdir(), removed in `after`. No network, no real gh.
