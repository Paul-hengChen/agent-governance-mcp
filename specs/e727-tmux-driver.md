# E727 — a tmux window driver beside the iTerm2 one

## Acceptance Criteria

Ticket: docs/tickets/E727.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22, S23, S24, S25.

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S3, S8, S9, S10, S11, S12, S21, S22, S23 | T-E727-01 | T-E727-04 |
| S4, S5, S6, S7, S13, S19, S20, S24, S25 | T-E727-02 | T-E727-04 |
| S14 | `command` | T-E727-04 |
| S15 | `command` | T-E727-05 |
| S16 | `command` | T-E727-06 |
| S17, S18 | T-E727-03 | T-E727-05 |

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| ctrl-z-line | `Ctrl+Z is off in an agc window` | E727, Context |
| refused-id | `not a tmux window id: <id>` | authored-here: an error message, in the form of the iTerm2 driver's |
| no-tmux | `tmux is not installed` | E727, S14 |
| ci-step | `Install tmux` | E727, S15 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | feature has no visual literals | authored-here: no user interface |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Visual Structural Assertions

N/A: the ticket names no design file.

## Dependencies / Prerequisites

- No ticket or wave comes before this one.
- Scope: the driver, its tests on real tmux, the install step of the two workflows and the two documents. Not in scope: `tools/lane-launch.ts`, `tools/conductor.ts`, the choice between the two drivers (E728), a real run on Linux.
- `tools/window-tmux.ts` takes from `tools/lane-launch.ts` the type `WindowDriver` alone, by `import type`: at run time neither file may need the other.
- The ticket's line numbers are those of `main` @ `0fc05166`; `tools/`, `dist/`, `.github/` and the two documents are unchanged from there to the lane's base.
- This machine has tmux 3.8a. The first run on another version is CI on Ubuntu, after the integrator pushes the branch: neither the driver nor a test may depend on behaviour that only 3.8a has.
- Tests use a socket of their own with a short path and never the socket `agc`. S21, S22 and S23 run no tmux at all.
- The two step lists (S17, S18) are red until the workflows hold the new step; they belong on the expected-red list.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E727-01 | qa-engineer: stand-in program and tests of window life, identity and failures (S1-S3, S8-S12, S21-S23) | none | 2 | `test/e727-*.test.mjs`, `test/fixtures/e727/**` |
| T-E727-02 | qa-engineer: tests of typing, reading and keys (S4-S7, S13, S19, S20, S24, S25), same test file | T-E727-01 | 2 | `test/e727-*.test.mjs`, `test/fixtures/e727/**` |
| T-E727-03 | qa-engineer: the new step in the two fixed step lists (S17, S18) | none | 2 | `test/e427-ci-wiring.test.mjs`, `test/e405-release-workflow.test.mjs` |
| T-E727-04 | sr-engineer: the tmux driver (S1-S14, S19-S25) | T-E727-02 | 5 | `tools/window-tmux.ts`, `dist/tools/window-tmux.*` |
| T-E727-05 | sr-engineer: the step `Install tmux` in both workflows (S15, S17, S18) | T-E727-03 | 2 | `.github/workflows/ci.yml`, `.github/workflows/release.yml` |
| T-E727-06 | sr-engineer: tmux in *Dev workflow* and the new file in the source layout (S16) | T-E727-04 | 2 | `CONTRIBUTING.md`, `docs/architecture.md` |
