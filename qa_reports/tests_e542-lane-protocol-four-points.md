# Test report — e542-lane-protocol-four-points (T-E542-01)

Author: qa-engineer (opus). Ticket: `docs/tickets/E542.md` S1–S4. Spec: `specs/e542-lane-protocol-four-points.md`.

## Test-file placement decision

Branch acted on: the dispatch brief's `Test-file placement` line — "no test file expected; the ticket's four
`Verification: command` lines are the acceptance checks". No test file written. Reasons: every scenario is
`Verification: command` (SOP step 4b: a command scenario gets no test, the judge runs it); no test reads either
document as text (ticket Context); the lane manifest owns no `test/` path. Ticket verification lines left unchanged
(step 6 only rewrites `Verification: automated test` lines).

## Scenario → Test Map

All four are command checks. code-reviewer runs each verbatim from the worktree root; green = exit 0.

| scenario | check | target line |
|---|---|---|
| S1 | ticket S1 `Verification: command` (copied verbatim below) | `docs/lane-protocol-addendum.md` line with `tasks-index-receipt.json` (`:20`) |
| S2 | ticket S2 `Verification: command` | `docs/lane-protocol-addendum.md` line with `node scripts/mailbox-watch.mjs` (`:31`) |
| S3 | ticket S3 `Verification: command` | `docs/lane-protocol.md` `**什麼是批次 lane**` bullet (`:61`) |
| S4 | ticket S4 `Verification: command` | `docs/lane-protocol.md` line with `feat/<ticket-id>-<slug>` (`:25`) |

Commands (verbatim from the ticket):

```
S1: node -e "const l=require('fs').readFileSync('docs/lane-protocol-addendum.md','utf8').split('\n').find(x=>x.includes('tasks-index-receipt.json'))||'';process.exit(!l.includes('.current/.config.json')||/feature-split|multi-agent-pipeline/.test(l)?1:0)"
S2: node -e "const l=require('fs').readFileSync('docs/lane-protocol-addendum.md','utf8').split('\n').find(x=>x.includes('node scripts/mailbox-watch.mjs'))||'';process.exit(l.includes('node scripts/conductor.mjs')&&l.includes('node scripts/lane-launch.mjs')?0:1)"
S3: node -e "const l=require('fs').readFileSync('docs/lane-protocol.md','utf8').split('\n').find(x=>x.includes('**什麼是批次 lane**'))||'';process.exit(l.includes('照舊由人類開')||!/整合者(的)? ?SOP|skill-integrator/.test(l)?1:0)"
S4: node -e "const l=require('fs').readFileSync('docs/lane-protocol.md','utf8').split('\n').find(x=>x.includes('feat/<ticket-id>-<slug>'))||'';process.exit(l.includes('小寫')?0:1)"
```

## Open Interface Details

None. The scenarios fix the anchor substrings each command uses to find its line. Constraint for sr-engineer: keep
each anchor substring (`tasks-index-receipt.json`, `node scripts/mailbox-watch.mjs`, `**什麼是批次 lane**`,
`feat/<ticket-id>-<slug>`) on the same single line as the edit, or the `find` returns `''` and the check fails (S2,
S3 and S4 fail on an empty line; S1 fails too because `''` lacks `.current/.config.json`).

## Red Reasons

Observed 2026-12-07 on the tree at `40c20ce5`, run from the worktree root:

- S1 exit 1: addendum `:20` names only `.current/tasks-index-receipt.json`; `.current/.config.json` is missing.
- S2 exit 1: addendum `:31` lists `mailbox-watch`, `lane-status`, `merge-invariants`, `test-lock`, `feature-rollup`,
  `batch-summary`, `lane-launch` but not `node scripts/conductor.mjs`.
- S3 exit 1: rulebook `:61` still ends with `啟動器拒絕的波次照舊由人類開` and has no integrator-SOP pointer.
- S4 exit 1: rulebook `:25` reads `feat/<ticket-id>-<slug>` → `<ticket-id>` with no `小寫`.

## Regression run

Not run. This hop adds only `qa_reports/` files: no source, test or doc under test changes, so the suite is as it
was before. CI runnability is unaffected.
