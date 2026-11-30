# Tests — e468-slash-fallback (T-E477-01)

Ticket: `docs/tickets/E477.md` S1–S4. Spec: `specs/e468-slash-fallback.md`. Rulings: Q8 (new form), Q14 (A2-17 and
harness may change). Test-file placement: dispatch brief's `Test-file placement` line — new
`test/e477-slash-fallback.test.mjs` (pre-authorized), plus edits to `test/fixtures/e443b/harness.mjs` and
`test/e443b-window.test.mjs` A2-17 only.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e477-slash-fallback.test.mjs | S1: unknown old form switches to the new form — the next slash line after an old-form Unknown command is /agent-governance-mcp:teamwork |
| S2 | test/e477-slash-fallback.test.mjs | S2: the prompt follows a slash line that worked — the lane prompt is sent once, after the accepted new form |
| S3 | test/e477-slash-fallback.test.mjs | S3: both forms unknown still ends in a bounded failure — 1 old-form send + 3 new-form resends, then start-failed |
| S4 | test/e477-slash-fallback.test.mjs | S4: the start routine takes the prompt name — startSession(..., 'integrator') sends /mcp__agent-governance-mcp__integrator, then /agent-governance-mcp:integrator |
| (Q14 re-pin) | test/e443b-window.test.mjs | A2-17: … > always Unknown command: … ; A2-17: … > one Unknown command, then accepted: … |

No scenario is command or device-or-person; all four are automated.

## Open Interface Details

- **Prompt name parameter**: `startSession(driver, clock, windowId, prompt, promptName = "teamwork")` — a trailing
  optional positional parameter. Reason: the launcher's existing call `startSession(driver, clock, windowId, prompt)`
  stays unchanged and keeps `teamwork`; positional matches the routine's existing all-positional style.
- **Slash forms as builders**: exported `oldSlashLine(promptName)` → `/mcp__agent-governance-mcp__<promptName>` and
  `newSlashLine(promptName)` → `/agent-governance-mcp:<promptName>`; `SLASH_LINE` stays exported and unchanged
  (`=== oldSlashLine("teamwork")`). Reason: the prompt name varies (E466 integrator), so a constant per form cannot
  serve; keeping `SLASH_LINE` leaves every existing reader green.
- **Resend rule** (planner decision, pinned by S1/S3/A2-17): first send old form; every resend after a new
  `Unknown command` is the new form; bound `RESEND_BOUND` (3), reason `Unknown command after 3 resends`, 10 s gap.
- **Harness switch**: `FakeDriver.unknownOnNewSlash` (Map lane → budget, default 0 = always accepted), counted
  separately from `unknownOnSlash`. `unknownOnSlash` now matches the old form for any prompt name (a write starting
  `/mcp__agent-governance-mcp__` with no whitespace); its answer line is `  ⎿ Unknown command: <slash line>`, which for
  `teamwork` is byte-identical to `SIG.unknown`. Every other write unchanged.
- A2-17 defines the new-form literal locally inside the test (no import-list change) so nothing outside A2-17 moves.
- Security smoke: the prompt name is a caller-supplied internal identifier (launcher: `teamwork`, conductor:
  `integrator`), not user input; no boundary-input scenario is decided by the ticket, so none is pinned.

## Red Reasons

- S1, S2, S3: `startSession` resends the old form after `Unknown command`; the new form is never sent (assertion).
- S4: `L.oldSlashLine is not a function` — builders and the prompt-name parameter are not built yet.
- A2-17 (both sub-tests that changed): pins new-form resends; current code resends the old form (assertion).
- A2-17 third sub-test ("no ready marker within 120 s") is unchanged and green.

## CI Runnability

Headless: `node --test`, stand-in driver and fake clock, temp git repos; no iTerm2 or human interaction.
