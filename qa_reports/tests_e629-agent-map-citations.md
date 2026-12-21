# Test report — e629-agent-map-citations (T-E629-01)

## Decision: no new test

Test File Discovery: no existing test covers the agent map's line citations, and the dispatch brief's
`Test-file placement` line rules "no new test file — `test/**` is forbidden to this lane". Every scenario of
`docs/tickets/E629.md` (S1–S4) has a `Verification: command` line, so none is an automated-test scenario.
Branch acted on: the brief's placement line. Record: `qa_reports/no-new-test_e629-agent-map-citations.txt`.

## Scenario → Test Map

| scenario | test | how the judge runs it |
|---|---|---|
| S1 | none (command) | ticket S1 `node -e` blank-line resolver, from the repo root |
| S2 | none (command) | ticket S2 five-anchor grep chain, from the repo root |
| S3 | none (command) | ticket S3 `grep -c` = 0 check |
| S4 | none (command) | `npm run -s check:agent-map` |

## Open Interface Details

None: the ticket fixes every command verbatim.

## Red Reasons

No red tests. Current command outcomes at cut eab700ac (before the build):

- S1 exit 1 — blank cited lines: `tools/transitions.ts:316`, `tools/handoff-parse.ts:611`, `docs/config.md:20`,
  `content/skill-qa-engineer.md:27`, `CLAUDE.md:216`.
- S2 exit 1 — anchors now at `docs/config.md:21`, `tools/handoff-orchestrator.ts:277` (pipeline),
  `tools/handoff-orchestrator.ts:151` (LEASE_TTL_MIN), `content/skill-qa-engineer.md:50` (hand-off step);
  `bin/agent-governance-usage-hook.mjs:166` is already cited correctly.
- S3 exit 1 — the "The release commit deletes the release gate's own spec" Rulings index line is present.
- S4 exit 0 — must stay 0 after the build.

Note for sr-engineer: S1/S2 only spot-check; the ticket's Method still requires re-pointing every drifted
citation (including range ends, per the integrator reminder), which the judge checks beyond these commands.

## CI Runnability

All four commands run headlessly from the repo root with no human interaction.
