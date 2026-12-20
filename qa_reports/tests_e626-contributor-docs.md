# Tests — e626-contributor-docs (E626)

Decision: no new test (Constitution §2). Every scenario S1–S8 is a `Verification: command` line in
`docs/tickets/E626.md`, and S9 is `npm test`. The ticket changes doc and comment text only, and no test pins those
lines (ticket Context). Test-file placement branch: the dispatch brief pre-authorized no test file under `test/**`
(the lane's forbidden list includes it), so no test file was created or edited. The record is
`qa_reports/no-new-test_e626-contributor-docs.txt`, which stands in for the expected-red manifest (zero entries).

## Scenario → Test Map

| scenario | test | note |
|---|---|---|
| S1 | none (command) | the judge runs the S1 Verification command |
| S2 | none (command) | the judge runs the S2 Verification command |
| S3 | none (command) | the judge runs the S3 Verification command |
| S4 | none (command) | the judge runs the S4 Verification command |
| S5 | none (command) | the judge runs the S5 Verification command |
| S6 | none (command) | the judge runs the S6 Verification command |
| S7 | none (command) | the judge runs the S7 Verification command |
| S8 | none (command) | the judge runs the S8 Verification command |
| S9 | existing full suite | `npm test` |

## Open Interface Details

None. Every scenario fixes its check exactly in its Verification line.

## Red Reasons

No red tests. Pre-change run of the S1–S8 Verification commands on the branch head (2026-12-20), each run from the
repository root under bash:

| scenario | exit | why red now |
|---|---|---|
| S1 | 1 | `index.ts` header still says 12 tools and an 18-step pipeline |
| S2 | 1 | `CLAUDE.md` still lists `release-cd`; the layouts still list release scripts / `research/` |
| S3 | 1 | the layouts still describe gate entries as holding owner/exemptions; `per-gate exemption resolution` remains |
| S4 | 1 | `CONTRIBUTING.md` still says "not only the release step" |
| S5 | 1 | the template's Governance context line does not name `TODO.md` |
| S6 | 1 | `tools/role.ts` still spells out the four-role union |
| S7 | 1 | `package.json` description still says "constitution enforcement" |
| S8 | 1 | neither layout lists `ticket.md` |

S9 baseline: `npm test` exit 0 — 5264 tests, 5262 pass, 0 fail, 2 skipped. The suite runs headlessly (CI-runnable).

## Constraints for the build (from the ticket Context, for sr-engineer and the judge)

- `index.ts` must keep avoiding the strings banned by `test/e23*`, `test/e308*`, `test/e591*`, `test/e592*`, and keep
  the version literal.
- `tools/role.ts` must keep avoiding the strings banned by `test/e408*`, `test/e178a-integrator-role.test.mjs`,
  `test/e423*`, `test/e466*`.
- The template Governance context line must not equal a constitution line (`test/agc-adapters.test.mjs`).
- `dist/index.*` and `dist/tools/role.*` are rebuilt by `npm run build`.
