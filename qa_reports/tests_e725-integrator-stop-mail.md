# Tests — e725-integrator-stop-mail

Placement: the brief's line. One new test file, 85 lines.

## Scenario → Test Map

| scenario | test | before the build |
|---|---|---|
| S1 | `test/e725-integrator-stop-mail.test.mjs` — S1: the integrator's Output tells it to mail the conductor every stop where it waits for the human, and its rule for a question is unchanged | red |
| S2 | none: a command, code-reviewer runs it | the command exits 1 |
| S3 | none: a command, code-reviewer runs it after the commit | the command exits 0 and must stay so |

The `Verification:` line of S1 in the ticket already names this test, so the ticket file is unchanged.

## What the S1 test compares

It reads the rule text twice, as the file in `content/` and as the `integrator` prompt serves it, and checks in each:

- the question bullet is the same as before, whole line;
- one bullet in the whole rule text starts with `- **A stop that waits for the human under a conductor**`;
- the line right after the question bullet is that bullet, equal to the text the spec quotes (`sop.output.stop`);
- the rule text names no `scripts/conductor.mjs` and no ticket id.

## Open Interface Details

None. The ticket gives the bullet's text and its place.

## Red Reasons

- S1: `content/skill-integrator.md` has no bullet yet for a stop with no question (0 found, 1 expected). The question bullet is already checked before that point and holds.

## Runs

- Full suite (`npm test`): 5436 tests, 5435 passed, 1 failed, 0 skipped. The failure is the one entry of the expected-red list.
- `npm audit --audit-level=high`: exit 0.
- The test on scratch copies of the text: green with the ticket's bullet after line 278; red for each of nine wrong variants (one bullet later, twice, a second copy in another part, subject `question timed`, without "once for each stop", question bullet changed, added to the end of the question line, `scripts/conductor.mjs` named, a ticket id named).
