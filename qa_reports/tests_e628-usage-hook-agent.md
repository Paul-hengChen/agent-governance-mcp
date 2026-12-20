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

- None red at the sr_return fix commit (build 2875b510 is in place).
- History: at 83a2a51c, E628 S1 was red (the hook returned unless `tool_name === "Task"`), S2/S3 green guards, S4 command exit 1.

## sr_return 1 (test defect fixed)

- Defect: S1 and S3 asserted `fs.existsSync(usagePath(ws))`. `usagePath` from `dist/tools/usage-accounting.js` is the FLAT `.current/usage.jsonl`; the hook writes the current lane's `usage.jsonl`. S1 stayed red after the fix, S3 passed vacuously.
- Fix: both assertions use the file's own `currentUsagePath(ws)` (lane path, the one `readUsageLines` reads). S2 already used only `readUsageLines`.
- Mutation check: with the hook's line 109 replaced by `if (false) return;` (records every tool), `E628 S3` fails; S1/S2 pass. Hook restored, not committed.
- Note (out of scope, not changed): the older `t-hook-noop-*` tests in this file assert the same flat `usagePath(ws)`, so they are vacuous the same way. Worth a backlog ticket; E628 S3 now covers the wrong-tool no-op non-vacuously.

## Run

`node --test test/usage-accounting.test.mjs` after the fix commit: 38 tests, 38 pass, 0 fail.
