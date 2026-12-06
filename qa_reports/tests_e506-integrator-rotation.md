# Tests — e506-integrator-rotation (T-E506-01)

Author: qa-engineer (opus), 2026-12-06. Ticket `docs/tickets/E506.md` S1–S8; spec `specs/e506-integrator-rotation.md`
(Copy / Strings, decisions 1–4, constraints C1–C8). Tests commit: `ec2c8eff`.

## Test-file placement
Brief's `Test-file placement` line acted on: new file `test/e506-integrator-rotation.test.mjs` (creation
pre-authorized; spec decision 3) for S1–S7; existing `test/e466-integrator-sop.test.mjs` for S8 (one assertion line
changed, title byte-for-byte unchanged; spec decision 4).

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e506-integrator-rotation.test.mjs | S1: the served conductor SOP's Loop has a Rotation step for a rotate report between Wave-done report and Last wave, checking state and the handoff before close then open, without human approval |
| S2 | test/e506-integrator-rotation.test.mjs | S2: the served integrator SOP has a Rotation (under a conductor) section directly before Take-over whose steps write the handoff, check it (exit 0 only) and send a rotate report to the conductor's mailbox, in that order |
| S7 | test/e506-integrator-rotation.test.mjs | S7: the served conductor SOP's Rotation step retries a failed close or a refused open at a later watch expiry, at most 2 more times each, treats integrator gone as expected meanwhile, and tells the human only when retries are used up |
| S6 | test/e506-integrator-rotation.test.mjs | S6: the served integrator SOP's rotation section says to send no rotate in wave 1, since the new integrator could not be opened before the wave's pull request merges |
| S3 | test/e506-integrator-rotation.test.mjs | S3: the served integrator SOP's rotation section re-runs handoff --check at the next watch expiry, rewrites and re-sends rotate on a non-zero exit, and drops the rotation after two unanswered rotate reports |
| S4 | test/e506-integrator-rotation.test.mjs | S4: the served integrator SOP's rotation section says the old launcher run ends with its window and the new integrator re-runs the launcher after Take-over only to take over polling, dispatching no lane again |
| S5 | test/e506-integrator-rotation.test.mjs | S5: every line this ticket adds or changes in the shipped conductor and integrator SOP files holds no URL, no agc-repo-only path, no bare ticket id and no version label |
| S8 | test/e466-integrator-sop.test.mjs | S8: the integrator SOP reports wave-done to the conductor's mailbox at the waveDoneAt moment, carries pr-open waiting lanes itself, and no longer re-runs the launcher after a usage limit resets |

No `command` or device-or-person scenario: every scenario is automated.

## Open Interface Details
- **Served vs raw text.** S1–S4, S6, S7 read the served prompt (`buildPromptForRole` from `dist/prompts/build.js`,
  as `test/e507-iterm-timeout.test.mjs` does). The served text fills `<agc install>` with the install root
  (`dist/prompts/install-root.js` `INSTALL_ROOT`); the tests map that root back to `<agc install>` so the frozen
  strings compare byte for byte. S5 reads the raw `content/` files: the text that ships to adopters (the served
  text holds a local absolute path by design, which is not what S5 is about).
- **Locators.** Conductor: the `## Loop` section, the single line opening `4. **Rotation**`, its next line (the retry
  sub-bullet), and the line opening `5. **Last wave**`. Integrator: the single line equal to
  `## Rotation (under a conductor)` up to the next `## ` heading, which must be `## Take-over…`.
- **S2 freezes the whole new section** (heading through trailing blank, decision 2 layout). It consists only of
  Copy / Strings entries, so it freezes nothing beyond the spec's strings (C6). The conductor `## Limits` section
  and every other existing section are not frozen; only the renumbered Last wave line is checked (its text after
  the number is the unchanged current text).
- **S5 scope.** The added/changed lines: conductor step 4, its sub-bullet, the renumbered step 5, and every
  non-blank line of the integrator rotation section. Each is checked for `https?://`, `/\bE\d{2,4}[a-z]?\b/`,
  `/\bv\d+\.\d+/`, and `docs/discussions/`, `docs/tickets/`, `specs/`, `tools/`, `scripts/` (after removing
  `<agc install>/scripts/`). S5 also confirms every Copy / Strings entry is present in those lines.
- **Ticket Verification lines not rewritten.** SOP step 6 asks to replace each scenario's `Verification: automated
  test` line in the ticket file, but `docs/tickets/E506.md` is not in the ticket's `allowed paths` (C8: an edit
  off the allowed paths is a batch-lane stop). Left unchanged; the map above carries the test names instead.

## Trial against the spec's build (scratch copy, not the worktree)
`git archive HEAD` into a scratch directory, the Copy / Strings applied per decisions 1–2 by script, then
`node --test test/e506-integrator-rotation.test.mjs test/e466-integrator-sop.test.mjs`: 8/8 pass. So the tests go
green on exactly the spec's text and contain no wording the spec does not freeze.

## Suite results (after commit `ec2c8eff`, tracked tree clean)
Command: `npm test` (prebuild + `node --test test/*.test.mjs`).

suite-result: 5311/5323 pass, 9 fail, 3 skipped, 0 cancelled.

The 9 reds are exactly `qa_reports/expected-red_e506-integrator-rotation.txt`:
- `test/e506-integrator-rotation.test.mjs`: S1, S2, S3, S4, S5, S6, S7 (7 new tests)
- `test/e466-integrator-sop.test.mjs`: S8 (re-baselined)
- `test/e513-ticket-rules.test.mjs`: S12 (C2: its `agc trial` run executes the re-baselined e466 S8 on the
  committed tree; not edited)

No other test changed state; no compile/type error (build gate: tests are `.mjs`, `tsc` prebuild passed).
CI runnability: the suite runs headless, no human interaction.

## Red Reasons
- e506 S1: `content/skill-conductor.md` Loop has no `4. **Rotation**` step; Last wave is still step 4.
- e506 S2: `content/skill-integrator.md` has no `## Rotation (under a conductor)` section.
- e506 S7: no Rotation step, so no retry sub-bullet.
- e506 S6: no rotation section, so no wave-1 paragraph.
- e506 S3: no rotation section, so no integrator retry paragraph.
- e506 S4: no rotation section, so no launcher paragraph.
- e506 S5: the locators find neither the conductor Rotation step nor the integrator rotation section in `content/`.
- e466 S8: the re-baselined heading assertion expects `["## Rotation (under a conductor)"]`; the SOP has none.
- e513 S12: its `agc trial` run on the committed tree runs e466 S8, red as above; green once T-E506-02 is committed.
