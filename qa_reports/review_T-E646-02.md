# Review — T-E646-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-22T07:24:25.106Z — FAIL — by code-reviewer

suite-result: 5145/5145 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap + scenario-results reporters) test/*.test.mjs)

CHANGES_REQUESTED. Required: (1) implementation, scripts/check-no-comments.mjs:211-227: --same-code exits 0 when the line-1 shebang is removed or changed; reproduced on bin/agc-init.mjs, whose cleaned part then passes the finder and --same-code while the CLI no longer starts. (2) tests: no case for (1); none for the same tokens parsing differently; S4a does not test 'nowhere else' for a single line, a list entry or a range start; S12 has no row for an unparsable file or an empty part. Broken variants of the script for each of these pass all tests. Checked and sound: all 7,320 comments of the 131 files in scope found and removed in a scratch clone, code confirmed equal with esbuild, --same-code 0 on all 128 changed files, --cites 0 with the right numbers in docs/agent-map.md, and no citation of a code line accepted when moved by 1 or 3 lines. Details: review_reports/review_T-E646-01.md.

## Expected-Red Diff

- manifest entries: 15
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/check-no-comments.test.mjs — E646 S1 — ok in the full suite — pass
- S2 — test/check-no-comments.test.mjs — E646 S2; the three parts of bin/agc-init.mjs in a scratch clone — ok; 271 + 297 + 513 = 1081 comments, the whole file's count — pass
- S3 — test/check-no-comments.test.mjs — E646 S3; --same-code HEAD on bin/agc-init.mjs without its shebang in a scratch clone — the test is ok; the shebang case it does not cover exits 0 and must exit 1 — fail
- S4 — test/check-no-comments.test.mjs — E646 S4; --cites on docs/agent-map.md with every scope file stripped in a scratch clone — ok; exit 0 with the right numbers, 1 when not re-pointed — pass
- S4a — test/check-no-comments.test.mjs — E646 S4a; a single line and a list entry moved onto an appended line in a scratch repository — ok; the script exits 1 for both, the test does not cover them — pass
- S4b — test/check-no-comments.test.mjs — E646 S4b — ok in the full suite — pass
- S5 — test/check-no-comments.test.mjs — E646 S5 — ok in the full suite — pass
- S6 — test/check-no-comments.test.mjs — E646 S6; a comment added to tools/transitions.ts in a scratch clone, then --ratchet — ok; exit 1 naming tools/transitions.ts:414 — pass
- S7 — test/e558-wiring.test.mjs — E646 S7 — ok in the full suite — pass
- S8 — node scripts/check-no-comments.mjs scripts/check-no-comments.mjs — exit 0 — pass
- S9 — npm run pretest, then the full suite through scripts/test-lock.mjs, then check-scenario-tests.mjs --results — exit 0; 5145 of 5145 passed; exit 0 — pass
- S10 — test/check-no-comments.test.mjs — E646 S10; the 28 lines still holding // or /* after stripping the scope, read by hand — ok; all 28 are strings, templates or regular expressions — pass
- S11 — test/check-no-comments.test.mjs — E646 S11 — ok in the full suite — pass
- S12 — test/check-no-comments.test.mjs — E646 S12; an unparsable file and an empty part in a scratch repository — ok; both exit 2, the test does not cover them — pass
- S13 — test/check-no-comments.test.mjs — E646 S13 — ok in the full suite — pass
- S14 — test/check-no-comments.test.mjs — E646 S14 — ok in the full suite — pass
- S15 — the command of S15 as written — exit 0; package.json:24 listed for the reviewer, it still names the pretest line — pass
- S16 — test/check-no-comments.test.mjs — E646 S16 — ok in the full suite — pass

