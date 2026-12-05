# Tests — e483-quoted-test-names (T-E483-01)

Placement: dispatch brief `Test-file placement` line (pre-authorized new file `test/e483-quoted-test-names.test.mjs` + fixtures under `test/fixtures/e483/**`). No existing test covered a name holding `"`; the e427 tests are untouched.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e483-quoted-test-names.test.mjs | S1 a name with a double quote reads back as written: calls tw_switch_role("ticket-reviewer"), suite "q", suite "q" > inner "y" |
| S2 | test/e483-quoted-test-names.test.mjs | S2 the other escaped characters still read back as written, decoded exactly once |
| S3 | test/e483-quoted-test-names.test.mjs | S3 the CI check finds a done ticket's quoted test name calls tw_switch_role("ticket-reviewer") passed and exits 0 |

Fixtures: `test/fixtures/e483/quoted-names.mjs` (the five named tests, all passing; run only by the real reporter inside the tests, never by `npm test` — the glob `test/*.test.mjs` does not recurse and the file does not end in `.test.mjs`; confirmed in the full-suite log), `test/fixtures/e483/done-ticket.md` (status `done`, S1 `Verification: test test/fixtures/e483/quoted-names.mjs — calls tw_switch_role("ticket-reviewer")`; the test asserts it is valid per `parseTicketFile` before use).

S1/S2 share one real `node --test --test-reporter=./scripts/scenario-results-node.mjs` run (in `before`); S3 makes its own run into a temp workspace and drives `scripts/check-scenario-tests.mjs --results results.xml --tickets tickets` with the default adapter.

## Open Interface Details

- S3 "reports the named test found and passed": asserted as the existing ok summary line `check-scenario-tests: ok — 1 named test(s) in 1 done ticket(s) passed` plus exit 0 (the checker prints no per-test line on success; same convention as e427 AC1).
- S1 additionally asserts no title read back contains `&quot;` (the bug's signature), on top of the three required titles.

## Red Reasons

- S1: `readResults` returns `calls tw_switch_role(&quot;ticket-reviewer&quot;)`, `suite &quot;q&quot;`, `suite &quot;q&quot; > inner &quot;y&quot;` — the R1 `&quot;` → `"` step is not built (T-E483-02).
- S3: checker exits 1 (test not found) for the same reason.
- S2: GREEN already (expected by the ticket: guards against decoding twice).

## Runs

- Node v22.23.0 (local). `node --test test/e483-quoted-test-names.test.mjs test/e427-scenario-results-node.test.mjs test/e427-check-scenario-tests.test.mjs`: 15 pass, 2 fail (S1, S3). Node 20 not run locally; CI matrix covers it.
- `npm test`: 5180 tests, 5175 pass, 2 fail (exactly S1, S3), 3 skipped. Headless, no interaction.

## Not done here

- Ticket `Verification:` lines in `docs/tickets/E483.md` were not rewritten to `test …` form: `docs/tickets/**` is outside the ticket's allowed paths. The exact names to use are in the map above.
