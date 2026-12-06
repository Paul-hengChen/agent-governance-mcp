# Tests — e515-conductor-refresh (T-E515-01..05)

Author: qa-engineer. Ticket `docs/tickets/E515.md` S1–S9; spec `specs/e515-conductor-refresh.md` (decisions 1–6).
Test-file placement: the dispatch brief's `Test-file placement` line (new `test/e515-*.test.mjs` pre-authorized;
owned edits to the listed files). No file outside the brief was edited.

## Scenario → Test Map

| scenario | test file | exact test name (prefix) |
|---|---|---|
| S1 | test/e515-handover.test.mjs | `S1: a met wave-done with a later unfinished wave closes the integrator, saves wave-closed, opens one conductor window …` |
| S2 | test/e515-successor.test.mjs | `S2: the fresh conductor's wave-done closes the window previousConductorWindowId names, …` |
| S3 | test/e515-successor.test.mjs | `S3: with previousConductorWindowId null and conductorReminderDue true, …` |
| S4 | test/e515-handover.test.mjs | `S4: a met wave-done with no integrator after it (the last wave, a closed manifest, every later lane finished) …` |
| S5 | test/e515-handover.test.mjs | `S5: when the conductor window does not open (driver.open throws, rejects, times out or returns no window) …` |
| S6 | test/e515-state-fields.test.mjs | `S6: over a three-wave run started by a human-opened conductor, …` |
| S7 | test/e515-state-fields.test.mjs | `S7: a state file with none of the three fields loads for every command as before; …` |
| S8 | test/e515-sop.test.mjs | `S8: the served conductor SOP drops the stays-open claim, and a ## Hand-over section …` |
| S9 | — | device-or-person: no automated test. The judge / human runs it in a separate clone per the ticket (`open --record <record> --target <scratch branch>`, own git common dir, human-opened conductor in iTerm2). |

Full names are in `qa_reports/expected-red_e515-conductor-refresh.txt` (S4 is not there: it is green, see below).

Re-baselined owned tests (to S1: the met call hands over; the fresh conductor's `wave-done` at `wave-closed` runs
close-finished and opens the next integrator):
- `test/e466-wave-done.test.mjs` S5; `test/e466-rotation.test.mjs` S10, S11; `test/e476-origin-main-reads.test.mjs` S1;
  `test/e485-skip-done-waves.test.mjs` S2, S4, S6; `test/e488-wave-done-target.test.mjs` S4, S6, S8;
  `test/e488-read-location.test.mjs` S5; `test/e490-wave-done-host.test.mjs` S1, S3, S4, S7, S11.
- `test/e505-wave-done-prs.test.mjs`: only `assertWaveDone`'s conflicting assertions (close-finished 0, the opened
  window is the conductor's with the hand-over line, `opened conductor` line, state `[2, "wave-closed"]`) plus its
  import line; call sites and every other assertion unchanged (human ruling).
- `test/e466-prompt.test.mjs` S2: the all-facts-met sentence pin is loosened to "a line holding `the next wave's
  integrator` and `` `接手 <manifest>，開始第 <n> 波次` ``" — green before and after T-E515-07.
- `test/fixtures/e466/harness.mjs`: additive exports only (`CONDUCTOR_SLASH`, `conductorTakeoverLine`,
  `conductorCommand`, `HANDOVER`, `isHandoverFailed`, `conductorFields`, `handOver`, `makeThreeWaveEnv`), appended at
  the end; every existing export (incl. `USAGE`, `OUT.stateLine`) byte-identical.
- Not changed (checked green, no reword needed): `test/e493-launcher-precheck.test.mjs`,
  `test/e474-question-relay.test.mjs`, `test/e466-window-state.test.mjs` (no additive check needed — it never pins the
  key set). `test/e506-integrator-rotation.test.mjs` untouched.

Branch acted on (Constitution §2 *Conditional test writing*): the brief's pre-authorized placement; existing test
files were extended where they already drive multi-wave `wave-done`.

## Open Interface Details

- **Conductor window command**: `launchCommand(<primary>, "conductor")` = `cd '<primary>' && claude --permission-mode
  bypassPermissions -n conductor` (harness `conductorCommand`). Reason: decision 1 — same seam and form as the
  integrator window (`-n integrator`).
- **Conductor slash line**: `/mcp__agent-governance-mcp__conductor` = `oldSlashLine("conductor")`, sent by
  `startSession(…, "conductor")`, which falls back to the new form on `Unknown command` as for the integrator.
- **`<manifest>` in `接手調節 <manifest>，第 <n> 波次已關閉`**: the primary-relative manifest key (as in
  `接手 <manifest>，開始第 <n> 波次`); `<n>` = the wave just closed.
- **`opened conductor …` is the hand-over call's last stdout line**; the hand-over call keeps `wave` at the closed
  wave.
- **S2 not-closed path exit code**: 0 when the next integrator then opens (the not-closed line is advisory).
- **S3 "a later run at wave-closed in the same wave"** is produced by a launcher refusal of the integrator open
  (`deps.launcherChecks` returning a reason): the first run spends the reminder before the open, the retry prints none.
  So the S2/S3 step must save its field changes before the integrator open.
- **S5 "returns no window"**: `driver.open` resolving `undefined`. "Throws" = a synchronous throw; "rejects" = an async
  rejection; the E507 timeout is a rejection with `code: "ETIMEDOUT"`. "Prompt does not start" = `startSession` not ok
  (no ready marker; `Unknown command` on every slash form). `<why>` is not pinned beyond being non-empty.
- **`out.skipped` on a hand-over with skipped waves** (e485 S2/S6): only the fresh conductor's output is pinned (it
  walks the later waves as today); whether the hand-over call also prints `wave <n> skipped …` is left open.
- **E490 S7 hint**: once per call — once in the hand-over call (PR host resolution) and once in the fresh conductor's
  call (the integrator open's host resolution).
- **S8 wording** is pinned by quoted Copy / Strings literals plus loose regexes on the same line (`mailbox watch`,
  `end`, `nothing else | no further command | no other command`, `human`, `open a conductor session`,
  `keeps its window open | window stays open | stays open`), the Purpose words `hand(s) over` and `wave boundary`, an
  every-fact-met sub-bullet (`   - Every fact met` prefix kept) quoting the hand-over line and `wave-closed`, and a
  `conductor window` / `conductor-window` mention under `## Resume`. All anchored on headings / line prefixes, so the
  E511 trial insert-after-title and append-a-section leave them unchanged.

