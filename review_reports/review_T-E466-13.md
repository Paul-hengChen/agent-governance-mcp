# Review — T-E466-13

covers: T-E466-13, T-E466-14, T-E466-15

## Round 1 — APPROVED — by code-reviewer

## Summary
- Amendment round for E466 `## Added during build` S10–S12 (spec `specs/e466-conductor.md` amendment 2026-11-30). Scope: `git diff origin/main...HEAD`; this round's changes are 394e9403..bdb3fc21 (b62fb458 qa, 4d2e5dc8 sr).
- T-E466-14: `tools/conductor.ts` now closes the integrator with the imported `closeWindow` (in `wave-done` and `close`) and starts it with the imported `startSession(…, "integrator")`; the conductor's own ready/resend loop and `EXIT_LINE` send are deleted, not copied.
- T-E466-15: `content/skill-conductor.md` step 3 carries `sop.conductor.close` verbatim (byte-equal to the amended `sop.conductor` block and to `test/fixtures/e466/skill-conductor.expected.md`).
- T-E466-13: new `test/e466-rotation.test.mjs` (S10, S11, S12), stand-in driver extended (forced `close`, `/exit` outcomes, Background prompt, slash Unknown), S2/S7 re-pinned to the install-path-filled composed prompt, S3/S5 re-pins.
- Verdict: APPROVED. Suite 5050/5053 pass (0 fail, 3 skipped).

## AC Completeness
- S10 — implemented — tools/conductor.ts:362-368 (`closeWindow` → only on `"closed"` print `out.closed` → save `wave-closed` → `closeFinished` → `conductorOpen`); `close` command tools/conductor.ts:290-301.
- S11 — implemented — tools/conductor.ts:363-366: `out.not-closed` on stderr, return 1 before any state save, close-finished, reply or open; `close` path tools/conductor.ts:293-296 likewise leaves state unchanged.
- S12 — implemented — tools/conductor.ts:258 `driver.open(launchCommand(ctx.primary, "integrator"))` unwrapped; tools/conductor.ts:264-268 `startSession(deps.driver, deps.clock, id, line, "integrator")`, failure → `refused.start`, state stays `opening`. `INTEGRATOR_SLASH_LINE = oldSlashLine("integrator")` (tools/conductor.ts:24). `sessionOpenCommand` applied only by `createItermDriver().open` (tools/lane-launch.ts:846); no use in tools/conductor.ts.
- S11 SOP notice / S10 SOP wording (sop.conductor.close) — implemented — content/skill-conductor.md step 3, two bullets, byte-equal to the spec block.
- S9 re-run — checklist extended in qa_reports/manual-verification_e466-conductor.md; ticket `status:` already `stopped — awaiting manual verification` (not changed this round). Person-verified; not blocking.
- S1–S8 — no regression: all green in the full suite; S3/S5 re-pins strengthen, not loosen, the old assertions.

## Correctness
No required findings.
- Order in `wave-done` is exactly the spec's: the closed line is printed after `closeWindow` returned `"closed"`, which only happens on a definite `exists === false` from the driver; state step `wave-closed`, close-finished and `driver.open` follow it. The not-closed branch returns before `save`, so the state file keeps its step/window/wave (S11 test asserts byte-identical state file).
- Behaviour change vs base, sanctioned by the Build contract: an already-gone recorded window now prints `closed integrator — window <id>` (previously silent). Tested in S10's third block.
- `conductorOpen` after a `wave-closed` state is not refused (`isOpenStep` false), so the S11 retry path continues in S10's order — tested.
- Tests: each scenario's test drives the public CLI (`runConductorCli`) over the stand-in driver and asserts observable order through a timeline (gone → closed line → closeFinished → open), the forced close target, stderr text, and the state file. Negative control: with `dist/tools/conductor.js` from 394e9403 in a scratch copy, all three rotation tests fail (0/3); with this build, 3/3 pass. Named tests: each S10–S12 `Verification:` title matches a test title in test/e466-rotation.test.mjs exactly.
- qa tests were not modified by sr (4d2e5dc8 touches no `test/` file).
- Coverage: no line-coverage tooling configured for this suite; not measured.

## Quality
- optional — test/e466-rotation.test.mjs:1-19: the WHY header block is long; `agc check — comments` may flag it as in the earlier rounds. Kept: it is test-author context, consistent with the other `test/e466-*` headers, and no shipped code.
- optional — test/e466-rotation.test.mjs (S12): `String(host.driver.open) === String(L.createItermDriver().open)` compares function source; it is backed by the `typed` assertion on the real driver, so it is not load-bearing.
- Dropped imports and the removed `refusedNotReady` / `refusedUnknown` entries leave no dead code.

## Architecture
Fits the amendment's Build contract (no architect hop for this round). `tools/lane-launch.ts` and `dist/tools/lane-launch.*` are untouched (`git diff --stat origin/main...HEAD` empty for them). The conductor imports `closeWindow`, `startSession`, `oldSlashLine`, `launchCommand`, no reimplementation. `createConductorHostDeps` keeps `createItermDriver()`. `docs/tickets/E466.md` changed only in the three `Verification:` lines this round.

## Security
No findings. No new input crosses a trust boundary; window ids come from the driver/state file as before. `content/skill-conductor.md` (ships to adopters) gains no repo-only path and no bare ticket id. No absolute local paths in the spec, ticket, tests or evidence added this round.

## Performance
No findings. `closeWindow` / `startSession` carry the launcher's bounded waits (`CLOSE_WAIT_MS`, `CLOSE_RECHECKS`, `READY_TIMEOUT_MS`, `RESEND_BOUND`); the conductor's own equivalent loop was removed, so net code and polling are unchanged or smaller.

## Verdict
APPROVED — S10–S12 are implemented exactly per the amendment's Build contract and Copy / Strings using the launcher's shared routines, the tests fail on the old build and pass on this one, and the full suite is green (5050/5053, 3 skipped).
