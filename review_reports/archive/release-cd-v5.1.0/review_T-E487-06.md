# Review — T-E487-06 (e487-manifest-target)

covers: T-E487-01, T-E487-02, T-E487-03, T-E487-04, T-E487-05, T-E487-06

## Round 1 — APPROVED — by code-reviewer

## Summary
- The fan-out manifest gains an optional `target: <branch>` header line (`tools/fanout-manifest.ts:90`, read in the first-match header loop at `:654-657`; `Manifest.target` set only when the line matches).
- The lane launcher starts every wave after the lowest from `m.target ?? "main"` (`tools/lane-launch.ts:381-384`); `fanout.mjs check` defaults its base to the target line before the recorded `目標分支` and `main` (`tools/fanout-manifest.ts:2883-2894`); `fanout.mjs handoff` defaults its target the same way in all three modes (`tools/fanout-handoff.ts:777-785`).
- Each new REF_NOT_FOUND source has its own message; the existing `flag` / `manifest` / `default` messages are byte-identical (moved into `targetNotFoundMessage` in handoff, unchanged in `baseNotFoundMessage`).
- Diff stays inside the ticket's allowed paths plus lane bookkeeping. Tests: two new files, one test per automatable scenario; S3 and S6 are commands.
- Verdict: APPROVED.

## AC Completeness
- S1 (parser reads the target line) — implemented — tools/fanout-manifest.ts:90, :420-421, :654-657
- S2 (launcher starts a later wave from the target branch) — implemented — tools/lane-launch.ts:381-384 (both callers, :495 dependency check and :530 start, use `startRefFor`)
- S3 (no target line, launcher as today) — implemented — tools/lane-launch.ts:383 (`m.target ?? "main"`); e443b + e465 40/40 green
- S4 (check default base from the target line) — implemented — tools/fanout-manifest.ts:2031-2033, :2883-2894
- S5 (handoff default target from the target line) — implemented — tools/fanout-handoff.ts:245-257, :777-785
- S6 (suite stays green) — implemented — full suite, see the judge report `qa_reports/review_T-E487-06.md`

## Correctness
No required findings.

Tests (step 4 / 4a):
- Every scenario's verification line names a test whose full title exists in the named file: S1, S4, S5 in `test/e487-manifest-target.test.mjs`, S2 in `test/e487-launcher-target.test.mjs` (titles match the ticket byte-for-byte).
- Negative control: a copy of HEAD outside the worktree with the three `dist/tools/*.js` files restored from base 81468290 runs `node --test test/e487-*.test.mjs` as 0 pass, 4 fail (S1, S2, S4, S5 all red). With the change: 4/4 green.
- Assertions are tight: S4's failing stderr is compared byte-exact (`fanout: error: REF_NOT_FOUND: <check.base-target>\n`); S4 asserts both the presence of `dev...feat/a` and the absence of `main...feat/a`; S2 checks the `featureStart` base, every ancestry ref and both lane records' `baseSha` against `dev`'s sha, and separately that the lowest wave still uses `base:`; S5 covers `--closing`, generate, `--check`, an explicit `--target` over the line, the unresolvable line in all three modes, and the no-line AC-E386-6 behaviour.
- S1 "same errors as before": the sr-return fix compares errors modulo the +1 line shift that an inserted line necessarily causes (messages carry real line numbers), plus a second placement below every error-bearing line asserting byte-identical errors. Sound: any added, removed or reworded error still fails. The open interface details in `qa_reports/tests_e487-manifest-target.md` contradict no scenario.
- Coverage tooling is not run by this repo's suite; line coverage on the changed files is not measured. Every changed branch (four sources in check, four in handoff, both arms of `startRefFor`, line present/absent in the parser) is exercised by the new or existing tests.

Implementation:
- `runCheck` now parses the manifest once and passes the same object to `checkLane` (previously parsed inline at the call); no behaviour change.
- The library `checkLane` without `base` still reports base `main` (default `baseSource` unchanged), so AC-E390-5 holds; e390 green.

## Quality
- optional — `test/e487-launcher-target.test.mjs:1` (11-line header) and `test/e487-manifest-target.test.mjs:1` (9-line header) trip `agc check — comments` long-block (limit 7). Kept: each header states the scenario's WHY and the read-only harness / temp-repo seams a later maintainer needs; same disposition as earlier lanes' test headers. Could be trimmed into `qa_reports/tests_e487-manifest-target.md`.
- Source comments added by the diff (`TARGET_RE` doc line, `Manifest.target`, the two source-type doc lines, `startRefFor`, the `runCheck` / `runHandoff` precedence comments) are one or two lines of WHAT/WHY; no ticket ids or local paths. No `agc check — comments` warning touches the `tools/` diff.
- `CheckBaseSource` / `HandoffTargetSource` named union types replace the repeated inline unions; naming matches the surrounding code.

## Architecture
No architecture spec (the spec rules no architect: three source files, no new module). The change follows the spec's fixed implementation notes exactly: new regex beside `BASE_RE`, optional key, `startRefFor` as the single seam for both launcher callers, a fourth source value in each of `CheckOptions.baseSource` and `HandoffOptions.targetSource`. No new `tools/*.ts` file, so no CLAUDE.md Layout row.

## Security
- No new trust boundary: the `target:` value comes from the integrator-authored manifest, the same trust as `base:` and the lane `branch` column.
- `check` and `handoff` already reject a ref starting with `-` or holding whitespace before any git call (`tools/fanout-manifest.ts:2099`, `tools/fanout-handoff.ts:279`); the regex `(\S+)` excludes whitespace.
- optional — the launcher passes `m.target` to `git rev-parse --verify --quiet <ref>^{commit}` (`tools/lane-launch.ts:531`) and to `agc feature start --base` without the leading-`-` guard `check` / `handoff` apply. Argument vectors (no shell), and the manifest is a trusted authored file, so not exploitable; a guard at `startRefFor` would make the three readers consistent.
- No secrets; no absolute local paths in tracked files (diff and evidence files grepped).

## Performance
No findings. One extra regex test per manifest line in an existing linear loop; `runCheck` parses the manifest once instead of once at the call (same count). No hot path changed.

## Verdict
APPROVED — every scenario S1–S6 is implemented and covered by a test that fails on the base and passes on HEAD, the Copy strings match verbatim, existing messages are unchanged, and the diff stays within the allowed paths.
