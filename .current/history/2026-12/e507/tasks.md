<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E507-01 [P0] qa-engineer: write test/e507-iterm-timeout.test.mjs for docs/tickets/E507.md S1-S6 (S1 exported OSASCRIPT_TIMEOUT_MS + runner timeout option; S2-S4 conductor check via e466 harness with local exists override; S5 launcher with ETIMEDOUT exists; S6 SOP paragraph, no Limits freeze); expected-red S1, S2, S6 | depends_on: none
- [x] T-E507-02 [P0] sr-engineer: OSASCRIPT_TIMEOUT_MS=30000 as runOsascript timeout (tools/lane-launch.ts); ETIMEDOUT exists probe in conductorCheck prints CONDUCTOR_OUT.unknown, exit 0, no save (tools/conductor.ts); append keep-watching sentence to The integrator gone (content/skill-conductor.md); npm run build | depends_on: T-E507-01
