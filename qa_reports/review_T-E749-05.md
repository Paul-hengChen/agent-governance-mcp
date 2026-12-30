# Review — T-E749-05

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-30T08:29:33.613Z — PASS — by code-reviewer

suite-result: 5596/5596 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- node --test test/*.test.mjs (after npm run pretest))

All 12 scenarios of the ticket are met. 14 single faults put into the built code or the SOP, each in a scratch copy, turned the test of their scenario red; the unchanged copy was green. The two check-by-hand citations of S9 (docs/agent-map.md:156 and :193) point at the whole section Start of the run, lines 50 to 64, where the file now ends; the two citations of index.ts hold the same code as at the base. Scope check 0 out of bounds, no difference under dist/ after the build, audit without a high finding. One optional finding: index.ts:38 repeats which forms of ~ mean the home directory from prompts/build.ts.

## Expected-Red Diff

- manifest entries: 7
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e749-prompt-argument.test.mjs, S1, in the full suite — ok — pass
- S2 — test/e749-prompt-argument.test.mjs, S2, in the full suite — ok — pass
- S3 — test/e749-prompt-argument.test.mjs, S3, in the full suite — ok — pass
- S4 — test/e749-prompt-argument.test.mjs, S4, in the full suite — ok — pass
- S5 — test/e749-prompt-argument.test.mjs, S5, in the full suite — ok — pass
- S6 — the ticket's command: two greps on docs/install.md — exit 0 — pass
- S7 — test/e749-prompt-argument.test.mjs, S7, in the full suite — ok — pass
- S8 — the ticket's command: node --test on the four budget files, then the two counts in test/context-budget.test.mjs — exit 0 — pass
- S9 — the ticket's command: check-no-comments.mjs --cites, check:agent-map, two greps on docs/agent-map.md — exit 0; two check-by-hand lines (156, 193) looked at, both point at the whole section, lines 50 to 64 — pass
- S10 — the ticket's command: two greps on docs/bridge-contract.md — exit 0 — pass
- S11 — the ticket's command: the paragraph's words and place in docs/bridge-contract.md — exit 0 — pass
- S12 — test/e749-prompt-argument.test.mjs, S12, in the full suite — ok — pass

