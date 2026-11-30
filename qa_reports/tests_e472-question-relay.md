# Tests — e472-question-relay (E474, T-E474-01)

Test-file placement: dispatch brief's `Test-file placement` line (creation of `test/e474-question-relay.test.mjs` pre-authorized) — branch acted on: new file, pre-authorized. No `test/fixtures/e474/**` needed (S2 reuses `test/fixtures/e466/harness.mjs`).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e474-question-relay.test.mjs | S1 — The integrator also sends its question to the conductor: the Output rule sends every question for the human to the conductor's mailbox as type: question holding the question text, and restates an unanswered one in plain text before stopping |
| S2 | test/e474-question-relay.test.mjs | S2 — The conductor script names the waiting window: with integrator window 42 open and one type: question message in the conductor's mailbox, check prints that window 42 is waiting for an answer, with the question text |
| S3 | test/e474-question-relay.test.mjs | S3 — The conductor SOP notifies the human: on a waiting-for-answer line the conductor notifies the human with the window id and the question, and does not answer the question itself |

S1 / S3 read the composed `integrator` / `conductor` prompts (registered `PROMPT_REGISTRY` entries via `buildPromptForRole`), compared against the spec Copy after `fillInstallRoot` (dist/prompts/install-root.js), plus the raw SOP files (verbatim insert, line counts 269 / 41). S2 runs `runConductorCli(["check"], deps, primary)` with the e466 stand-in deps (window id 42 obtained by setting the FakeDriver's `nextId` before `open`), and also checks: control output with no question = `[OUT.ok(1, "42")]`; read-only (state file, to-lane.md, to-integrator.md bytes unchanged); repeated check prints again; whitespace collapse + 1-based index fallback for a missing `seq`; a question below `reportFloor` (sent before the window opened) prints nothing; no waiting line once the window is gone.

Pre-check (scratch copy of the tree, spec inserts applied to content/ there, never in this tree): S1 and S3 green; e428, e466-prompt, e466-integrator-sop, e443b-served-text, e285, e472-integrator-merge, e473, e469 all green (43/43).

## Re-pins (human rulings 2026-11-30)
- `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha`: 9cb24fd6… → 5e573e60cb83e0934d3d06060ddfcf9fbbc577f96c857cec6d543a9e176386b0 (current file + `sop.output.question` appended to line 267, C-IN1 removed), with the spec's re-pin comment. Old hash reproduced from the current file before re-pinning.
- `test/fixtures/e466/skill-conductor.expected.md`: current `content/skill-conductor.md` (which equalled the old fixture) with `sop.watch.question` appended after `then re-arm from the printed baseline.` on line 15. No assertion in `test/e466-*.test.mjs` changed.

## Open Interface Details
- The S2 question message is written in the `mailbox-watch.mjs --send` block format (`seq`, `from: integrator`, `type: question`, `re: question`, `time`, `hop: —`), matching the integrator SOP's send command.
- Window id 42 comes from a real `open` with the FakeDriver's `nextId = 42` (state written by the conductor itself, not by hand), so `windowId` is the string `"42"` the driver returns.

## Red Reasons
- S1: the integrator SOP's Output bullet lacks `sop.output.question` (T-E474-02).
- S2: `conductorCheck` alive branch prints no `e474.check-waiting` line (T-E474-03).
- S3: the conductor SOP's Loop step 2 lacks `sop.watch.question` (T-E474-04).
- e428 AC6, AC12: re-pinned base hash includes the not-yet-made Output insert (T-E474-02).
- e466-prompt S2: re-pinned fixture includes the not-yet-made Loop step 2 insert (T-E474-04).

CI runnability: headless, no human interaction.
