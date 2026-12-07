# Judge report — T-E536-01

covers: T-E536-01, T-E536-02, T-E536-03, T-E536-04

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Expected-Red Diff

Manifest: `qa_reports/expected-red_e536-docs-lane-ticket-format.txt` (3 entries, all ticket-command checks, no test names).

- docs/tickets/E536.md | S1 — red at base, now green (exit 0): built.
- docs/tickets/E536.md | S2 — red at base, now green (exit 0; example ticket: 4 scenarios, 0 problems): built.
- docs/tickets/E536.md | S3 — red at base, now green (exit 0): built. The command passes, but one fact in the addendum is false (see the review report).
- Actual reds off the manifest: none. Full suite `node scripts/test-lock.mjs -- npm test` on the clean committed tree gives 5234 tests, 5231 pass, 0 fail, 3 skipped, exit 0.

## AC Execution Log

- S1 — ticket Verification command (node -e … docs/lane-protocol.md), run verbatim from the worktree root — exit 0 — pass
- S2 — ticket Verification command (node -e … docs/ticket-format.md + scripts/check-tickets.mjs on the example), run verbatim — exit 0 — pass
- S3 — ticket Verification command (node -e … docs/lane-protocol-addendum.md), run verbatim — exit 0 — pass
- S4 — device-or-person: the human reads the three documents on the pull request — not run by the judge; listed for manual verification

## Round 2 — APPROVED — by code-reviewer

## Expected-Red Diff

Manifest: `qa_reports/expected-red_e536-docs-lane-ticket-format.txt` (3 entries, all ticket-command checks).

- docs/tickets/E536.md | S1 — red at base, green at HEAD (exit 0): built.
- docs/tickets/E536.md | S2 — red at base, green at HEAD (exit 0; example ticket: 4 scenarios, 0 problems): built.
- docs/tickets/E536.md | S3 — red at base, green at HEAD (exit 0): built. The round-1 §5 fact defect is fixed by 73141f08.
- Actual reds off the manifest: none. Full suite `node scripts/test-lock.mjs -- npm test` on the clean committed tree: 5234 tests, 5231 pass, 0 fail, 3 skipped, exit 0.

## AC Execution Log

- S1 — ticket Verification command (node -e … docs/lane-protocol.md), run verbatim from the worktree root — exit 0 — pass
- S2 — ticket Verification command (node -e … docs/ticket-format.md + scripts/check-tickets.mjs on the example), run verbatim — exit 0 — pass
- S3 — ticket Verification command (node -e … docs/lane-protocol-addendum.md), run verbatim — exit 0 — pass
- S4 — device-or-person: the human reads the three documents on the pull request — not run by the judge; listed for manual verification
## 2026-12-07T08:01:31.837Z — PASS — by code-reviewer

suite-result: 5231/5234 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED. The round-1 required finding is resolved by 73141f08. docs/lane-protocol-addendum.md §5 now says that .github/workflows/ci.yml does not run check-bookkeeping.mjs and that its next run is release prepare step 7c. That matches scripts/release.mjs step7c (lines 588-603, in the prepare list at 1614), which throws BOOKKEEPING_CHECK on a non-zero exit, and ci.yml has no bookkeeping reference. 73141f08 touches only the two allowed docs (+5/-4). The ticket-format rewrap is wording-identical: I compared the whole file before and after with whitespace collapsed, and it matched byte for byte. S1, S2 (example: 4 scenarios, 0 problems) and S3 were run verbatim from the worktree root, and each exits 0. S4 is device-or-person and is listed for manual verification. Expected-red: all 3 manifest entries are green, with no reds off the manifest. Round-1 findings on the rest of d79f7275...HEAD still hold. Review: review_reports/review_T-E536-01.md (covers T-E536-01..04).

