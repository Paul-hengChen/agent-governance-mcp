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
