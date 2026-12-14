# Review — T-E583-01

covers: T-E583-01, T-E583-02, T-E583-03, T-E583-04, T-E583-05, T-E583-06

## Round 1 — APPROVED — by code-reviewer

## Summary
E583: `runLaneLaunch` holds a run error and still handles queued requests after release, dead writers' request temp files are removed on lock take, a request older than the run's first lock take gets a stdout note, and a pid-less lock younger than 10 s (by the injected clock) is held. Plus the S1–S5 tests and the shortened E577 opening comment (tools/lane-launch.ts, its dist, two test files).

## AC Completeness
AC1 (S1) — implemented — tools/lane-launch.ts:1215-1232 (`held`, `end()`, catch keeps the first error, prints later ones via deps.err)
AC1 (S2) — implemented — tools/lane-launch.ts:375-382 `removeDeadRequestTemps`, called from `lockNow` on every successful take (:1190-1198)
AC1 (S3) — implemented — tools/lane-launch.ts:86 `OUT.queuedBeforeRun`, :1200-1203 `onClaim`, wired into drain() (:1055) and the unreadable-state refusal loop (:1222)
AC1 (S4) — implemented — tools/lane-launch.ts:324-327 (no pid, `now - mtimeMs <= 10_000` → `{ ok: false, pid: -1 }`, no manifest)
AC1 (S5) — implemented — same branch falls through to the existing remove-and-retry when older
AC1 (S6) — implemented — test/e577-launcher-request-queue.test.mjs:1-6 (6 `//` lines, names docs/tickets/E577.md, no qa_reports path); ticket command exits 0

## Correctness
optional — tools/lane-launch.ts:1241-1245 — the other-manifest busy loop after a failed re-take claims requests without the S3 note. Judged against S3: the spec's build note names exactly drain() and the unreadable-state loop as the places a request is claimed "for handling"; this loop only refuses requests left over after the run has released its lock, and an older-than-run request reaching it would need the run to throw before its first drain and another manifest's run to take the lock in that gap. Conforms to the approved cut; not a defect.
optional — tools/lane-launch.ts:1196 — `removeDeadRequestTemps` runs inside `lockNow` outside the loop's try; an `rmSync` error other than ENOENT (e.g. EPERM) would escape with the lock held (first take) or replace a held error (re-take). Unlikely on a dir the launcher owns.
Tests: every scenario has one test on the public CLI seam (`runCli`) with exact-string assertions. Mutation checks on a copy of dist outside the worktree: `<` → `<=` in the S3 time compare (S3 red), `<=` → `<` on the grace (S4 red), remove-all temps (S2 red), note to stderr (S3 red), drop the later-error print (S1 red), last error wins (S1 red), drop the held rethrow (S1 red). A `Date.now()` start would also turn S3's at-start case red (fake clock is 2026-11-27).

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — all six scenarios are implemented and pinned by tests that fail under the relevant mutations; no required finding.
