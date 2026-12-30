# Test report: e750-record-of

Test-file placement: the dispatch brief pre-authorizes new files `test/e750-*.test.mjs`; one was made, because no existing test file covers `record-of`. The usage line in `test/fixtures/e466/harness.mjs` has the new part, and nothing else in that file changed.

## Scenario → Test Map

| scenario | file | test |
|---|---|---|
| S1 | `test/e750-record-of.test.mjs` | S1: record-of names the one approved record that holds the ticket and every ticket of its wave table, in the order of the table, each with its wave and status |
| S2 | `test/e750-record-of.test.mjs` | S2: record-of reads the ticket files and the records on origin's default branch and not in the checkout, which stays as it is |
| S3 | `test/e750-record-of.test.mjs` | S3: record-of opens no window, sends no key and writes none of the conductor's files, whether it finds the record or answers not ready |
| S4 | `test/e750-record-of.test.mjs` | S4: record-of answers not ready for a ticket without a file, also when a record names it or its id begins with a hyphen |
| S5 | `test/e750-record-of.test.mjs` | S5: record-of names no record for a ticket that is not `not started` and gives the status as the file has it |
| S6 | `test/e750-record-of.test.mjs` | S6: a file that names the ticket and is no approved record of it is not found |
| S7 | `test/e750-record-of.test.mjs` | S7: with several approved records of the ticket record-of names each of them with its tickets, in the order of their paths, and chooses none |
| S8 | `test/e750-record-of.test.mjs` | S8: record-of answers a wrong command line with the usage line, and an id of another form with one sentence, with exit 2 and before it runs git |
| S9 | `test/e750-record-of.test.mjs` | S9: record-of says when it is outside a repository and when origin does not answer, and takes main where origin names no default branch |
| S10 | `test/e750-record-of.test.mjs` | S10: with local knowledge files record-of reads the tickets and the records in the working tree, without the files that git ignores, and with local artifacts alone it reads the target branch |
| S11 | `test/e750-record-of.test.mjs` | S11: record-of finds the ticket's file by its id field in the configured ticket directory, takes ids of any script, and hands no id to git |
| S12 | `test/e750-record-of.test.mjs` | S12: record-of prints one line for each item, with one blank for a line break, <primary> for the primary checkout's path and ~ for the home directory |
| S13 | `test/e750-record-of.test.mjs` | S13: a fetch that throws is one not-ready line with the error's text and its paths marked, and no exception leaves record-of |
| S19 | `test/e750-record-of.test.mjs` | S19: in every state in which start answers not ready for the ticket's record, record-of still names it with the same lines and changes nothing |
| S21 | `test/e750-record-of.test.mjs` | S21: an unexpected error at any call of git from the look for the target branch on is one not-ready line, exit 1 and no record |
| S22 | `test/e750-record-of.test.mjs` | S22: record-of finds a record that start takes whatever script its path is in, with CRLF line ends and a wave table without blanks, and under a person's own git settings |
| S23 | `test/e750-record-of.test.mjs` | S23: with local knowledge files a tracked record that is gone from the working tree is none |
| S14 | none: `command` scenario, the judge runs the command of the ticket | — |
| S15 | none: `command` scenario, the judge runs the command of the ticket | — |
| S16 | none: `command` scenario, the judge runs the command of the ticket | — |
| S17 | none: `command` scenario, the judge runs the command of the ticket | — |
| S18 | none: `command` scenario, the judge runs the command of the ticket | — |
| S20 | none: `command` scenario, the judge runs the command of the ticket | — |

S21 to S23 are cases that the Context decides and no scenario covers. They are not in the ticket yet, see *Ticket lines not written*.

The parts of the tests that need the command have never run green, because nothing builds it yet. The fixtures were checked with the assertions on the answer of `record-of` switched off in a scratch copy: every other assertion held for each test but S21, which needs the calls of git of the built command. Among them are that `start` is refused for the named reason in each of the six states of S19, and that `start` takes the record of S22.

Cases beyond the wording of a scenario, each decided by the Context and held in the test of its scenario:

- S3: the checkout stays as it was, for both answers.
- S6: at the end an approved record in the same place is found, so the eight answers before it are not empty ones.
- S7: beside the two approved records stand a draft without an approval that holds the ticket and an approved record of another ticket; neither is named or counted.
- S8: an id that ends in a line break.
- S11: only origin has the config with the ticket directory; a ticket whose file has the name of another is found by its id field. For every id but `7`, which a commit hash can hold, no argument of git holds the id, composed or not.
- S12: the target line has its paths marked too.
- S19: for the sixth state origin has moved as well, since `start` is refused only when the two have parted.

## Open Interface Details

None decided here: the ticket gives every name, line and order.

## Red Reasons

