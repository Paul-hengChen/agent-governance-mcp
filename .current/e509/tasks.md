<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E509-01 [P0] qa-engineer: write E509 S1–S5 as tests in test/e509-batch-stop-lease.test.mjs, file mode and SQLite mode via handleUpdateState (S1 red before build), plus registry checks (triggerEdge/clearingArtifact name the batch stop, hintStatic byte-unchanged, armCondition unchanged) | depends_on: none
- [ ] T-E509-02 [P0] sr-engineer: implement spec constraints 1–4 in gates/feature-lease.ts, tools/handoff-orchestrator.ts, gates/registry.ts; rebuild their dist files; test/e509-* plus full suite green | depends_on: T-E509-01
