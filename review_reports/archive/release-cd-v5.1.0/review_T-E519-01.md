# Review — T-E519-01

covers: T-E519-01, T-E519-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- T-E519-01 (qa-engineer): `test/e519-plan-once.test.mjs` adds S1 and S3 as real-git tests that wrap the public `ConductorDeps.git` seam with a call recorder installed only on the `wave-done` deps.
- T-E519-02 (sr-engineer): `conductorWaveDone` keeps the integrator-open `planAfterWave` result in `firstPlan` and reuses it after `closeFinished` (`firstPlan ?? planAfterWave(...)`); `dist/tools/conductor.*` rebuilt.
- Diff stays inside owned paths: `tools/conductor.ts`, `dist/tools/conductor.*`, `test/e519-plan-once.test.mjs`, `specs/e519-plan-once.md`, `qa_reports/`, `.current/e519/**`, and `docs/tickets/E519.md` (only the two lane-editable `Verification:` lines changed).
- Verdict: APPROVED.

## AC Completeness
AC (S1) — implemented — tools/conductor.ts:732, :743; test/e519-plan-once.test.mjs S1
AC (S2) — implemented — the S2 command passes 22/22 against the changed conductor
AC (S3) — implemented — tools/conductor.ts:743 (the reused plan carries `skipped`); test/e519-plan-once.test.mjs S3

## Correctness
No findings.
- tools/conductor.ts:682 declares `firstPlan` undefined. It is set only on the integrator-open branch (:732), after the window closes and the state is saved. A `wave-closed` start leaves it undefined, so :743 still computes the plan once there. That matches the spec's Out of Scope item.
- Between :732 and :743 neither `manifest` nor `n` is reassigned. Only `closeFinished` runs, and it closes lane windows. Reusing the plan therefore yields the same `closedManifest` / `skipped` / `open` the second call would have read, which is R4.
- R10 holds: `planAfterWave` still reads the manifest itself, and no `manifestIn` text is passed in. S1 and S3 count 2 manifest reads (`manifestIn` plus one plan).
- The order of `closeFinished` and the plan is unchanged, and no other conductor read changed.
- Tests: the S1 assertion counts `cat-file` calls with the full `origin/main:<manifestKey>` argument. The S3 assertion counts `ls-tree` calls on `origin/main` whose last argument is exactly `.current/history/`, so month-bucket listings are excluded. Both also pin the exact output lines and `step: done`, and S3 checks that no window opened. Both titles match the ticket's `Verification:` lines byte for byte (step 4a).
- Negative control: a scratch copy of HEAD with the base `dist/tools/conductor.js` (lane base 21999284) makes both tests red: S1 "got 3" manifest reads, S3 "got 2" root listings. These are the counts in the expected-red manifest.

## Quality
No findings. `firstPlan` is typed `WavePlan | undefined`, and the `??` fallback is the minimal change. The diff adds no comments, and the existing comment at :731 is still accurate. `agc check — comments` raises one advisory on the diff: `test/e519-plan-once.test.mjs:1 long-block 13 lines (limit 7)`. I am keeping it, because the block states the tested contract (what is counted, why two manifest reads under R10, which seam is observed) and carries no build history. It matches the file-header convention of the sibling e466/e515 suites. (optional) It could be trimmed to the counted contract and the rest moved to `qa_reports/tests_e519-plan-once.md`.

## Architecture
No architecture spec exists (routed to qa-engineer, one module). Layering is unchanged. The plan is still computed by the shared `planAfterWave`.

## Security
No findings. No new input, no new git invocation, no secrets. The reports contain no absolute local paths (grep of the diff's qa_reports/specs/test files for `/Users/`, `/private/`, `/home/` found nothing).

## Performance
An improvement on this path: one fewer `cat-file` manifest read, and one fewer `ls-tree` of `.current/history/` (plus its month-bucket listings) when later waves exist. No regression.

## Verdict
APPROVED. The plan is reused only on the integrator-open path with no hand-over, the output is byte-identical, and the tests fail without the change and pass with it.
