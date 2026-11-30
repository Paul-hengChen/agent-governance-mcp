# Tests — e466-conductor (qa-engineer, T-E466-01..05)

Inputs: `docs/tickets/E466.md` S1–S9, `specs/e466-conductor.md` (Build contract, Copy / Strings),
`specs/e466-conductor-architecture.md` @ f690d63d (Interface Contracts, ConductorDeps, decision table, Open Questions
followed as written).

Test-file placement: dispatch brief's `Test-file placement` line — new files `test/e466-*.test.mjs` and fixtures under
`test/fixtures/e466/**` (pre-authorized); owned re-pins only in the five files the cut lists.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e466-prompt.test.mjs` | S1: the prompt list holds fourteen prompts with conductor appended last, and tw_switch_role rejects conductor as a role |
| S2 | `test/e466-prompt.test.mjs` | S2: the composed conductor prompt states the loop (fan-out <record> first, 接手 <manifest> + wave later, notify and stop after the last wave, never another manifest) and the SOP has no tw_update_state |
| S3 | `test/e466-window-state.test.mjs` | S3: open --manifest <m> --wave 2 opens one window, sends the integrator prompt line then 接手 <manifest>，開始第 2 波次 with the launcher's send method and records the window id; close sends /exit to that window only |
| S4 | `test/e466-window-state.test.mjs` | S4: a fresh conductor reads the same manifest, wave, window id and step from agc-conductor.json in the git common dir, which is not tracked; an unparseable state is refused, not overwritten |
| S5 | `test/e466-wave-done.test.mjs` | S5: a wave-done report with an unmet fact keeps the integrator and replies naming it; with every fact met (merged, or open under pr-open) the integrator is closed, finished lane windows closed, the next wave's integrator opened; after the last wave nothing opens |
| S6 | `test/e466-wave-done.test.mjs` | S6: when the integrator window no longer exists and no wave-done report arrived, check reports integrator gone with its wave and opens no window |
| S7 | `test/e466-prompt.test.mjs` | S7: the conductor SOP wakes the paused integrator and paused-stopped lanes after its own automatic continue, and paused-weekly lanes only after the human says the weekly limit reset |
| S8 | `test/e466-integrator-sop.test.mjs` | S8: the integrator SOP reports wave-done to the conductor's mailbox at the waveDoneAt moment, carries pr-open waiting lanes itself, and no longer re-runs the launcher after a usage limit resets |
| S9 | — (device-or-person) | judge / person runs `qa_reports/manual-verification_e466-conductor.md` |

Select one scenario: `node --test --test-name-pattern "^S<n>:" test/e466-*.test.mjs`.

Fixtures (`test/fixtures/e466/`): `harness.mjs` (ConductorDeps stand-ins: FakeDriver, FakeClock, recording
`prState` / `handoffCheck` / `closeFinished`, temp git primary with a two-`波次` manifest built by the e443b
`manifestText`, wave-done report writer in `mailbox-watch.mjs` block format), `discussion-record.md`,
`wave-done-report.md` (lane-protocol §5 session-report body), `skill-conductor.expected.md` (`sop.conductor` frozen
verbatim), `integrator-relaunch.expected.md` (`integrator.relaunch` frozen verbatim).

Re-pins (owned, Probe table round 3): `test/e178a-integrator-role.test.mjs` AC3 (14 entries, spec-workshop 13th,
conductor tail), AC5 (CLAUDE.md `14 registered` / `Fourteen` / `the other twelve` / `the other 13`, `conductor`
listed, no stale 11/12/13), AC17 (regex now asserts skill-frontmatter's 14; green); `test/e423-spec-workshop.test.mjs`
AC1 (14 entries, conductor after spec-workshop); `test/e428-tracker-mirror.test.mjs` integrator base sha
`908fa6a0…` → `89bc41fc…` (base with `integrator.relaunch` in place; computed from the current file with the old
sentence replaced — verified the old sha reproduces first); `test/e443b-served-text.test.mjs` A2-19 (`sop.launcher`
with `integrator.relaunch` in place; asserts the usage-limit moment is gone); `test/skill-frontmatter.test.mjs`
count 14.

Pre-check: in a scratch copy with only `integrator.relaunch` applied to the integrator SOP, S8, e443b A2-19, e428
(all), e410, e430, e443a and e349 pass — so the S8 text and the integrator re-pins are satisfiable together with the
unowned / forbidden pins.

## Open Interface Details

- Test files split by surface (architecture's recommended names): prompt (S1/S2/S7), integrator SOP (S8),
  window + state (S3/S4), wave-done + check (S5/S6).
- S3–S6 are driven through `runConductorCli(argv, deps, cwd)` (the script's own entry, §E) with `cwd` = primary and
  `--manifest` given as an absolute path; the take-over line and the state must carry the primary-relative key.
- Window writes are asserted as `sendText` pairs (`[text,false]`, `["",true]`), so "the send method the launcher
  uses" is checked behaviourally, not by import.
- `fact.handoff`'s `<manifest>`: asserted by prefix / suffix and that the line contains the manifest key — works
  whether the implementation prints the key or the absolute path (cut leaves it open).
- Exit-1 lines (`out.unmet`, `out.gone`, refusals) asserted on `deps.err`; other lines on `deps.out`
  (architecture Decision Records, "Exit-1 lines").
- S4 also spawns `node scripts/conductor.mjs state` in the temp primary (a truly fresh process through
  `createConductorHostDeps`); `state` must not touch the window driver.
- S5 re-runs `wave-done` against the same report after an unmet reply (newest report at index ≥ `reportFloor`,
  OQ2); an unparseable first item is an unmet `fact.report` and no seam runs (decision table row 2).
- S6 includes the OQ5 contrast (window gone but report arrived → not "gone", exit 0) because S6's condition names
  "no wave-done report"; it also checks the SOP's notify-the-human sentence.
- Security smoke: S3 bad argv (empty, unknown command, missing / zero / non-numeric wave, both targets, empty record
  path, extra args, 100 000-char argument) → usage + exit 2, nothing opened; S4 unparseable state → refused exit 1,
  file untouched, no window; S5 hostile first item (path traversal, shell substitution) → unmet, no seam called.
- Served-text assertions require no bare ticket id and no repo-only path in `content/**`; S2/S7/S8 additionally
  assert no bare ticket id in the served SOP text.

## Red Reasons

- `test/e466-prompt.test.mjs` S1 — PROMPT_REGISTRY has 13 entries; no conductor entry / `prompts/conductor.ts`.
- `test/e466-prompt.test.mjs` S2, S7 — `content/skill-conductor.md` does not exist.
- `test/e466-integrator-sop.test.mjs` S8 — integrator SOP still has the "Re-run it at two moments" sentence.
- `test/e466-window-state.test.mjs` S3, S4 — module not found: `dist/tools/conductor.js` not built.
- `test/e466-wave-done.test.mjs` S5, S6 — module not found: `dist/tools/conductor.js` not built.
- `test/e178a-integrator-role.test.mjs` AC3 — registry 13 entries, tail spec-workshop.
- `test/e178a-integrator-role.test.mjs` AC5 — CLAUDE.md still reads 13 / Thirteen / the other eleven / the other 12.
- `test/e423-spec-workshop.test.mjs` AC1 — registry 13 entries.
- `test/skill-frontmatter.test.mjs` (skill-file count) — 13 skill files, 14 expected.
- `test/e428-tracker-mirror.test.mjs` AC6, AC12 — integrator base sha now includes `integrator.relaunch`.
- `test/e443b-served-text.test.mjs` A2-19 — Render line still carries the old two-moments sentence.

## Device-or-person

- S9 — `qa_reports/manual-verification_e466-conductor.md` (one real two-wave run; after PASS the ticket stops as
  `stopped — awaiting manual verification`).

## CI Runnability

All new tests run headlessly under `npm test`: no iTerm2, `gh`, network or real launcher; temp git repos under
`os.tmpdir()`, removed in `after()`. S1 spawns `dist/index.js` over stdio (as e423 AC2 does).

## Round 2 (re-entry after code-reviewer round 1 F1) — no test change

Decision: confirm the PM decision, no new or updated test for T-E466-12 (`install.count`, `arch.count`, `arch.list`).
- The three strings are prose count facts in `docs/install.md` and the `docs/architecture.md` Layer 1 box; code-reviewer
  reads them against Copy / Strings. A byte-pin test for two copy lines would add no contract beyond the cut table.
- Checked that no resident test pins the old `13 registered prompts` text in either file (grep over `test/`:
  `e178a` AC5 pins CLAUDE.md / AGENTS.md only; `e443b` pins the CLAUDE.md layout row only), so the edit turns nothing red.
- `test/e457-doc-numbers.test.mjs` and `test/e433-test-first-rules.test.mjs` keep guarding the other docs/architecture.md
  numbers (17 steps, 33 gates); T-E466-12 must leave them green.
- `qa_reports/expected-red_e466-conductor.txt` unchanged (no new red).

## Round 3 — amendment 2026-11-30 (T-E466-13, S10–S12)

Placement branch: the dispatch brief's `Test-file placement` line (test/e466-*.test.mjs, test/fixtures/e466/**,
creation pre-authorized) — one new file `test/e466-rotation.test.mjs` for S10–S12; re-pins inside the existing files.

### Scenario → Test Map (this round)

| scenario | test file | exact test name |
|---|---|---|
| S10 | test/e466-rotation.test.mjs | S10: with every fact met, wave-done closes the integrator with the launcher's shared close routine — answers the Background work prompt with 1, prints closed integrator — window <id> only after the driver says the window is gone, and opens the next integrator only after that line |
| S11 | test/e466-rotation.test.mjs | S11: when the integrator window still exists after the shared close routine's forced close, wave-done prints no closed line, runs no close-finished, opens no next integrator, reports not closed integrator — window <id>, and keeps the state at its step |
| S12 | test/e466-rotation.test.mjs | S12: open uses the launcher's command (the iTerm2 driver wraps it in the session command, so the window ends with Claude Code) and starts the integrator with the launcher's start routine for prompt integrator — an Unknown command on the old slash form falls back to the new one |
| S2 (re-pin) | test/e466-prompt.test.mjs | S2: … (fixture `test/fixtures/e466/skill-conductor.expected.md` = amended `sop.conductor` block; served text compared with `<agc install>` filled with the install dir) |
| S7 (re-pin) | test/e466-prompt.test.mjs | S7: … (served Usage-limits text compared install-path-filled) |
| S3 (re-pin) | test/e466-window-state.test.mjs | S3: … (close: window gone, no forced close needed, decoy never force-closed) |
| S5 (c) (re-pin) | test/e466-wave-done.test.mjs | S5: … (closed line after the window is gone, before close-finished and the next open) |
| S9 | — (device-or-person) | checklist `qa_reports/manual-verification_e466-conductor.md` gained *Amendment checks (S10–S12)* |

### Stand-in driver (test/fixtures/e466/harness.mjs)

`FakeDriver` gained the WindowDriver `close` action (recorded in `driver.closes`) and per-window behaviour knobs
(`onExit`: `vanish` default / `stay` / `background`; `stuck`; `ready`; `slashUnknown`: true / `"always"`), set per
window or via `driver.windowDefaults`. Text writes are buffered until the empty newline write submits them, as in a
real terminal. `exists` calls, window disappearance (`gone`), forced closes and every out/err line are put on the
timeline so tests assert order. The model was checked against the launcher's own `closeWindow` / `startSession`
(closed / not closed / `1` answer / resend bound / not-ready reason) before writing the tests.

### Open Interface Details (this round)

- `close` on a not-closed window: stderr `not closed integrator — window <id>`, exit 1, state file byte-identical
  (Build contract S10 states this; asserted in S11's test).
- S11 state check is byte-for-byte on `agc-conductor.json` (the contract says "not rewritten").
- S12 "host driver is the launcher's iTerm2 driver": compared by `String(createConductorHostDeps().driver.open) ===
  String(createItermDriver().open)` — no osascript is run.
- S12 refused.start asserted as `conductor: refused — integrator window <id>: <why>` with `<why>` from the launcher's
  constants (`RESEND_BOUND`, `READY_TIMEOUT_MS`).

### Red Reasons (this round)

- S2 — fixture holds the amended `sop.conductor.close` bullets; `content/skill-conductor.md` not amended yet (T-E466-15).
- S10 — wave-done sends its own `/exit` and prints `closed` without `closeWindow`: no `1` on the Background prompt,
  window still exists at the closed line.
- S11 — a window that survives the forced close is still reported closed and the next integrator opens (exit 0).
- S12 — the conductor's own start loop resends the old slash form on `Unknown command`; refused instead of falling
  back to `/agent-governance-mcp:integrator`.
- S3, S5, S7 re-pins: green before the build (behaviour-compatible / install-path fill already merged).
