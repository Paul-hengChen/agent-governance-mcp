# Test report — e697-spec-workshop-one-ruling

Test-file placement: the dispatch brief pre-authorized `test/e697-spec-workshop-subagent.test.mjs`; the rest are changes to existing files.

## Scenario → Test Map

| scenario | check |
|---|---|
| S1 | `test/e697-spec-workshop-subagent.test.mjs` — `S1: tw_switch_role(spec-workshop) returns …`; also `test/e423-spec-workshop.test.mjs` AC3 |
| S2 | `test/e697-spec-workshop-subagent.test.mjs` — `S2: templates/claude-code-agents/spec-workshop.md pins model opus …`; also `test/e423-spec-workshop.test.mjs` AC4 |
| S3 | command on its verification line; the SOP half also in `S3 (SOP half): …` and `test/e423-spec-workshop.test.mjs` AC7 |
| S4 | command on its verification line; the SOP half also in `S4 (SOP half): …` and `test/e481-ticket-reviewer.test.mjs` S4 |
| S5, S6, S7, S8 | commands on their verification lines, no test |

For S3, S4, S5 and S7 the commands look for phrases only: code-reviewer reads `docs/unattended-mode.md` against each Then.

## Open Interface Details

- None decided here. The place of `spec-workshop` in the role list, the template text and the SOP strings come from the spec.

## Red Reasons

- `e697` S1, `e423` AC3, `e392` AC4, `e481` S2: `tw_switch_role` does not list or accept `spec-workshop`.
- `e697` S2, `e423` AC4, nine tests of `test/subagent-templates.test.mjs`: the template file does not exist.
- `e697` S3 (SOP half), `e423` AC7: the spec-workshop SOP has the old Purpose and the old last line.
- `e697` S4 (SOP half), `e481` S4: the ticket-reviewer SOP has no section *An agent ruling*.
- `e516` S5: the spec-workshop cap is 3432 and the SOP measures 3339 until its two strings change. `test/context-budget.test.mjs` AC21 stays green, because its cap is an upper bound.

## Deleted

- `test/e559-premise-check.test.mjs` S4 with its frozen copy of the SOP. S4 of E559 is now verified by a command on E559's own commit (exit 0 when run).

## Run

- `npm run pretest`: exit 0. Full suite on the committed, clean tree: 5140 tests, 5120 pass, 20 fail; the 20 are the entries of `expected-red_e697-spec-workshop-one-ruling.txt`, no other red.
- `check-scenario-tests.mjs --results`: 3 problems, E481 S2, E481 S4 and E516 S5, all three on the red list.
- Trial in a scratch clone with the spec's role entry, template and SOP strings applied: every changed or new test file passes, together with `e562` and `e622` (139 tests, 0 fail).
- `npm test` runs headlessly.
