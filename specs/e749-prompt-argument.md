# E749: the argument of a prompt, and the kind of a `list` line

## Acceptance Criteria

Ticket: docs/tickets/E749.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S3 | T-E749-01 | T-E749-03 |
| S4, S5 | T-E749-01 | holds already |
| S6 | `command` | T-E749-04 |
| S7 | T-E749-01 | T-E749-04 |
| S8 | T-E749-02, `command` | T-E749-04 |
| S9 | `command` | T-E749-06 |
| S10, S11 | `command` | T-E749-05 |

## Copy / Strings

No string that the server's code writes changes. These are the texts of documents and of one test that change.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| install-first-word | a first word that names a directory is taken for the workspace path | ticket E749, Context part 2 |
| contract-list-kind | `human-only`, or `progress` when the list is empty | ticket E749, Context part 4, change 1 |
| contract-list-paragraph | - **The kind of a `list` line** is `progress` only when the list is empty. A list also holds what neither array names, such as the open items of the manifest and the replies that wait for an integrator. So a line can be `human-only` while `rulings` and `checks` are both empty: read from the two arrays, not from the kind, whether `--ratify`, `--overturn` or `--accept` has something to answer. | ticket E749, Context part 4, change 2 |
| cap-number | 17254 | ticket E749, Context part 2 and S8 |

The paragraph that starts with `Never put the second message` is removed from `content/skill-spec-workshop.md`, with the empty line before it. Nothing replaces it.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | the feature has no visual surface |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- No earlier wave and no other lane. The line numbers of the ticket are those of `84aabc0b`; the lane's base is `88637f96`, and the code and the tests did not change between the two.
- Scope of the lane row, not to do: what the launcher types into a window, which argument looks like a path, a line in the served text that says an argument was not taken, the behaviour of a `list` line, an HTTP-mode switch or scenario.
- For the look at the file system: a look at a name that is too long throws (record `docs/discussions/2026-12-30-e737-real-window-trial.md`, *Survey* 1), so it needs a guard.
- The new paragraph of `docs/bridge-contract.md` is wrapped as the file wraps its lines.
- Expected red once the tests are in and the product is not: the new tests of S1, S2, S3 and S7; the spec-workshop cap test of `test/context-budget.test.mjs`; S5 of `test/e516-spec-workshop-git-grant.test.mjs` and S12 of `test/e719-context-budget.test.mjs` (both files stay unchanged). S4 and S5 are green from the start and are not listed.
- `test/e705-role-check-and-start.test.mjs` only stops asking for the two phrases. The title of the test stays, because `docs/tickets/E705.md` names it.
- `docs/agent-map.md`: the citations change their line numbers only; none is added or removed. `check-no-comments.mjs --cites` prints two `check by hand` lines for the range whose last line went away and still exits 0; code-reviewer looks at them.
- No generator source of the map changes, so `npm run agent-map` must leave no difference. No compose golden holds the SOP of spec-workshop, so none is regenerated.
- Design source: none.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E749-01 | qa-engineer: new test file for S1 to S5 and S7 | none | 1 | `test/e749-prompt-argument.test.mjs` |
| T-E749-02 | qa-engineer: E705 test drops the two phrases, the cap test takes 17254, expected-red list | T-E749-01 | 2 | `test/e705-role-check-and-start.test.mjs`, `test/context-budget.test.mjs` |
| T-E749-03 | sr-engineer: a file, or a relative path that names nothing, is not taken for the workspace path | T-E749-02 | 5 | `index.ts`, `dist/index.*` |
| T-E749-04 | sr-engineer: remove the SOP paragraph, change the install guide's sentence | T-E749-02 | 2 | `content/skill-spec-workshop.md`, `docs/install.md` |
| T-E749-05 | sr-engineer: bridge contract on the kind of a `list` line | T-E749-02 | 1 | `docs/bridge-contract.md` |
| T-E749-06 | sr-engineer: correct the four citations of the architecture map | T-E749-03, T-E749-04 | 1 | `docs/agent-map.md` |