- `test/e750-record-of.test.mjs` | S1: record-of names the one approved record that holds the ticket and every ticket of its wave table, in the order of the table, each with its wave and status: today record-of is no command: it prints the usage line and exits 2, so neither the record nor a ticket line is printed
- `test/e750-record-of.test.mjs` | S2: record-of reads the ticket files and the records on origin's default branch and not in the checkout, which stays as it is: today record-of is no command: it prints the usage line and exits 2, so the record merged on origin is not named
- `test/e750-record-of.test.mjs` | S3: record-of opens no window, sends no key and writes none of the conductor's files, whether it finds the record or answers not ready: today record-of is no command: it prints the usage line and exits 2, so the answer for T1 is not exit 0 with the record; the parts on windows and files alone would pass
- `test/e750-record-of.test.mjs` | S4: record-of answers not ready for a ticket without a file, also when a record names it or its id begins with a hyphen: today record-of is no command: it prints the usage line and exits 2, so no reason is printed
- `test/e750-record-of.test.mjs` | S5: record-of names no record for a ticket that is not `not started` and gives the status as the file has it: today record-of is no command: it prints the usage line and exits 2, so no reason with the status is printed
- `test/e750-record-of.test.mjs` | S6: a file that names the ticket and is no approved record of it is not found: today record-of is no command: it prints the usage line and exits 2, so the reason of a missing approved record is not printed
- `test/e750-record-of.test.mjs` | S7: with several approved records of the ticket record-of names each of them with its tickets, in the order of their paths, and chooses none: today record-of is no command: it prints the usage line and exits 2, so the two records are not named
- `test/e750-record-of.test.mjs` | S8: record-of answers a wrong command line with the usage line, and an id of another form with one sentence, with exit 2 and before it runs git: today record-of is no command: it prints the usage line and exits 2, so the right command line does not exit 0, and the sentence about the id does not exist
- `test/e750-record-of.test.mjs` | S9: record-of says when it is outside a repository and when origin does not answer, and takes main where origin names no default branch: today record-of is no command: it prints the usage line and exits 2, so none of the four answers is given
- `test/e750-record-of.test.mjs` | S10: with local knowledge files record-of reads the tickets and the records in the working tree, without the files that git ignores, and with local artifacts alone it reads the target branch: today record-of is no command: it prints the usage line and exits 2, so the record of the working tree is not named
- `test/e750-record-of.test.mjs` | S11: record-of finds the ticket's file by its id field in the configured ticket directory, takes ids of any script, and hands no id to git: today record-of is no command: it prints the usage line and exits 2, so no id is found
- `test/e750-record-of.test.mjs` | S12: record-of prints one line for each item, with one blank for a line break, <primary> for the primary checkout's path and ~ for the home directory: today record-of is no command: it prints the usage line and exits 2, so no line with the marked paths is printed
- `test/e750-record-of.test.mjs` | S13: a fetch that throws is one not-ready line with the error's text and its paths marked, and no exception leaves record-of: today record-of is no command: it prints the usage line and exits 2, so the fetch is never called
- `test/e750-record-of.test.mjs` | S19: in every state in which start answers not ready for the ticket's record, record-of still names it with the same lines and changes nothing: today record-of is no command: it prints the usage line and exits 2, so the record is not named in the first state; the parts on what stays alone would pass
- `test/e750-record-of.test.mjs` | S21: an unexpected error at any call of git from the look for the target branch on is one not-ready line, exit 1 and no record: today record-of is no command: it prints the usage line and exits 2, so git is never called
- `test/e750-record-of.test.mjs` | S22: record-of finds a record that start takes whatever script its path is in, with CRLF line ends and a wave table without blanks, and under a person's own git settings: today record-of is no command: it prints the usage line and exits 2, so the record is not named
- `test/e750-record-of.test.mjs` | S23: with local knowledge files a tracked record that is gone from the working tree is none: today record-of is no command: it prints the usage line and exits 2, so the record that is left is not named
- `test/e466-window-state.test.mjs` | S3: open --manifest <m> --wave 2 opens one window, sends the integrator prompt line then 接手 <manifest>，開始第 2 波次 with the launcher's send method and records the window id; close sends /exit to that window only: the test compares a printed usage line with the copy in the fixture, which names `record-of` before the script does
- `test/e488-conductor-target.test.mjs` | E488 S3: open --record <record> --target nope on a remote without nope is refused with git fetch origin nope failed, opens no window, writes no state and exits 1; bad --target argv is a usage error: the test compares a printed usage line with the copy in the fixture, which names `record-of` before the script does
- `test/e490-wave-done-host.test.mjs` | E490 S3: wave-done --pr-confirmed takes the pull-request fact as met and still checks the handoff fact; without it an unverifiable state and a failing handoff reply naming only the handoff fact: the test compares a printed usage line with the copy in the fixture, which names `record-of` before the script does
- `test/e699-answer.test.mjs` | E699-S8: answer stores each kind of reply word for word, tells the open integrator without carrying the reply, and refuses what it cannot record: the test compares a printed usage line with the copy in the fixture, which names `record-of` before the script does
- `test/e704-conductor-precheck.test.mjs` | S5: a record that stays in the primary checkout is not looked for on the target branch, and wrong arguments print the usage that names precheck and exit 2: the test compares a printed usage line with the copy in the fixture, which names `record-of` before the script does
- `test/e726-conductor-start.test.mjs` | S9: start takes only a path of letters, digits, dot, underscore, hyphen and slash and a label of that kind, and answers anything else with one line and exit 2 before it does anything: the test compares a printed usage line with the copy in the fixture, which names `record-of` before the script does
- `test/e736-reply.test.mjs` | S13: reply answers a wrong command line with the usage line or one sentence and exit 2, before it reads anything: the test compares a printed usage line with the copy in the fixture, which names `record-of` before the script does

