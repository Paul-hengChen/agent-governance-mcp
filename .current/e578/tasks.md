<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E578-01 [P0] qa-engineer: confirm E578 S1 (device-or-person) and S2 (command) need no test; record no new test (test/** forbidden in lane); check S2's command runs | depends_on: none
- [x] T-E578-02 [P0] sr-engineer: re-point every docs/agent-map.md citation into a file E572–E577 changed to the merged line; fix only sentences the merged relaunch / queue / ticket-reader behaviour makes wrong; npm run check:agent-map exit 0, map <= 102,400 bytes | depends_on: T-E578-01
- [ ] T-E579-01 [P0] qa-engineer: E579 S1 is device-or-person, S3 and S2 are command scenarios — record no new test (test/** forbidden in this lane); run the S3 and S2 Verification commands and record their result | depends_on: none
- [ ] T-E579-02 [P0] sr-engineer: edit only docs/agent-map.md — Lane lifecycle --abandoned clause (cite bin/agc-init.mjs:2924-2945, :1503-1508), fan-out manifest Instance -> git show beb8be3a:specs/fanout-agent-architecture-map.md, feature spec release 7a sentence -> removed only when tracked (cite scripts/release.mjs:443-452); keep each section's form; S3 and S2 commands exit 0, map <= 102,400 bytes | depends_on: T-E579-01
