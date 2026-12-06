# e515-conductor-refresh

## Problem Statement

The conductor is the only session that stays open across the waves of a fan-out run. Its SOP text was injected
when the session started, and its MCP server process loaded its code at session start, so every wave that edits the
conductor SOP or `tools/conductor.ts` leaves the conductor reading an old SOP while it runs the new script (the
scripts run fresh with `node` on every call; each integrator is a fresh session). E515 makes `conductor.mjs
wave-done` hand over to a fresh conductor session at every wave boundary that has a next wave: the old conductor opens
its successor with the script and ends, the successor closes the old window (or reminds the human once, when the
human opened it) and opens the next wave's integrator.

## User Stories

- As the human running a fan-out, I want every wave to start under a conductor session that holds the SOP and server
  code now on the target branch, so that a wave that changed the conductor is run by the changed conductor.
- As the human, I want the hand-over to need no action from me unless the script fails, and to be told once to close
  the window of the conductor I opened myself, so that old conductor windows do not pile up.
- As an adopter with a run already in progress, I want a state file written before this change to keep loading, so
  that upgrading agc mid-run does not break the run.

## Acceptance Criteria

Ticket: docs/tickets/E515.md

S1, S2, S3, S4, S5, S6, S7, S8, S9.

S1–S8 are automated (`Verification: automated test`). S9 is `device-or-person`: verified in a separate clone with its
own git common dir and conductor state, opened with `conductor.mjs open --record <record> --target <scratch branch>`
so its pull requests target a scratch branch, never `main` (`docs/discussions/2026-12-06-merged-waves-insert.md`
R5). The chain runs to code-reviewer PASS; the ticket then goes to `stopped — awaiting manual verification` (batch
lane rule *待人工驗收*), handled by the coordinator.

## Design decisions (no architect hop; binding on qa-engineer and sr-engineer)

Recorded under the batch lane rule (the role decides and records; none of these is an option for the human).

1. **One module.** All behaviour lands in `tools/conductor.ts` (rebuilt into `dist/tools/conductor.*`). No change to
   `tools/lane-launch.ts`: the conductor window is opened through the existing `deps.driver` seam and started with
   the existing `startSession` (the same send method the integrator window uses). The slash form of the `conductor`
   prompt line follows the form the integrator line already uses (`oldSlashLine("conductor")`); the exact constant
   is an interface detail for qa-engineer to freeze in the tests.
2. **State file.** The three fields (`conductorWindowId`, `previousConductorWindowId`, `conductorReminderDue`) are
   optional additions; the state `version` stays `1` (pinned by `test/e466-window-state.test.mjs` and
   `test/e488-conductor-target.test.mjs:264`). A file without them loads (S7). Every `save` that is not the hand-over
   or the S2/S3 step carries them over unchanged; in particular `openWith` (used by `open` and by the integrator open
   inside `wave-done`) must spread them in, since it rebuilds the state from a fixed field set today (S6).
3. **Hand-over trigger.** Only the call that moves the step from `integrator-open` to `wave-closed` hands over, and
   only when an integrator would open after this wave (the same next-wave computation that today decides between
   opening the next integrator and `all waves done`). A run that starts at `wave-closed` runs the S2/S3 step, then
   close-finished, then opens the next integrator, as today.
4. **Order inside the hand-over (S1).** Close integrator → save `wave-closed` → `driver.open` → immediately save the
   three fields → `startSession` with the `接手調節 …` line → print the `opened conductor …` line → exit 0. A throw,
   rejection or missing window from `driver.open`, or a failed `startSession`, takes the S5 path (close the window
   when one opened; fields as S5 states; exit 1).
5. **`state` line and usage are unchanged.** E515 adds no command and no flag, so the `state` output line and the
   usage string stay byte-identical. `test/fixtures/e466/harness.mjs` exports `OUT.stateLine` and `USAGE`, imported
   by `test/e488-conductor-target.test.mjs` and `test/e507-iterm-timeout.test.mjs` (not owned): the harness may only
   gain exports; its existing exports stay byte-identical.
