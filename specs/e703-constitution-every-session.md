# e703-constitution-every-session

## Problem Statement

The server remembers per process which workspace it has sent the constitution to, and leaves it out of the next prompt. `/clear` starts a new conversation in the same server process, so that conversation gets one line in place of the constitution; a `teamwork` prompt after `teamwork-lite`, or a prompt within 120 seconds of the optional SessionStart hook, loses it in the same way. `tw_switch_role`, which role subagents and clients without MCP prompts use, never returned it. After this change every prompt and every `tw_switch_role` call delivers the constitution.

## User Stories

- As a person who clears a conversation and invokes an agc prompt again, I want the constitution in the new conversation, so that the agent does not work without its rules.
- As a coordinator that dispatches a role subagent, I want `tw_switch_role` to return the constitution with the SOP, so that the subagent works under the same rules as a session that invoked the role's prompt.

## Acceptance Criteria

Ticket: docs/tickets/E703.md

- S1, S2, S3, S4, S5, S6
- Added during build: none

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S2, S3, S4, S5, all in `test/e703-constitution-every-session.test.mjs` |
| command | S6 |

## Design

The ticket's Context is the contract. This section settles what it leaves to the build; names of functions and types are the builder's.

### No omission (S1, S2, S3)

- `index.ts`: the set `constitutionDeliveredFor`, `HOOK_MARKER_WINDOW_MS`, `hookMarkerFresh` and the `omit` argument go. The `GetPrompt` handler keeps no state between calls. `fs` and `path` stay imported; `resolveWorkspacePath` uses them.
- `bin/agent-governance-context.mjs`: the last block, which writes the marker, goes. What the hook prints does not change.
- `prompts/build.ts`: the parameter `omitConstitution` and `CONSTITUTION_OMITTED_BLOCK` go. No other text of a composed prompt changes; the compose goldens stay byte-identical.
- `.gitignore`: the marker's comment line, its path line and one of the two blank lines around them go.

### `tw_switch_role` (S4)

- One exported function in `prompts/build.ts` composes the constitution for a skill file and a workspace: chain sections unless the skill file is the lite one, design sections by the active feature, workspace overrides, then the text transforms and the install root. `buildPromptForRole` and `switchRole` both call it. `tools/role.ts` does not repeat any of these steps.
- The state is read as the prompt reads it (`getActiveStorage().parse`), so SQLite mode works too. When the read throws, the design sections are left out, and `switchRole` still returns its result.
- Order of the fields in the result: `role`, `instruction`, `constitution`, `sop`, then the optional ones as today. `constitution` holds the constitution alone, without the `---` separator of the prompt.
- The result for a skill file that is missing (`error`) does not change.

### The declared size (S5)

- `ToolRegistryEntry` and `defineTool` get an optional `_meta`. Only `tw_switch_role` sets it: `{ "anthropic/maxResultSizeChars": 200000 }`, a number.
- The `ListTools` handler passes `_meta` on when the entry has one. The entries of the other tools get no `_meta` key.

### Order of the build

Every task compiles on its own: T-E703-03 stops passing the argument, then T-E703-04 drops the parameter; T-E703-05 adds the field to the registry and passes it on in one task, registry first. Each of these tasks ends with `npm run build` and commits `dist/` with its sources.

### Tests

New file `test/e703-constitution-every-session.test.mjs`, S1 to S5, no comments:

- S1 to S3 and the tool list of S5 go through a spawned `dist/index.js`, one process per scenario, with the requests sent one after the other in that process. The state between two calls is what S1 and S2 are about, so a direct call of `buildPromptForRole` does not prove them.
- S4 compares `constitution` with the start of the text that the role's prompt carries (`coordinator` ↔ the `teamwork` prompt), up to the separator, for all eight roles in each of the workspaces the scenario names. With the state file that cannot be parsed, it also checks that a section of a design fragment is absent. The workspace that is armed for design checks that the same section is present, so that the check is not empty.
- S5 takes the longest result over all roles, with and without `host: "claude-code"`, armed for design and not, and with this repository's role guides.

The six tests that failed in the ticket's trial:

| test | what goes or is turned round | what stays |
|---|---|---|
| `test/context-budget.test.mjs`, `AC-9: omitConstitution=true bundle…` | removed whole: it measures only what the omission saves | every other test and every cap of the file |
| `test/prompt-state-footer.test.mjs`, `DR-6: omitConstitution=true changes ONLY…` | removed whole: it compares the two values of a parameter that no longer exists | the other DR-6 test (`buildPromptForRole is pure…`): repeated calls give the same bytes |
| `test/prompt-state-footer.test.mjs`, `AC-4/AC-7/AC-8/DR-5/e2e…` | turned round: the second fetch, `teamwork-lite` in the same process, holds `# Constitution` and not the omission line. The checks for the omission line and its recovery clause go. The title drops the L1 dedup and the recovery clause | the first and the third fetch: the path from the environment, the argument before the environment, both named sources, `# Constitution`; the second fetch still names the workspace |
| `test/prompt-state-footer.test.mjs`, `C11/AC-7 L2: a fresh hook marker…` | removed: S3 of the new file holds the opposite statement | — |
| `test/e137-render-sanitise.test.mjs`, `hook: flat-only workspace renders state…` | turned round: the marker constant and the ignore set go; after the run `.current/` has no new entry at all | the flat state is rendered; every file that was there is byte-identical; the title |
| `test/e516-spec-workshop-git-grant.test.mjs` | no edit: it runs the context-budget suite and turns green with it | the whole file |

Beside the six, in the owned files:

- `C11/AC-7 L2 fail-safe: stale (>120s), malformed, and absent markers…` stays green but checks the 120-second window that is gone. It is removed; S3 covers a marker that is present, and S1 a workspace without one.
- The constant `S03_RECOVERY` goes with its last user. `S03_HEADLINE` stays only while a test checks that the line is absent.
- The sixth argument in the calls of `buildPromptForRole` in the two files, and the words `omit=false` in the DR-6 test that stays, go.
- No title above is named in a done ticket's `Verification:` line.

`qa_reports/expected-red_e703-constitution-every-session.txt` lists every test that is red before the build: those of the new file, and the two that are turned round.

### The documents (S6)

The exact texts are under *Copy / Strings*. `CLAUDE.md` keeps its line count: lines 8 to 12 and the row of `tools/role.ts` are changed in place, because `docs/agent-map.md` cites lines 214 and 221-233.

`docs/agent-map.md` cites the changed files in eight places. The builder re-points each one after the last code task, by content:

| map line | citation today | the code it must point at |
|---|---|---|
| 141 | `prompts/build.ts:132` | `export function renderArchitectureMapBlock(` |
| 145 | `tools/registry.ts:991` | `export const PROMPT_REGISTRY` |
| 145 | `tools/role.ts:18-27` | the whole of `ROLE_SKILL_MAP` |
| 166 | `tools/registry.ts:318` | the `.superRefine(` of the arguments of `tw_update_state` that allows `PASS` only to code-reviewer |
| 216 | `tools/registry.ts:318` | the same |
| 220 | `index.ts:99-104` | the `GetPromptRequestSchema` handler, from `server.setRequestHandler(` to the lookup of the prompt's entry |
| 220 | `prompts/build.ts:363` | `export function buildPromptForRole(` |
| 220 | none yet | new: `export function switchRole(` in `tools/role.ts` |

