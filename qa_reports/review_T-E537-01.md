# Judge report — T-E537-01

covers: T-E537-01, T-E537-02, T-E537-03, T-E537-04

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e537-docs-release-retro-advisories.txt` (29 entries). Suite run: `node scripts/test-lock.mjs -- npm test` on the clean committed tree at `2995ffbe` (prebuild included). Result: 5235 tests, 5232 pass, 0 fail, 3 skipped, exit 0.
- All 29 manifest entries are green: scenario tests, now green, built by T-E537-02.
- Reds off the manifest: none.
- After the run's prebuild (`npm run build`), `git status` shows no `dist/` change, so the committed `dist/tools/transitions.*` matches a fresh build. No other `dist/` file differs from base (`git diff --stat d79f7275...HEAD`).

## AC Execution Log
- S1 — `node scripts/test-lock.mjs -- npm test` (test/e435-remove-old-path.test.mjs "E537 S1: a qa-engineer PASS and a pre-v5-only step (pm -> sr-engineer) are rejected …", plus the updated hint tests in the 7 files) — exit 0, 0 fail — pass
- S2 — the ticket's S2 verification command, run verbatim from the lane root — exit 0 — pass
- S3 — the ticket's S3 verification command, run verbatim from the lane root — exit 0 — pass
- S4 — device-or-person: the human reads docs/release-cd.md, docs/gate-retro-procedure.md and docs/dependency-advisories.md on the pull request — not run by the judge; pending human acceptance

Note: S3's command passes, but the review rejects T-E537-04 on finding F1 (`review_reports/review_T-E537-01.md`). That finding is about ids the diff adds to the record, not about any id it dropped.
