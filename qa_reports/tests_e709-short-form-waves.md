# Tests — e709-short-form-waves

Placement: the brief's line, a new file `test/e709-short-form-waves.test.mjs`; the other changes are pins of text that this ticket replaces.

## Scenario → Test Map

All in `test/e709-short-form-waves.test.mjs`; every test is at the top level and has the title that the ticket's `Verification:` line names, so the ticket file did not change.

| scenario | test | before the build |
|---|---|---|
| S1 | S1 — The short form writes a wave table, and one confirmation approves both | red |
| S2 | S2 — One row is enough for the integrator to go on | green |
| S3 | S3 — Approved tickets of several records get one record for their waves | red |
| S4 | S4 — A ticket of the short form starts like any other | red |
| S5 | none: a command, code-reviewer runs it | — |
| S6 | none: a command, code-reviewer runs it | — |

S2 describes what `fanout.mjs waves` does today, because the ticket changes no tool. It is not on the expected-red list. The same test also compares a record without a wave table, which must not pass: that is the gap the ticket closes.

## Pins that moved

| file | tests | change |
|---|---|---|
| `test/e423-spec-workshop.test.mjs` | AC6, AC9 | they look for "a wave table in the record, one row per ticket"; the title of AC9 ends with "short form with a wave table" |
| `test/e480-spec-workshop-sourcing.test.mjs` | S3 and the two that start with "E480" | `COPY.short` and `BASE.shortRest` hold the new text |
| `test/e481-ticket-reviewer.test.mjs` | S6 | `SW.shortForm` holds the new text |
| `test/context-budget.test.mjs` | AC21 (spec-workshop) | 3936 becomes 4118 in the title, the assertion and the message |

## Open Interface Details

- S1, S3 and S4 look for the parts of the wording that carry a rule, in their order. The whole sentence of the short form is compared by the pins in `test/e480-spec-workshop-sourcing.test.mjs` and `test/e481-ticket-reviewer.test.mjs`. No test compares the other three texts whole with the spec; code-reviewer does.
- S1 rejects "no wave table", "without a wave table" and "never a wave table" anywhere in the SOP.
- S2 takes the last line of the output from the ticket's wording of it: the reason line, with 1 ticket and 0 dependencies.

## Red Reasons

- S1: the SOP asks for the confirmation before the ticket file is written, and says that the short form writes no wave table.
- S3: the entry check does not name approved tickets of several records.
- S4: the bullet on the short form says "no check" and gives only `teamwork`; the bullet on `precheck` does not say that it does not read the tickets.
- The six moved pins: the SOP still has the old sentence.
- S5 of `test/e516-spec-workshop-git-grant.test.mjs`, which nobody edits: it demands that the size limit equals the size of the SOP. The limit is 4118, the SOP is still 3936.

## Check that the tests can pass

The spec's four texts for the SOP, put into a scratch copy of the committed tests with `agc trial`: the 96 tests of the six files above, `test/e622-spec-workshop.test.mjs` and `test/e705-role-check-and-start.test.mjs` all passed, the exact size 4118 included. Single faults in that copy, one at a time:

| fault | red |
|---|---|
| the confirmation comes before the files | S1 |
| a declined ticket stays | S1 |
| the old sentence is kept beside the new one | S1 |
| no entry for tickets of several records | S3 |
| the new record does not replace the tables | S3 |
| "no check" at the start | S4 |
| it does not say that `teamwork` does not merge | S4 |
| the `Merge:` line is not named | S4 |
| the dependency outside the table is not named | S4 |

## Full run

`node scripts/test-lock.mjs -- npm test` on the committed tests with a clean tree: 5357 tests, 5347 passed, 10 failed, 0 skipped. The ten are exactly the entries of `qa_reports/expected-red_e709-short-form-waves.txt`. The build succeeded and left `dist/` unchanged. The tests run without a person.