The command of S6 does not look at the two citations of line 318, and `check:agent-map` only checks that a cited line exists. The builder and code-reviewer compare all eight with the code. The generated blocks do not change; the rulings index already has the line for Q1 and Q2.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| role.instruction | `Context-loading only: the server is returning the constitution and the "${role}" SOP for you to follow. No server-side role enforcement exists — other tw_* tools remain callable regardless. The constitution binds in every role. Beside it, follow the SOP below, and no other role's SOP, until the task is complete or you switch roles again.` (the sentence on the recommended model follows as today) | authored-here — docs/tickets/E703.md, Context 2 and S4: it says that the constitution binds and drops "exclusively" |
| tool.description | `Return the constitution and the named role's SOP text for the agent to read. CONTEXT LOADING ONLY — the server does NOT enforce a role swap or block other tools; the agent must voluntarily follow both. Coordinator calls this to route complex tasks.` | authored-here — docs/tickets/E703.md, Context 2: the description names both parts |
| doc.architecture | in item 2 of *Axis 2*, `same context, **no model switch**; one model runs the chain up to the review.` becomes `same context, **no model switch**; the tool returns the constitution and the role's SOP, and one model runs the chain up to the review.` | authored-here — docs/tickets/E703.md, S6 |
| doc.config | in *constitution fragments*: ``- **Who reads them.** Every role prompt, `tw_switch_role` and the optional SessionStart hook.`` | authored-here — docs/tickets/E703.md, S6 |
| doc.claude.intro | line 12, in place of `or through the opt-in SessionStart hook.`: ``by calling `tw_switch_role`, or through the opt-in SessionStart hook.`` | authored-here — docs/tickets/E703.md, S6 |
| doc.claude.row | `tools/role.ts             tw_switch_role — returns the constitution and the role's SOP` | authored-here — docs/tickets/E703.md, S6 |
| doc.map | the block below | authored-here — docs/tickets/E703.md, S6 |

`doc.map`, the start of the map's line 220; `<…>` are the line numbers after the build, and the rest of the line, from `; the SessionStart hook is opt-in`, stays:

```
- Governance context loads when an agc prompt is invoked (`teamwork`, `teamwork-lite` or a role prompt, `index.ts:<…>`, `prompts/build.ts:<…>`) or `tw_switch_role` is called, which returns the constitution with the role's SOP (`tools/role.ts:<…>`)
```

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- How much text the constitution holds, and what the SessionStart hook injects.
- The subagent templates, which say to follow the returned SOP "exclusively", and the `lite` subagent, which does not call `tw_switch_role`.
- Deleting a marker file that a checkout still has: it shows as untracked, and its owner deletes it.
- Every file outside the cut, `test/skill-manifest.test.mjs` included: four of its calls still pass the sixth argument, which JavaScript ignores, and they stay green.

## Dependencies / Prerequisites

- E702 is merged and on the base. No open question: rulings Q1 and Q2 of `docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md` and the ticket decide the behaviour.
- Chain: qa-engineer → sr-engineer → code-reviewer, dispatch mode `feature`. No architect hop: four source modules change, but the ticket fixes every interface between them (the field, its place, the `_meta` key and its value, what goes, the order of the build), and the change was tried whole; there is no new module, data model or `schema_version`, and the only change to a tool's contract adds a field. *Design* settles the rest.
- One external reference, in the discussion record: Claude Code's documentation on MCP, read on 2026-12-24 for the declared size of a tool result. Visual Structural Assertions are left out: the ticket has no design.
- `check:agent-map` and `check:no-comments` exit 0 at the end. No tracked file holds an absolute path of a machine.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E703-01 | qa: the new test file for S1 to S5 | — | 1 | `test/e703-constitution-every-session.test.mjs` |
| T-E703-02 | qa: remove or turn round the checks of the omission in the three files that hold them; the list of expected red tests (S1, S2, S3) | T-E703-01 | 3 | `test/context-budget.test.mjs`, `test/prompt-state-footer.test.mjs`, `test/e137-render-sanitise.test.mjs` |
| T-E703-03 | sr: the prompt handler keeps no memory and reads no marker, the hook writes none, and the ignore entry goes (S1, S2, S3) | T-E703-02 | 3 + dist | `index.ts`, `bin/agent-governance-context.mjs`, `.gitignore`, `dist/**` |
| T-E703-04 | sr: drop the parameter and the omission text; one function composes the constitution for the prompt and for `tw_switch_role`, which returns it with the new instruction (S1, S4) | T-E703-03 | 2 + dist | `prompts/build.ts`, `tools/role.ts`, `dist/**` |
| T-E703-05 | sr: the tool's description and its `_meta` in the registry, then in the list of tools (S5) | T-E703-04 | 2 + dist | `tools/registry.ts`, `index.ts`, `dist/**` |
| T-E703-06 | sr: the four documents, and every citation of the map that T-E703-03 to T-E703-05 moved (S6) | T-E703-05 | 4 | `docs/architecture.md`, `docs/config.md`, `docs/agent-map.md`, `CLAUDE.md` |
