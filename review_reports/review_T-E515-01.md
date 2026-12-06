# Review — T-E515-01

covers: T-E515-01, T-E515-02, T-E515-03, T-E515-04, T-E515-05, T-E515-06, T-E515-07

## Round 1 — APPROVED — by code-reviewer

## Summary
- Feature `e515-conductor-refresh`: `conductor.mjs wave-done` hands over to a fresh conductor session at every wave boundary that has a next wave (S1), the successor closes or reminds about its predecessor (S2/S3), no hand-over after the last wave (S4), a failed hand-over goes to the human (S5), three optional state fields survive every write (S6) and old state files load (S7); the conductor SOP describes the hand-over (S8).
- Diff `369fbf54...HEAD` (6 commits, 27 files) stays inside the lane's owned set: `tools/conductor.ts`, `dist/tools/conductor.*`, `content/skill-conductor.md`, `test/fixtures/e466/harness.mjs` (additive only), the listed e466/e476/e485/e488/e490/e505 tests, `test/e515-*.test.mjs`, `specs/e515-conductor-refresh.md`, `.current/e515/**`, `qa_reports/`, and the `docs/tickets/E515.md` allowed-paths line (human ruling). `test/e506-integrator-rotation.test.mjs` untouched; Loop steps 4–5 of the SOP byte-identical.
- Full suite `node scripts/test-lock.mjs -- npm test` 5340/5343 pass, 0 fail, 3 skipped (exit 0); `npx tsc --noEmit` exit 0; `dist/` rebuilt by the suite's prebuild with no diff.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — tools/conductor.ts:729-732 (save `wave-closed`, `planAfterWave`, `handOver`), :780-810 (`handOver`: open, save fields, `startSession`, `opened conductor` line)
- S2 — implemented — tools/conductor.ts:817-829 (`settlePreviousConductor`, closed / not-closed branches, field cleared), :733-734
- S3 — implemented — tools/conductor.ts:827-830 (reminder once, saved before close-finished and the integrator open)
- S4 — implemented — tools/conductor.ts:731 (hand-over only when `plan.open` is defined; otherwise the pre-existing path to `all waves done`)
- S5 — implemented — tools/conductor.ts:783-807 (`fail`: fields per S5, close of an opened window, stderr line, exit 1)
- S6 — implemented — tools/conductor.ts:579 (`openWith` spreads `conductorWindowFields(state)`); close/check/done spread `rest` of the read state
- S7 — implemented — tools/conductor.ts:195-212, :220 (`isStoredState` accepts absent fields; `readConductorState` defaults null/null/false; version stays 1)
- S8 — implemented — content/skill-conductor.md Purpose, Loop step 3 *Every fact met*, `## Hand-over`, `## Resume`
- S9 — device-or-person — not automated by design; listed for manual verification in a separate clone (not judged here)

## Correctness
Tests (step 4 / 4a):
- Every automatable scenario S1–S8 has one test on the public interface (`runConductorCli` through the e466 stand-ins; S8 on the composed `conductor` prompt via `buildPromptForRole`). Assertions are tight: exact window command, exact writes (`sent(CONDUCTOR_SLASH, 接手調節 …)`), a state snapshot taken at the first write to the new window (S1 "before any line is sent"), exact field triples, exit codes, stdout/stderr placement, last-line checks, and timeline ordering (S2/S3 close/reminder before close-finished before open). S5 covers all four `driver.open` failure shapes (sync throw, rejection, ETIMEDOUT rejection, `undefined`) plus both prompt-start failures, and then the S2/S3 continuation. S6 runs the three-wave run with mid-wave close/open/check/wake/state. Each would fail on a wrong result.
- Re-baselines (T-E515-03/04) are faithful: each multi-wave met call now goes through the shared `handOver` helper (asserting exit 0, one conductor window, `opened conductor`, no close-finished, `wave-closed`) and the original post-conditions (close-finished, next integrator take-over line, state at the next wave) are asserted on the successor call. `driver.opens.length` counts moved from 2 to 3 with the conductor window named. `test/e505-wave-done-prs.test.mjs` changes only `assertWaveDone` and its import line (human ruling respected). `test/e466-prompt.test.mjs` S2 pin loosened to a line-level match of the same two literals, which the new sentence still carries.
- The scenario-to-test map lives in `qa_reports/tests_e515-conductor-refresh.md`; the ticket's verification lines are `automated test` (no named test), so step 4a has nothing to match by title.
- No case outside the scenarios that decides new behaviour.

