# Review — T-E477-01, T-E477-02 (e468-slash-fallback)

covers: T-E477-01, T-E477-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Scope: feature commits 445f1dda (cut), 7293e8ab (qa: `test/e477-slash-fallback.test.mjs`, A2-17 re-pin, harness `unknownOnNewSlash`, expected-red manifest, ticket `Verification:` lines), da93cfb0 (sr: `tools/lane-launch.ts` + `dist/tools/lane-launch.*`); overall scope `git diff origin/main...HEAD`.
- `startSession` gains a trailing `promptName = "teamwork"`; sends `oldSlashLine(promptName)` first and `newSlashLine(promptName)` on every resend after a new `Unknown command`; `RESEND_BOUND` (3), timing and failure text unchanged.
- `git diff 445f1dda..HEAD -- test/` touches only the three qa-owned files; in `test/e443b-window.test.mjs` only A2-17's body changes.
- Full suite 5020 / 5017 pass / 0 fail / 3 skipped on a clean tree; committed dist matches the prebuild (tree clean after `npm test`).
- Verdict: APPROVED.

## AC Completeness
AC (Scenarios S1–S4 via `Ticket: docs/tickets/E477.md`):
S1 — implemented — tools/lane-launch.ts:724 (resend uses `newSlashLine`); test/e477-slash-fallback.test.mjs S1 asserts `[SLASH, SLASH_NEW]` and lane finished
S2 — implemented — tools/lane-launch.ts:726 (prompt only after the loop breaks); S2 asserts the exact write sequence and prompt count 1
S3 — implemented — tools/lane-launch.ts:722 (bound and reason unchanged); S3 asserts 1 old + 3 new, `RESEND_BOUND === 3`, reason and output line
S4 — implemented — tools/lane-launch.ts:32-35, 710; S4 calls `startSession(..., "integrator")` on a stand-in driver and asserts the exact writes

## Correctness
No findings. Resend rule matches the planner decision: old form once (line 718), new form on each of up to 3 resends (line 724), `Unknown command after 3 resends` at `resends === RESEND_BOUND`. Copy audit: `slash.old`, `slash.new`, `start.unknownFailed`, `start.failedLine` all match the spec verbatim; `SLASH_LINE === oldSlashLine("teamwork")` keeps the old literal. `launchCommand`, `closeWindow`, `sessionOpenCommand` and `WindowDriver.close` untouched (no hunk). Tests: each scenario's assertion checks the outcome on the public interface (exported `startSession`, builders, launcher run) and would fail on the old behaviour (manifest reds confirmed by qa; all now green). Named-test check: all four `Verification:` titles match tests in that file exactly. Harness default: the old-form branch now answers `  ⎿ Unknown command: <text>`, byte-identical to `SIG.unknown` for `teamwork`; the new-form branch defaults to budget 0 (no text appended), so other tests see identical windows — confirmed by 86/86 e443b/e465/e468 green unedited. A2-17 third sub-test unchanged and green.

## Quality
- optional — test/e477-slash-fallback.test.mjs:1 (20-line header) and test/fixtures/e443b/harness.mjs:210 (doc block extended to 11 lines) trip `agc check — comments` long-block warnings. Kept: the header records the test-author interface decision and matches the lane's existing test-file convention (test/e468-close-window.test.mjs, already PASS); the harness lines document the new switch's contract for other test files. Could be trimmed into `qa_reports/tests_e468-slash-fallback.md`.
- Ticket bookkeeping: `docs/tickets/E477.md` diff is `Verification:` lines only (accepted). Stale `## Open question` (answered by Q14) remains — recommended cleanup, carried from the E468 review.

## Architecture
No architecture spec. Builders sit next to `SLASH_LINE` in `tools/lane-launch.ts`; the launcher's own call keeps the default prompt name. Owned-files boundary respected: every changed path is in the lane's owned set or accepted bookkeeping.

## Security
No findings. `promptName` is an internal caller-supplied identifier written as terminal text through the existing `sendText` path; no new external input boundary, no secrets. No absolute local paths in qa/review evidence.

## Performance
No findings. At most one extra string build per resend; no change to timing or loop bounds.

## Verdict
APPROVED — S1–S4 implemented and pinned by outcome-checking tests, accepted resend rule exact, A2-17 re-pin confined, suite and lane regressions green.