## Ticket lines not written

The dispatch brief does not list `docs/tickets/E750.md` among the files this role may change, so the ticket is unchanged. These lines are due there.

Replace `Verification: automated test`:

- S1: `- Verification: test test/e750-record-of.test.mjs — S1: record-of names the one approved record that holds the ticket and every ticket of its wave table, in the order of the table, each with its wave and status`
- S2: `- Verification: test test/e750-record-of.test.mjs — S2: record-of reads the ticket files and the records on origin's default branch and not in the checkout, which stays as it is`
- S3: `- Verification: test test/e750-record-of.test.mjs — S3: record-of opens no window, sends no key and writes none of the conductor's files, whether it finds the record or answers not ready`
- S4: `- Verification: test test/e750-record-of.test.mjs — S4: record-of answers not ready for a ticket without a file, also when a record names it or its id begins with a hyphen`
- S5: ``- Verification: test test/e750-record-of.test.mjs — S5: record-of names no record for a ticket that is not `not started` and gives the status as the file has it``
- S6: `- Verification: test test/e750-record-of.test.mjs — S6: a file that names the ticket and is no approved record of it is not found`
- S7: `- Verification: test test/e750-record-of.test.mjs — S7: with several approved records of the ticket record-of names each of them with its tickets, in the order of their paths, and chooses none`
- S8: `- Verification: test test/e750-record-of.test.mjs — S8: record-of answers a wrong command line with the usage line, and an id of another form with one sentence, with exit 2 and before it runs git`
- S9: `- Verification: test test/e750-record-of.test.mjs — S9: record-of says when it is outside a repository and when origin does not answer, and takes main where origin names no default branch`
- S10: `- Verification: test test/e750-record-of.test.mjs — S10: with local knowledge files record-of reads the tickets and the records in the working tree, without the files that git ignores, and with local artifacts alone it reads the target branch`
- S11: `- Verification: test test/e750-record-of.test.mjs — S11: record-of finds the ticket's file by its id field in the configured ticket directory, takes ids of any script, and hands no id to git`
- S12: `- Verification: test test/e750-record-of.test.mjs — S12: record-of prints one line for each item, with one blank for a line break, <primary> for the primary checkout's path and ~ for the home directory`
- S13: `- Verification: test test/e750-record-of.test.mjs — S13: a fetch that throws is one not-ready line with the error's text and its paths marked, and no exception leaves record-of`
- S19: `- Verification: test test/e750-record-of.test.mjs — S19: in every state in which start answers not ready for the ticket's record, record-of still names it with the same lines and changes nothing`

Append under `## Added during build`:

````markdown
### S21 — An unexpected error at a later call of git

- Given an approved record holds the ticket `T1`, which is `not started`, and one call of git, from the look for the target branch on, throws an error whose text holds the path of the primary checkout and a line break
- When `record-of --ticket T1` runs, once for each of these calls
- Then each prints one `not ready — ` line with the error's text on one line and `<primary>` in the place of the path, names no record and exits 1
- Verification: test test/e750-record-of.test.mjs — S21: an unexpected error at any call of git from the look for the target branch on is one not-ready line, exit 1 and no record
- Added: the test author, 2026-12-30, the Context says that an error the command does not expect is one line and exit 1, and S13 covers only the call that fetches

### S22 — A record in any form that `start` takes

- Given an approved record of the ticket `T1` at `文件/討論-01.md`, with CRLF line ends and a wave table without blanks around its cells, on the target branch, or untracked in the primary checkout under `"knowledge": "local"`, and git settings of the person that change what git prints or how it searches (`color.ui`, `core.quotePath`, `grep.*`, `status.showUntrackedFiles`)
- When `record-of --ticket T1` runs
- Then it exits 0 and names the record by the path that `start` takes, and a `start` with that path opens a run
- Verification: test test/e750-record-of.test.mjs — S22: record-of finds a record that start takes whatever script its path is in, with CRLF line ends and a wave table without blanks, and under a person's own git settings
- Added: the test author, 2026-12-30, the Context counts every record that `start` takes and reads without a fault, and no scenario has one in another script, with CRLF line ends or under such settings

### S23 — Local knowledge files: a tracked record that is gone from the working tree

- Given `"knowledge": "local"` and two tracked records of the ticket `T1`, one of which is deleted in the working tree only
- When `record-of --ticket T1` runs, and again after the second is deleted too
- Then the first call exits 0 and names the record that is left, and the second exits 1 with the reason `no approved record holds ticket T1`
- Verification: test test/e750-record-of.test.mjs — S23: with local knowledge files a tracked record that is gone from the working tree is none
- Added: the test author, 2026-12-30, the Context says that under `"knowledge": "local"` the records are read as they are in the working tree, and no scenario has a tracked file that is gone from it
````
