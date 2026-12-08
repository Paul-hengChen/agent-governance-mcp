# Review — T-E495-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-03T07:12:02.823Z — PASS — by code-reviewer

suite-result: 5151/5153 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E495 APPROVED. DEPS_SAME_WAVE code, message and sop.deps byte-identical to the ticket Copy; same-wave check runs after the self / unknown / later-wave checks of the row and is skipped when either wave is in error; a same-wave-only row stays dispatchable so the unchanged launcher prints the validation line before each pair (tools/lane-launch.ts untouched). dist limited to dist/tools/fanout-manifest.*; no `any`; SOP 269 lines, only Stage 1 step 6 changed; SOP quotes no code. Negative controls in a copy outside the worktree: no same-wave push -> S1, S4 red; row dropped -> S4 red; over-broad <= check -> S2 red. S2/S3 are already-green regression guards, adequate for preserve-behaviour scenarios. Fixture moves and re-pins match cut items 1-6 with history comments; only assertion change is the listed A2-22 flip. Lane ticket edits: status, Open question (added/removed), Decisions (R34), Verification lines; S1 Then edit is the human-ruled 616f88e5. No absolute paths in tests/spec/evidence. Expected-red: all 7 entries green, no off-manifest red. Suite at clean tree 6aa34e8b: 5151/5153, 0 fail, 2 skipped, exit 0. First PASS attempt was refused PASS_TASKS_INCOMPLETE by the stopped E491 cut's rows; the coordinator voided them (R35), PASS then written.

