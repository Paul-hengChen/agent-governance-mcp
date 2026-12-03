# Judge report — T-E486-01

covers: T-E486-01, T-E486-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e486-e486-insertion-lane.txt (6 entries). Suite actual reds: none.
- test/e486-insertion-lane.test.mjs | S1 — scenario test, now green (built, T-E486-02)
- test/e486-insertion-lane.test.mjs | S3 — scenario test, now green (built, T-E486-02)
- test/e428-tracker-mirror.test.mjs | AC6 — re-pin target, now green (SOP matches re-pinned sha)
- test/e428-tracker-mirror.test.mjs | AC12 — re-pin target, now green (SOP matches re-pinned sha)
- test/e329-integrator-sop-followups.test.mjs | AC-E329-1 — re-pin target, now green (STAGE6_CLOSE present)
- test/e329-integrator-sop-followups.test.mjs | AC-E334-3 — re-pin target, now green (STAGE6_CLOSE present)
- Actual reds off the manifest: none.
- Negative control (base SOP in a copy outside the worktree): all six manifest entries red, nothing else red in the three files; S2 turns red when one character of the Mid-wave base fix first line is changed.

## AC Execution Log
- S1 — test test/e486-insertion-lane.test.mjs (inside full suite) — ok — pass
- S2 — test test/e486-insertion-lane.test.mjs (inside full suite) — ok — pass
- S3 — test test/e486-insertion-lane.test.mjs (inside full suite) — ok — pass
- S4 — node scripts/test-lock.mjs -- npm test — exit 0; tests 5147, pass 5145, fail 0, skipped 2 — pass
## 2026-12-03T03:35:05.516Z — PASS — by code-reviewer

suite-result: 5145/5147 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E486 APPROVED. Both Copy strings (sop.insertion-lane, sop.close-manifest) byte-identical to the ticket, in place on lines 129 and 208; only those two lines differ from a8863f8f; SOP 269 lines. S1-S3 tests discriminating (negative control with base SOP: S1, S3, e428 AC6/AC12, e329 AC-E329-1/AC-E334-3 red = manifest; S2 red on a one-char change to the first line). Re-pins literal-only with one-line history comments. All changed paths in the cut's touched set, allowed paths or lane bookkeeping; ticket edits are the S1-S3 Verification lines only. No absolute local paths in evidence/tests/spec. Expected-red: all 6 entries green, no off-manifest red. Optional: e486 test header 14 lines (matches sibling convention).

