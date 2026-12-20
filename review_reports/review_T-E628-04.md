# Review — T-E628-04

covers: T-E628-04, T-E628-05, T-E628-06

## Summary
S6 and S7 round of E628: the usage hook writes no line when the usage it resolves has no field above 0 (bin/agent-governance-usage-hook.mjs), the S6 tests (test/usage-accounting.test.mjs), and one background-dispatch line in each of docs/install.md, docs/arming.md and docs/config.md; S1–S4 passed in the earlier round (review_reports/review_T-E628-01.md).

## AC Completeness
AC (Ticket: docs/tickets/E628.md) S1 — implemented — bin/agent-governance-usage-hook.mjs tool_name check; test "E628 S1" green
AC S2 — implemented — same; test "E628 S2" green
AC S3 — implemented — same; test "E628 S3" green
AC S4 — implemented — docs/install.md matcher `Agent|Task`, docs/arming.md, docs/config.md; S4 command exit 0
AC S5 — implemented (manual) — device-or-person; the hook no longer writes an all-zeros line, a person runs S5 on Claude Code
AC S6 — implemented — bin/agent-governance-usage-hook.mjs:46 (normalizeUsage returns null), :82 (extractUsage returns null), :151-152 (main returns before the record); tests "E628 S6" and t-hook-no-usage-anywhere-all-zeros green
AC S7 — implemented — docs/install.md:505, docs/arming.md:32, docs/config.md:137; S7 command exit 0

## Correctness
ok
optional — bin/agent-governance-usage-hook.mjs:69-71 — when the newest agent-*.jsonl's last usage-bearing entry is all zeros, the hook now writes no line and does not scan older entries; this matches the pre-change selection (that entry was used as-is) and Edit scope 4 ("a usage object is used as-is"), so S6's outcome is consistent; noted only as the behaviour change the build reported.

## Quality
ok
optional — test/usage-accounting.test.mjs:464 — the test id `t-hook-no-usage-anywhere-all-zeros` keeps "all-zeros" though it now asserts no line; kept because the expected-red manifest and Edit scope cite it by that id.

## Architecture
ok — `sed -n 166p` still prints `  mod.appendUsageRecord(workspace, record);`, file stays 173 lines, `npm run pretest` leaves no dist/ diff, fan-out check 0 out of bounds.

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S4, S6 and S7 hold with tests and commands green; S5 is left for a person's run.
