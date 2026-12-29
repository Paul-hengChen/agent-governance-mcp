# Test report: e735-event-fields

Test-file placement: the dispatch brief names both files and pre-authorizes the new one. No fixture file was changed.

## Scenario → Test Map

| scenario | file | test |
|---|---|---|
| S1 | `test/e735-event-fields.test.mjs` | S1: a question line names when the question was asked, its manifest and its ticket, from the subject of the integrator's mail |
| S2 | `test/e735-event-fields.test.mjs` | S2: the topic of a question is the rest of the subject, a ticket leaves no topic, and of two equal words the first counts |
| S3 | `test/e735-event-fields.test.mjs` | S3: a word of the subject that is missing or does not fit leaves its field out, and the line is written all the same |
| S4 | `test/e735-event-fields.test.mjs` | S4: a list line names the numbers of the rulings without an answer and the checks that a person still has to make |
| S5 | none: `command` scenario, the judge runs the command of the ticket | — |
| S6 | none: `command` scenario, the judge runs the command of the ticket | — |
| S7 | none: `command` scenario, the judge runs the command of the ticket | — |
| S8 | `test/e735-event-fields.test.mjs` | S8: the first of two equal words counts when it does not fit too, an empty ticket leaves the topic, and a time that no calendar has is not read |
| S9 | `test/e735-event-fields.test.mjs` | S9: the checks stand in the order of the lanes, and a ticket whose every check is covered has no entry |

S8 and S9 were added under `## Added during build` of the ticket: cases that its Context decides and no scenario held.

Also changed: the whole-line expectations of `test/e723-conductor-events.test.mjs`, S3, S4, S8 and S9. Question lines whose mail has a readable time hold `asked`, the two without one do not, and `list` lines hold `rulings` and `checks`. The titles are unchanged.

Both files were also run once from temporary copies in which the new fields were taken out of the expected values: everything was green but S2, where a topic that holds the word `timed` still makes a timed question. So nothing but the missing behaviour makes these tests red.

## Open Interface Details

None: the ticket and the blueprint decide every name, form and order.

## Red Reasons

- `test/e735-event-fields.test.mjs` | S1: a question line names when the question was asked, its manifest and its ticket, from the subject of the integrator's mail: the question line has no asked, manifest, ticket or topic yet
- `test/e735-event-fields.test.mjs` | S2: the topic of a question is the rest of the subject, a ticket leaves no topic, and of two equal words the first counts: the question line has no asked, manifest, ticket or topic yet; the word `timed` inside a topic still gives a time limit
- `test/e735-event-fields.test.mjs` | S3: a word of the subject that is missing or does not fit leaves its field out, and the line is written all the same: the question line has no asked, manifest, ticket or topic yet
- `test/e735-event-fields.test.mjs` | S8: the first of two equal words counts when it does not fit too, an empty ticket leaves the topic, and a time that no calendar has is not read: the question line has no asked, manifest, ticket or topic yet
- `test/e735-event-fields.test.mjs` | S4: a list line names the numbers of the rulings without an answer and the checks that a person still has to make: the list line has no rulings and no checks yet
- `test/e735-event-fields.test.mjs` | S9: the checks stand in the order of the lanes, and a ticket whose every check is covered has no entry: the list line has no rulings and no checks yet
- `test/e723-conductor-events.test.mjs` | S3: every check writes a sign of life, and a question's whole text is written once, however often check prints it: the question line has no asked yet
- `test/e723-conductor-events.test.mjs` | S4: a mail whose subject holds timed is a question with a deadline of its time plus unattendedAfterMinutes, and every other question is the human's only: the question line has no asked yet
- `test/e723-conductor-events.test.mjs` | S9: every text has the primary checkout's path as <primary> and the home directory as ~: the question line has no asked yet
- `test/e723-conductor-events.test.mjs` | S8: the whole list that the script printed is one line, the human's when something waits and progress when nothing does: the list line has no rulings and no checks yet
