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
