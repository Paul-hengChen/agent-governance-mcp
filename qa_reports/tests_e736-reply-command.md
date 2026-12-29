# Test report: e736-reply-command

Test-file placement: the dispatch brief names both new files and pre-authorizes them, and names the usage line in `test/fixtures/e466/harness.mjs`. No other test file changed.

## Scenario → Test Map

| scenario | file | test |
|---|---|---|
| S1 | `test/e736-reply.test.mjs` | S1: reply stores the option picked for a mailed question as the human's ruling on its ticket, with the question in front, and tells the open integrator |
| S2 | `test/e736-reply.test.mjs` | S2: reply stores the recommended option of a question about a topic, in the manifest of the recorded run when the question names none |
| S3 | `test/e736-reply.test.mjs` | S3: take-answers marks a reply from outside in the cell 出處, moves it once, and writes the label nowhere |
| S4 | `test/e736-reply-events.test.mjs` | S4: every reply stored from outside is one reply line that says what was answered and by which label, and nothing else writes such a line |
| S5 | `test/e736-reply.test.mjs` | S5: reply ratifies exactly the rulings it names, whatever the last list showed, and stores nothing when one of them cannot be ratified |
| S6 | `test/e736-reply.test.mjs` | S6: reply overturns one ruling with its decision and its 改回 part as the text, and refuses a ruling that has no such part or has an answer |
| S7 | `test/e736-reply.test.mjs` | S7: reply stores that a person's check of a ticket or of named scenarios passed, only for checks that the list still shows as waiting |
| S8 | `test/e736-reply.test.mjs` | S8: reply works only where unattended mode, conductorAnswers and conductorEvents are on, and says which of them is missing |
| S9 | `test/e736-reply.test.mjs` | S9: reply refuses a mail that is no question of this run or whose line lacks what a reply needs, with one reason and exit 1 |
| S10 | `test/e736-reply.test.mjs` | S10: a mail takes one reply from outside, also when two arrive at the same moment |
| S11 | `test/e736-reply.test.mjs` | S11: reply refuses a timed question after its deadline and takes a question without a deadline however old it is |
| S12 | `test/e736-reply.test.mjs` | S12: reply refuses a choice for a question whose ticket or topic got a reply after the mail, as far as the store and the dates of the table can tell |
| S13 | `test/e736-reply.test.mjs` | S13: reply answers a wrong command line with the usage line or one sentence and exit 2, before it reads anything |
| S14 | `test/e736-reply.test.mjs` | S14: no line that reply prints holds the path of the primary checkout or of the home directory |
| S15 | none: `command` scenario, the judge runs the command of the ticket | — |
| S16 | none: `command` scenario, the judge runs the command of the ticket | — |
| S17 | none: `command` scenario, the judge runs the command of the ticket | — |
| S18 | none: `command` scenario, the judge runs the command of the ticket | — |
| S19 | none: `command` scenario, the judge runs the command of the ticket | — |
| S20 | `test/e736-reply.test.mjs` | S20: reply takes the manifest from the question's line or from --manifest, else from the recorded run, and refuses with exit 1 when there is none or it cannot be read |
| S21 | `test/e736-reply.test.mjs` | S21: with no integrator open, reply stores the reply and prints the line that answer prints there |
| S22 | `test/e736-reply.test.mjs` | S22: a reply stays stored with exit 0 when the mail to the open integrator cannot be written, and one line without a path of the machine says why |

S22 was added under `## Added during build` of the ticket: the blueprint names the case, and no scenario held it.

The fixture workspaces were checked with the commands that exist (`list`, `answer`) in temporary repositories: the rulings, the checks that wait, the open integrator, the mailbox file that cannot be written and every sentence that `reply` shares with `answer` come out as the tests expect. The parts of the tests that need `reply` itself have never run green, because nothing builds them yet.

Cases beyond the wording of a scenario, each decided by the Context of the ticket and held in the test of its scenario:

- S6: a ruling that `reply` itself overturned has an answer. S7: an automated scenario and an unknown one are no checks that wait; the ids of `--scenarios` may be separated by `,`, `、` or a space.
- S8: with the switch off, a state file that does not parse is not read, and all five choices get the line for every config of the scenario.
- S9: a question that stands only in the event file of the run before is no question of this run, and neither is a line of another type with that mail.
- S10: the mail stays answered after `take-answers` has moved the reply; two replies that both wait for the lock of the store, beside the two processes.
- S12: the second row of an overturn counts as a later reply; a moved reply whose row has a later date does not, with the cell 出處 in either form.
- S13: the longest token, label, ticket id and number that fit.
- S14: every choice against a store, a state file and a launch record that do not parse, the last also with a run recorded for another manifest.
- S21: with no run recorded, the wave comes from the launch record.

