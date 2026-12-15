<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E595-01 [P0] qa-engineer: checker and template tests for E595 S4, S5, S6 in test/e595-ticket-stack-field.test.mjs; re-baseline test/e422-ticket-file.test.mjs field-list pin to nine names (source and stack optional); write qa_reports/expected-red_e595-ticket-stack-field.txt (spec D2-D4) | depends_on: none
- [ ] T-E595-02 [P0] qa-engineer: compose and lane-copy tests for E595 S1 (three SOPs, buildPromptForRole and switchRole), S2, S3 (three fallback cases), S7 (ignored and not-ignored lane) in test/e595-*.test.mjs, temp-dir fixtures built at runtime (spec D5-D7) | depends_on: T-E595-01
- [ ] T-E595-03 [P0] sr-engineer: stack field in TICKET_FIELDS, name-rule problem in parseTicketFile, pack-existence check in runCheckTicketsCli (spec D2-D4); templates/ticket.md stack line and comment; docs/ticket-format.md field row (D8) — files tools/ticket-file.ts, templates/ticket.md, docs/ticket-format.md; scenarios S4, S5, S6 | depends_on: T-E595-02
- [-] T-E595-04 [P0] sr-engineer: resolveTicketStack in tools/ticket-file.ts (spec D5) and the stackName callbacks in prompts/build.ts and tools/role.ts (D6); npm run build (dist/prompts/*, dist/tools/*); npm run agent-map if check:agent-map fails; scenarios S1, S2, S3 | depends_on: T-E595-03 (voided: placed resolveTicketStack in tools/ticket-file.ts; the prototype probe showed that turns two forbidden tests red, superseded by T-E595-06 (resolveTicketStack in prompts/build.ts, spec D5))
- [ ] T-E595-05 [P1] sr-engineer: agc feature start copies primary .current/stack-*.md into the lane under the .current/.config.json condition (spec D7) in bin/agc-init.mjs; docs/config.md defaultStack bullets (D8); check:md-tables exit 0; scenario S7 | depends_on: T-E595-02
- [ ] T-E595-06 [P0] sr-engineer: resolveTicketStack exported from prompts/build.ts (spec D5; tools/ticket-file.ts gains no export and no lane-paths import) and the stackName callbacks in prompts/build.ts and tools/role.ts (D6); npm run build (dist/prompts/*, dist/tools/*); npm run agent-map if check:agent-map fails; scenarios S1, S2, S3 | depends_on: T-E595-03