6. **SOP placement (S8).** `content/skill-conductor.md` changes:
   - *Purpose*: drop "the only session that stays open across the waves"; say one conductor session runs each wave
     and hands over to a fresh one at each wave boundary.
   - Loop step 3, sub-bullet *Every fact met*: the script now either opens the next wave's integrator (a run at
     `wave-closed`) or hands over (`opened conductor — window <id>; this conductor stops now`). Step 3 keeps only
     `   - ` sub-bullets, and its last sub-bullet stays *Under `pr-open`, …* (pinned by
     `test/e506-integrator-rotation.test.mjs:134-136`).
   - A new `## Hand-over` section after `## Loop` and before `## The integrator gone`, holding: the stop-on-`opened
     conductor` rule (stop the mailbox watch, end, run nothing else); the `conductor not opened — …` rule (tell the
     human to open a conductor session, then stop the watch and end); a conductor that starts at step `wave-closed`
     runs `conductor.mjs wave-done`; pass `close the earlier conductor's window by hand …` and `not closed conductor
     — …` on to the human; and that the last conductor — the one that prints `all waves done` — keeps its window
     open with the done notice.
   - *Resume*: a lost conductor sentence stays; add that the state also records the conductor-window fields.
   - **Not touched**: Loop step 4 *Rotation* and its sub-bullet, Loop step 5 *Last wave* (byte-identical; human
     ruling 2026-12-06 — "stays open" goes in `## Hand-over`, not in that line), *Where it reads*, *The integrator
     gone* paragraph, the *Limits* no-supplement sentence.
   - No bare ticket id, no URL, no agc-repo-only path in any added or changed line.

## Test-impact check (redone on HEAD `dc4c9e96`)

Grep of `test/` for every test that drives `wave-done` (`["wave-done"]` CLI calls and `conductorWaveDone`) or pins
`content/skill-conductor.md` text.

