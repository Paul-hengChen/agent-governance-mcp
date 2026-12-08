# Review — T-E476-01

covers: T-E476-01, T-E476-02, T-E476-03, T-E476-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- Feature `e472-origin-main-reads` (ticket E476, S1–S4), commits 6f99e83d..cd97659b on the e472 batch lane.
- `tools/conductor.ts`: `fetchOriginMain`, `readOnMain` (`git show origin/main:<key>`), `resolveWaveDoneAtOnMain` (reuses `resolveWaveDoneAt` over a temp dir); `open --manifest` fetches and refuses a manifest not on `origin/main` before any state read; `wave-done` fetches once after the step refusal and takes the report-manifest check, `waveDoneAt` and `nextWave` from `origin/main`.
- `content/skill-conductor.md` line 10 gains `sop.reads` in place (41 lines kept); e466 fixtures moved only as the human ruling allows (harness `makeEnv` bare origin; SOP re-pin).
- Touched files are all inside E476's allowed paths plus lane bookkeeping (`.current/e472/**`, `specs/`, `qa_reports/`, `docs/tickets/E476.md` Verification lines).
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — tools/conductor.ts:401-405 (fetch), :420 (`manifestKeyIn` on origin/main), :424 (`resolveWaveDoneAtOnMain`), :449 (`nextWave` over origin/main text)
AC S2 — implemented — tools/conductor.ts:302-313 (fetch, `refusedNotOnMain`, before `load`), :75-76 (Copy strings)
AC S3 — implemented — content/skill-conductor.md:10 (`sop.reads` appended after the anchor)
AC S4 — implemented — tools/conductor.ts:194-206 (no origin/main config → temp dir without a config → `resolveWaveDoneAt` default `merged`)

## Correctness
Tests: one test per scenario in test/e476-origin-main-reads.test.mjs, titles byte-equal to the ticket's Verification lines; each drives the public CLI core (`runConductorCli` via the e466 harness, real git). Assertions are tight: S1 checks both the wave list (wave-2 opened, not all-done) and `waveDoneAt` (no unmet PR fact) and moves origin/main from a second clone after the primary's last fetch, so a no-fetch implementation fails; S2 uses `deepEqual(err, [line])`, no window, no state file, no seam, plus local-only-commit, push control, outside-primary key and failed-fetch sub-cases; S3 pins line 10 exactly and the composed prompt; S4 checks the exact unmet line, the integrator reply, no /exit and state untouched. No test defect.
Implementation: no findings blocking.
- optional — tools/conductor.ts:449: if the manifest disappears from origin/main between waves, `readOnMain(...) ?? ""` makes `nextWave` see no waves and the run reports all waves done; the base `readText` had the same "" fallback for a missing file, so this is not a regression, and the report-manifest check at :420 already refuses a missing manifest on the integrator-open path.

## Quality
No required findings. Naming matches the file (`CONDUCTOR_OUT.refused*`, `§B2` section header in the existing §A/§C style). New comments are one-line JSDoc / a two-line section rationale; no `agc check` comment warning touches the diff. `readText` remains used by other paths.

## Architecture
No `specs/e472-origin-main-reads-architecture.md`. The build follows the spec's Build contract: `tools/config.ts` untouched (reuse via temp dir, as the spec allows), `handoffCheck` / `closeFinished` still receive `path.join(primary, key)`, `state` / `close` / `wake` / `check` / `open --record` do not fetch, `scripts/conductor.mjs` unchanged. dist/tools/conductor.* matches a fresh build (`npm test` prebuild left the tree clean).

## Security
No findings. Git runs via `spawnSync("git", args)` with an argv array (no shell), so a manifest path cannot inject a command; the `git show` argument always starts with `origin/main:`, so a key cannot become an option. `isInsideKey` refuses empty, `..`-prefixed and absolute keys before any git call (S2 outside-primary sub-case covers it). The temp dir is created with `mkdtempSync` and removed in a `finally` that wraps every write and the resolve, so it is removed on error too (the `readOnMain` before it creates nothing). A refused `open` returns before `load`/`save`/`driver.open`, so it writes no state and opens no window (asserted in S2). content/skill-conductor.md has no bare ticket id and no repo-only path; qa_reports evidence files carry no absolute local paths.

## Performance
No regression. One extra `git fetch` per `open --manifest` / `wave-done` (CLI, not a hot path) and a few `git show` calls. optional — `loadConfigEntry`'s module cache gains one entry per unique temp dir; negligible for a short-lived CLI process.

## Verdict
APPROVED — all four scenarios built and tested on the public interface, suite green (5067/5070, 3 skipped, 0 fail), no required finding.
