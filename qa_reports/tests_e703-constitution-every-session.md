# Tests — e703-constitution-every-session

Placement: the brief's line, a new file `test/e703-constitution-every-session.test.mjs` and edits in three existing files.

## Scenario → Test Map

| scenario | test file | test |
|---|---|---|
| S1 | `test/e703-constitution-every-session.test.mjs` | S1: a second prompt in the same server process has the whole constitution, because the conversation that asks may be a new one |
| S2 | `test/e703-constitution-every-session.test.mjs` | S2: the full mode after the lite mode has the chain sections, which the lite mode never sent |
| S3 | `test/e703-constitution-every-session.test.mjs` | S3: a fresh hook marker of an earlier version takes nothing out of a prompt, and the SessionStart hook creates no file |
| S4 | `test/e703-constitution-every-session.test.mjs` | S4: tw_switch_role returns, for every role, the constitution that the role's prompt carries, beside the SOP |
| S5 | `test/e703-constitution-every-session.test.mjs` | S5: the entry of tw_switch_role declares a size that its longest result stays below, so that a client delivers it as text |
| S6 | none | command scenario: code-reviewer runs the command of the ticket |

## Existing tests changed

| file | test | change |
|---|---|---|
| `test/context-budget.test.mjs` | AC-9: omitConstitution=true bundle… | removed: it measures only what the omission saves |
| `test/prompt-state-footer.test.mjs` | DR-6: omitConstitution=true changes ONLY… | removed: the parameter goes |
| `test/prompt-state-footer.test.mjs` | C11/AC-7 L2: a fresh hook marker… | removed: S3 holds the opposite |
| `test/prompt-state-footer.test.mjs` | C11/AC-7 L2 fail-safe: stale… | removed: the 120-second window goes |
| `test/prompt-state-footer.test.mjs` | AC-4/AC-7/AC-8/DR-5/e2e… | turned round and renamed: the second fetch holds the constitution |
| `test/prompt-state-footer.test.mjs` | DR-6: buildPromptForRole is pure… | renamed: "omit=false" dropped; same check |
| `test/prompt-state-footer.test.mjs` | the other direct calls of buildPromptForRole | the sixth argument dropped |
| `test/e137-render-sanitise.test.mjs` | hook: flat-only workspace… | turned round: no new entry in `.current/`; `snapshotTree` loses its ignore set |

## Open Interface Details

- S1 to S3 compare every non-empty line of the prompt's constitution with the shipped `content/const-*.md` files that the mode needs, chosen by file name. "Whole" then means every line, and the check follows later changes of the text.
- S4 also goes through a spawned server, by `tools/call` and `prompts/get`: both sides are the public interface, and no function name of the build is fixed.
- S4 has a fifth workspace, one with no state file. The prompt decides that case already.
- S4 pins the instruction by the text under Copy / Strings of the spec, and the field order it names.
- S5 also checks that the tool's description names the constitution and the SOP. The ticket's Context asks for it and no scenario does.
- S5 copies the role guides and the map that `.current/.config.json` names into a temporary workspace, so that the server reads them. The test reads none of their text.

## Red Reasons

- S1 (`test/e703-constitution-every-session.test.mjs`): the server remembers the workspace, so the second prompt holds the omission line in place of the constitution.
- S2 (`test/e703-constitution-every-session.test.mjs`): the server remembers the workspace after teamwork-lite, so teamwork holds the omission line and no section 3.1.
- S3 (`test/e703-constitution-every-session.test.mjs`): a fresh marker makes the server leave the constitution out of the first prompt; past that, the hook still writes the marker file.
- S4 (`test/e703-constitution-every-session.test.mjs`): the result of tw_switch_role has no field constitution.
- S5 (`test/e703-constitution-every-session.test.mjs`): the entry of tw_switch_role in the list of tools has no _meta.
- AC-4/AC-7/AC-8/DR-5/e2e (`test/prompt-state-footer.test.mjs`): turned round: the second fetch in the same process still holds the omission line and no constitution.
- hook (`test/e137-render-sanitise.test.mjs`): turned round: the hook still writes .current/.agc-hook-marker.json.

## Not turned into a test

- S6 is a command.
- "The entries of the other tools get no `_meta` key" (spec, Design) has no test: no scenario states it, and a later ticket that declares a size for another tool would break it.
- SQLite mode of `tw_switch_role` (spec, Design) has no test: no scenario names it.
- No boundary or permission cases: the ticket adds no input.

## Check that the tests can pass

The new file and the two turned-round tests were run on a scratch copy of the build with the change patched in: all green. The copy was deleted.
