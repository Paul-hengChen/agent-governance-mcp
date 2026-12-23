# e695-held-lanes-only-dependents

## Problem Statement

The lane launcher runs the lowest `波次` that has an unfinished lane, and a lane that never started counts as unfinished. One lane that cannot start, because its dependency is stopped or because its `approval` cell is `human`, therefore keeps every later wave waiting, unrelated lanes included. The conductor only looks forward: when such a lane is released later, no integrator is opened for it, and the run ends with `all waves done` although lanes still wait. Ruling Q13 (`docs/discussions/2026-12-22-unattended-mode.md`): only the lanes that depend on it wait, in every repository, with no setting.

## User Stories

- As the human who has not answered a question yet, I want unrelated lanes to go on, so that one open question does not stop the whole fan-out.
- As the human who answers later, I want the released lane to run before the next later wave, so that its dependents are not left behind.
- As the reader of the conductor's window, I want to see which lanes still wait and why, so that I do not take a waiting manifest for a finished one.

## Acceptance Criteria

Ticket: docs/tickets/E695.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22, S23, S24, S25, S26, S27, S28, S29, S30, S31, S32, S33, S34, S35, S36

## The rule and the fact each part reads

One exported function in `tools/lane-launch.ts` decides which lanes are held; both programs call it and pass in their own facts. `tools/conductor.ts` already imports from `tools/lane-launch.ts`, and `tools/lane-launch.ts` imports nothing from the conductor, so there is no cycle.

Held = not finished, no launch record, and (`approval` is `human`, or a lane in `相依` is not merged and is itself stopped or held). The function is recursive over `相依`, ignores a dependency id that is not in the manifest, evaluates each lane once, and must end on a dependency cycle (the conductor does not validate the manifest). Ask whether a dependency is merged only when it is stopped or held: that check runs git.

| fact | launcher | conductor |
|---|---|---|
| lanes, `波次`, `相依`, `approval` | the manifest file it was started with | the manifest as `readConductorFile` reads it (target branch, or the primary checkout under `knowledge` `local`) |
| launch record | its own state, `manifests[<manifest key>].lanes` | the same file, `agc-lane-launch.json` in the git common directory, by `readLaunchState`, under the run's manifest key; no file = no record |
| finished | today's `isFinished`: launch record `finished`, or lane report, batch stop or finish record in the primary checkout | a finish record where `finishRecordNames` reads it. Only under `waveDoneAt` `pr-open` also: a finish record in the primary checkout's working tree (`hasFinishRecord`), or launch record `finished` with the worktree directory gone |
| stopped | finished, and a ticket at `stopped — …` in the lane's worktree | launch record `finished`, and a ticket at `stopped — …` in the lane's worktree |
| merged (dependency) | today's `dependencyMet` against the start ref of the dependent lane's wave, tip recorded first as today | the conductor's "finished" above |
| branch | not read by the rule | local `refs/heads/<branch>`, only for "never started" in wave `<n>` and below |

The ticket directory in the conductor comes from the run's config (`withRunConfig`), not from the working tree's.

**Launcher** (`main`, `plan`):

- Wave to run: the lowest with a lane that is neither finished nor held. None: print the held lines, then today's exit line, exit 0.
- Held lines cover the wave to run and every wave below it, in wave order, then manifest order, exactly one line per held lane: the `waiting` line of the dependency that holds it, else of its first unmet dependency, else `not started <lane> — approval is human`. The later-wave lines come first, as today.
- A lane of the wave that is not held keeps today's lines: one `waiting` line per unmet dependency, `no ticket file`, `queued`.

**Conductor** (`planAfterWave`), after wave `<n>`:

