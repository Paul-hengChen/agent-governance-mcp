# Judge report — T-E495-01

covers: T-E495-01, T-E495-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e486-e495-same-wave-deps.txt (7 entries). Suite actual reds: none.
- test/e495-same-wave-deps.test.mjs | S1 — scenario test, now green (built, T-E495-02)
- test/e495-same-wave-deps.test.mjs | S4 — scenario test, now green (built; row kept dispatchable, launcher untouched)
- test/e495-same-wave-deps.test.mjs | S5 — scenario test, now green (sop.deps in place, 269 lines)
- test/e428-tracker-mirror.test.mjs | AC6 — re-pin target, now green (SOP matches re-pinned sha)
- test/e428-tracker-mirror.test.mjs | AC12 — re-pin target, now green (SOP matches re-pinned sha)
- test/e443a-integrator-sop.test.mjs | A1-8 — re-pin target, now green (step 6 holds re-pinned SOP_STAGE1_WAVES)
- test/e443b-scheduling.test.mjs | A2-22 — flipped assertion, now green (DEPS_SAME_WAVE validation refusal line present)
- Actual reds off the manifest: none. (qa's off-manifest e234 AC16 red, a home-path hit in the E491 spec, was fixed by the coordinator in a5e48313 and is green in this run.)
- Negative controls, run on dist in a copy outside the worktree: without the same-wave push, S1 and S4 are red. Dropping the row on any wave problem turns S4 red. An over-broad `<=` check turns S2 red.

## AC Execution Log
- S1 — test test/e495-same-wave-deps.test.mjs — S1: validate exits 2 and reports DEPS_SAME_WAVE with the message for lane b when b lists a lane of its own wave (inside full suite) — ok — pass
- S2 — test test/e495-same-wave-deps.test.mjs — S2: the same manifest with lane b moved to wave 2 validates with exit 0 (inside full suite) — ok — pass
- S3 — test test/e495-same-wave-deps.test.mjs — S3: a manifest without the 波次 column reports no DEPS_SAME_WAVE and validates as before (inside full suite) — ok — pass
- S4 — test test/e495-same-wave-deps.test.mjs — S4: the launcher refuses the same-wave manifest, names the DEPS_SAME_WAVE validation error before each same-wave pair, and starts nothing (inside full suite) — ok — pass
- S5 — test test/e495-same-wave-deps.test.mjs — S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase, and the file keeps 269 lines (inside full suite) — ok — pass
- S6 — node scripts/test-lock.mjs -- npm test (clean committed tree 6aa34e8b) — exit 0; tests 5153, pass 5151, fail 0, skipped 2 — pass
## 2026-12-03T07:12:02.823Z — PASS — by code-reviewer

suite-result: 5151/5153 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E495 APPROVED. DEPS_SAME_WAVE code, message and sop.deps byte-identical to the ticket Copy; same-wave check runs after the self / unknown / later-wave checks of the row and is skipped when either wave is in error; a same-wave-only row stays dispatchable so the unchanged launcher prints the validation line before each pair (tools/lane-launch.ts untouched). dist limited to dist/tools/fanout-manifest.*; no `any`; SOP 269 lines, only Stage 1 step 6 changed; SOP quotes no code. Negative controls in a copy outside the worktree: no same-wave push -> S1, S4 red; row dropped -> S4 red; over-broad <= check -> S2 red. S2/S3 are already-green regression guards, adequate for preserve-behaviour scenarios. Fixture moves and re-pins match cut items 1-6 with history comments; only assertion change is the listed A2-22 flip. Lane ticket edits: status, Open question (added/removed), Decisions (R34), Verification lines; S1 Then edit is the human-ruled 616f88e5. No absolute paths in tests/spec/evidence. Expected-red: all 7 entries green, no off-manifest red. Suite at clean tree 6aa34e8b: 5151/5153, 0 fail, 2 skipped, exit 0. First PASS attempt was refused PASS_TASKS_INCOMPLETE by the stopped E491 cut's rows; the coordinator voided them (R35), PASS then written.

