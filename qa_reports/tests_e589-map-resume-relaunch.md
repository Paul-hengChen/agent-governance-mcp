# QA test report — e589-map-resume-relaunch (T-E589-01)

Ticket: `docs/tickets/E589.md` (S1, S2). Spec: `specs/e589-map-resume-relaunch.md`.

## Test-file placement

Branch acted on: dispatch brief `Test-file placement` line — no new test file. Both ticket scenarios are
`command` verifications (Constitution §2 *Conditional test writing*; `test/**` is forbidden for this lane, and
the ticket's allowed paths are `docs/agent-map.md` only). No existing test was modified.

## Scenario → Test Map

No new test. Each scenario is a command verification the judge (code-reviewer) runs verbatim from the ticket.

| scenario | test | verification command (verbatim from `docs/tickets/E589.md`) |
|---|---|---|
| S1 — The Resume clause names the send-back relaunch | none (command) | `node -e "const l=require('fs').readFileSync('docs/agent-map.md','utf8').split('\n')[215];const r=l.slice(l.indexOf('Resume:'));process.exit(/send-back/.test(r)&&r.includes('content/skill-integrator.md:165')&&!r.includes('either request')?0:1)"` |
| S2 — The map keeps its line count and passes its check | none (command) | `node -e "process.exit(require('fs').readFileSync('docs/agent-map.md','utf8').split('\n').length===264?0:1)" && npm run check:agent-map` |

## Open Interface Details

None. The scenarios fix their own verification commands.

## Red Reasons

No red test (no new test file). Command status at base (`97586fb6`, run 2026-12-14 by qa-engineer):
- S1: exit 1 — expected to fail until sr-engineer edits `docs/agent-map.md:216` (the `Resume:` clause has no
  send-back case, no `content/skill-integrator.md:165` citation, and still says `either request`).
- S2: exit 0 — passes at base (264 split segments = 263 lines; `npm run check:agent-map` exit 0); it must still
  pass after the edit.

## CI Runnability

Both commands run headlessly with no human interaction.
