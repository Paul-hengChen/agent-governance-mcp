# Review — T-E628-01

covers: T-E628-01, T-E628-02, T-E628-03

## Summary
The usage hook now accepts `tool_name` `Agent` or `Task` (one predicate line plus header comments updated in place, 173 lines before and after). The three guides register it with matcher `Agent|Task` and name `Agent` first. Three new tests cover S1–S3 (base 0e906f6c..4cc9b501).

## AC Completeness
AC S1 — implemented — bin/agent-governance-usage-hook.mjs:109; test "E628 S1: a dispatch reported as Agent is recorded" (test/usage-accounting.test.mjs)
AC S2 — implemented — bin/agent-governance-usage-hook.mjs:109; test "E628 S2: Task is still recorded"
AC S3 — implemented — bin/agent-governance-usage-hook.mjs:109; test "E628 S3: any other tool stays a no-op"
AC S4 — implemented — docs/install.md:498-499,514,525; docs/arming.md:18,25,31,33; docs/config.md:137; the ticket's S4 command exits 0
AC S5 — implemented (registration side) — docs/install.md:514 matcher `Agent|Task`; the real-dispatch check is device-or-person, logged as manual

## Correctness
ok — the S1/S3 tests assert on the lane path `currentUsagePath(ws)` (`resolveCurrentLanePaths(ws).usagePath`), the file the hook writes, so S3's no-op check is not vacuous. S1 checks feature, dispatch and all four token fields.
recommended — test/usage-accounting.test.mjs (older `t-hook-noop-*` tests) — these still assert on the flat `usagePath(ws)` (`.current/usage.jsonl`), not the lane sidecar the hook writes, so they pass whatever the hook does. This predates the branch and is outside E628's scope; it belongs in a backlog ticket. E628 S3 now covers the wrong-tool case without that flaw.

## Quality
ok — the guide edits stay in the hook sentences the spec's Edit scope 2 lists. The two "result" sentences are tool-neutral ("the dispatch's result"), and no other sentence changed (diff checked line by line).
optional — docs/install.md:499, docs/arming.md:18 — the edited lines run past the surrounding wrap width. This is cosmetic; Edit scope 2 allows a line to wrap when edited.

## Architecture
ok — the edit stays inside the allowed paths; the only other changes are the ticket's Verification lines, `specs/`, `qa_reports/` and `.current/e628/`. Line 166 is still `mod.appendUsageRecord(workspace, record);`, so the `docs/agent-map.md` citation holds. `git diff 0e906f6c...HEAD -- dist` is empty.

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S4 are met with tests and a command that would fail on a wrong result. S5 is left for a person, as the ticket intends, and no finding blocks it.

Notes: coverage is not measured by tooling here; the hook change is a single predicate, and all three of its branches (Agent, Task, other) are exercised. `node scripts/check-md-tables.mjs` fails identically on base 0e906f6c (docs/discussions/2026-12-16-role-guide-pm.md:40-47, a file this branch does not touch), so the failure predates this branch and is not a regression.
