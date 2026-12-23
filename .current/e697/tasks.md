<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E697-01 [P0] qa-engineer: new tests for S1, S2 and the SOP halves of S3 and S4 (test/e697-spec-workshop-subagent.test.mjs); re-pin e423 AC3, AC4, AC7; spec-workshop cap 3432 in test/context-budget.test.mjs; expected-red list | depends_on: none
- [ ] T-E697-02 [P0] qa-engineer: re-pin the role and template counts (e392 AC4, subagent-templates AC1) and the ticket-reviewer SOP copy (e481 S2, S4, titles stay); delete e559 S4 and make E559 S4's verification a command | depends_on: T-E697-01
- [ ] T-E697-03 [P0] sr-engineer: S1, S2 — spec-workshop in tw_switch_role (tools/role.ts, tools/registry.ts), the subagent template, dist | depends_on: T-E697-02
- [ ] T-E697-04 [P0] sr-engineer: S3, S4 (SOP halves) — the paragraphs of the spec's Copy / Strings in content/skill-spec-workshop.md and content/skill-ticket-reviewer.md | depends_on: T-E697-03
- [ ] T-E697-05 [P0] sr-engineer: S3, S4, S5, S7, S8 — write docs/unattended-mode.md, section An agent ruling | depends_on: T-E697-04
- [ ] T-E697-06 [P1] sr-engineer: S6 — CLAUDE.md, docs/agent-map.md, docs/architecture.md, docs/config.md, docs/install.md name the second way in | depends_on: T-E697-05
