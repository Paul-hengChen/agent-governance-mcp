# Tests — e628-usage-hook-agent (T-E628-01, T-E628-04)

Placement: existing file `test/usage-accounting.test.mjs` (dispatch brief `Test-file placement` line; the hook tests already live there).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/usage-accounting.test.mjs | E628 S1: a dispatch reported as Agent is recorded |
| S2 | test/usage-accounting.test.mjs | E628 S2: Task is still recorded |
| S3 | test/usage-accounting.test.mjs | E628 S3: any other tool stays a no-op |
| S4 | — (command scenario) | code-reviewer runs the ticket's S4 command; exits 0 at the T-E628-04 commit |
| S5 | — (device-or-person) | person dispatches one background subagent on real Claude Code after T-E628-05/06 |
| S6 | test/usage-accounting.test.mjs | E628 S6: no usage found means no line (three cases in one test: no `usage` with `status: "async_launched"`, `usage: {}`, all four fields 0; `tool_name: "Agent"`, fresh workspace each, no `agent-*.jsonl` in the root asserted as a precondition) |
| S6 (existing pin changed) | test/usage-accounting.test.mjs | t-hook-no-usage-anywhere-all-zeros: no tool_response.usage and no agent-*.jsonl fallback source -> no record written, exit 0 (E628 S6) |
| S7 | — (command scenario) | code-reviewer runs the ticket's S7 command; exits 1 at the T-E628-04 commit |

Unchanged on purpose: `t-hook-missing-usage-fields-default-zero` (one positive field, others missing → one line, missing as 0) and the S1–S4 tests.

## Open Interface Details

- "No line" is asserted as: the lane's `usage.jsonl` (`resolveCurrentLanePaths(ws).usagePath`, via `currentUsagePath`) does not exist after the hook runs, in a fresh workspace. Not the flat `.current/usage.jsonl` (round-one trap).
- The changed pin keeps its `t-hook-no-usage-anywhere-all-zeros` id prefix so it stays findable; its description now states the new contract.

## Red Reasons

- `t-hook-no-usage-anywhere-all-zeros …`: red — the hook's `extractUsage` returns all-zeros when no usage is found and the line is still appended (T-E628-05 not built).
- `E628 S6: no usage found means no line`: red — same cause; the first case (`async_launched`, no `usage`) already appends an all-zeros line to the lane's usage.jsonl.
- S7 command (not a test): exits 1 — `docs/install.md` (first file checked) lacks `runs the subagent in the background` (T-E628-06 not built).

## History

- T-E628-01: S1 red at 83a2a51c; build 2875b510 and sr_return 1 fix (S1/S3 assert on the lane path via `currentUsagePath`) made S1–S3 green.
- Note (out of scope): the older `t-hook-noop-*` tests assert the flat `usagePath(ws)` and are vacuous; worth a backlog ticket.

## Run

`node --test test/usage-accounting.test.mjs` at the T-E628-04 commit: 39 tests, 37 pass, 2 fail (the two manifest entries).
