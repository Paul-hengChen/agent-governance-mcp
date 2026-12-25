# e718-launch-options

## Problem Statement
Every window that the lane launcher or the conductor opens runs on whatever model and effort the human last chose in any session, and only prompt text keeps a role from a git operation it may not run. This change lets the workspace config name a model and an effort per kind of window, and gives each window Claude Code deny rules for the git operations its roles may not run.

## User Stories
- As the owner of a fan-out, I want to name the model and the effort of each kind of window in the config, so that a run does not depend on my last `/model`.
- As the owner of a repository, I want the opened windows to refuse forbidden git operations, so that prompt text is not the only guard.

## Acceptance Criteria
Ticket: docs/tickets/E718.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10

S10 is the planner's addition (the re-baselined tests). Every scenario carries its own verification line.

| scenario | tests by | built by |
|---|---|---|
| S1 | T-E718-01 | T-E718-04, T-E718-05, T-E718-06 |
| S2 | T-E718-01 | T-E718-05, T-E718-06 |
| S3 | T-E718-01 | T-E718-04, T-E718-05, T-E718-06 |
| S4 | T-E718-01 | T-E718-05 |
| S5 | T-E718-02 | T-E718-05, T-E718-06 |
| S6 | T-E718-01 | T-E718-06 |
| S7 | command | T-E718-07 |
| S8 | command | T-E718-08 |
| S9 | command | T-E718-02 (test file), T-E718-07 (ticket line) |
| S10 | T-E718-03 | T-E718-05, T-E718-06 |

## Interfaces
Settled here, so that the tests can be written before the build. No architect hop: the ticket fixes the behaviour, the rules, the readers and the call sites; only the shapes below were open.

`tools/config.ts` holds the parser and exports:

```ts
export type LaunchWindowKind = "lane" | "integrator" | "conductor";
export interface LaunchWindowOptions { model?: string; effort?: string }
export type WindowLaunchOptions = Partial<Record<LaunchWindowKind, LaunchWindowOptions>>;
export function resolveLaunchOptions(workspacePath: string): { launchOptions: WindowLaunchOptions; unusable: string[] };
```

- `WorkspaceConfig` gains `launchOptions?: WindowLaunchOptions`. It holds only usable values, unchanged (not trimmed), and is absent when the key is absent or not an object.
- `resolveLaunchOptions` returns that value, or `{}`, and in `unusable` the names of the values that cannot be used, for all three kinds, in the order `lane`, `integrator`, `conductor` and, within a kind, `model`, `effort`. `null` and a list are not objects. An absent key or a config that cannot be read gives `{ launchOptions: {}, unusable: [] }`.
- The existing name `LaunchOptions` in `tools/lane-launch.ts` is the launcher's command-line options; it stays as it is.

`tools/lane-launch.ts`:

```ts
export function launchCommand(worktree: string, name: string, kind: LaunchWindowKind = "lane", options: LaunchWindowOptions = {}): string;
```

- It returns exactly this, on one line, where `<model>` and `<effort>` go through `shellQuote` and an absent field drops its option:

  ```text
  cd '<worktree>' && claude --permission-mode bypassPermissions --settings '<json>' --model '<model>' --effort '<effort>' -n <name>
  ```

- `<json>` is `JSON.stringify({ permissions: { denyInsteadOfPrompting: true, deny } })`. `deny` holds the 14 rules in the order of the ticket's table (row by row, left to right in a row), followed, for `lane` and `conductor`, by the five in the order the ticket lists them.
- `kind` decides the rules, never `name`. The default is `lane`, a kind with the longer list, so that a call that leaves it out refuses more rather than less, and the six test files that open lanes with two arguments stay as they are. The three call sites in `tools/` pass `kind` and `options` explicitly.
- `OUT` gains `launchOptionUnusable: (name: string) => string` (text below). `runLaneLaunch` writes one line per unusable name to `deps.err`, right after the `waveDoneAt` line, before any refusal, once per start.

`tools/conductor.ts`:

