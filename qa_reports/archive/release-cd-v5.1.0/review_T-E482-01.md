# Judge report — T-E482-01

covers: T-E482-01, T-E482-02, T-E482-03, T-E482-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e480-e482-integrator-test-impact.txt (3 entries). Suite actual reds: none.
- test/e482-integrator-test-impact.test.mjs | S1 — … — scenario test, now green (built, T-E482-03)
- test/e428-tracker-mirror.test.mjs | AC6 — re-pin target, now green (built, T-E482-03 matches re-pinned sha)
- test/e428-tracker-mirror.test.mjs | AC12 — re-pin target, now green (built, T-E482-03 matches re-pinned sha)
- Actual reds off the manifest: none.
- Negative control (base SOP in a copy outside the worktree): all three manifest entries red, as listed.

## AC Execution Log
- S1 — node --test test/e482-integrator-test-impact.test.mjs (inside full suite) — ok, 0 fail — pass
- S2 — node scripts/test-lock.mjs -- npm test — exit 0; tests 5094, pass 5091, fail 0, skipped 3 — pass
## 2026-11-30T11:25:54.629Z — PASS — by code-reviewer

suite-result: 5091/5094 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E482 APPROVED. Served integrator Stage 1 step 1 = spec Copy in.s1.anchor+find+run+back byte-equal, in place (SOP 269 lines, six Stage 1 steps, step 4 unchanged); every S1 bullet asserted on the composed integrator prompt. Only pre-existing test edit: e428 BASE[IN_FILE].sha re-pin with history comment. Independent whole-output comparer search: no other hash/golden/parity of the integrator SOP. Negative control with base SOP: S1 + e428 AC6/AC12 red. Expected-red: all 3 entries green, no off-manifest red. Served text: no repo-only path, bare ticket id or URL. All changed files in allowed paths; ticket edit is the S1 Verification line only. Optional: e482 header comment 14 lines (advisory).

