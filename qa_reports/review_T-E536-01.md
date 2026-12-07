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
