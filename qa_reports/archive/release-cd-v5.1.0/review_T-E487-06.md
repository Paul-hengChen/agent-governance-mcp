# Judge report — T-E487-06 (e487-manifest-target)

covers: T-E487-01, T-E487-02, T-E487-03, T-E487-04, T-E487-05, T-E487-06

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest `qa_reports/expected-red_e487-manifest-target.txt`: 4 entries (S1, S2, S4, S5); its closing note records expected reds: none after sr-return round 1.
Actual reds in the full suite on HEAD 22f8acf9: none (5098 tests, 5096 pass, 0 fail, 2 skipped).
- test/e487-manifest-target.test.mjs | E487 S1 ... — scenario test, now green — built (T-E487-03; S1 assertion fixed by qa at 10714a99).
- test/e487-manifest-target.test.mjs | E487 S4 ... — scenario test, now green — built (T-E487-05).
- test/e487-manifest-target.test.mjs | E487 S5 ... — scenario test, now green — built (T-E487-06).
- test/e487-launcher-target.test.mjs | E487 S2 ... — scenario test, now green — built (T-E487-04).
- No actual red off the manifest.
Negative control: HEAD copy outside the worktree with the base (81468290) `dist/tools/{fanout-manifest,fanout-handoff,lane-launch}.js` restored → `node --test test/e487-*.test.mjs` 0 pass / 4 fail (all four entries red).

## AC Execution Log
- S1 — test test/e487-manifest-target.test.mjs — E487 S1: a target: release/2.3 line below base: parses as target release/2.3 with no error; without the line there is no target key and the errors are unchanged — ok, exit 0 — pass
- S2 — test test/e487-launcher-target.test.mjs — E487 S2: with target: dev in a dev-only primary and wave 1 finished, each wave-2 lane starts from dev with dev's sha as its dispatch base; the lowest wave still starts from base: — ok, exit 0 — pass
- S3 — node --test test/e443b-scheduling.test.mjs test/e465-dependency.test.mjs — 40 tests, 40 pass, 0 fail — pass
- S4 — test test/e487-manifest-target.test.mjs — E487 S4: check without --base uses the target: line (dev) over a recorded 目標分支 of main; --base main wins; an unresolvable dev fails with check.base-target — ok, exit 0 — pass
- S5 — test test/e487-manifest-target.test.mjs — E487 S5: handoff --closing without --target prints 目標分支 dev @ <short sha>, --check compares against dev; without a target: line both behave as today — ok, exit 0 — pass
- S6 — node scripts/test-lock.mjs -- npm test — exit 0; tests 5098, pass 5096, fail 0, cancelled 0, skipped 2 — pass

Targeted run: `node --test test/e487-*.test.mjs test/e390-check-recorded-base.test.mjs test/e386-handoff-recorded-target.test.mjs test/e443b-scheduling.test.mjs test/e465-dependency.test.mjs test/e234-hygiene-scan.test.mjs` → 86 tests, 86 pass, 0 fail.
## 2026-12-02T08:59:43.930Z — PASS — by code-reviewer

suite-result: 5096/5098 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E487 APPROVED. S1-S6 each implemented and verified: S1/S2/S4/S5 named tests exist with exact titles and pass; negative control (base dist restored in an out-of-tree copy) turns all four red. S3 command 40/40 green; S6 full suite exit 0. Copy verbatim: check.base-target (tools/fanout-manifest.ts baseNotFoundMessage) and spec-authored handoff.target-line (tools/fanout-handoff.ts targetNotFoundMessage); flag/manifest/default messages byte-identical. Diff within allowed paths plus lane bookkeeping; no absolute local paths in diff or evidence. Optional only: two test-file headers over the 7-line comment limit (kept, WHY + seams); launcher does not apply the leading-dash ref guard that check/handoff use (argv, trusted manifest). Expected-red: manifest entries all green, no red off the manifest.

