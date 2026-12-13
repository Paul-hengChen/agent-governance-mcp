# Review — T-E573-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-13T13:12:37.998Z — PASS — by code-reviewer

suite-result: 5365/5368 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. writeFixture replaces ROOT and realpath(ROOT), longest first, with <AGC_INSTALL_ROOT> before every fixture write, and every capture path routes through it. BUILD_MODES, captureHook and writeFixture keep their shapes. Tests check the stand-in count against the committed goldens and the absence of all four path spellings, and clean up with fs.rmSync only. fanout check: 0 out of bounds. S1 ticket command: exit 0. Full report: review_reports/review_T-E573-01.md

## Expected-Red Diff

- manifest entries: 2
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — npm run build && node scripts/capture-constitution-golden.mjs && git diff --exit-code -- test/fixtures/compose-golden/ (lane worktree); plus test e573 S1 scratch mirror — exit 0, no golden changed; S1 test ok 3605 — pass
- S2 — test test/e573-capture-stand-in.test.mjs — S2: a capture run through a symlinked checkout writes <AGC_INSTALL_ROOT> where the root was and no absolute path of the checkout — ok 3604 in full suite (exit 0) — pass

