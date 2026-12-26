# e725-integrator-stop-mail

## Problem Statement
Under a conductor, the conductor's script can tell the human about an integrator only from the mail in the conductor's
mailbox. A step where the integrator stops and waits with no question to put is said in its own window only, so a human
who is away from the computer never learns of it. The mail of a question also does not say whether a timer runs for it,
so the human cannot be told until when an answer still counts.

## User Stories
- As a human away from the computer, I want every stop where the integrator waits for me to reach the conductor, so that
  no window waits unnoticed.
- As a human answering in unattended mode, I want the mail of a question with a timer to be marked, so that I can be told
  it has a time limit.

## Acceptance Criteria
Ticket: docs/tickets/E725.md

- S1
- S2
- S3

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.output.stop | `- **A stop that waits for the human under a conductor** (*Under a conductor*, Stage 3): when you stop and wait for the human with no question to put, send that stop to the conductor's mailbox with the same command, once for each stop, as a `type: question` with the subject `question` whose body says what stopped and what you wait for; without that mail the conductor cannot tell the human that this window waits.` | docs/tickets/E725.md, Context (the block quote, as one line without the `> ` mark) |
| doc.subject.timed.flag | `--re "question timed"` | docs/tickets/E725.md, S2 |
| doc.subject.timed | ``subject `question timed` `` | docs/tickets/E725.md, S2 verification |
| doc.subject.kept | ``keeps the subject `question` `` | docs/tickets/E725.md, S2 verification |
| doc.notice.mailed | `mailed to the conductor too` | docs/tickets/E725.md, S2 verification |
| doc.left.again | ``once more, with the subject `question` `` | docs/tickets/E725.md, S2 verification |

The rows that start with `doc.` are the fixed phrases that the S2 command searches for. The sentences around them follow
the three statements in the ticket's Context.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `content/skill-conductor.md`: the conductor's served text stays as it is.
- The conductor's script, which reads the word `timed` (ticket E723).
- A new type of mail, and a mail that says a question was answered or ruled on.
- Any change to the question bullet, or to a test that pins it.
- `docs/agent-map.md`.

## Dependencies / Prerequisites
- No ticket dependency. No open question.
- Lines 1–278 of `content/skill-integrator.md` and lines 1–205 of `docs/unattended-mode.md` stay the same as on the base,
  with nothing added there.
- *Output* in the integrator SOP: the question rule is the tail of the line that starts
  `- Everything else follows Constitution §1 brevity.` (line 278). The new bullet is its own line directly after it.
- *Asking and waiting* starts above line 205 in `docs/unattended-mode.md`; its new statements go below that line.
- The S3 command compares committed and working files against the merge base; run it after the commit.
- No architect hop: two text files and one test file, no data model or interface change.
- qa-engineer writes the S1 test first and lists it in `qa_reports/expected-red_e725-integrator-stop-mail.txt`.
  S2 and S3 are command scenarios and get no test file.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E725-01 | qa-engineer: S1 test, red first, with the expected-red list (at most 150 lines) | none | 1 | `test/e725-integrator-stop-mail.test.mjs` |
| T-E725-02 | sr-engineer: add the stop bullet to the integrator SOP after the question bullet, S1 (1 line) | T-E725-01 | 1 | `content/skill-integrator.md` |
| T-E725-03 | sr-engineer: the three statements in the unattended-mode doc below line 205, S2 and S3 (at most 30 lines) | T-E725-01 | 1 | `docs/unattended-mode.md` |
