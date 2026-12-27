# Clean-up of this repository's own skills

## Acceptance Criteria

Ticket: docs/tickets/E730.md

S1, S2, S3, S4, S5, S6, S7, S8

| scenario | tested by | built by |
|---|---|---|
| S1 | T-E730-01 | T-E730-02 |
| S2 | `command` | T-E730-01 |
| S3 | `command` | T-E730-02 |
| S4, S5, S6, S7, S8 | `command` | T-E730-03 |

## Copy / Strings

No product string changes. The changed text is in skill documents, and the ticket (its table of five sentences and the approved research text it names) holds the exact wording.

| string id | exact text | source |
|---|---|---|

## Visual Tokens

No visual property changes.

| token id | property | value | source |
|---|---|---|---|

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- No earlier wave: one lane, one wave. The ticket's line numbers are of commit `2da6af57`; the nine allowed files did not change up to `3eac1642`.
- Scope from the lane row: the release skill, the architect role guide, every other sentence of the role guides and the finished tickets stay as they are. No difference in `content/`, `dist/`, the compose goldens, the size caps or the agent map.
- Exactly one test is expected to turn red, `AC16: the paths tracked under .claude/ are exactly this repository's skills`, from the test task until the removal of the design-extraction skill is staged. It goes on the expected-red list. Its title stays and no new test is written.
- S2 is built by the test task itself: the two fixtures are test files.
- To delete a file, remove it from the working tree and stage the removal with `git add <its path>`. The ticket wins over the line of the sr-engineer role guide that still names `git rm` when the lane starts. A warning `could not open directory` for a folder that is gone does no harm.
- Copy the approved research text with one `cp`; do not retype it. Report a fault in the text instead of changing it.
- In each of the five sentences, replace only the words of the middle column of the ticket's table.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E730-01 | qa-engineer: drop the deleted skill from the list of test AC16, delete the two unread fixtures, record AC16 as expected red | none | 3 | `test/e178a-integrator-role.test.mjs`, `test/fixtures/e611/design-extract-body.txt`, `test/fixtures/e613/research-body.txt` |
| T-E730-02 | sr-engineer: delete the design-extraction skill and put the approved text in the research skill | T-E730-01 | 2 | `.claude/skills/agc-design-extract/SKILL.md`, `.claude/skills/agc-research/SKILL.md` |
| T-E730-03 | sr-engineer: correct the five sentences of four role guides | T-E730-01 | 4 | `.claude/skills/agc-code-reviewer/SKILL.md`, `.claude/skills/agc-sr-engineer/SKILL.md`, `.claude/skills/agc-pm/SKILL.md`, `.claude/skills/agc-qa-engineer/SKILL.md` |
