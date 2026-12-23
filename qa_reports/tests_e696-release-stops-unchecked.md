# Test report: e696-release-stops-unchecked

## Scenario → Test Map

| scenario | test file | test name | before the build |
|---|---|---|---|
| S1 | `test/e696-release-unchecked.test.mjs` | E696 S1: release start stops with DONE_MARK on an unchecked ticket before it changes anything | red |
| S2 | `test/e696-release-unchecked.test.mjs` | E696 S2: release prepare stops with DONE_MARK on an unchecked ticket and makes no commit | red |
| S3 | `test/e696-release-unchecked.test.mjs` | E696 S3: tickets with any other status, or no ticket directory, stop neither release start nor release prepare | green |
| S4 | `test/e696-check-unchecked.test.mjs` | E696 S4: a named test of an unchecked ticket that is not in the results is reported as not found | red |
| S5 | `test/e696-check-unchecked.test.mjs` | E696 S5: a named test of a ticket stopped for another reason is not checked | green |
| S6 | — | command in the ticket, run by code-reviewer | — |
| S7 | — | command in the ticket, run by code-reviewer | — |
| S8 | `test/e696-release-unchecked.test.mjs` | E696 S8: release start stops with DONE_MARK on an unchecked ticket that only the pulled commits hold | red |
| S9 | `test/e696-check-unchecked.test.mjs` | E696 S9: an unchecked ticket with format problems is reported and fails the check | red |
| S10 | `test/e696-release-unchecked.test.mjs` | E696 S10: release start stops when the ticket reader cannot be loaded, and needs no reader without a ticket directory | red |

S3 and S5 are green because today's programs ignore every ticket that is not `done`; they stay as guards against a stop
that is too wide. S10 was added while writing the tests (ticket, `## Added during build`): the Behaviour Contract decides
the case and no scenario covered it. `specs/e696-release-stops-unchecked.md` lists S1 to S9 only.

Test-file placement: the two files the dispatch brief named. The suite runs headlessly under `npm test`.

Fixtures: each release test builds its own repository in a temporary directory with a local bare `origin`. `gh`, `npm`,
`npx` and `node` children are answered by a stub that refuses any call it does not know, and git may use only the `file`
protocol, so no test can reach a real remote or a real release.

## Open Interface Details

- Stop text — tests require `status is "stopped — awaiting manual verification" — a person has not checked it yet` and each unchecked ticket's id; the words after it are free. Reason: spec, `stop.unchecked`.
- Several unchecked tickets — one stop names all of them. Reason: spec, Behaviour Contract.
- Ticket directory — `ticketDir` of `.current/.config.json` is honoured and the file is not rewritten. Reason: spec, Behaviour Contract.
- `README.md` in the ticket directory is not a ticket. Reason: spec, and the existing checkers leave it out.
- Status match is exact — `stopped — awaiting manual verification of the vendor firmware` is an ordinary stop. Reason: spec, Behaviour Contract.
- Where `start` first stops — before the audit, the CI check and the pull. Reason: ticket, `## Decisions made during the work`.
- `start --dry-run` stops the same way. Reason: spec, both looks read the same tree under a dry run.
- Exit class when the ticket parser cannot be loaded — left open; the test asks only for a non-zero exit and a stop record. Reason: the spec names no class.
- Checker output — the count of `done ticket(s)` includes unchecked tickets, and the format-problem line carries the ticket's own status. Reason: spec, `check.format-problem`, and the ticket's decisions.

## Red Reasons

- S1: `start` reads no ticket status; it creates the release branch and exits 0 instead of 22.
- S2: `prepare` reads no ticket status; it makes the release commit and exits 0 instead of 22.
- S4: the checker reads only `done` tickets; it prints the ok summary and exits 0 instead of 1.
- S8: `start` does not look at the tickets after the pull; it creates the release branch and exits 0 instead of 22.
- S9: the checker reads only `done` tickets; it reports no named test and exits 0 instead of 1.
- S10: `start` never loads the ticket parser; it exits 0 with the parser missing.
