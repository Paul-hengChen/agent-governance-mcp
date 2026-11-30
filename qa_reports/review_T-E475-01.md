# Judge report — T-E475-01

covers: T-E475-01, T-E475-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff

Manifest: qa_reports/expected-red_e475-init-clean.txt (bugfix mode, so this diff decides PASS).

- test/e475-init-clean.test.mjs | S1 — The first read leaves no change: after agc init + commit, the server's first reads leave git status --porcelain empty: on the manifest, now GREEN. Built by T-E475-02. Negative control: red against base 437661ac, green at HEAD 1e9f114f.
- Actual reds off the manifest: none. Full suite: 5013 tests, 5010 pass, 0 fail, 3 skipped.

Result: every manifest entry is green and there are zero reds off the manifest.

## AC Execution Log

- S1 — `node --test test/e475-init-clean.test.mjs` (S1 — The first read leaves no change: after agc init + commit, the server's first reads leave git status --porcelain empty) — ok, exit 0 — pass
- S2 — `node --test test/e475-init-clean.test.mjs` (S2 — Init on an existing workspace changes nothing new: re-running agc init leaves tasks.md and every file under .current/ byte-identical) — ok, exit 0 — pass

Full suite: `node scripts/test-lock.mjs -- npm test`, exit 0, with tests 5013, pass 5010, fail 0, skipped 3.
## 2026-11-29T17:30:47.563Z — PASS — by code-reviewer

suite-result: 5010/5013 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED (batched round, covers T-E475-01 and T-E475-02). S1 and S2 are proven by real-server and real-git tests. S1 was red against base 437661ac and is green at HEAD 1e9f114f. The init trio is byte-identical to the base server's E125a migratePrimaryForward output; the receipt is computed with node:crypto and the predicate matches isLanePathIgnored. Edge cases checked: subdirectory init, non-git directory, feat/ branch HEAD (same output as base) and partial pre-existing files. Expected-Red Diff: the one manifest entry is now green and there are 0 reds off the manifest. Recommended only, none blocking: trim the two test-file comment blocks that trip long-block; add a CHANGELOG note that a non-git default-mode init now writes the v2 trio.

