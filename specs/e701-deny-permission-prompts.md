# e701-deny-permission-prompts

## Problem Statement

The launcher and the conductor open every window in bypass permission mode, but Claude Code still shows a Yes / No box for a few commands. In a background subagent that box has no time limit, so a lane waits until the human comes back. `launchCommand` shall start Claude Code with the one setting that refuses such a command at once and tells the agent why.

## User Stories

- As the person who starts a fan-out, I want a window to refuse a command that needs my Yes / No, so that no lane stands still while I am away.
- As the person who opens the first conductor by hand, I want to know how to start it with the same setting, so that it behaves like the windows it opens.

## Acceptance Criteria

Ticket: docs/tickets/E701.md

- S1, S2, S3
- Added during build: S4

### Verification method

| method | scenarios |
|---|---|
| automated test | S1, S2 (both in `test/e701-launch-setting.test.mjs`) |
| command | S3, S4 |

## Design

### The command

`launchCommand(worktree, lane)` in `tools/lane-launch.ts` keeps its signature and returns, on one line:

```
cd <quoted worktree> && claude --permission-mode bypassPermissions --settings '{"permissions":{"denyInsteadOfPrompting":true}}' -n <lane>
```

- The JSON is built from an object with `JSON.stringify` and quoted with the existing `shellQuote`. It holds that one key and nothing else.
- `-n <lane>` stays last: the fake driver in `test/fixtures/e443b/harness.mjs` reads the lane from the end of the command.
- It takes no config and reads none, so the command is the same with and without `unattendedAfterMinutes`.
- The three callers (the lane in `tools/lane-launch.ts`, the integrator and the fresh conductor in `tools/conductor.ts`) already use `launchCommand`. `tools/conductor.ts` does not change.
- `docs/agent-map.md` cites lines of `tools/lane-launch.ts` below this function. Keep the file's line count, so that no citation moves; if it does change, re-point the citations in the same commit.

### Tests

- S1 uses the existing harnesses: `test/fixtures/e443b/harness.mjs` for the lane, `test/fixtures/e466/harness.mjs` for the integrator and the fresh conductor. It reads the command each window was opened with, parses the argument after `--settings`, and compares the whole object, so that a second key fails the test. It runs each of the three once without `unattendedAfterMinutes` and once with it.
- S2 runs the command in a real shell with a stand-in `claude` on `PATH`, as S2 of `test/e468-close-window.test.mjs` does. The worktree path holds spaces, a single and a double quote, and a `$(…)` whose effect the test would see.
- S4 changes only the expected command: the helper `launchCmd` in `test/e443b-window.test.mjs`, the two assertions in S2 of `test/e468-close-window.test.mjs` (the string and the argument list), and `conductorCommand` in `test/fixtures/e466/harness.mjs`. No title changes: the done tickets E468 and E515 name some of them. `cmdFor` in `test/e468-close-window.test.mjs` and the command in `test/e477-slash-fallback.test.mjs` only feed a driver and stay as they are.
- `qa_reports/expected-red_e701-deny-permission-prompts.txt` lists every test that is red before the build: S1 and S2 of the new file, and the tests of the three files above and of `test/e515-handover.test.mjs` that the new expected command turns red.

A trial of this command in a throwaway copy, over the test files that read the launcher or the conductor: without the test changes, only tests of `test/e443b-window.test.mjs`, S2 of `test/e468-close-window.test.mjs` and S1 of `test/e515-handover.test.mjs` turned red; with them, all were green. AC16 of `test/e178a-integrator-role.test.mjs` is red in such a copy in both cases, because the copy is not a git checkout.

### The documents

`docs/config.md`, the `laneLaunchLimit` section, after its last bullet: the text `doc.config` below, the three bullets and the code block, in that order. `docs/agent-map.md`, `## Rulings index`, a new last line: the text `doc.map`.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| command.settings | `{"permissions":{"denyInsteadOfPrompting":true}}` | docs/tickets/E701.md, Context |
| doc.config | the block below | authored-here — carries the statements of docs/tickets/E701.md, Context and S3 |
| doc.map | the line below | authored-here — ruling Q25 in the index's own form |

`doc.config`:

````markdown
- **The windows refuse instead of asking.** The launcher opens each window in bypass permission mode with Claude Code's setting `permissions.denyInsteadOfPrompting`, and the conductor opens an integrator or a fresh conductor the same way. A command for which Claude Code would still show a Yes / No box is refused at once, and the agent is told why. The menu question tool is not offered, so a menu question becomes a question in text. The plan-mode tools are not offered either, and a question that an MCP server asks is cancelled. This needs Claude Code 2.1.319 or later. It is always on, with or without `unattendedAfterMinutes`, and no key switches it off.
- **What can still wait.** Two prompts at the start of a session remain: trust in a new folder, and approval of the project's MCP servers. A window waits there until you answer.
- **A window that you open yourself**, the first conductor included, does not get the setting. To start it the same way, run this in the primary checkout, then invoke the `conductor` prompt:

  ```bash
  claude --permission-mode bypassPermissions --settings '{"permissions":{"denyInsteadOfPrompting":true}}'
  ```
````

`doc.map`:

```
Every window that the launcher or the conductor opens refuses a command that needs a Yes / No answer instead of waiting for it, with or without `unattendedAfterMinutes` (E701) — docs/discussions/2026-12-23-deny-permission-prompts.md Q25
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

- A config key that switches the setting off.
- Any change to the user's own settings file.
- `tools/conductor.ts`, `test/e477-slash-fallback.test.mjs`, and every other file outside the cut.
- The windows that this fan-out itself opened: they started with the command from before the merge.

## Dependencies / Prerequisites

- E698 and E700 are done and on the base.
- No open question: ruling Q25 and the ticket decide the behaviour.
- `tools/lane-launch.ts` and `dist/tools/lane-launch.*` are committed together after `npm run build`.
- Visual Structural Assertions omitted: no design file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E701-01 | qa: tests for the command that every opened window gets, and for its arguments in a real shell (S1, S2) | — | 1 | `test/e701-launch-setting.test.mjs` |
| T-E701-02 | qa: the new expected command in the three files that hold it in full (S4) | — | 3 | `test/e443b-window.test.mjs`, `test/e468-close-window.test.mjs`, `test/fixtures/e466/harness.mjs` |
| T-E701-03 | sr: `launchCommand` adds the setting, and the build output (S1, S2, S4) | T-E701-01, T-E701-02 | 3 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E701-04 | sr: the text on the windows and the index line for Q25 (S3) | T-E701-03 | 2 | `docs/config.md`, `docs/agent-map.md` |
