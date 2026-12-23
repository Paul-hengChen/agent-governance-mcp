<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E699-01 [P0] qa-engineer: S11, S12 in test/e699-state-open.test.mjs; the new usage line in test/fixtures/e466/harness.mjs, with helpers that write Decisions rows and tickets with scenarios; reds listed in the expected-red file | depends_on: none
- [ ] T-E699-02 [P0] qa-engineer: S1, S2, S3, S5, S6, S14 in test/e699-list.test.mjs, reds listed in the expected-red file | depends_on: T-E699-01
- [ ] T-E699-03 [P0] qa-engineer: S4, S13, S15 in test/e699-waiting.test.mjs, reds listed in the expected-red file | depends_on: T-E699-01
- [ ] T-E699-04 [P0] qa-engineer: S7, S8, S9 in test/e699-answer.test.mjs, reds listed in the expected-red file | depends_on: T-E699-01
- [ ] T-E699-05 [P0] qa-engineer: S10 in test/e699-take-answers.test.mjs, the concurrent case with two real processes, reds listed in the expected-red file | depends_on: T-E699-01
- [ ] T-E699-06 [P1] sr-engineer: S11, S12 — in tools/conductor.ts the extra state line and the warning of open, with dist/tools/conductor.* | depends_on: T-E699-01
- [ ] T-E699-07 [P0] sr-engineer: S1, S2, S3, S5, S6, S14 — in the new tools/unattended.ts the Decisions reader, the store reader, cap, and the list's warning and sections one, three and four, with dist/tools/unattended.* | depends_on: T-E699-02
- [ ] T-E699-08 [P0] sr-engineer: S4, S13, S15 — in tools/unattended.ts the ticket lookup, the covered scenarios, section two and list --ticket, with dist/tools/unattended.* | depends_on: T-E699-03, T-E699-07
- [ ] T-E699-09 [P0] sr-engineer: S7, S8, S9, S10 — in tools/unattended.ts answer, the record of the last list, the line on the integrator and take-answers, with dist/tools/unattended.* | depends_on: T-E699-04, T-E699-05, T-E699-08
- [ ] T-E699-10 [P0] sr-engineer: S1–S10, S13–S15 — in tools/conductor.ts the argv parser, the usage line, the choice of the manifest, the integrator check and the dispatch of the four commands, with dist/tools/conductor.*; these scenarios turn green here | depends_on: T-E699-06, T-E699-09
