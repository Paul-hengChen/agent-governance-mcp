# Review — T-E590-01

covers: T-E590-01, T-E590-02, T-E590-03

## Round 1 — APPROVED — by code-reviewer

## Summary
`checkLaneEvidence` now scopes on-disk PASS evidence by a lane's second ticket id (same letters, strictly larger number) via a new unexported `evidenceTicketToken` in tools/lane-status.ts, plus the regenerated dist and the S1–S5 scenario test file.

## AC Completeness
AC (Token rule step 1, null lead keeps null) — implemented — tools/lane-status.ts:217
AC (Token rule step 2, LEGACY_LANE keeps the leading id) — implemented — tools/lane-status.ts:219-221
AC (Token rule step 3, letters equal and number strictly larger) — implemented — tools/lane-status.ts:222-225
AC (voided-ledger fallback keeps the leading id) — implemented — tools/lane-status.ts:362
AC (featureTicketToken, laneIdFromBranch unchanged; no new import; tools/lane-paths.ts untouched) — implemented — git diff shows no change to those functions, the import block or tools/lane-paths.ts
S1–S5 — implemented — test/e590-evidence-second-ticket.test.mjs; S6 — implemented — npm run build exit 0, worktree clean afterwards

## Correctness
ok
optional — tools/lane-status.ts:224 — `Number()` on a digit run longer than 15 digits loses precision; ids of that length do not occur in practice.

## Quality
ok

## Architecture
ok — `ID_PARTS_RE` splits an id already resolved by `resolveLaneName` into letters and number; it does not accept or reject ticket ids, so it does not restate `TICKET_ID_RE` (the spec's Constraints name this exact case as allowed).

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is tested on the public interface, the tests are non-vacuous (S1, S2, S4 were red on base per the manifest), and the implementation matches the token rule without touching the leading-id paths.
