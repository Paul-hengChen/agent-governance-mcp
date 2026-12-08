# Judge report — T-E550-01

covers: T-E550-01, T-E550-02, T-E550-03, T-E550-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e550-relaunch-after-sendback.txt`, 17 entries. Actual reds in the full suite: none (0 fail).
- All 17 manifest entries were confirmed `ok` in the suite TAP: the 14 in `test/e550-relaunch-after-sendback.test.mjs`, the 1 in `test/e550-rules-text.test.mjs` and the 2 in `test/e465-config.test.mjs`. Disposition of each: a scenario test, now green, built by T-E550-03 and T-E550-04.
- Actual reds not on the manifest: none.

## AC Execution Log
- S1 — test test/e550-relaunch-after-sendback.test.mjs — S1: a send-back after the final report starts a new session — old window closed first, new window in the lane worktree, prompt = batch render with the recorded base + the send-back paragraph, record running with relaunch, relaunched line, then polled until a new lane report finishes it — ok (full suite exit 0) — pass
- S2 — test test/e550-relaunch-after-sendback.test.mjs — S2: a close does not restart the lane — exit 1 with the close refusal, no window opened or closed, the record still finished and the state file unchanged — ok (full suite exit 0) — pass
- S3 — test test/e550-rules-text.test.mjs — S3: the rules say a send-back after a batch lane's final report restarts its session and no human wakes it — the integrator SOP 5a paragraph and the lane-protocol bullet — ok (full suite exit 0) — pass
- S4 — command from docs/tickets/E550.md S4, run verbatim from the worktree root — exit 0 — pass
- S5 — test test/e465-config.test.mjs — S7: the launcher's usage line and script header name --wake-weekly and --close-finished — ok (full suite exit 0) — pass

Other runs this round:
- `node scripts/test-lock.mjs -- npm test`: 5262 tests, 5259 pass, 0 fail, 3 skipped, exit 0.
- `node scripts/fanout.mjs check specs/fanout-resume-stopped-ticket.md e550`: exit 0, 0 out of bounds, `test/e465-config.test.mjs` listed as a re-baseline named by an added scenario.
- `node scripts/check-tickets.mjs docs/tickets/E550.md`: exit 0, 5 scenarios, 0 problems.
- `npm run build`, then `git status --porcelain`: no dist diff, only `.current/e550` bookkeeping.
- Negative control on a scratch copy outside the worktree: with the relaunched-floor slice in `probeFinished` removed, 3 of 15 e550 launcher tests went red.
## 2026-12-08T09:50:07.076Z — PASS — by code-reviewer

suite-result: 5259/5262 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S5 met: S1/S2/S3/S5 named tests green and strict (S1 byte-equal prompt with recorded base, close-before-open, relaunch record; S2 state sha unchanged); S4 command exit 0. Exit rule unchanged; stopped tickets refused (E552 out of scope). e465 S7 is a pure re-baseline per S5 (fanout check lists it). dist matches fresh build. Negative control: removing the relaunched floor slice turns 3 tests red. Expected-red: all 17 manifest entries green, no off-manifest reds. Builder note (render failure after close -> refusal, exit 1, no state write) accepted: idempotent re-run, effectively unreachable, reuses existing 'render failed' fragment. Recommended only: dedupe remaining/filtered render logic shared with resume(); optional trim of long test header comments.