- A lane can open its wave when it is not finished, not stopped and not held and, in wave `<n>` and below, also has a dependency, no launch record and no branch. The next wave is the lowest with such a lane.
- `wave <w> skipped — every lane has a finish record` stays for waves above `<n>`, below the one that opens, whose lanes all have a finish record where `finishRecordNames` reads it. A wave passed over because its lanes are held or stopped prints no line.
- No wave opens and a lane is held, or stopped and not finished: print `no wave can open` last instead of `all waves done`; close-finished runs and the step becomes `done`, exit 0, as after a last wave. No such lane: `all waves done`.
- A closed manifest behaves as today: `manifest closed` when a later wave exists, then `all waves done`.
- A launch record file that does not parse is refused with `conductor: refused — <the reader's error>`, exit 1, before the integrator is closed; the state file stays as it is.
- Kept (`test/e519-plan-once.test.mjs`, not ours to edit): one met `wave-done` that opens nothing reads the manifest from the target exactly twice and lists `.current/history/` once.

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| launcher.later-wave | `wave <n> waits until every lane of wave <m> that can start is finished` | docs/tickets/E695.md, Copy / Strings |
| conductor.no-wave-open | `no wave can open — <manifest>; waiting: <lane> (<why>)[, <lane> (<why>)…]` | docs/tickets/E695.md, Copy / Strings |
| conductor.why.stopped | `<ticket id> stopped — <reason>` (the ticket's status as written; one per stopped ticket) | authored-here — the ticket fixes the line, not the `<why>`; the reason is what the human needs |
| conductor.why.human | `approval is human` | authored-here — the launcher's words for the same case |
| conductor.why.dependency | `depends on <lane>` (each dependency that holds it) | authored-here — the launcher's words for the same case |
| conductor.why.separator | `; ` between several reasons of one lane, in the order stopped, human, dependency | authored-here — `, ` already separates lanes |
| sop.last-wave | `` 5. **Last wave**: when `wave-done` prints `all waves done`, notify the human that every wave of the manifest is done, and stop. When it prints `no wave can open — <manifest>; waiting: <lane> (<why>)…` instead, the manifest is not done: tell the human which lanes wait and why, as that line names them, do not report the manifest as done, and stop. Never start another manifest: a new manifest always needs the human. `` | authored-here — S10 |
| sop.hand-over-when | in *Loop* step 3, `When a later wave follows, it then hands over:` becomes `When another wave can open — a later one, or an earlier one whose held lane can start now — it then hands over:` | authored-here — S7 makes the old words wrong; `test/e615-remove-releases.test.mjs` keeps the word "release" out of the role SOPs |
| sop.no-hand-over | `` - No hand-over follows when no other wave opens: the conductor that prints `all waves done` or `no wave can open` keeps its window open with that notice. `` | authored-here — replaces the last *Hand-over* bullet, S8 |
| map.invariant | `` - A later wave starts only when every lane of the current wave is finished or held; a held lane (never started, and its `approval` cell is `human` or it depends on an unmerged lane that is stopped or held) keeps no later wave waiting, and once released it runs before the next later wave: `` followed by the citations | authored-here — S11 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- No ticket or lane before this one. E698 and E699 build on `tools/lane-launch.ts` and `tools/conductor.ts` in the next wave.
- No architect hop: two modules, no data model, no new file format, and the ticket fixes the rule.
- The state files keep their shape: no field is added to `agc-lane-launch.json` or `agc-conductor.json`.
- **What the edits move**, from a trial of a prototype of this spec on a scratch copy of the branch (`agc trial`; 72 test files that use either program, the SOP, the map or the compose golden, plus `test/context-budget.test.mjs`; 574 tests). Red, and all in the allowed paths: S5 of `test/e466-wave-done.test.mjs`, E488 S5 of `test/e488-read-location.test.mjs`, S6 and S7 of `test/e515-state-fields.test.mjs` (fixtures), S1 of `test/e506-integrator-rotation.test.mjs` (last-wave text). One more, AC16 of `test/e178a-integrator-role.test.mjs`, is red only because the copy is no git repository. No compose golden, no context-budget cap and no other SOP test moves; `check:agent-map` passes with the map edit.
- **Fixtures**: the launch record goes to the lanes of the wave being reported (and earlier ones), not to lanes that have not started. A `finished` record with no worktree on a later lane reads as finished under `pr-open`, and the wave would be passed over.
- `docs/agent-map.md`: besides the invariant, the worked case (B stops, C depends on B) says that C is held and keeps no later wave waiting, and the conductor's role line names the launcher's record among what it reads. Correct the line numbers cited in the lines this lane edits; the other line numbers that move are E700's.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E695-01 | qa-engineer: S1, S2, S3, S4, S5 as launcher tests, listed in the expected-red file | none | 1 | `test/e695-launcher.test.mjs` |
| T-E695-02 | qa-engineer: S6, S7, S8, S9, S12, S13 as conductor tests, with a harness helper that writes launch records and worktree tickets | none | 2 | `test/e695-conductor.test.mjs`, `test/fixtures/e466/harness.mjs` |
| T-E695-03 | qa-engineer: S10 as an SOP test; launch records in the fixtures of e466, e488 and e515; the last-wave text in e506; titles unchanged | T-E695-02 | 5 | `test/e695-sop.test.mjs`, `test/e466-wave-done.test.mjs`, `test/e488-read-location.test.mjs`, `test/e515-state-fields.test.mjs`, `test/e506-integrator-rotation.test.mjs` |
| T-E695-04 | sr-engineer: S1, S2, S3, S4, S5 — the exported held-lane function, the launcher's wave choice, held lines and later-wave text, with the build output | T-E695-01 | 5 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*` |
| T-E695-05 | sr-engineer: S6, S7, S8, S9, S12, S13 — the conductor's next wave, the no-wave-can-open line and the refusal of an unreadable launch record, with the build output | T-E695-02, T-E695-03, T-E695-04 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E695-06 | sr-engineer: S10, S11 — the conductor SOP text and the architecture map | T-E695-03, T-E695-05 | 2 | `content/skill-conductor.md`, `docs/agent-map.md` |

## Out of Scope

- How a stopped ticket is resolved, and the integrator's own rules (E700).
- What becomes of the dependents of a lane that was given up: it has a finish record and no worktree, so it is neither stopped nor held, and its dependents wait as today (E700).
- Starting a run again that ended with `no wave can open`.
- Line numbers in `docs/agent-map.md` outside the edited lines (E700).
