# Review — T-E476-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-11-30T08:51:23.442Z — PASS — by code-reviewer

suite-result: 5067/5070 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E476 APPROVED. S1-S4 each tested on runConductorCli with real git and a stale-origin setup; all green. tools/conductor.ts fetches origin/main and reads manifest, waveDoneAt and nextWave from it; open --manifest refuses before any state read or window; temp dir removed in finally; git via argv array, keys outside primary refused before git. SOP line 10 sop.reads in place, 41 lines, no bare ticket id or repo-only path. dist matches fresh build; tsc clean. Expected-red: 5/5 now green, no off-manifest red. Two optional notes only (missing-on-main manifest at wave-closed resolves as all-done, same as base; config cache entry per temp dir).

