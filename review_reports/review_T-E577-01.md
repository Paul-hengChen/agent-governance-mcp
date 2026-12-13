# Review — T-E577-01

covers: T-E577-01, T-E577-02, T-E577-03

## Round 1 — APPROVED — by code-reviewer

## Summary
E577: a `--relaunch` / `--resume-ruled` made while a live launcher run of the same manifest holds the lock is written as a request under `<git common dir>/agc-lane-launch.requests/` and handled by that run on its next poll; another manifest or an old-shape lock keeps the busy refusal; three "wait and rerun" sentences rewritten in place (tools/lane-launch.ts, dist/tools/lane-launch.*, content/skill-integrator.md, docs/lane-protocol.md, 4 test files, ticket Verification lines).

## AC Completeness
AC S1 — implemented — tools/lane-launch.ts enqueueOrRefuse + LaunchRun.drain (poll loop drains after each sleep); test S1 green
AC S2 — implemented — same path, `resumeRuled` request; test S2 green
AC S3 — implemented — drain prints `OUT.refused(<direct reason>)` and continues; test S3 green
AC S4 — implemented — run() = main() then serve(); runLaneLaunch releases the lock, then looks for requests and re-acquires to serve them; queuing side re-checks the lock after writing and takes the request back by unlink; test S4 (every seam call of the exit path) green
AC S5 — implemented — no holder / stale holder: acquireLaunchLock succeeds, direct path unchanged; test S5 green, e550/e552 direct tests unchanged and green
AC S5b — implemented — enqueueOrRefuse refuses busy when `busy.manifest !== ctx.manifestPath` (absent manifest included) before writing anything; test S5b green
AC S6 — implemented — content/skill-integrator.md:165,167 match spec e577.sop-relaunch / e577.sop-resume verbatim; test E577 S6 green
AC S7 — implemented — docs/lane-protocol.md:68 matches e577.lp; `! grep -q '等它結束再重跑' docs/lane-protocol.md` exit 0; file stays 177 lines
AC S1b — implemented — LaunchRun.watched polls request-started lanes in any wave; test S1b green

## Correctness
Exit race (S4), reasoned independently of the builder's note. Holder H: release lock → list requests → if any, re-acquire and serve, else return. Queuer Q (synchronous, no await): see live same-manifest holder → write request (tmp+rename) → re-read lock. (a) Re-read still shows H's pid, H's manifest, H alive: the re-read precedes H's final release, so H's post-release listing runs after Q's write and finds the request (or H, having re-acquired, drains it in serve). (b) Re-read shows anything else: Q unlinks its own file; success = nobody claimed it, Q retries the lock (≤ 3 times, then busy exit 1); ENOENT = a claimant's unlink won, and claim = read then unlink, so only the unlink winner handles it. Exactly-once holds in both branches; no lost or double-handled request found.
Different-manifest run grabbing the lock between H's release and re-acquire: H claims each leftover request and prints the busy refusal in its own output (tools/lane-launch.ts, runLaneLaunch post-release branch); an old launcher (lock with no manifest) is treated the same. A same-manifest run grabbing it drains them itself (run() always ends in serve()). Stale holder (dead pid): acquireLaunchLock takes the lock over and the invocation runs directly (S5).
recommended — tools/lane-launch.ts runLaneLaunch `try { … } finally { lock.release(); }` — when `run.run()` throws (the documented clock-error propagation), the post-release look is skipped, so a request whose queuer already printed "queued" stays in `agc-lane-launch.requests/` until the next run of that manifest. Same class as a crash; no scenario covers it.
recommended — tools/lane-launch.ts drain / pendingLaunchRequests — crash leftovers (a request queued for a run that then died) are handled by the next run of the same manifest whenever it starts, possibly much later, and `.<name>.tmp` files from a crash mid-write are never removed (they are ignored, not handled). Consider an age bound or a printed note when a run picks up a request older than its own start.
optional — tools/lane-launch.ts acquireLaunchLock — pre-existing: a reader that sees a lock file between its O_EXCL create and its write reads no pid and removes it as stale; the queue adds lock re-acquisition traffic, so this pre-existing window is hit slightly more often. Not introduced here.
Tests: every scenario has one named test on the public interface (runLaneLaunchCli), titles match the ticket Verification lines (check-tickets 0 problems); assertions are exact (whole queued line, exact window counts, lock bytes unchanged, no request file left). The S4 test drives the second invocation from inside every seam call of the exit path, which is the strongest reachable check; the gap with no seam call is closed by construction as reasoned above. E552 S3a rewrite is mandated by the ticket; its kept title is filed as E577-NEW-1 per integrator ruling and not counted here. Old-shape-lock busy stays pinned (e443b unchanged, S5b). Coverage tooling is not wired for this file; not measured.

## Quality
recommended — test/e577-launcher-request-queue.test.mjs:1 — 24-line header comment (agc check — comments long-block, limit 7); the interface details duplicate qa_reports/tests_e574-e577-queue.md and could point there instead. Kept: it is test-author rationale, not shipped code, and the rest of the diff's comments are WHAT/WHY-sized.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario (S1–S7, S1b) passes, the exit race is closed by construction, scope stays within the owned set, and no finding blocks.
