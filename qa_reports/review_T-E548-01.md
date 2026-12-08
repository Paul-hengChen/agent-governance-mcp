# Judge report — T-E548-01

covers: T-E548-01, T-E548-02, T-E548-03, T-E548-04, T-E548-05, T-E548-06, T-E548-07, T-E548-08, T-E548-09

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e548-release-removes-reports.txt, 61 entries in 7 files. Suite: 0 actual reds.
- All 61 manifest entries are green now. The scenario tests (e548 S1, S1a, S2, S3, S4) went green when T-E548-07/08 were built. The re-baselined pins in e394-release-script, e394-release-sop, e405, e463, feature-lease and release-staging went green when the archive, `<CODES>` and exit 20 were removed.
- No actual red is off the manifest.
- The AC-P4 count pin in e394-release-sop (31→30) was never on the manifest. qa re-baselined it after sr-engineer return #1, and it is green.

## AC Execution Log
- S1 — test test/e548-release-removes-reports.test.mjs — E548 S1: prepare removes the root reports of both trees in the release commit, makes no archive folder, and leaves qa_reports/archive/ untouched — ok — pass
- S1a — test test/e548-release-removes-reports.test.mjs — E548 S1a: with no archive left, the removal of the only two reports is still staged — the release commit removes them and prepare does not stop STAGING_INCOMPLETE — ok — pass
- S2 — test test/e548-release-removes-reports.test.mjs — E548 S2: with no previous tag and root reports, a prepare dry-run does not stop EMPTY_BASELINE and step 7a plans their removal — ok — pass
- S3 — test test/e548-release-removes-reports.test.mjs — E548 S3: with no file directly under qa_reports/ or review_reports/ (absent folders, or only subfolders), a prepare dry-run plans nothing in step 7a and continues — ok — pass
- S4 — test test/e548-release-removes-reports.test.mjs — E548 S4: the release-engineer SOP cites the merged pull request number for a claimed review or QA round, and names no report archive or EMPTY_BASELINE — ok — pass
- S5 — node -e "process.exit(require('fs').readFileSync('docs/release-cd.md','utf8').includes('archives the evidence')?1:0)" — exit 0 — pass
- S6 — node scripts/test-lock.mjs -- npm test — exit 0; tests 5251, pass 5248, fail 0, skipped 3 — pass
## 2026-12-08T06:14:31.672Z — PASS — by code-reviewer

suite-result: 5248/5251 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S4 covered by test/e548-release-removes-reports.test.mjs (green); S5 command exit 0; S6 full suite exit 0 (5248/5251, 0 fail, 3 skipped). All 61 expected-red entries green, none off-manifest. Re-baselines (function-length sanity >200 to >50, archive seeds dropped, 42->41 / 31->30 counts) add no weakening beyond E548; derivation unit tests replaced by stronger end-to-end removal tests. sr deviations accepted (literal-pathspec git add --update instead of git rm; dead move op removed; usage text). KEEP UNCHANGED items intact; fanout check 0 out of bounds; no golden/context-budget change; exit 20 not reused; npm audit high exit 0. Recommended only: trim two long test comment blocks.


## Round 2 — APPROVED — by code-reviewer

## Expected-Red Diff
- test/e548-release-removes-reports.test.mjs | E548 S1a (CI git): … — scenario test, now green: built by T-E548-09 (red with the fix reverted in a scratch copy, with the same message as CI).
- All 61 Round 1 entries are still green. The full suite has 0 failures, so there is no red outside the manifest.

## AC Execution Log
- S1 — test test/e548-release-removes-reports.test.mjs — E548 S1: prepare removes the root reports of both trees in the release commit, makes no archive folder, and leaves qa_reports/archive/ untouched — ok — pass
- S1a — test test/e548-release-removes-reports.test.mjs — E548 S1a: with no archive left, the removal of the only two reports is still staged — the release commit removes them and prepare does not stop STAGING_INCOMPLETE — ok — pass
- S1a (CI git) — test test/e548-release-removes-reports.test.mjs — E548 S1a (CI git): with no archive left, prepare never hands `git add --update` a report-folder pathspec that matches no tracked file — the release commit removes both reports and prepare does not stop — ok — pass
- S2 — test test/e548-release-removes-reports.test.mjs — E548 S2: with no previous tag and root reports, a prepare dry-run does not stop EMPTY_BASELINE and step 7a plans their removal — ok — pass
- S3 — test test/e548-release-removes-reports.test.mjs — E548 S3: with no file directly under qa_reports/ or review_reports/ (absent folders, or only subfolders), a prepare dry-run plans nothing in step 7a and continues — ok — pass
- S4 — test test/e548-release-removes-reports.test.mjs — E548 S4: the release-engineer SOP cites the merged pull request number for a claimed review or QA round, and names no report archive or EMPTY_BASELINE — ok — pass
- S5 — node -e "process.exit(require('fs').readFileSync('docs/release-cd.md','utf8').includes('archives the evidence')?1:0)" — exit 0 — pass
- S6 — node scripts/test-lock.mjs -- npm test — exit 0; tests 5252, pass 5249, fail 0, skipped 3 — pass
## 2026-12-08T07:34:18.302Z — PASS — by code-reviewer

suite-result: 5249/5252 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED (Round 2, reopen). T-E548-09: step8aStage gives planStage the tracked changes minus ctx.removedReports, so 8a-1 never runs `git add --update` on a report folder whose only change is 7a's staged removal. The S1a (CI git) test runs real `git ls-files --error-unmatch` before each real `git add --update`. With the fix reverted in a scratch copy it fails with CI's exact message (exit 128, pathspec 'review_reports/' did not match); with the fix it passes. Judge probes under the CI-git model, all green: the S1 fixture, a report tree with another modified tracked archive file (D + M committed), and both folders removed from disk. KEEP UNCHANGED pins intact (planStage + exists filter, add forms, close-out argv, safeSegment, SOP). Dry-run S2/S3 green. fanout check: 25 files, 0 out of bounds. S5 exit 0. npm audit high exit 0. No absolute paths. Optional only: a pre-existing manual `git rm` of a whole STAGE_PATHS dir before prepare, folder left on disk, is outside this diff.

