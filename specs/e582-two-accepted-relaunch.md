# e582-two-accepted-relaunch

## Problem Statement
`--relaunch <lane>` restarts a batch lane once every stopped ticket at `stopped — awaiting manual verification` has a `人類` Decisions row beginning `驗收 <id>` (E575). Every passing case in `test/e575-relaunch-accepted.test.mjs` has one stopped ticket; the only two-ticket lanes (S4) are refused. A launcher that read only the first accepted row would pass every current test. This feature adds one test for a lane with two accepted tickets. No code change is expected: `tools/lane-launch.ts` `relaunch()` already collects every stopped ticket in ticket order (`ids.filter(...)`), resolves one acceptance row per ticket in that order (`acceptanceRows(stopped)`), and prints `OUT.accepted(lane, id, stopped.join(", "))`; sr-engineer confirms nothing to build.

## User Stories
- As the integrator, I want a test that relaunches a lane with two accepted tickets, so that a regression to reading only the first acceptance row fails the suite.

## Acceptance Criteria
Ticket: docs/tickets/E582.md
- S1

What the new test asserts (guidance for qa-engineer; the ticket file is the contract), reusing the file's existing `acceptedLane` / `expectedPrompt` / `relaunchArgv` helpers and constants:
- fixture: `acceptedLane(L, { tickets: ["T1", "T2"], statuses: { T1: AWAITING, T2: AWAITING }, rows: [accept("驗收 T1 …"), accept("驗收 T2 …")] })`;
- the run exits 0 with no refusal on stderr;
- the old window (`f.oldId`) is closed, and exactly one new window opens (`f.driver.of(LANE).length === 2`), after the old one's `/exit`;
- exactly one write to the new window is byte-equal to `expectedPrompt(f, "T1, T2", [rowLine(rowT1), rowLine(rowT2)])`, i.e. the batch render at the recorded base plus the acceptance paragraph carrying both rows' full manifest lines in ticket order (T1 before T2);
- stdout contains `ACCEPTED(LANE, newWin.id, "T1, T2")` — the current `e575.out-accepted` format defined at `test/e575-relaunch-accepted.test.mjs:61`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only; asserts the existing `e575.out-accepted` and `e575.accept-paragraph` strings (spec E575), introduces none |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Launcher code (`tools/lane-launch.ts`, `scripts/lane-launch.mjs`) and every other relaunch case (ticket E582 *Out of scope*).
- Any file other than `test/e575-relaunch-accepted.test.mjs` (manifest `specs/fanout-e580-e585.md`, e582 row).

## Dependencies / Prerequisites
- E578 (ticket `depends on`), merged on `main`.
- Test-only; the test is expected green on first run. If it is red, that is a scope question for the human (launcher behaviour), not a build task in this lane.
- No `design/e582-two-accepted-relaunch.md`; mode = no-design (Visual Structural Assertions omitted).
- No external references in the ticket (Resource Audit: zero hits).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E582-01 | qa-engineer: add the E582 S1 test (two accepted tickets relaunch the lane once); sr-engineer confirms nothing to build | none | 1 | `test/e575-relaunch-accepted.test.mjs` | — |