Owned (in the lane's allowed paths; qa-engineer re-baselines):
- Multi-wave `wave-done` drivers, red under S1: `test/e466-wave-done.test.mjs`, `test/e466-rotation.test.mjs`,
  `test/e476-origin-main-reads.test.mjs`, `test/e485-skip-done-waves.test.mjs`, `test/e488-wave-done-target.test.mjs`,
  `test/e488-read-location.test.mjs`, `test/e490-wave-done-host.test.mjs`, `test/e505-wave-done-prs.test.mjs`
  (`assertWaveDone`, `:124-137`: only its assertions that conflict with S1 change — human ruling 2026-12-06).
- SOP pins S8 may move: `test/e466-prompt.test.mjs` (the all-facts-met sentence), `test/e493-launcher-precheck.test.mjs`
  and `test/e490-wave-done-host.test.mjs` (head of Loop step 1), `test/e474-question-relay.test.mjs` (tail of Loop
  step 2). Steps 1 and 2 need no change for S8; these are listed so a reword is caught, not planned.
- `test/e466-window-state.test.mjs`, `test/fixtures/e466/harness.mjs`: additive only (decisions 2, 5).
- `test/fixtures/e466/skill-conductor.expected.md`: still absent on HEAD; not needed.

Outside the owned set — written around, none needs a change:
- `test/e506-integrator-rotation.test.mjs` pins Loop steps 4 and 5 whole-line, the step-3/step-4/step-5 order, that
  only `   - ` sub-bullets sit between step 3 and step 4, and that the Rotation retry sub-bullet is directly followed by
  step 5. Written around by decision 6 (`## Hand-over` is a section after `## Loop`; steps 4–5 untouched).
- `test/e488-sop-reads.test.mjs` (*Where it reads*), `test/e501-no-supplement.test.mjs` (*Limits* sentence, once),
  `test/e507-iterm-timeout.test.mjs:195-215` (*The integrator gone* paragraph by heading): those texts are untouched.
- `test/e507-iterm-timeout.test.mjs` and `test/e488-conductor-target.test.mjs` drive the conductor CLI through the
  e466 harness: no multi-wave `wave-done` reaches the hand-over (`e488-conductor-target.test.mjs:331` is refused at
  the fetch, before any close); they read state fields only by name, never the whole key set; `version` stays 1.
  Written around by decisions 2 and 5.
- `test/e513-ticket-rules.test.mjs` S12 runs the E511 trial commands, which insert a line after the first `# `
  heading of `content/skill-conductor.md` and append a section, then run `test/e474-…`, `test/e476-…`,
  `test/e488-sop-reads…`, `test/e490-…`, `test/e493-…`, `test/e466-prompt…`. Constraint on qa-engineer: the
  re-baselined owned tests among these stay green under that insert and append (anchor on headings and line
  prefixes, not on line numbers or the file's end).
- `test/skill-frontmatter.test.mjs` (skill file count 15): no file added under `content/`.
- `test/e443b-served-text.test.mjs`, `test/e466-integrator-sop.test.mjs`, `test/e472-…`, `test/e492-…`,
  `test/e496-…`, `test/e498-…`, `test/e465-*`, `test/e489-…`: integrator SOP, launcher or docs only; untouched.

No stop condition: no test outside the owned set turns red.

## Copy / Strings

All from `docs/tickets/E515.md` *Copy / Strings*.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| state.conductorWindowId | `conductorWindowId` | docs/tickets/E515.md Copy / Strings |
| state.previousConductorWindowId | `previousConductorWindowId` | docs/tickets/E515.md Copy / Strings |
| state.conductorReminderDue | `conductorReminderDue` | docs/tickets/E515.md Copy / Strings |
| line.conductor-takeover | `接手調節 <manifest>，第 <n> 波次已關閉` | docs/tickets/E515.md Copy / Strings |
| out.handover | `opened conductor — window <id>; this conductor stops now` (stdout) | docs/tickets/E515.md Copy / Strings |
| out.prev-closed | `closed conductor — window <id>` (stdout) | docs/tickets/E515.md Copy / Strings |
| err.prev-not-closed | `not closed conductor — window <id>; close it by hand` (stderr) | docs/tickets/E515.md Copy / Strings |
| out.reminder | `close the earlier conductor's window by hand — the conductor script did not open it` (stdout) | docs/tickets/E515.md Copy / Strings |
| err.handover-failed | `conductor not opened — <why>; open a conductor session by hand` (stderr) | docs/tickets/E515.md Copy / Strings |
| sop.last-wave | `notify the human that every wave of the manifest is done, and stop` (existing, kept) | docs/tickets/E515.md S8 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Rotating the integrator in the middle of a wave.
- Any change to the integrator SOP.
- Telling whether a wave changed the conductor's files.
- Reopening any ruling of `docs/discussions/2026-12-06-conductor-refresh.md` or
  `docs/discussions/2026-12-06-merged-waves-insert.md`.
- Release bookkeeping (version bump, CHANGELOG): release-engineer, post-PASS.

## Dependencies / Prerequisites

- Depends on E501, E505, E506, E507 (merged in waves 4–7; on HEAD).
- No `design/e515-conductor-refresh.md`: mode = no-design; Visual Structural Assertions omitted.
- No external references in the ticket or the two discussion records (Resource Audit: zero hits).
- S9 needs a person and iTerm2, in a separate clone (above); not a build task.

## Gate Summary

- Visual State-Count / Geometric-Density split: not triggered (no design).
- Parallel-Lane Cut: not triggered (one lane, serial).
- Scope Decision: `single-feature`.
- Resource Audit: zero external refs.
- Question Batch / Ambiguity: none; every open detail above is decided and recorded under the batch lane rule.
- manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E515-01 | qa-engineer: write `test/e515-handover.test.mjs` — S1, S4, S5 (hand-over, no hand-over, failed hand-over) over the e466 stand-ins; harness gains exports only (decision 5); record the expected-red list | none | 2 | `test/e515-handover.test.mjs`, `test/fixtures/e466/harness.mjs` | — |
| T-E515-02 | qa-engineer: write `test/e515-successor.test.mjs` — S2, S3 (successor closes or reminds, then close-finished and next integrator); `test/e515-state-fields.test.mjs` — S6 (three-wave run with mid-wave close/open), S7 (old state file loads); additive check in `test/e466-window-state.test.mjs` only if needed | T-E515-01 | 3 | `test/e515-successor.test.mjs`, `test/e515-state-fields.test.mjs`, `test/e466-window-state.test.mjs` | — |
| T-E515-03 | qa-engineer: re-baseline the multi-wave wave-done drivers to S1 (a met wave-done with a later wave hands over; the next integrator opens on the successor's run at `wave-closed`) | T-E515-01 | 5 | `test/e466-wave-done.test.mjs`, `test/e466-rotation.test.mjs`, `test/e476-origin-main-reads.test.mjs`, `test/e485-skip-done-waves.test.mjs`, `test/e488-wave-done-target.test.mjs` | — |
| T-E515-04 | qa-engineer: re-baseline `test/e488-read-location.test.mjs` and `test/e490-wave-done-host.test.mjs` to S1; in `test/e505-wave-done-prs.test.mjs` change only the `assertWaveDone` assertions that conflict with S1 (human ruling) | T-E515-01 | 3 | `test/e488-read-location.test.mjs`, `test/e490-wave-done-host.test.mjs`, `test/e505-wave-done-prs.test.mjs` | — |
| T-E515-05 | qa-engineer: write `test/e515-sop.test.mjs` — S8 on the served conductor prompt (placement per decision 6, adopter-safe lines); adjust `test/e466-prompt.test.mjs` all-facts-met pin; keep `test/e493-launcher-precheck.test.mjs` and `test/e474-question-relay.test.mjs` green under the E511 trial insert/append | T-E515-01 | 4 | `test/e515-sop.test.mjs`, `test/e466-prompt.test.mjs`, `test/e493-launcher-precheck.test.mjs`, `test/e474-question-relay.test.mjs` | — |
| T-E515-06 | sr-engineer: implement S1–S7 in the conductor script (decisions 1–5) and rebuild `dist/` | T-E515-01, T-E515-02, T-E515-03, T-E515-04 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` | — |
| T-E515-07 | sr-engineer: S8 edits to the conductor SOP per decision 6 (steps 4–5, *Where it reads*, *The integrator gone*, *Limits* untouched) | T-E515-05 | 1 | `content/skill-conductor.md` | — |
