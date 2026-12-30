# Tests: e749-prompt-argument

Placement: the dispatch brief names the new file and the two edited files, so nothing was asked.

## Scenario → Test Map

| scenario | file | test | now |
|---|---|---|---|
| S1 | `test/e749-prompt-argument.test.mjs` | S1: the path of a file is not taken for the workspace path, by any prompt and however the path is written | red |
| S2 | `test/e749-prompt-argument.test.mjs` | S2: a path that names nothing and is not written from the root or the home directory is not taken for the workspace path | red |
| S3 | `test/e749-prompt-argument.test.mjs` | S3: without CLAUDE_PROJECT_DIR the path of a file leaves the folder the server was started in as the workspace | red |
| S4 | `test/e749-prompt-argument.test.mjs` | S4: a directory is taken for the workspace path as before, a managed workspace or not | green, behaviour that stays |
| S5 | `test/e749-prompt-argument.test.mjs` | S5: a path from the root or the home directory that names nothing is taken for the workspace path as before | green, behaviour that stays |
| S7 | `test/e749-prompt-argument.test.mjs` | S7: the served SOP of spec-workshop does not forbid the second message on the line of the prompt | red |
| S12 | `test/e749-prompt-argument.test.mjs` | S12: a path from the root or the home directory that the file system refuses to look at is taken for the workspace path as before | green, behaviour that stays |
| S8 | `test/context-budget.test.mjs` | AC21 (spec-workshop): skill-spec-workshop stripped character count meets ≤ 17254 cap | red |

- S6, S8, S9, S10, S11 are `command` scenarios: the judge runs them. S8's command also needs the two unchanged files of the manifest green.
- S12 was added during the build: the ticket's table and the sentence below it decide the case, and no scenario held it. Its text is the block `Lookup Failed`, today and after the change, so the test asks for the path and not for `resolution suspect`.
- `test/e705-role-check-and-start.test.mjs` no longer asks for the two phrases of the removed paragraph; its title stays and it is green before and after.
- Beside the words of S1 to S3, the tests ask that the project state names `W` and not the argument, as the Context says ("names that source and not the argument").
- The title of the budget test changes with its number. No finished ticket names that title.

## Open Interface Details

None: the prompt's argument and the texts exist already.

## Red Reasons

- S1, S3: the server takes the path of a file and serves `resolution suspect`.
- S2: the server takes a relative path that names nothing.
- S7: the paragraph is still in the SOP.
- The budget test, S5 of E516 and S12 of E719: the text has 17418 characters, the cap is 17254.
