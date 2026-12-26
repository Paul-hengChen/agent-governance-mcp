# e724-agc-conductor

## Problem Statement
Only an AI session is told where agc is installed, so a program outside agc has no way to find the conductor's script. The `agc` command is the one entry an adopter already runs from a shell, and it has no subcommand for the conductor.

## User Stories
- As the author of a program outside agc, I want `agc conductor <arguments>` to run the conductor's script, so that my program can call it without knowing where agc is installed.

## Acceptance Criteria
Ticket: docs/tickets/E724.md

Scenarios: S1, S2, S3, S4, S5, S6 (S6 is under `## Added during build`).

| scenario | implementation task | test or command |
|---|---|---|
| S1 | T-E724-02 | test (T-E724-01) |
| S2 | T-E724-02 | test (T-E724-01) |
| S3 | T-E724-02 | test (T-E724-01) |
| S4 | T-E724-03 | command in the ticket |
| S5 | T-E724-02, T-E724-03 | command in the ticket, run after commit |
| S6 | T-E724-02 | test (T-E724-01) |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| usage.conductor | `  conductor        run the conductor's script with the arguments that follow, passed on unchanged` | authored-here: usage entry of `agc`, aligned with the `pr-host` and `trial` entries |
| error.conductor-load | `agc conductor: cannot load dist/tools/conductor.js from the agc install (<first line of the error message>) — run `npm run build`` | authored-here: error message, same shape as the `agc trial` one; the prefix `agc conductor: ` is the ticket's |
| docs.install.heading | `## Running the conductor's script: `agc conductor`` | authored-here: install guide heading; the content of the part is scenario S4 of the ticket |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Implementation Notes
- `bin/agc-init.mjs`: lines 1 to 3815 stay byte-identical and nothing is added among them. The usage entry is a constant of its own (`STR_USAGE_CONDUCTOR`) below line 3815, printed after `STR_USAGE_EJECT`. `STR_USAGE` is not edited.
- The subcommand loads `dist/tools/conductor.js` with a dynamic import, as `agc trial` loads its module, and calls `runConductorCli(process.argv.slice(3), createConductorHostDeps(), process.cwd())`, which is what `scripts/conductor.mjs` does. It sets `process.exitCode`, so that piped output is not cut off.
- `docs/install.md`: lines 1 to 389 stay byte-identical. The new part goes below the whole `SessionStart hook` part (before `## Verify`, or further down). `docs/bridge-contract.md` is named as a plain path, not a link: another lane of this wave creates the file.
- No comments in code or tests.

## Out of Scope
- Any new command of the conductor's script.
- A subcommand that prints the install folder.
- Any change to `scripts/conductor.mjs`, `tools/**`, `dist/**` or `docs/agent-map.md`.
- Creating `docs/bridge-contract.md`.

## Dependencies / Prerequisites
None. No clarification was needed. (Visual Structural Assertions omitted: no design file, mode = no-design.)

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E724-01 | qa-engineer: tests for S1, S2, S3, S6, and the expected-red list (~150 lines) | none | 1 | `test/e724-agc-conductor.test.mjs` |
| T-E724-02 | sr-engineer: `conductor` subcommand and its usage entry (~30 lines) | T-E724-01 | 1 | `bin/agc-init.mjs` |
| T-E724-03 | sr-engineer: install guide part about `agc conductor` (~12 lines) | T-E724-02 | 1 | `docs/install.md` |
