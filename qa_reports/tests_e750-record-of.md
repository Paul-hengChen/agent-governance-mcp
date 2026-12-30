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
| S24 | `test/e750-record-of.test.mjs` | S24: a listing of the records that git ends with an error is one not-ready line with git's error, on the target branch and with local knowledge files, and never the answer that no approved record holds the ticket |
| S25 | `test/e750-record-of.test.mjs` | S25: with local knowledge files the script finds the record in a checkout whose list of Markdown files is longer than 1 MiB |
| S14 | none: `command` scenario, the judge runs the command of the ticket | — |
| S15 | none: `command` scenario, the judge runs the command of the ticket | — |
| S16 | none: `command` scenario, the judge runs the command of the ticket | — |
| S17 | none: `command` scenario, the judge runs the command of the ticket | — |
| S18 | none: `command` scenario, the judge runs the command of the ticket | — |
| S20 | none: `command` scenario, the judge runs the command of the ticket | — |

S21 to S25 are cases that the Context decides and no scenario covers. They are in the ticket under `## Added during build`.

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
- `test/e750-record-of.test.mjs` | S25: with local knowledge files the script finds the record in a checkout whose list of Markdown files is longer than 1 MiB: the list of paths is longer than the 1 MiB that the script's git runner takes, so git is killed and the answer is exit 1 with `not ready — exit 1`

## Ticket lines written

The `Verification:` lines of S1 to S13 and S19 in `docs/tickets/E750.md` name their tests, and S21 to S25 stand there under `## Added during build`. No other line of the ticket changed.

## After the review, round 1

- S24 is green on the present build: the behaviour exists and no test held it. It is not in the red-test manifest. That it can fail is shown with `agc trial` on scratch copies; the results are in the hand-off.
- S24 finds the call that lists the files by its output, which holds the record's path, and not by the name of the git command.
- S25 makes a list of 1.5 MiB, with about 1,900 files under long folder names, and takes about one second. A list only a little over 1 MiB would prove nothing: at 1.05 MiB git ended before Node stopped it, in 8 of 8 calls, and the answer was right; from 1.1 MiB on git was killed in 8 of 8 calls.
- Seen and not tested, because git does not end with an error there: when the object of the only approved record is missing from git's store, `git grep` prints `error: … unable to read …` on standard error, and `record-of` answers `no approved record holds ticket T1`.
- While reading the review's findings the test author also saw the look-up code. The scenarios come from the Context and the findings.