```ts
export function resolveConductorLaunchOptions(primary: string, git: GitRunner, run: ConductorRun): { launchOptions: WindowLaunchOptions; unusable: string[] };
```

- It goes through `withRunConfig`, like `resolveConductorWaveDoneAt`. Both places that open a window call it just before they open it, with the run's target branch, and write one line per unusable name to `deps.err` with the launcher's text, as is done for `waveDoneAt`. In the hand-over the call stands inside the existing `try` around the opening, so a failure there is reported as `conductor not opened`.
- Each reader names every unusable value of the key, also one of a kind it does not open itself.

## Decisions
- The line for an unusable value names the value's place in the file and does not print the value, so that it cannot repeat text of an undefined name.
- agc does not check that a model or an effort exists, and adds no rule beyond the 19 and no comment in code or tests.
- S5 lives in `test/e718-deny-rules.test.mjs` under this exact top-level title, which `docs/tickets/E701.md` S1 then names:

  ```text
  E718 S5: a lane, an integrator and a fresh conductor each refuse the git operations that no role may run, and a lane and a conductor also refuse a push and the commands that open or merge a pull request
  ```

- The tests hold the rules as literal text; they do not import them from the code.
- In `test/e701-launch-setting.test.mjs` the S1 test goes, with the helpers and imports that only it used; S2 keeps its title and expects the settings of a lane.
- `docs/config.md`: the general sentence on values that are reported where they are read (*Most bad values are dropped silently*) also names a `launchOptions` value, on its present line. No line moves above the table of keys, because the map cites one there. The section of the key says that a window opened by hand gets neither the options nor the deny rules. The command shown for the first conductor does not change.
- The map's citations are pointed again in the last build task, after the code is final. `npm run agent-map` must leave no difference.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| launcher.launchOptionUnusable | `lane-launch: {name} in .current/.config.json cannot be used; it is left out` | authored-here — standard error line; the ticket fixes only that it names the value |

`{name}` is `launchOptions`, `launchOptions.<kind>` or `launchOptions.<kind>.<field>`.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- A model or an effort for a subagent, a SOP's `recommended_model` as a default, a `PreToolUse` hook, a rule that names `git merge`, the command the human types for the first conductor, the user's own settings file.
- Writing `launchOptions` into this repository's own config: that is the human's setting.
- Any file under `content/`.

## Dependencies / Prerequisites
None. No schema change: the config's schema version stays 2. No design source. No external reference is open: the ticket records its own trials of the rules.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E718-01 | qa-engineer: tests of S1, S2, S3, S4 and S6 | none | 1 | `test/e718-*.test.mjs` |
| T-E718-02 | qa-engineer: test of S5; delete the S1 test of E701 and give its S2 the lane's settings | none | 2 | `test/e718-*.test.mjs`, `test/e701-launch-setting.test.mjs` |
| T-E718-03 | qa-engineer: re-baseline the tests that hold or compare the whole command (S10) | none | 5 | `test/e443b-window.test.mjs`, `test/e468-close-window.test.mjs`, `test/e466-rotation.test.mjs`, `test/e466-window-state.test.mjs`, `test/fixtures/e466/harness.mjs` |
| T-E718-04 | sr-engineer: the config key and its resolver (S1, S3) | T-E718-01 | 5 | `tools/config.ts`, `dist/tools/config.*` |
| T-E718-05 | sr-engineer: `launchCommand` and the launcher (S1–S5, S10) | T-E718-02, T-E718-03, T-E718-04 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E718-06 | sr-engineer: the conductor's two windows (S1, S2, S3, S5, S6, S10) | T-E718-05 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E718-07 | sr-engineer: the config guide (S7) and the S1 verification line of E701 (S9) | T-E718-06 | 2 | `docs/config.md`, `docs/tickets/E701.md` |
| T-E718-08 | sr-engineer: the architecture map, its git line and its citations, after the code is final (S8) | T-E718-07 | 1 | `docs/agent-map.md` |
