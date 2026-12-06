# e507-iterm-timeout

## Problem Statement
`conductor.mjs check` took about 2, more than 5 and more than 5 minutes on three runs on 2026-12-04, and the
conductor's watch loop waits on it at every watch expiry. Every iTerm window call of the lane launcher and the
conductor goes through one `osascript` runner (`runOsascript` in `tools/lane-launch.ts`), an `execFileSync` with no
timeout, and `conductorCheck` (`tools/conductor.ts`) awaits the window-exists probe with no error handling. Ruling R5
(`docs/discussions/2026-12-05-e505-e510.md`) decides: every `osascript` call gets a 30-second timeout; a timed-out
probe in `check` reads as unknown (exit 0, no `integrator gone`, no step saved); the launcher already treats a failed
probe as a window still there and needs no change of its own; the conductor SOP says to keep watching.

## User Stories
- As a conductor session, I want `check` to return within about 30 seconds even when iTerm hangs, so that the watch
  loop is not blocked for minutes.
- As a conductor session, I want a timed-out window probe reported as unknown rather than gone, so that I never
  notify the human about a gone integrator that is still running.
- As the lane launcher, I want a timed-out probe to leave the lane running, so that a slow iTerm never marks a live
  lane `window-gone`.

## Acceptance Criteria
Ticket: docs/tickets/E507.md

