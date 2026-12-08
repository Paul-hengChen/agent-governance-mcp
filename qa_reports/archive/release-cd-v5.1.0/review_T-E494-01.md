# Judge report — T-E494-01

covers: T-E494-01, T-E494-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e486-e494-launcher-refusal.txt (5 entries). Suite actual reds: none.
- test/e494-launcher-refusal.test.mjs | S1 — scenario test, now green (built, T-E494-02)
- test/e428-tracker-mirror.test.mjs | AC6 — re-pin target, now green (SOP matches re-pinned sha)
- test/e428-tracker-mirror.test.mjs | AC12 — re-pin target, now green (SOP matches re-pinned sha)
- test/e443b-served-text.test.mjs | A2-19 — re-pin target, now green (Render line ends with re-pinned COPY.launcher)
- test/e466-integrator-sop.test.mjs | S8 — re-pin target, now green (line holds BEFORE + RELAUNCH + re-pinned AFTER)
- Actual reds off the manifest: none.
- Negative control (base SOP in a copy outside the worktree): all five manifest entries are red, and the other 14 tests in the four files are green.

## AC Execution Log
- S1 — test test/e494-launcher-refusal.test.mjs (inside full suite) — ok — pass
- S2 — node scripts/test-lock.mjs -- npm test — exit 0; tests 5148, pass 5146, fail 0, skipped 2 — pass
## 2026-12-03T04:46:38.005Z — PASS — by code-reviewer

suite-result: 5146/5148 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E494 APPROVED. sop.refusal byte-identical to the ticket, in place on line 107 of content/skill-integrator.md; text before it unchanged (line = base 5cf8ff8c prefix + Copy); only line 107 differs; SOP 269 lines. S1 test discriminating (negative control with base SOP: S1, e428 AC6/AC12, e443b A2-19, e466 S8 red = manifest; 14 others green). Re-pins literal-only with one-line history comments; relaunch fixture untouched per cut Finding 1. All changed paths in the cut's touched set, allowed paths or lane bookkeeping; ticket edit is the S1 Verification line only. No absolute local paths in evidence/tests/spec. Expected-red: all 5 entries green, no off-manifest red. Suite at clean tree 1f19d281: 5146/5148, 0 fail, 2 skipped, exit 0 (sr handoff's 5153/5155 was wrong per coordinator; this run alone is recorded). Optional: comment advisories on test headers (sibling convention / pre-existing).

