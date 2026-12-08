# Judge report — T-E512-01

covers: T-E512-01, T-E512-02, T-E512-03

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e512-config-key-cleanup.txt (2 entries). Actual reds in the full suite at 87d3e3a5: none.
- test/e512-config-key-cleanup.test.mjs | S4: docs/config.md holds exactly one `host` section, after the Conductor section's closing --- and before the const-*.md heading — scenario test, now green (built by T-E512-03).
- test/e512-config-key-cleanup.test.mjs | S4: the host section states each fact of the key — scenario test, now green (built by T-E512-03).
- Reds off the manifest: none.

## AC Execution Log
- S1 — ticket S1 Verification command (node -e ... driftBaselineIds vs task rows) — exit 0 — pass
- S2 — ticket S2 Verification command (node -e ... git show 789c2d8f ... lost or reordered) — exit 0 — pass
- S3 — ticket S3 Verification command (node -e ... strip driftBaselineIds, compare, trailing newline) — exit 0 — pass
- S4 — test test/e512-config-key-cleanup.test.mjs — S4: docs/config.md holds exactly one `host` section, after the Conductor section's closing --- and before the const-*.md heading — ok — pass
- S4 — test test/e512-config-key-cleanup.test.mjs — S4: the host section states each fact of the key — ok — pass
- S5 — node scripts/test-lock.mjs -- npm test — exit 0; tests 5179, pass 5176, fail 0, skipped 3 — pass
## 2026-12-05T17:36:56.516Z — PASS — by code-reviewer

suite-result: 5176/5179 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S3 ticket commands exit 0 (driftBaselineIds 950 -> 159, exact row-regex filter of the base list in old order, other keys and order unchanged, file byte-equal to JSON.stringify(obj,null,2)+"\n"). S4: host section in docs/config.md is byte-identical to the spec Copy/Strings block, placed after the Conductor closing --- and before the const-*.md heading; every stated fact checked against bin/agc-init.mjs, prompts/skill-manifest.ts, prompts/build.ts, tools/role.ts; both S4 tests green and negative controls turn them red. S5 full suite 5176/5179 pass, 0 fail, 3 skipped. Expected-red manifest: both entries green, no reds off it. Hygiene: no tracker/write-back match, one conductor-prompt line, no absolute paths/URLs. Only owned files touched.

