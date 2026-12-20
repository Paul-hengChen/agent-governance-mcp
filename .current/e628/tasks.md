<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E628-01 [P0] qa-engineer: test/usage-accounting.test.mjs — E628 S1 (tool_name Agent appends one usage.jsonl line), S2 (Task still appends), S3 (Read writes nothing, exit 0); record expected-red set (S1 test, S4 command) in qa_reports/expected-red_e628-usage-hook-agent.txt | depends_on: none
- [ ] T-E628-02 [P1] sr-engineer: bin/agent-governance-usage-hook.mjs — accept tool_name "Agent" and "Task" (line 109); header comments :2/:5/:7 updated in place, line count unchanged (line 166 stays appendUsageRecord, cited by docs/agent-map.md); npm run build yields no dist/ diff (S1–S3) | depends_on: T-E628-01
- [ ] T-E628-03 [P1] sr-engineer: docs/install.md:514 matcher "Agent|Task"; docs/arming.md:18/:25/:33 and docs/config.md:135 name the Agent tool (Task as older name) — those five lines only; E628 S4 command exits 0 (S4, S5 registration) | depends_on: T-E628-01
