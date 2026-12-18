# QA test report — e608-drop-design-link (T-E608-01, T-E608-03, T-E608-04)

Placement branch: dispatch brief `Test-file placement` line (new `test/e608-drop-design-link.test.mjs` pre-authorized; existing tests edited in place). No fixture under `test/fixtures/e608/` was needed.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e608-drop-design-link.test.mjs | S1 — The pm guide has no design-link column |
| S2 | test/e608-drop-design-link.test.mjs | S2 — The cut checker takes only the five-column header |
| S3 | — (command) | judge runs `node scripts/test-lock.mjs -- npm test` |

Existing tests moved with the change (ticket Test impact):

- `test/fixtures/e607/expected-core.md`: the Cut-Approval row loses the `design-link` rule passage (with its trailing space) and the header line becomes `` `id | desc | depends_on | est. files | touches` ``; produced by applying the ticket's two edits to a scratch copy of `content/skill-pm.md` (scratchpad, not the repo root), 89 lines as before. `test/e607-pm-core.test.mjs` needed no edit (it pins the whole file against this fixture and names no design-link text).
- `test/context-budget.test.mjs`: pm cap 5338 → 5141, measured up front on the same scratch copy with the test's own pipeline (`stripRationale(stripOriginTags(expandPartials(body)))`, `ceil(len/4)`); the method reproduces 5338 on the current file. Test title and re-baseline history comment updated.
- `test/cut-approval-gate.test.mjs` C3: re-pinned to `` `id | desc | depends_on | est. files | touches` `` with its closing backtick (the old six-column header contains the new one as a prefix, so a bare substring check could not tell them apart) plus an assertion that `design-link` no longer appears.
- Five-column `## Cut` header, last cell of rows and separator dropped: e283 (:261), e292 (:245), e296 (:112-114), e316 (:56), e381 (:184, :207), e447-cut-reseed (:74), e447-mode-off (:158, :223), e500 (:76), e541 (:158).
- e296 negative cases that were defined by column count relative to the old six-column header were shifted by one so they stay negative: `CUT_ROW_MALFORMED` row is now four cells (a five-cell row is now valid), and "separator with 5 cells" became "separator with 4 cells".

## Open Interface Details

- S1 "as many lines as before the change": pinned as 89, the count of `content/skill-pm.md` measured before the change (same number e413/e426/e499/e562/e607 pin).
- S2 old-header failure: asserted as exit 2 with `CUT_HEADER_DIFFERS` as the only error code (spec-side format error convention of `check --cut`, e296 AC11). Boundary case added: old six-column header over five-cell rows also fails `CUT_HEADER_DIFFERS` first.

## Red Reasons

39 entries in `qa_reports/expected-red_e608-drop-design-link.txt`, two reasons:

- S1, e607 S1, context-budget pm cap, cut-approval-gate C3 (4 tests): `content/skill-pm.md` still holds the `design-link` rule passage and six-column header (T-E608-05 not built).
- S2 and every `check --cut` test in e292, e296, e316, e381, e447-cut-reseed, e447-mode-off, e500, e541 (35 tests): `CUT_HEADER` still requires `design-link`, so the five-column fixture header fails `CUT_HEADER_DIFFERS` (exit 2) before any other check.

`test/e283-validate-handoff.test.mjs` AC-E283-9 stays green before and after: it compares `check --cut` on a closed vs open manifest, so both runs fail the header alike while `CUT_HEADER` is unchanged and both pass after.

Validation: on a scratch copy of this worktree with the ticket's two pm edits applied and `CUT_HEADER` minus `"design-link"` (dist and ts), all 13 touched files run 266/266 green; in the repo, exactly the 39 manifest entries are red.

## Not done (outside placement)

- SOP step 6 ticket verification field (`Verification: automated test` → `Verification: test …`) in `docs/tickets/E608.md` was NOT edited: the ticket file is outside the brief's placement list. Lines to write if pm/integrator wants it: S1 → `Verification: test test/e608-drop-design-link.test.mjs — S1 — The pm guide has no design-link column`; S2 → `Verification: test test/e608-drop-design-link.test.mjs — S2 — The cut checker takes only the five-column header`.

CI runnability: all tests headless, temp dirs under `os.tmpdir()`, cleaned up.
