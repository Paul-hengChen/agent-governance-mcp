# Review — T-E503-01

covers: T-E503-01, T-E503-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- T-E503-01 adds `test/e503-origin-only-target.test.mjs`: 8 tests, one per ticket scenario S1–S8. Each builds a temp primary with a bare `origin` and runs the public CLI `scripts/fanout.mjs`.
- Each test's title matches its scenario's `Verification:` line in `docs/tickets/E503.md` exactly. The ticket diff only rewrites those Verification lines, which the allowed paths permit.
- Expected-red manifest: 6 entries (S1, S2, S3, S5, S6, S8). S4 and S7 pin behaviour that does not change, so they are green before and after the build. All 6 entries are green now.
- The review of the implementation (T-E503-02) is in `review_reports/review_T-E503-02.md`.
- Verdict: APPROVED.

## AC Completeness
The spec's acceptance criteria are the ticket scenarios S1–S8 (`Ticket: docs/tickets/E503.md`).
AC S1 — implemented — test S1. It asserts exit 0, `目標分支` equal to `trunk @ <sha7 origin/trunk>`, `本機無 trunk，以 origin/trunk 為準`, lane row `commits 1` and primary row `commits 0`.
AC S2 — implemented — test S2. It asserts exit 0, the printed `git diff ... origin/trunk...feat/a`, and that no REF_NOT_FOUND is printed.
AC S3 — implemented — test S3. It asserts the bare-name `目標分支` and that no line of stdout or stderr contains `origin/origin/`.
AC S4 — implemented — test S4. It asserts the local sha and `本機落後 1`, and a fixture guard checks that the local `trunk` really is behind.
AC S5 — implemented — test S5. It checks the closing section's recorded facts, then the exact set of MOVED keys, no DIFF lines, the `（本機已建 trunk）` suffix and exit 0.
AC S6 — implemented — test S6. The section is rebuilt in the pre-change spelling. The test asserts the exact MOVED set {目標分支, worktree, lane-status}, the exact DIFF set {目標分支對 origin} and exit 1.
AC S7 — implemented — test S7. Stderr is compared byte for byte with today's target-line REF_NOT_FOUND texts, for both handoff and check.
AC S8 — implemented — test S8. It asserts `trunk @ <sha7 origin/trunk>` and `本機落後 1`.

## Correctness
No required findings.
- The assertions are tight. Facts are compared with `assert.equal` on the full value, and MOVED/DIFF are compared as exact key sets, not as "contains". A wrong implementation fails them: for example, comparing the target commit instead of the local `<b>` in S8 gives `一致`, and dropping the R8 branch in S5 gives a DIFF line.
- The tests use only the public interface (the spawned CLI). `writeHandoffState` is used only to set up lane worktree state, the same way e284 does.
- S2 open detail (`check` prints the ref it diffs, `origin/trunk...feat/a`): accepted. Spec constraint 4 left this to qa. With no local `trunk`, the printed line is a git command that actually runs, and it matches what an explicit `--base origin/trunk` prints today. It contradicts no scenario.
- S5/S6 simulate the merge locally and push the result to origin. This leaves the same refs as a merge done on origin; the test asserts local `trunk` == `origin/trunk`.
- recommended: S1 checks that lane commits are counted against origin/trunk only through the `commits 1` count. That is adequate here, because the lane is one commit off origin/trunk and the old code exits 2 before it reaches this point.
- Coverage: line coverage is not measured for this repo's CLI-spawned tests. Every new branch in `resolveTargetRef` (origin/ prefix, direct, origin fallback, neither) and in `movedReason` (bare-name compare, R8 reason) is reached by S1–S8.

## Quality
No findings. The file header carries the `Coded by @qa-engineer` mark and a WHY block, and each test has a short WHY comment citing its ruling. Helpers (`makeRepo`, `addLane`, `closeWave`, `mergeOnOrigin`) are small and named after what they do.

## Architecture
No architecture spec (the spec says no architect hop). The test placement follows the allowed path `test/e503-*.test.mjs`.

## Security
No findings. Temp directories only, removed in `after`. Git runs through `execFileSync` with argument arrays, not a shell string.

## Performance
No findings. The 8 tests run in about 8 s, each with a bounded git timeout.

## Verdict
APPROVED — every scenario S1–S8 has one test on the public CLI whose assertions fail on a wrong outcome; titles match the Verification lines.