Implementation:
- Hand-over order matches S1 / decision 4: close integrator → save `wave-closed` → `driver.open` → save the three fields → `startSession` → `opened conductor` → exit 0 (tools/conductor.ts:729-810). Only the `integrator-open` → `wave-closed` move hands over; a run that starts at `wave-closed` goes through `settlePreviousConductor` and never reaches `handOver`.
- `closeWindow` (tools/lane-launch.ts:809) never throws, so `settlePreviousConductor` always clears `previousConductorWindowId`; `handOver` wraps `startSession` and the cleanup `closeWindow` in try/catch, so no window-call error escapes `wave-done`.
- `openWith` reloads the state from disk, so the integrator opened inside `wave-done` carries the fields `settlePreviousConductor` just saved (S6); the `done` write re-reads the state for the same reason (pre-existing pattern).
- No defects found.

## Quality
- `recommended` — tools/conductor.ts:731 and :742: on a met call with no later wave (S4 path), `planAfterWave` runs twice (two reads of the manifest and of finish records via git). Harmless and the second read is after close-finished, which matches the old order, but one result could be reused when the step did not change. Not blocking.
- `optional` — test/e466-wave-done.test.mjs S5 dropped the pre-existing `gone < closed` timeline assertion for the wave-1 close instead of keeping it on `hc.timeline` (the hand-over call's own timeline still has both events). Coverage of that ordering remains in `test/e466-rotation.test.mjs` S10, so nothing is lost overall.
- `optional` — test/e490-wave-done-host.test.mjs S11: the successor call uses stand-in seams (`makeDeps`), not the `useRealSeams` the first call uses, so `noHint(sc, …)` is weaker than the first call's check. The hand-over call's real-seam check is unchanged.
- Comment check (5d): `agc check — comments` reports a long header block (10–16 lines) at line 1 of each new `test/e515-*.test.mjs`. Kept: it is the repository's test-header convention (one WHY per scenario; e.g. `test/e505-wave-done-prs.test.mjs` 20 lines, `test/e506-integrator-rotation.test.mjs` 12 lines) and test files do not ship to adopters. Comments added in `tools/conductor.ts` are one-line or short JSDoc stating why (fields saved before any line; settle saved before the open so a retry does not repeat) — compliant.

## Architecture
- No architecture spec (spec decisions 1–6 stand in). Decision 1: all behaviour in `tools/conductor.ts`, no change to `tools/lane-launch.ts`; the conductor window uses the existing `deps.driver` seam, `launchCommand(primary, "conductor")` and `startSession(…, "conductor")`. Decision 2: fields optional, `CONDUCTOR_STATE_VERSION` stays 1, `openWith` spreads them. Decision 3/4: trigger and order as specified. Decision 5: `CONDUCTOR_USAGE` and the `state` line unchanged; harness exports additive only. Decision 6: SOP `## Hand-over` placed between `## Loop` and `## The integrator gone`; step 3 keeps only `   - ` sub-bullets and ends with *Under `pr-open`…*; steps 4–5, *Where it reads*, *The integrator gone*, *Limits* untouched.
- `planAfterWave` extracts the existing next-wave computation so the hand-over decision and the integrator open use the same rule — good fit.

## Security
- No new input crosses a trust boundary: the new state fields are validated in `isStoredState` (string-or-null / boolean) and an invalid file is refused, never overwritten. The window command is the existing `launchCommand` (primary path already quoted). No secrets, no new shell construction, no new external call.
- SOP text (ships to adopters): no bare ticket id, no URL, no repo-only path (checked by `test/e515-sop.test.mjs` and by reading the diff).

## Performance
- One extra `planAfterWave` on the met call (git reads of the manifest and finish records), bounded by the number of waves/lanes; no hot path. No regression vs base beyond that constant.

## Verdict
APPROVED — S1–S8 are implemented per the ticket and spec decisions, each is tested tightly on the public interface, re-baselines are faithful, the lane stays within its owned paths and rulings, and the full suite and type-check are green.
