<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E490-01 [P0] qa-engineer: write E490 S1-S8 as tests in test/e490-*.test.mjs (S10 device-or-person: no test); re-pin harness (prHost stub {host:github,source:config}, no timeline entry; USAGE wave-done [--pr-confirmed]), skill-conductor.expected.md lines 14/17, e465 WAVEDONE_SECTION (docs.later-wave); e466-wave-done/e466-prompt only if red; write qa_reports/expected-red_e490-wave-done-host.txt; fill ticket Verification lines; spec specs/e490-wave-done-host.md Design constraints 1-9 | depends_on: none
- [ ] T-E490-02 [P0] sr-engineer: tools/conductor.ts (+ npm run build -> dist/tools/conductor.*, scripts/conductor.mjs header usage): deps.prHost seam (resolvePrHost, E488 location rule), prState per host (gh / az repos pr show --output tsv, status map, no fallback), out.pr-unverifiable flow (no reply for the PR fact), wave-done --pr-confirmed, open refuses host none before launcher pre-check, hint.not-set once per command (S1-S7; spec Design constraints 1-7) | depends_on: T-E490-01
- [ ] T-E490-03 [P1] sr-engineer: content/skill-conductor.md line 14 += sop.no-remote, line 17 += sop.unverifiable (in place, 41 lines); docs/config.md conductor paragraph = docs.conductor, pr-open bullet = docs.later-wave; S8, S9 command green and full npm test green | depends_on: T-E490-02
