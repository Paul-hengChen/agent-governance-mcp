# Tests — e559-premise-check (T-E559-01)

Placement: dispatch brief's `Test-file placement` line (new `test/e559-premise-check.test.mjs` pre-authorized;
modify `test/e481-ticket-reviewer.test.mjs`; rename the e481 S4 title and its `docs/tickets/E481.md` verification
line in the same commit).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e559-premise-check.test.mjs | S1: the served Checks list has seven items, the opening says seven, and item 7 confirms each claim about an artifact, its readers or a process against a real instance or the enforcing code, not only the cited rule text |
| S2 | test/e559-premise-check.test.mjs | S2: the served item 7 makes a depended-on claim a blocking challenge when an instance contradicts it or nothing can confirm it |
| S3 | test/e559-premise-check.test.mjs | S3: item 7 in content/skill-ticket-reviewer.md has no / inside a code span, no ticket id and no repository-only token |
| S4 | test/e559-premise-check.test.mjs | S4: content/skill-ticket-reviewer.md is its cut-base text byte for byte apart from the opening count and the new item 7 |
| (re-pin) | test/e481-ticket-reviewer.test.mjs | S4: the served ticket-reviewer SOP reads only sources, asks why each ticket is cut so, checks seven things, writes nothing, never approves, and asks for a fresh session |

E481 re-pin: `SOP_COPY` (opening says seven; tr.check7 inserted after check 6), `S4.why`, `S4.checks` (seven
items), the S4 title, its WHY comment, the header comment and the deepEqual message ("exactly the seven checks").
`docs/tickets/E481.md` S4 verification line updated to the renamed title verbatim. `test/e497-raw-text-tests.test.mjs`
untouched (check 3 unchanged).

## Open Interface Details

- S1/S2 read the served text through both delivery paths an agent uses: `tw_switch_role("ticket-reviewer")` via
  its `TOOL_REGISTRY` entry, and `buildPromptForRole("skill-ticket-reviewer.md", ...)`; same convention as e481.
- S3 scans item 7 of the raw SOP file and requires it to exist first, so it is red now rather than green-vacuous.
- S4 uses a frozen in-test copy of the cut-base SOP (`BASE_SOP`, taken at `a418a0d7`/`3aea194b`), not a git SHA
  lookup (resident-test hygiene, SOP step 4f). It asserts the file equals base + the two edits, and that reverting
  the two edits yields the base byte for byte, with item 7 directly after check 6 and before the blank line.

## Security smoke cases

N/A: the feature is served static text; no input-taking interface.

## Red Reasons

- e559 S1: served opening says "six things"; six numbered checks; no tr.check7.
- e559 S2: no item 7 in the served Checks list.
- e559 S3: no item 7 in the SOP file (the test asserts presence before scanning).
- e559 S4: the file equals the frozen base, not base + tr.opening + tr.check7.
- e481 S4: re-pinned SOP_COPY / S4.why / S4.checks expect the seven-check text.

Trial: applying the spec's exact edit to `content/skill-ticket-reviewer.md` in place turned all 14 tests of the
e559, e481 and e497 suites green; the content file was then restored (git status clean for `content/`).

## CI Runnability

Headless; no human interaction (node --test, in-process tool call and prompt build).
