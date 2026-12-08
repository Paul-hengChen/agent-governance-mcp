# Judge report — T-E493-04 (feature e487-launcher-precheck)

covers: T-E493-01, T-E493-02, T-E493-03, T-E493-04

## Round 1 — APPROVED — by code-reviewer

Full suite, run 1, on the clean committed tree at e062e425: `node scripts/test-lock.mjs -- npm test`. That commit is 7e4983e7 plus the review-claim state write. It exited 0 with tests 5120, pass 5118, fail 0, cancelled 0, skipped 2, in about 1607 s. The load average was 5 to 37 during the run. Nothing hung or timed out, so I did not kill or rerun anything. This one run is the 0-fail confirmation.

Targeted run: `node --test test/e493-*.test.mjs test/e485-*.test.mjs test/e488-*.test.mjs test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs test/e234-hygiene-scan.test.mjs`. Result: 59/59 pass, 0 fail, exit 0.

Build check: `npx tsc` into a scratch outDir gave 0 errors. The emitted `tools/conductor.js` and `tools/conductor.d.ts` are byte-identical to the committed `dist/` files. The source maps differ only by the relative source path.

Negative control: a copy of the tree outside the worktree.
- With the base `dist/tools/conductor.js` and `content/skill-conductor.md` from `b63eb793`: E493 S1–S5 all fail (0/5), and `test/e466-prompt.test.mjs` S2 fails.
- HEAD build with the refusal branch disabled (`if (false)`): S1, S2 and S3 fail.
- HEAD build with the fix append dropped: S1, S2 and S3 fail.

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e487-launcher-precheck.txt` (6 entries). Actual reds in the full suite: none.
- test/e493-launcher-precheck.test.mjs | E493 S1: scenario test, now green (built by T-E493-03).
- test/e493-launcher-precheck.test.mjs | E493 S2: scenario test, now green (built by T-E493-03).
- test/e493-launcher-precheck.test.mjs | E493 S3: scenario test, now green (built by T-E493-03).
- test/e493-launcher-precheck.test.mjs | E493 S4: scenario test, now green (built by T-E493-03).
- test/e493-launcher-precheck.test.mjs | E493 S5: scenario test, now green (built by T-E493-04).
- test/e466-prompt.test.mjs | S2: re-pin red, now green. The SOP line 14 was appended by T-E493-04 and is byte-identical to the fixture.
- No actual red off the manifest.

## AC Execution Log
- S1 — test test/e493-launcher-precheck.test.mjs — E493 S1: open --record on a primary whose config has no cutApprovalAutoTier prints exactly the tier refusal line with its fix, opens no window, writes no state file and exits 1 — ok (targeted run and full run 1) — pass
- S2 — test test/e493-launcher-precheck.test.mjs — E493 S2: with a passing tier and a stand-in user settings file setting fallbackModel, open --record prints one out.refused-launcher line naming that file and ending with the launcher's own fix, and opens no window — ok (targeted run and full run 1) — pass
- S3 — test test/e493-launcher-precheck.test.mjs — E493 S3: open --manifest <manifest> --wave 2 with a config without the tier refuses with out.refused-launcher and opens no window — ok (targeted run and full run 1) — pass
- S4 — test test/e493-launcher-precheck.test.mjs — E493 S4: with a passing tier and no host refusal, launcherRefusals returns no reason and open --record opens the integrator window as before — ok (targeted run and full run 1) — pass
- S5 — test test/e493-launcher-precheck.test.mjs — E493 S5: content/skill-conductor.md line 14 holds sop.precheck once, right after the text it held before this change, and the file still has 41 lines — ok (targeted run and full run 1); `wc -l` = 41 — pass
- S6 — node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs — 17/17 pass, exit 0 — pass
## 2026-12-02T19:46:29.873Z — PASS — by code-reviewer

suite-result: 5118/5120 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E493 APPROVED. S1-S6 met: conductorOpen runs launcherChecks(primary) after the state read and the already-open refusal, before the target line, fetch, mailbox, window and state write; one `conductor: refused — the lane launcher would refuse: <reason>` line per reason, fix appended only for tier and iTerm2, exit 1. Tier predicate restated equals lane-launch.ts:266 over the same loadConfig(primary); host via hostRefusals with laneWorktrees []. Copy verbatim; SOP line 14 = old text + space + sop.precheck, 41 lines, fixture byte-identical. tools/lane-launch.ts, tools/config.ts and forbidden tests unchanged; harness stub keeps other conductor tests green. Negative control: base build fails S1-S5; refusal branch disabled fails S1-S3; fix append dropped fails S1-S3. Full suite run 1 at e062e425: 5118/5120 pass, 0 fail, 2 skipped, exit 0, ~1607 s, no rerun needed. Targeted 59/59; S6 command 17/17. Two recommended (untested target/fetch ordering, untested one-line host wiring) and one optional finding, none blocking. review_report: review_reports/review_T-E493-04.md

