# Review — T-E728-10

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-27T19:13:41.695Z — PASS — by code-reviewer

suite-result: 5517/5517 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test (tap and scenario-results reporters) test/*.test.mjs)

Approved. The choice, the switch, the refusals with their fixes, the drivers of the launcher and the conductor, Linux's settings path and the documents match the ticket. All 13 named tests exist and check their scenario; 37 of 38 edits of the built code or the introduction, made in a scratch copy outside the worktree, turned a test red, and the other changes no behaviour of an ordinary clone. dist/ unchanged after the build; scope check 36 files, 0 out of bounds; citations, table, ticket and comment checks and the audit exit 0. Three optional findings, none blocks. S16 was not run: it is the human's own check after the merge.

## Expected-Red Diff

- manifest entries: 16
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e728-window-choice.test.mjs — S1 — green in the full suite; red with the iTerm2 preference broken — pass
- S2 — test/e728-window-choice.test.mjs — S2 — green; red with iTerm2 taken on Linux and with one sentence for both systems — pass
- S3 — test/e728-window-choice.test.mjs — S3 — green; red for each of five broken switch rules — pass
- S4 — test/e728-window-choice.test.mjs — S4 — green; red without the system check — pass
- S5 — test/e728-window-choice.test.mjs — S5 — green; red when read in the caller's directory, from a config key or from a variable — pass
- S6 — test/e728-window-choice.test.mjs — S6 — green; red with the reason last and with a file written before the refusal — pass
- S7 — test/e728-window-drivers.test.mjs — S7 — green; red for each wrong driver, socket and clone, and for a refusal that falls back — pass
- S8 — test/e728-window-drivers.test.mjs — S8 — green; red without each fix and with each command's check removed — pass
- S9 — test/e728-window-choice.test.mjs — S9 — green; red with the macOS file or directory on Linux — pass
- S10 — test/e714-served-rules.test.mjs — S17 — green; red with the old sentence — pass
- S11 — the ticket's command — exit 0 — pass
- S12 — test/e728-window-drivers.test.mjs — S12 — green; red when either driver takes a foreign id for gone — pass
- S13 — the ticket's command — exit 0 — pass
- S14 — the ticket's command — exit 0 — pass
- S15 — the ticket's command — exit 0 — pass
- S16 — not run — the human's own run after the merge; by ruling Q8 no simulation takes its place — manual
- S17 — the ticket's command — exit 0; each moved citation also compared with the text of the base — pass
- S18 — test/e728-window-choice.test.mjs — S18 — green; red when any exit counts and when none does — pass
- S19 — test/e728-window-choice.test.mjs — S19 — green; red with the local value only, the global value first, and no trimming — pass