## Red Reasons

- test/e515-handover.test.mjs S1 — no hand-over: the met call opens the wave-2 integrator (`-n integrator`), not a
  conductor window.
- test/e515-handover.test.mjs S5 — no hand-over: the throwing `driver.open` stand-in is reached by today's next-integrator
  open and throws out of `wave-done`.
- test/e515-successor.test.mjs S2, S3 — the S1 hand-over they start from does not happen (`opened conductor` missing).
- test/e515-state-fields.test.mjs S6, S7 — no hand-over at the wave-1 boundary, so no conductor-window field is ever
  written (S7's `state` / `check` / `wake` parts already pass).
- test/e515-sop.test.mjs S8 — the SOP still says "the only session that stays open across the waves"; no `## Hand-over`.
- e466-wave-done S5, e466-rotation S10/S11, e476 S1, e485 S2/S4/S6, e488-wave-done-target S4/S6/S8, e488-read-location
  S5, e490 S1/S3/S4/S7/S11 — re-baselined: the met call must hand over; today it opens the next integrator itself.
- e505 S1/S3/S4/S5/S9 — `assertWaveDone` now expects the hand-over call (no close-finished); today close-finished runs.

- test/e513-ticket-rules.test.mjs S12 (not owned, not edited) — transitive: it runs the E511 trial command that runs
  `test/e490-wave-done-host.test.mjs` and expects exit 0; e490 holds re-baselined reds until T-E515-06. The spec's
  test-impact check expected no red outside the owned set; this one is red only through e490 and needs no change.

Already green (behaviour exists, kept): **S4** (`test/e515-handover.test.mjs`) — with no later integrator, today's
output and state are already what S4 asks (no conductor window, `all waves done`, step `done`); it guards the
hand-over against firing there.

## Notes

- `npm test` runs headlessly (stand-in window driver, fake clock, temp git repos); no human interaction.
- Ticket `Verification:` lines in `docs/tickets/E515.md` were NOT rewritten: that file is outside this lane's
  allowed paths for qa-engineer (brief: any other file is a stop). The map above stands in; whoever may edit the
  ticket can copy it.

## sr-engineer return 1 (2026-12-06)

- Reason stated: `test/e488-read-location.test.mjs` E488 S5 passed `env` to `handOver(..., { wave: 2 })`, whose
  hand-over-line assertion is built from `env.manifestKey` (the harness default `specs/fanout-e466-fixture.md`),
  but that run's manifest is the untracked `specs/fanout-e488-local.md`.
- Verdict: test defect, confirmed. The state records `st.manifest === key` before the call, and this report's
  Open Interface Details fix `<manifest>` in `接手調節 <manifest>，第 <n> 波次已關閉` as the run's primary-relative
  manifest key — so the line correctly names `key`. The code is right.
- Fix: the call now passes `{ ...env, manifestKey: key }`; every other assertion (wave-2 integrator closed, wave 3
  opened from the primary's copy, removal refused by name) is unchanged, so the E488 S5 intent holds. The
  expected-red manifest entry stays (it was red before the build and is green after it).
