# Test report — e546-md-tables-main (T-E546-01)

Author: qa-engineer (opus). Ticket: `docs/tickets/E546.md` S1, S2. Spec: `specs/e546-md-tables-main.md`.

## Test-file placement decision

Branch acted on: the dispatch brief's `Test-file placement` line — "no test file — both scenarios are
command-verified". No test file written. Reasons: both scenarios are `Verification: command` (SOP step 4b: a
command scenario gets no test, the judge runs it); no test reads either document as text (ticket Context); the
lane owns no `test/` path (ticket allowed paths are the two documents only). Ticket verification lines left
unchanged (step 6 only rewrites `Verification: automated test` lines).

## Scenario → Test Map

Both are command checks. code-reviewer runs each verbatim from the worktree root; green = exit 0.

| scenario | check | target |
|---|---|---|
| S1 | ticket S1 `Verification: command` (copied verbatim below) | `docs/ticket-format.md:342`, `specs/e532-docs-install-arming-http.md:35` |
| S2 | ticket S2 `Verification: command` | `docs/ticket-format.md` CI-command sentence (`:341-342`) |

Commands (verbatim from the ticket):

```
S1: npm run -s check:md-tables
S2: node -e "const t=require('fs').readFileSync('docs/ticket-format.md','utf8');process.exit(t.replace(/\n/g,' ').includes('node scripts/check-scenario-tests.mjs (--results <file> [--adapter <module>] | --run) [--tickets <dir>]')&&!t.split('\n').some(l=>l.startsWith('| --run)'))?0:1)"
```

## Open Interface Details

None. Constraint for sr-engineer: S2 joins lines with a single space, so the moved line break must replace exactly
one space in the command text (no added indentation, no trailing space), or the `includes` clause fails. S1 covers
the e532 edit: escaping each `|` inside the K10 backticks as `\|` must bring the row to 4 cells.

## Red Reasons

Observed 2026-12-07 on the tree at `d7b5217e`, run from the worktree root:

- S1 exit 1: `check:md-tables — 2 malformed table site(s) found`: `docs/ticket-format.md:342-342` (table block has
  no delimiter row) and `specs/e532-docs-install-arming-http.md:35` (row has 6 cells, header declares 4).
- S2 exit 1: line 342 of `docs/ticket-format.md` starts with `| --run)`. The `includes` clause is already true
  on this tree; only the line-start clause fails.

## Regression run

Not run. This hop adds only `qa_reports/` files: no source, test or doc under test changes, so the suite is as it
was before. CI runnability is unaffected.