## Open Interface Details

None decided here: the ticket and the blueprint give every name, form and order. One place where the two can be read differently: `--accept <id> --scenarios <ids>` for a ticket with no check left. The ticket gives the reason about the ticket only for `--accept` without `--scenarios`, so S7 expects `<scenario> is no check of <id> that waits for a person`; the blueprint's list (*accept*: "none, or, with `scenarios`, the first named one") could be read as the other reason.

## Red Reasons

- `test/e736-reply.test.mjs` | S1: reply stores the option picked for a mailed question as the human's ruling on its ticket, with the question in front, and tells the open integrator: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S2: reply stores the recommended option of a question about a topic, in the manifest of the recorded run when the question names none: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S3: take-answers marks a reply from outside in the cell 出處, moves it once, and writes the label nowhere: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S5: reply ratifies exactly the rulings it names, whatever the last list showed, and stores nothing when one of them cannot be ratified: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S6: reply overturns one ruling with its decision and its 改回 part as the text, and refuses a ruling that has no such part or has an answer: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S7: reply stores that a person's check of a ticket or of named scenarios passed, only for checks that the list still shows as waiting: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S8: reply works only where unattended mode, conductorAnswers and conductorEvents are on, and says which of them is missing: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S9: reply refuses a mail that is no question of this run or whose line lacks what a reply needs, with one reason and exit 1: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S10: a mail takes one reply from outside, also when two arrive at the same moment: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S11: reply refuses a timed question after its deadline and takes a question without a deadline however old it is: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S12: reply refuses a choice for a question whose ticket or topic got a reply after the mail, as far as the store and the dates of the table can tell: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S13: reply answers a wrong command line with the usage line or one sentence and exit 2, before it reads anything: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S14: no line that reply prints holds the path of the primary checkout or of the home directory: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S20: reply takes the manifest from the question's line or from --manifest, else from the recorded run, and refuses with exit 1 when there is none or it cannot be read: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S21: with no integrator open, reply stores the reply and prints the line that answer prints there: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply.test.mjs` | S22: a reply stays stored with exit 0 when the mail to the open integrator cannot be written, and one line without a path of the machine says why: the script has no command reply yet: it prints the usage line and exits 2
- `test/e736-reply-events.test.mjs` | S4: every reply stored from outside is one reply line that says what was answered and by which label, and nothing else writes such a line: the script has no command reply yet: it prints the usage line and exits 2
- `test/e466-window-state.test.mjs` | S3: open --manifest <m> --wave 2 opens one window, sends the integrator prompt line then 接手 <manifest>，開始第 2 波次 with the launcher's send method and records the window id; close sends /exit to that window only: the usage line of the script does not name reply yet, the copy in test/fixtures/e466/harness.mjs does
- `test/e488-conductor-target.test.mjs` | E488 S3: open --record <record> --target nope on a remote without nope is refused with git fetch origin nope failed, opens no window, writes no state and exits 1; bad --target argv is a usage error: the usage line of the script does not name reply yet, the copy in test/fixtures/e466/harness.mjs does
- `test/e490-wave-done-host.test.mjs` | E490 S3: wave-done --pr-confirmed takes the pull-request fact as met and still checks the handoff fact; without it an unverifiable state and a failing handoff reply naming only the handoff fact: the usage line of the script does not name reply yet, the copy in test/fixtures/e466/harness.mjs does
- `test/e699-answer.test.mjs` | E699-S8: answer stores each kind of reply word for word, tells the open integrator without carrying the reply, and refuses what it cannot record: the usage line of the script does not name reply yet, the copy in test/fixtures/e466/harness.mjs does
- `test/e704-conductor-precheck.test.mjs` | S5: a record that stays in the primary checkout is not looked for on the target branch, and wrong arguments print the usage that names precheck and exit 2: the usage line of the script does not name reply yet, the copy in test/fixtures/e466/harness.mjs does
- `test/e726-conductor-start.test.mjs` | S9: start takes only a path of letters, digits, dot, underscore, hyphen and slash and a label of that kind, and answers anything else with one line and exit 2 before it does anything: the usage line of the script does not name reply yet, the copy in test/fixtures/e466/harness.mjs does
