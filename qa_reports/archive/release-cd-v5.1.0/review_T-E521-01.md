# Judge report — T-E521-01 (e521-install-pins)

covers: T-E521-01, T-E521-02, T-E521-03, T-E521-04, T-E521-05, T-E521-06

## Round 1 — PASS — by code-reviewer

Suite: `node scripts/test-lock.mjs -- npm test` on HEAD bed99fee, tree clean except `.current/e521/` state files — 5362 tests, 5359 pass, 0 fail, 3 skipped, exit 0.

## Expected-Red Diff
Manifest `qa_reports/expected-red_e521-install-pins.txt`: 7 entries. Actual reds: 0.
- test/e405-release-runner.test.mjs | AC-R5 pure bump helpers: CHANGELOG move, version targets found exactly once, lockfile parity — scenario test (S2/S3), now green — built
- test/e405-release-runner.test.mjs | E521-S2 start rewrites every whole-token #v<old> pin in docs/install.md and leaves it among the bumped files — scenario test (S2), now green — built
- test/e405-release-runner.test.mjs | AC-R8 commit message file outside the root, derived summary, no trailer — scenario test (S2 status compare), now green — built
- test/e405-release-runner.test.mjs | E521-S3 start stops VERSION_INCOHERENT naming docs/install.md when it has no #v<old> pin, before any bumped file is written — scenario test (S3), now green — built
- test/e394-release-script.test.mjs | E521-S4 prepare stops VERSION_INCOHERENT when docs/install.md has no #vX.Y.Z install pin — scenario test (S4), now green — built
- test/e394-release-script.test.mjs | E521-S5 prepare stops VERSION_INCOHERENT when docs/install.md still pins the previous tag — scenario test (S5), now green — built
- test/e394-release-sop.test.mjs | L:E67a README and install-guide install pins only (E521-S6) — scenario test (S6), now green — built
- Off-manifest reds: none.

## AC Execution Log
- S1 — node -e "<ticket S1 command: count #v4.0.0 (0) and whole-token #v5.0.0 (10) in docs/install.md>" — exit 0 — pass
- S2 — test test/e405-release-runner.test.mjs — E521-S2 start rewrites every whole-token #v<old> pin in docs/install.md and leaves it among the bumped files; AC-R5 pure bump helpers; AC-R8 status compare — ok — pass
- S3 — test test/e405-release-runner.test.mjs — E521-S3 start stops VERSION_INCOHERENT naming docs/install.md when it has no #v<old> pin, before any bumped file is written; AC-R5 pure bump helpers (pinless installText throws) — ok — pass
- S4 — test test/e394-release-script.test.mjs — E521-S4 prepare stops VERSION_INCOHERENT when docs/install.md has no #vX.Y.Z install pin — ok — pass
- S5 — test test/e394-release-script.test.mjs — E521-S5 prepare stops VERSION_INCOHERENT when docs/install.md still pins the previous tag — ok — pass
- S6 — test test/e394-release-sop.test.mjs — L:E67a README and install-guide install pins only (E521-S6) — ok — pass
## 2026-12-07T05:05:48.823Z — PASS — by code-reviewer

suite-result: 5359/5362 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E521 PASS. S1 ticket command exit 0 (0 x #v4.0.0, 10 x #v5.0.0); install.md diff is pins only. S2-S6 covered by tight public-interface tests, all 7 manifest reds now green, no off-manifest reds. release.mjs bump + pre-5 checks reuse the README regex/pinsTag; staging lists and release-notes source unchanged. SOP 14720 bytes, no version literal. Scope inside owned files. Review: review_reports/review_T-E521-01.md (covers T-E521-01..06).

