# Review — T-E485-04 (feature e487-skip-done-waves, ticket docs/tickets/E485.md)

covers: T-E485-01, T-E485-02, T-E485-03, T-E485-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- After a passing wave-done report and the close-finished run, `conductorWaveDone` now reads the manifest once, stops at a closed manifest (`out.closed-manifest`, then `done` and `out.all-done`), skips each later wave whose every dispatchable lane has a finish record (`out.skipped`), and opens the first unfinished one as before (`tools/conductor.ts:575-586`).
- Finish records are read only through `listConductorDir` with the run (`finishRecordNames`, `tools/conductor.ts:353-359`). Buckets are filtered by `HISTORY_BUCKET_RE`. The record names (`recordNames`, `tools/conductor.ts:350`) are character for character the lane launcher's private helper (`tools/lane-launch.ts:328`). `tools/lane-launch.ts` is not touched.
- Tests: one new file `test/e485-skip-done-waves.test.mjs` (S1, S2, S3, S4, S6) and one CALLERS2 line in `test/lane-paths.test.mjs` (S7). S5 uses the existing suites unchanged.
- Scope: `tools/conductor.ts`, `dist/tools/conductor.*`, the two test files, plus lane bookkeeping (spec, qa reports, ticket verification lines, `.current/e487/*`). Everything is inside the ticket's allowed paths. No `test/fixtures/e466/**` or `test/fixtures/e443b/**` change, no `tools/lane-launch.ts` change.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `tools/conductor.ts:577-578` (closed check via the imported `isManifestClosed`, only when `later.length > 0`); test S1 green.
- S2 — implemented — `tools/conductor.ts:580-585` (ascending walk, `out.skipped`, `conductorOpen` for the first unfinished wave); test S2 green.
- S3 — implemented — the walk falls through to the existing `done` + `out.all-done` tail (`tools/conductor.ts:587-592`); test S3 green.
- S4 — implemented — both reads take `run` (`readConductorFile` for the manifest, `listConductorDir` for buckets and names); test S4 green. Mutation M1 below shows it bites.
- S5 — implemented — `node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e476-origin-main-reads.test.mjs`: 9/9 pass, files unedited.
- S6 — implemented — `listConductorDir` / `readConductorFile` resolve to the primary under `artifacts` / `knowledge` local (E488 contract); test S6 green.
- S7 — implemented — `import { HISTORY_BUCKET_RE, resolveLaneName } from "./lane-paths.js"` (`tools/conductor.ts:21`) and exactly one added line `"tools/conductor.ts",` in CALLERS2. `git diff` of `test/lane-paths.test.mjs` is `+1/-0`. `node --test test/lane-paths.test.mjs`: 60/60.

## Correctness
No findings.

Tests (step 4 / 4a):
- Every automatable scenario has one test whose title is the ticket's verification-line title, verbatim (S1, S2, S3, S4, S6). S5 and S7 are command scenarios. Every test drives the public CLI core (`runConductorCli`) over the e466 stand-in deps and asserts on output lines (exact Copy), window opens and writes, and the state file.
- Negative control: a copy of the tree outside the worktree, with the base `dist/tools/conductor.js` from `a030a0a5` swapped in. S1, S2, S3 and S6 fail, and S4 passes (a guard, as `qa_reports/tests_e487-skip-done-waves.md` records). This matches the expected-red manifest.
- Mutation controls on the HEAD build, same copy:
  - M1: finish records read from the primary working tree, ignoring the run. S2, S3 and S4 fail.
  - M2: no `HISTORY_BUCKET_RE` filter. S2 fails (its `archive/t3` decoy).
  - M3: lane-id-only record names. S2, S3 and S6 fail (the `feat/e902-widget` → `e902` record).
  - HEAD restored: 5/5 pass.
- S4 also carries a decoy: `origin/main` holds a closed manifest and the wave-2 records. A read from `main` instead of the run's target therefore fails it too.

Implementation:
- `out.closed-manifest` is printed only when a later wave exists (`later.length > 0 && isManifestClosed(text)`), as the Copy condition requires. A closed manifest on the last wave prints only `out.all-done`, as today.
- Walk order: ascending over the dispatchable lanes' waves (`laterWaves`, `tools/conductor.ts:340-347`). This is the same lane set `nextWave` used, so with no records the first later wave is exactly `nextWave`'s result. That is why S5 and the e488 / e466 suites stay green.
- A wave in `laterWaves` always has at least one lane, so `every` never holds vacuously.
- Finish-record test: an entry name counts, whether file or directory. The spec says so explicitly (the `listConductorDir` contract). The launcher's directory-only test is left alone, as the ticket requires.

## Quality
- optional: `nextWave` (`tools/conductor.ts:333-337`) has no caller left in the repo. `laterWaves(text, n)[0]?.wave` gives the same answer. It is an exported function and `specs/e466-conductor-architecture.md:206` lists it as part of the module's interface. Removing it would be an API change the ticket does not ask for, so keeping it is acceptable. A later cleanup can drop it together with that spec line.
- recommended (kept): `agc check — comments` flags `test/e485-skip-done-waves.test.mjs:1` long-block 14 lines (limit 7). Kept: it is the test file's scenario/WHY header. It matches the sibling headers of this lane's earlier PASSed tests (`test/e488-conductor-target.test.mjs:1` is 14 lines, `test/e488-wave-done-target.test.mjs:1` is 12). The check is advisory. No other comment warning touches the diff.
- The three JSDoc lines added in `tools/conductor.ts` state WHAT, plus one WHY (mirroring the launcher). They carry no ticket or line references and no sensitive text, and contain neither `resolveLanePaths` nor `resolveCurrentLane` (grep count 0, so CALLERS1/CALLERS3 are unaffected).
- Typing is strict: `DispatchableLane` is imported as a type, the new functions have explicit return types, and there is no `any`. Naming (`laterWaves`, `finishRecordNames`, `recordNames`) follows the module.

## Architecture
- No `specs/e487-skip-done-waves-architecture.md`. The spec's "Behaviour fixed by the ticket" is followed point by point:
  - same position after `closeFinished`;
  - manifest via `readConductorFile`;
  - records via `listConductorDir` buckets, then names;
  - `isManifestClosed` reused by import (no copy);
  - names from `resolveLaneName` / `HISTORY_BUCKET_RE` of `tools/lane-paths.ts`;
  - `tools/lane-launch.ts` unchanged and its helper not exported;
  - all new lines on `deps.out`;
  - no prompt to the human;
  - no state-line, state-field or error-code change.
- The duplicated one-line `recordNames` (conductor and launcher) is what the ticket prescribes ("build the names from `resolveLaneName` and `HISTORY_BUCKET_RE`"; the launcher is out of scope).

## Security
No findings.
- Bucket names come from `git ls-tree` or `readdir` and are filtered by `HISTORY_BUCKET_RE` (`^\d{4}-\d{2}$`) before they reach a path or git argv.
- `listConductorDir` already guards the key (`insideKey`) and passes the path after `--`.
- The target was validated by the E488 round-2 fix.
- Entry names and branch-derived names are only compared in a `Set`, never executed or joined into a path.

## Performance
No findings. One `ls-tree` / `readdir` for `.current/history` plus one per month bucket, run only when the manifest is not closed and a later wave exists. Set lookups are O(1) per record name. No regression versus base; the old path read the manifest once, and so does the new one.

## Verdict
APPROVED. All seven scenarios pass, and the tests fail on the base and under the three mutations. Copy is verbatim, the reads follow the run's target and config, and the change stays inside the allowed paths with one CALLERS2 line.
