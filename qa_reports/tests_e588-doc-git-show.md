# Tests — e588-doc-git-show (E588)

## Testing Decision

No new test file. Branch acted on: the dispatch brief's `Test-file placement` line, which follows the
approved cut (`specs/e588-doc-git-show.md`, Dependencies, Testing decision). All four scenarios in
`docs/tickets/E588.md` carry `Verification: command` lines, so none gets a `node --test` test (SOP step 4b), and
`test/**` is outside this lane's allowed paths. No existing test pins the edited doc text (per the cut's grep),
so no existing test needs an update.

code-reviewer runs the S1-S4 commands word for word from the ticket at judge time and records each in the
AC Execution Log. `scripts/check-scenario-tests.mjs` checks only `test` verifications, so it is a no-op here.

The expected-red manifest `qa_reports/expected-red_e588-doc-git-show.txt` has zero entries (comment lines only).

## Scenario → Test Map

| scenario | test | verification |
|---|---|---|
| S1 | none (command scenario) | ticket S1 `node -e` command, run by code-reviewer |
| S2 | none (command scenario) | `npm run check:agent-map`, run by code-reviewer |
| S3 | none (command scenario) | ticket S3 `node -e` / `git grep` command, run by code-reviewer |
| S4 | none (command scenario) | `npm run build`, run by code-reviewer |

## Open Interface Details

None. The ticket's Copy / Strings table in the spec fixes every edit verbatim.

## Red Reasons

No red tests. Pre-build state of the scenario commands, run on the lane branch at cut `90b425c9` before any doc edit:

- S1: exit 1. `docs/agent-map.md` lines 138-140 still carry bare `specs/...` citations, not the `git show <sha>:` form.
- S2: exit 0. The map check passes today; it must still pass after the edit.
- S3: exit 1. The three docs still carry spec paths other than `specs/PRD.md`.
- S4: not run pre-build; the PM probe's full suite (which builds first) exited 0 at the cut.

## CI Runnability

All four commands run headlessly with no human interaction.
