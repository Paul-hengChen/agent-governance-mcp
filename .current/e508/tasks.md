<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E508-01 [P0] qa-engineer: write docs/tickets/E508.md S1–S11 as tests in test/e508-fresh-session.test.mjs (+ test/fixtures/e508/**; harness extension in test/fixtures/e443b/** backwards-compatible), capture the S8 plain render --batch baseline before any code change, re-baseline S12–S14 (e425 AC1, e443b-served-text A2-19, e443b-scheduling A2-27; titles unchanged); expected-red list | depends_on: none
- [ ] T-E508-02 [P0] sr-engineer: batch render skip list in tools/fanout-manifest.ts (spec Build contract 1; absent list = byte-identical output) and rebuild dist/tools/fanout-manifest.* | depends_on: T-E508-01
- [ ] T-E508-03 [P0] sr-engineer: tools/lane-launch.ts per-ticket sessions — optional session ticket list in the launch record, report floor, next-ticket transition with `next ticket` line, finished rule, filtered resume (spec Build contract 2–6) and rebuild dist/tools/lane-launch.* | depends_on: T-E508-02
- [ ] T-E508-04 [P1] sr-engineer: docs/lane-protocol.md §3 new bullet / 怎麼停 / §5 rule 3 / §6 and content/skill-integrator.md Lifecycle row 4 / launcher sentence / 5a, verbatim per spec Copy / Strings (Build contract 7 constraints) | depends_on: T-E508-01
