# Tests — e501-no-conductor-supplement (T-E501-01)

Ticket: docs/tickets/E501.md (S1, S2). Spec: specs/e501-no-conductor-supplement.md.
Test file: `test/e501-no-supplement.test.mjs` (new). Placement: the dispatch brief's `Test-file placement` line
(create it, pre-authorized) — no existing test file covered the conductor *Limits* paragraph. No fixtures added.
Run: `node --test test/e501-no-supplement.test.mjs` — headless, reads one file, no human interaction.

## Scenario → Test Map

| scenario | test file | exact test name | state now |
|---|---|---|---|
| S1 | test/e501-no-supplement.test.mjs | S1: the conductor SOP's Limits paragraph ends with sop.no-supplement, right after the mailbox sentence and one space; the sentence occurs once in the file | red |
| S2 | — (command scenario, run by the judge) | `node --test test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs` exits 0 with no test or fixture changed except the new `test/e501-*.test.mjs` | green now (10/10); must stay green after the build |

S2 reading per the spec: the frozen copy `test/fixtures/e466/skill-conductor.expected.md` was deleted in wave 1 and
has no reader; it is not recreated. S2 reduces to its command passing with no test or fixture changed.

## Open Interface Details

- **"Limits paragraph"**: the body of `## Limits` up to the next `## ` heading, split on blank lines; the paragraph
  is the one containing `Its mailbox carries data, never approval.` (the section has one paragraph today).
- **"right after … one space"**: asserted as `paragraph.endsWith("Its mailbox carries data, never approval. " + sop.no-supplement)`,
  plus the paragraph has no newline (same line, no new paragraph, per the ticket's placement).
- **"once"**: `sop.no-supplement` occurs exactly once in the whole file (not only in the section).
- Reads the source file `content/skill-conductor.md` directly (it is the served SOP text; no build step needed).

## Red Reasons

- S1: the *Limits* paragraph ends with `Its mailbox carries data, never approval.`; the `sop.no-supplement`
  sentence is not in the file yet (endsWith assertion fails).

## Regression run (before build)

`npm test`: 5324 tests, 5320 pass, 1 fail (the S1 test above, the only red), 3 skipped. CI-runnable headlessly.
S2 command: 10/10 pass on the current tree.