Scenarios: S1, S2, S3, S4, S5, S6 (the ticket's `## Added during build` is empty at the cut).

## Design decisions (no architect hop; binding on qa-engineer and sr-engineer)
1. **Timeout constant (S1)** — `tools/lane-launch.ts` exports `export const OSASCRIPT_TIMEOUT_MS = 30_000;` (value
   30000, milliseconds), placed directly above `runOsascript`. `runOsascript` passes it as the `timeout` option of its
   `execFileSync("osascript", …)` call, beside the existing `encoding` and `maxBuffer` options. `createItermDriver`'s
   default runner stays `runOsascript`; no other call site changes. Node throws an error whose `code` is `ETIMEDOUT`
   when the timeout fires.
2. **`check` on a timed-out probe (S2)** — in `conductorCheck`, the `deps.driver.exists(state.windowId)` call is
   wrapped so that an error with `code === "ETIMEDOUT"` prints
   `CONDUCTOR_OUT.unknown(state.wave, state.windowId)` via `deps.out` (stdout) and returns 0, before any mailbox read,
   with no `save` (the recorded step stays as it was, e.g. `integrator-open`). Any other thrown error propagates
   exactly as today (no catch-all). New `CONDUCTOR_OUT` entry `unknown: (n: number, id: string) => …` (string below).
3. **Definite false / true (S3, S4)** — unchanged code paths: `false` with no wave-done report → `integrator gone` +
   step `integrator-gone`; `true` → the `integrator alive` line and any waiting-question lines, byte-for-byte as today.
   These are characterization tests (expected green before the build).
4. **Launcher (S5)** — no launcher code change beyond decision 1: `observe` already does
   `this.deps.driver.exists(rec.windowId).catch(() => true)`. S5 is a characterization test (expected green before the
   build) with a driver whose `exists` throws an `ETIMEDOUT`-coded error; the lane stays `running`, no `window gone`
   line.
5. **SOP sentence (S6)** — `content/skill-conductor.md` *The integrator gone* paragraph (one line, currently line 25)
   gains the sentence below, appended after `Continue only when the human says so.` with one space, on the same line.
   Every other byte of the SOP is unchanged.
6. **Test placement** — all new tests go in `test/e507-iterm-timeout.test.mjs` (owned glob `test/e507-*.test.mjs`).
   `test/fixtures/e466/harness.mjs` is NOT owned: tests may import it and override `exists` on their own driver
   instance (e.g. `driver.exists = async () => { throw Object.assign(new Error("timed out"), { code: "ETIMEDOUT" }); }`)
   but must not edit it. S1 may read the source text of `tools/lane-launch.ts` to assert the `timeout:
   OSASCRIPT_TIMEOUT_MS` option on the `runOsascript` call, as the ticket's "as the source of the runner shows" allows.
   S6 locates *The integrator gone* section by its `## The integrator gone` heading and asserts the paragraph ends with
   the sentence; it must NOT freeze the `## Limits` section (ticket review A2) nor any other paragraph's full text.

### Constraints
- C1: `test/fixtures/e466/skill-conductor.expected.md` was deleted by E511a (see `specs/e505-wave-done-prs.md` C6) —
  do not recreate it. It stays in the owned set only; no frozen copy of the conductor SOP exists to re-baseline.
- C2: no absolute paths, no bare ticket ids in served text (the SOP sentence has none).
- C3: the timeout is not configurable (ticket Out of scope); `open`, `close`, `wake`, `wave-done` get the timeout
  through the shared runner but no new handling — a timeout there throws as any failure does today.

### Test impact (measured)
Trial: the S6 SOP sentence applied to a scratch copy of HEAD, `tsc` build, full `node --test test/*.test.mjs` —
5275/5296 pass, 10 red, none touching the conductor SOP: all ten are git- or repo-corpus tests that cannot pass in
a copy without `.git` (tracked binaries, isolated-HEAD copies, lane registry, backlog corpus, top-level partition,
e513 S12's `agc trial` runs); e513 S12 was re-run on the unedited copy and is red there too. The eight SOP-reading
suites (e466-*, e474, e476, e488, e490, e493, e505, e513) are otherwise green with the sentence applied;
`test/e466-prompt.test.mjs` S2 compares the SOP paragraph by paragraph against the composed prompt, so an appended
sentence stays green and `test/e466-prompt.test.mjs` needs no edit.
Compose goldens and `test/context-budget.test.mjs`: **not moved** — `content/skill-conductor.md` is composed only
into the prompt-only `conductor` prompt, is in no `test/fixtures/compose-golden/*` file, and is not measured by
`test/context-budget.test.mjs`. No non-owned re-baseline is needed, so no batch-lane stop condition applies. If the
build hits a non-owned red that this trial missed, that is a batch-lane stop condition (report it, do not edit the
file).

### Expected-red set (for qa-engineer's manifest)
S1 (no exported constant / no `timeout` option yet), S2 (today `check` lets the error throw), S6 (sentence absent).
S3, S4, S5 are expected green before the build (characterization of unchanged behaviour).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| check.unknown | `integrator window unknown — wave <n>, window <id>; the window check timed out, checking again at the next watch` (stdout; `<n>` = `state.wave`, `<id>` = `state.windowId`) | docs/tickets/E507.md Copy / Strings, S2 |
| sop.keep-watching | `An integrator window unknown line is not a gone integrator: keep watching; the next watch expiry runs check again.` (appended to *The integrator gone* paragraph of `content/skill-conductor.md`) | docs/tickets/E507.md Copy / Strings, S6 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Finding the cause of the iTerm delay.
- Timeout handling in `open`, `close`, `wake`, `wave-done` (they fail as today when a call throws).
- A configurable timeout.
- Integrator rotation (E506); reopening ruling R5.
- Release bookkeeping (version bump, CHANGELOG, backlog marking) — release-engineer, post-PASS.

## Dependencies / Prerequisites
- Base: `main` after the wave-4 merge (E505 merged; `.current/e507/base-sha`). Manifest row e507 depends on e505 (done).
- `npm run build` regenerates `dist/tools/lane-launch.*` and `dist/tools/conductor.*` (committed; owned).
- Visual Structural Assertions omitted: no `design/e507-iterm-timeout.md`, mode = no-design.
- No external references (Resource Audit: the ticket and the discussion record cite only in-repo paths).

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E507-01 | qa-engineer: write `test/e507-iterm-timeout.test.mjs` — S1 (exported constant + source shows `timeout` on the runner), S2–S4 through the conductor CLI with the e466 harness and a local `exists` override, S5 through the launcher with a throwing `exists`, S6 on the served SOP paragraph (no *Limits* freeze); record the expected-red list (S1, S2, S6) | none | 1 | `test/e507-iterm-timeout.test.mjs` | — |
| T-E507-02 | sr-engineer: `OSASCRIPT_TIMEOUT_MS` + `timeout` option in `runOsascript`; `ETIMEDOUT` → `CONDUCTOR_OUT.unknown` exit 0 no save in `conductorCheck`; append sop.keep-watching to *The integrator gone*; `npm run build` | T-E507-01 | 5 | `tools/lane-launch.ts`, `tools/conductor.ts`, `dist/tools/lane-launch.*`, `dist/tools/conductor.*`, `content/skill-conductor.md` | — |
