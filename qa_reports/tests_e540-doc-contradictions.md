# Test report — e540-doc-contradictions (T-E540-01)

Ticket: `docs/tickets/E540.md` (S1, S2). Spec: `specs/e540-doc-contradictions.md`.

## Test-file placement

Branch acted on: the dispatch brief's `Test-file placement` line — **no test file this round**. The integrator closed the question in the lane mailbox: both scenarios carry a `Verification: command node -e "..."` line, and those commands are the checks. Per the SOP (step 4b), a `command` scenario gets no test; it is listed here so the judge runs it. No file under `test/` was added or changed, so the full suite is unaffected by this hop.

## Scenario → Test Map

| scenario | check | base-tree exit |
|---|---|---|
| S1 — The contributor guide names the lane task list | the ticket's S1 `Verification: command` line, run verbatim from the worktree root | 1 |
| S2 — The install guide gives one hook timeout threshold | the ticket's S2 `Verification: command` line, run verbatim from the worktree root | 1 |

The exact command strings are in `qa_reports/expected-red_e540-doc-contradictions.txt`. Each must exit 0 once the docs are fixed.

## Open Interface Details

None. The ticket fixes both checks verbatim; nothing was left to decide.

## Red Reasons

- S1: `CONTRIBUTING.md:3` still says `tasks.md` "sits at the root"; the opening paragraph does not name `.current/<lane>/tasks.md`, `## Closed Lanes`, or "never write".
- S2: the `docs/install.md` line that begins `` `timeout` is **seconds** `` (:407) still says "setting < 30 is the #1 cause", so it contains `30` and lacks "below 60". The other two conditions (`"timeout": 60` at :400 and `is ≥ 60?` at :428) already hold.

## Coverage limits

- The S2 command checks only the one line that begins `` `timeout` is **seconds** ``; the Then clause "each sentence that names a threshold names 60 seconds" over the whole document is for the judge to read (the `"timeout": 10` at :499 belongs to the PostToolUse usage hook and stays).
- The S1 command checks the second blank-line-separated block of `CONTRIBUTING.md` (the opening paragraph after the title); it does not check that the wording says the root `tasks.md` is an index — the judge reads that.

## CI Runnability

Both commands are plain `node -e` with no network or human input.
