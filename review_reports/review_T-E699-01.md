# Review — T-E699-01

covers: T-E699-01, T-E699-02, T-E699-03, T-E699-04, T-E699-05, T-E699-06, T-E699-07, T-E699-08, T-E699-09, T-E699-10

## Summary
`scripts/conductor.mjs` gains `list`, `cap`, `answer` and `take-answers` (new `tools/unattended.ts`, wiring in `tools/conductor.ts`), one more line of `state` and a warning of `open`; five new test files and the shared harness.

## AC Completeness
S1 — implemented — tools/unattended.ts:330 `rulingLines`
S2 — implemented — tools/unattended.ts `answerIn`, `unanswered`
S3 — implemented — tools/unattended.ts `readLedger`; the key is resolved in tools/conductor.ts `conductorUnattended`
S4 — implemented — tools/unattended.ts `waitingLines`, `coveredScenarios`, `questionsLeftToTheHuman`
S5 — implemented — tools/unattended.ts `pendingItems`
S6 — implemented — tools/unattended.ts `cap`, `agentRulingsInARow`
S7 — implemented — tools/unattended.ts `rowsOf`, `readListed`
S8 — implemented — tools/unattended.ts `answer`, `rowsOf`; tools/conductor.ts `parseReply`
S9 — implemented — tools/unattended.ts `noIntegratorLine`; tools/conductor.ts:821 `integratorOpen`
S10 — implemented — tools/unattended.ts `takeAnswers`, `insertAfterLine`
S11 — implemented — tools/conductor.ts `conductorOpen`, `mergesWaitForAPerson`
S12 — implemented — tools/conductor.ts `conductorState`
S13 — implemented — tools/unattended.ts `listTicket`
S14 — implemented — tools/unattended.ts `readDecisionsTable`
S15 — implemented — tools/unattended.ts `coveredScenarios`

## Correctness
optional — tools/unattended.ts:233 — a malformed ruling with no "：" before its first part (`裁決 T1；依據：…`) is read as being on `T1；依據`, so its overturn stores a second row `裁決 T1；依據：<reply>`, on which the launcher resumes nothing. `fanout.mjs validate` refuses such a manifest, and the literal reading rule of the spec allows it; `readAgentDecision(...).subject` would give `T1`.
optional — tools/unattended.ts:539 — when the mail fails after the reply was stored, `answer` exits 1 with a line that begins `conductor: refused`, below `recorded as reply #1: …`. The reply is kept and `list` shows it, so nothing is lost; a repeat gives a second reply. A wording that says the reply is stored would be clearer.
recommended — test/e699-answer.test.mjs — no test gives a reply for one manifest while the run and its open window belong to another one; removing the check at tools/conductor.ts:823 leaves all 15 tests green. The code is right: such a reply prints the open command and mails nobody (tried in a fixture repository). No scenario names the case.
optional — test/e699-waiting.test.mjs — two spec-decided corners of the covered scenarios have no test: a later simulated acceptance that is itself overturned before the older one, with a partial acceptance between, and a row that only mentions `模擬驗收 …` inside its text. Both behave as the spec says (tried in a fixture repository).
optional — test/e699-take-answers.test.mjs — the manifest's file mode is kept by the code (0640 stays 0640) and pinned by no test.

The three behaviours that the ticket leaves open are accepted: `list --ticket` on a topic that only a stored reply names is refused, as S13 and the spec ask for a row of the manifest; the failed mail, see above; a `模擬驗收` row that lacks a part covers the scenarios it names, as rows are read by their beginning, and section one shows the row in full for the human to overturn.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1 to S15 are implemented and tested on the command's public interface, and no finding blocks it.
