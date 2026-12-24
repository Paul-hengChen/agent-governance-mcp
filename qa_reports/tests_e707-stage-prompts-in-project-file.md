# Tests — e707-stage-prompts-in-project-file

Placement: the brief's line, a new file `test/e707-stage-prompts-in-project-file.test.mjs`. No existing test changed.

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S1 | `test/e707-stage-prompts-in-project-file.test.mjs` | S1 — A new project gets the lines |
| S2 | `test/e707-stage-prompts-in-project-file.test.mjs` | S2 — An existing project gets them by running agc init again |
| S3 | none | command scenario: code-reviewer runs the command of the ticket |

## Open Interface Details

- None left open: the spec gives the three lines word for word and their place. The tests compare whole lines, once each in the block and under the *Agent Governance* heading. They do not check the order of the lines or that they follow the constitution line directly; the spec asks for both and no scenario does, so code-reviewer checks them in the diff.
- S2 runs `agc init` without an option, as the scenario says. The earlier block is a fixed text in the test with version stamp 0.0.1.

## Red Reasons

- S1: the block that `agc init --adapter=shared` writes has 0 of the expected first line; the template has none of the three.
- S2: `agc init` refreshes the block, and the new block has 0 of the expected first line, for the same reason.

Both stop at the first missing line. `agc init` itself exits 0 in both, and the marker checks before that line pass.

## Not turned into a test

- S3 is a command.
- No boundary or permission cases: the ticket adds no input.

## Check that the tests can pass

`agc trial` on scratch copies of the last commit, with the new test file copied in and the spec's lines added to the template and to this repository's project file:

| edit | S1 | S2 | command of S3 |
|---|---|---|---|
| the three lines where the spec puts them | green | green | exit 0 |
| the three lines under the next heading | red | red | exit 0 |
| the three lines twice | red | red | exit 1 |
| only two of the lines | red | red | exit 1 |

The command of S3 does not see a wrong section in the template; S1 and S2 do.

## Full run

`npm test`: 5328 tests, 5326 passed, 2 failed (S1 and S2), 0 skipped. `npm run check:no-comments` exit 0. `node scripts/check-tickets.mjs docs/tickets/E707.md`: 0 problems. `npm audit --audit-level=high` exit 0.
