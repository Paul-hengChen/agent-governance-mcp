# Tests — e628-usage-hook-agent (T-E628-01)

Placement: existing file `test/usage-accounting.test.mjs` (dispatch brief `Test-file placement` line; the hook tests already live there).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/usage-accounting.test.mjs | E628 S1: a dispatch reported as Agent is recorded |
| S2 | test/usage-accounting.test.mjs | E628 S2: Task is still recorded |
| S3 | test/usage-accounting.test.mjs | E628 S3: any other tool stays a no-op |
| S4 | — (command scenario) | code-reviewer runs the ticket's S4 command; exits 1 now |
| S5 | — (device-or-person) | person dispatches one subagent on real Claude Code |

## Open Interface Details

- None decided. The hook input shape (`tool_name`, `tool_input.subagent_type`, `tool_response.usage` with the four token fields) and the record shape (`feature`, `dispatch`, `usage`) are the existing ones, reused from the `t-hook-writes-record` positive control.

## Red Reasons

- E628 S1: the hook returns at once unless `tool_name === "Task"` (bin/agent-governance-usage-hook.mjs:109), so no usage.jsonl is written for `"Agent"`.
- E628 S2: green now (existing behaviour; regression guard so T-E628-02 keeps `Task`).
- E628 S3: green now (existing behaviour; guard so T-E628-02 does not widen to every tool).
- S4 command: exits 1 now (guides still say matcher `Task`).

## Run

`node --test test/usage-accounting.test.mjs` at this commit: 38 tests, 37 pass, 1 fail (E628 S1). Before the change: 35/35 pass.
