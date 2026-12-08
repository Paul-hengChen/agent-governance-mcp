# Judge report — T-E510-01

covers: T-E510-01, T-E510-02

## Round 1 — PASS — by code-reviewer

## Expected-Red Diff

Manifest `qa_reports/expected-red_e510-open-task-sibling.txt` has zero live entries (its four former entries are
`#` comments, red before the T-E510-02 build only). Full suite actual reds: none (5300 pass, 0 fail, 3 skipped).

- (no difference) manifest empty and no actual red. Nothing to disposition.
- Former entries S1, S2, S3, S5: scenario tests, now green (built in 5e1b960a). A negative control against base
  `dist/` (git archive 2a6431aa, scratch copy) shows exactly these four red, matching the record.

## AC Execution Log

- S1 — node --test test/e510-open-task-sibling.test.mjs › "S1 — a stopped sibling's rows do not block the PASS" — ok (full suite exit 0) — pass
- S2 — node --test test/e510-open-task-sibling.test.mjs › "S2 — the passed ticket's own open row still blocks" — ok (full suite exit 0) — pass
- S3 — node --test test/e510-open-task-sibling.test.mjs › "S3 — ids without a ticket part still count" — ok (full suite exit 0) — pass
- S4 — node --test test/e510-open-task-sibling.test.mjs › "S4 — the lane's own first ticket counts" — ok (full suite exit 0) — pass
- S5 — node --test test/e510-open-task-sibling.test.mjs › "S5 — the ticket part matches whole parts only" — ok (full suite exit 0) — pass

Full suite: `node scripts/test-lock.mjs -- npm test` — exit 0 — tests 5303, pass 5300, fail 0, skipped 3.
## 2026-12-06T05:38:46.268Z — PASS — by code-reviewer

suite-result: 5300/5303 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E510 round 1 APPROVED. S1-S5 each have one end-to-end handleUpdateState test; negative controls (base dist: S1/S2/S3/S5 red; prefix-match mutant: only S5 red) prove the assertions. R7 semantics verified on the built function (whole-id match, letters-digit-alnum ticket part, case-insensitive part comparison, hyphenated ticket parts count, whole-part not prefix). Two-arg call unchanged (e247), hint byte-identical (e448), gates/registry.ts untouched, dist rebuild leaves tree clean, diff in owned paths. One recommended (non-blocking): TICKET_ROW_ID_RE's i flag also accepts a lower-case 't-' prefix, where the spec says literal T-. Reports: review_reports/review_T-E510-01.md (covers both), review_reports/review_T-E510-02.md.

