# Tests — e631-coordinator-token-reads (T-E631-01)

Spec: `specs/e631-coordinator-token-reads.md`. Ticket: `docs/tickets/E631.md`. Placement: the dispatch brief's `Test-file placement` line — two existing test files and one compose golden, no new test file.

## Scenario → Test Map

S1–S7 are all `command` scenarios, so none gets a new test and no `Verification:` line changes. code-reviewer runs each command as the ticket writes it.

| scenario | verification | existing tests that also guard it |
|---|---|---|
| S1 | command in the ticket | `test/skill-manifest.test.mjs` `t-golden-byte-identity (AC1/AC5)`: the golden holds block B |
| S2 | command in the ticket | the same test: the golden holds block A |
| S3 | command in the ticket | none (a test may not read a tracked guide) |
| S4 | command in the ticket | none |
| S5 | command in the ticket | none |
| S6 | command in the ticket | none |
| S7 | command in the ticket | the full suite |

## Edits to existing tests

- `test/fixtures/compose-golden/skill-coordinator-monolith.txt`: blocks A and B replace the two old paragraphs, nothing else; 43527 to 43646 bytes.
- `test/context-budget.test.mjs`: block K, the title and the assertion of the teamwork bundle test; cap 20017 to 20047.
- `test/usage-accounting.test.mjs`: the two stale brake comments are deleted (spec D4). No test logic changes.

## Cap measurement

Measured with `agc trial` on a scratch copy of the base, with the formula of the teamwork bundle test: 80066 characters, 20017 ~tok before; 80185 characters, 20047 ~tok with blocks A and B in coord-06. It equals pm's number. On the same copy the composed coordinator SOP is byte-identical to the edited golden.

## Open Interface Details

None. Every text and number comes from the spec.

## Red Reasons

- `t-golden-byte-identity (AC1/AC5)`: the golden holds blocks A and B, coord-06 the old lines 3 and 7.
- E573 `S1`: a capture of the old coord-06 differs from the edited golden.
- `E517 S3`: the cap is 20047, the bundle with the old coord-06 measures 20017.
- E516 `S5`: the same comparison, 20047 against 20017.

## Run

`node scripts/test-lock.mjs -- npm test` on commit f27befe6, no untracked files: 5142 tests, 5138 pass, 4 fail, 0 skipped, exit code 1. The build in `pretest` passes. The four reds are exactly the entries of `qa_reports/expected-red_e631-coordinator-token-reads.txt`.

Check that the reds can turn green: `agc trial` on the same commit with blocks A and B written into coord-06, running the four red files plus `test/context-budget.test.mjs` and `test/usage-accounting.test.mjs`: 133 tests, 133 pass. The suite runs headless, with no human interaction.
