# Review — T-E509-01

## Round 1 — APPROVED — by code-reviewer

covers: T-E509-01, T-E509-02

## Summary
- T-E509-01 (qa-engineer): `test/e509-batch-stop-lease.test.mjs`, which runs ticket scenarios S1–S5 through `handleUpdateState` in file mode and in SQLite mode, plus five registry checks (R1–R5).
- Implementation and tests are judged together in this round; the build-side review is in `review_reports/review_T-E509-02.md`.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — test/e509-batch-stop-lease.test.mjs SCENARIOS.S1, file + SQLite describes
- S2 — implemented — SCENARIOS.S2, both modes
- S3 — implemented — SCENARIOS.S3 (no blocking_reason seeded), both modes
- S4 — implemented — SCENARIOS.S4 (`see the note: stopped — later`), both modes
- S5 — implemented — SCENARIOS.S5 (code-reviewer FAIL, `stopped — tests red`), both modes
- Spec AC "each scenario tested twice, file + SQLite, through handleUpdateState" — implemented

## Correctness
No findings. Each test seeds the incumbent through the real storage writer, checks that `blocking_reason` was persisted, then sends a real pm:In_Progress write through `handleUpdateState`. The incumbent agents are chosen so that `ALLOWED_TRANSITIONS` accepts the edge, which leaves the feature lease as the only gate that can reject the write. Assertions are tight. On held cases they check `isError`, the `FEATURE_LEASE_HELD` code, and that active_feature stays e900-a. On the release case they check there is no lease error, no error at all, and that active_feature is now e900-b. The file-mode seed is stamped 1 minute old (`forceSeedStamp`), as the scenarios specify.
Negative controls, run in a copy outside the worktree:
- (A) Removing the orchestrator's `blocking_reason` line turns S1 red in both modes, so the SQLite test does exercise the wiring.
- (B) Changing `startsWith` to `includes` and dropping the `Blocked` check turns S4 and S5 red in both modes.
Verification lines read `automated test` (they name no test), so step 4a has nothing to check. Coverage tooling was not run; the new predicate branch is covered on both outcomes.

## Quality
No findings. The scenario table plus `TITLES` map keeps the 10 cases compact. The `WHY:` comments explain intent rather than restating code.

## Architecture
No architecture spec (the spec says no architect hop). The tests use only public entry points (`handleUpdateState`, storage classes, `GATE_REGISTRY`).

## Security
No findings. Tests use temp dirs and clean them up in `finally`. No absolute paths or host URLs.

## Performance
No findings. 15 small tests.

## Verdict
APPROVED — every scenario is tested in both modes through the write path, and the negative controls show the tests fail without the fix.
