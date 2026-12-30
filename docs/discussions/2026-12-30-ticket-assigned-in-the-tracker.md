# A run that starts when a ticket is assigned in the tracker

Spec-workshop run, 2026-12-30. Every question has a ruling (Q1 to Q8), one ticket is cut (E750), and the human
approved the cut (*Approval*).

This is the third of the four records of the second version of the run bot (Q4 of
`docs/discussions/2026-12-27-tmux-window-driver.md`). The first was tmux and Linux, the second the answers in the chat
program. One thing gets a record of its own after this one: Teams.

Source: the human's request in this session (B1); the record of the first version,
`docs/discussions/2026-12-27-start-command-and-conductor-events.md`; the record of the tmux windows, whose Survey holds
a part on a ticket assigned in the tracker; the record of the answers in the chat program,
`docs/discussions/2026-12-29-answers-in-the-chat-program.md`; the record of the trial of E737,
`docs/discussions/2026-12-30-e737-real-window-trial.md`; and the human's discussion report of 2026-12-26 and
2026-12-27, an untracked draft in the primary checkout. Line numbers are those of `main` @ `77b8f04d`.

## Survey

### What the earlier records settled

- **What may run.** Only tickets of a record that the human approved in spec-workshop; the program pulls no item from
  a tracker and cuts no ticket (B1 of the first record,
  `docs/discussions/2026-12-27-start-command-and-conductor-events.md:187`).
- **What starts a run.** A person assigns it: the human names the one discussion record to run, and an approval starts
  nothing (B2 there, `:188`).
- **The guards of a start** (B3 there, `:189`): only user ids on the outside program's list count; the command carries
  only the record's path; the path goes to the script as data; the reply says who started which record. agc itself
  checks nobody, and a start by the command counts as the human's start (`docs/bridge-contract.md:31-39`).
- **Where the outside program is.** In another repository; agc is tied to no chat program (B10 there, `:196`).
  Whatever is decided must work in every repository that uses agc (B12 there, `:198`).
- **The order of the four things** (Q4 of the tmux record, `docs/discussions/2026-12-27-tmux-window-driver.md:334`):
  tmux and Linux; answers in the chat program; a ticket assigned in the tracker; Teams.
- **The account of a bot** is left out of this version (Q2 of the tmux record, `:331`): it gets a discussion of its
  own once the machine in the cloud and the account exist.
- **What is built.** The tickets of the answers in the chat program are `done` (`docs/tickets/E735.md:8`,
  `docs/tickets/E736.md:8`, `docs/tickets/E737.md:8`) and merged (pull request #553). The human tried E737 on real
  windows of iTerm2 (`docs/discussions/2026-12-30-e737-real-window-trial.md:39`); what that trial found is E749, `done`
  and merged (`docs/tickets/E749.md:8`, pull request #557). Not tried there: windows of tmux, `--ratify`, `--overturn`
  and `--mail` (`:42-43`). None of the four tickets is released: the latest release is v6.5.0 (`gh release list`), and
  they were merged after it (`git log v6.5.0..HEAD --merges`).
- **An open pull request.** Pull request #554 holds the tickets E738 to E748 of an approved record; on 2026-12-30 it
  is a draft and in conflict (`gh pr view 554`). So the next free ticket number is E750, and the documents of this run
  will collide with that pull request's in the backlog and in the map's rulings index, as those of E749 did
  (`docs/discussions/2026-12-30-e737-real-window-trial.md:193`).
- **The outside program** is in another repository. Nothing in this repository shows how far it is.

### How a run is named and started today

- **The start command takes a record** and nothing else: `start --record <record> [--by <label>]`
  (`tools/conductor.ts:38-39`, `docs/bridge-contract.md:10-12`).
- **Three checks of the record** (`tools/conductor.ts:848-865`): a wave table that can be read, an approval row decided
  by `human`, and one ticket or more whose status is not `done`. `done` is the only status the check looks at
  (`tools/conductor.ts:863`), so a ticket at `stopped — …` counts as one that is left.
- **A run is every ticket of the record's wave table.** `fanout.mjs waves` fails a manifest that leaves out a ticket of
  the table (`tools/fanout-waves.ts:196-199`), and only a manifest that passes it goes on without the human at the
  integrator's Stage 2 (`content/skill-integrator.md:83`).
- **A record is not opened twice in a row.** `start` refuses the record of the run that ended last
  (`tools/conductor.ts:805`).
- **Nothing stops a run from outside.** The conductor's script has no command for it (`tools/conductor.ts:38-39`), and
  a run that was given up keeps `start` refused until a person acts at the machine (`docs/bridge-contract.md:79`).
- **How long two runs took** (the commit times of the merges, `git log -1 --format=%cI <sha>`): the run of E735 to
  E737, three tickets in one lane, 2 h 26 min from the merge of the pull request of its manifest (#552) to the merge
  of the pull request of its wave (#553); the run of E749, one ticket, 52 min (#556 to #557).

### From a ticket to its record

- **A ticket file does not name its record.** Its fields are `id`, `title`, `priority`, `depends on`,
  `allowed paths`, `needs device or person`, `status`, `source` and `design` (`docs/ticket-format.md:43-51`).
- **No config key names the folder of the records.** A record's default path is
  `docs/discussions/<date>-<topic>.md` "unless the human names another" (`content/skill-spec-workshop.md:31`);
  `docs/config.md:659` names that folder in a sentence only (`grep -n -i "discussion\|recordDir" docs/config.md`).
- **The records and tickets of this repository** as they are on `main`, without the ticket and the record of this cut
  (a scratch script over `docs/discussions/*.md` and `docs/tickets/*.md`, with the built `parseWaveTable`): 223 ticket
  files; 68 records whose wave table the parser reads, each with an approval row decided by `human`, and one more
  record whose table it does not read; 216 tickets stand in those tables, 60 of them in more than one record; seven
  ticket files stand in none (E478, E479, E553, E554, E555, E623, E701). The record with the most tickets holds 24 in
  eight waves (`docs/discussions/2026-12-06-merged-waves-insert.md`).
- **The records that pass the three checks today**, as that script applies them (`start` itself was not run): two,
  `docs/discussions/2026-12-14-specs-research-cleanup.md` and `docs/discussions/2026-12-15-stack-pack.md`. The tickets
  left in them (E587; E594, E595, E596) are all at `stopped — …`: given up by the human, or done and later removed by
  another ticket. Seven ticket files are not `done`, each at `stopped — …`: those four and E553, E554, E555.
- **A lookup, tried.** A scratch script ran `git grep -l -w -F <id> origin/main -- '*.md'` and then the built
  `parseWaveTable` on each file it found. Among the 1,216 Markdown files of `origin/main` it found the one record of
  E736 in 0.2 s and the three records of E499 in 0.8 s, with one `git show` for each ticket's status.

### The tracker today

- **agc's code calls no tracker** (`grep -rn "gh issue\|az boards" tools scripts bin lib`: nothing). What is written
  to a tracker is written by an AI session with the host's own tracker tools: spec-workshop creates the items of a
  mirror (`content/skill-spec-workshop.md:42`), and the integrator updates them (`content/skill-integrator.md:213-220`).
- **The mirror is one-way**, repository to tracker, and only when a person asks for it; what is edited on the tracker
  is never read back (`docs/ticket-format.md:203-207`).
- **What an item created for a ticket holds**: the ticket's id, title and file path, and that the file is the record
  (`content/skill-spec-workshop.md:42`). No text says where in the item the id stands.
- **Three kinds of item** (`docs/ticket-format.md:208-210`, `docs/ticket-format.md:239-243`): `source`, an item that a
  ticket was cut from; `mirror`, the item created for a ticket; `child`, the item created for a ticket under its
  source item. A ticket has at most one `mirror` or `child` item. One source item may become several tickets, and
  several items one ticket (`content/skill-spec-workshop.md:18`).
- **Where the numbers are kept.** A ticket file holds only the numbers of its source items, and none in a public
  repository (`docs/ticket-format.md:211-212`). Every other number is in the tracker map, a file in git's own
  directory that does not travel with a clone (`docs/ticket-format.md:223-226`). This clone has none (`ls` of
  `agc-tracker-map.md` in the directory that `git rev-parse --git-common-dir` prints).
- **The integrator's writes go by the map of the clone it runs in** (`content/skill-integrator.md:215`): in a clone
  without the map, an item that no `source` field lists gets no write.
- **A stop's open question is never posted to a tracker item by a tool** (`docs/ticket-format.md:216-217`). Q12 of the
  first record says that the sentence speaks of the tracker.

## Trial

Made on 2026-12-30 with a prototype in scratch copies of `main` @ `77b8f04d`. Each copy was made with `agc trial` and
turned into a git repository of its own; nothing in the checkout was changed, and the prototype is not kept.

- **The command.** A prototype of `record-of` in `tools/conductor.ts`, built with `npm run build` and called through
  `scripts/conductor.mjs` in scratch repositories, each a clone of a bare origin. It printed what the scenarios S1 to
  S12 of E750 state: the one record of a ticket with every ticket of its table (S1); a record that another clone had
  pushed and the checkout had not pulled, and nothing for a record that lay only in the working tree, with the
  checkout unchanged after both (S2); no file of the conductor in git's directory with `conductorEvents` on (S3); the
  reasons for a ticket without a file and for a ticket that is `done`, stopped or without a status (S4, S5); no record
  for each of the seven files of S6; both records for a ticket in two (S7); the usage line or the sentence about the
  id for each wrong command line (S8); the two reasons outside a repository and without a reachable origin, the
  second with `<primary>` for the path (S9, S12); the working tree under `"knowledge": "local"` (S10); another ticket
  directory (S11); and one line for a status with a line break (S12). S13 was not tried: it needs a call of git that
  throws, which only a test can put in.
- **How long a call takes.** In a clone of this repository in which a scratch commit set one ticket to
  `not started` (223 ticket files, 1,216 Markdown files), a call took 2.3 to 2.9 s, most of it for reading every
  ticket file once, as `start` does.
- **The whole suite**, three runs one after the other, each as CI runs it (`node --test` with the reporter of
  `scripts/scenario-results-node.mjs`, then `scripts/check-scenario-tests.mjs`):
  - the copy as it is: 5,596 tests, 0 failed, 1 skipped; the named tests of 216 done tickets passed;
  - with the prototype and the old usage line in the tests' fixture: 5 failed, one in each of
    `test/e490-wave-done-host.test.mjs`, `test/e699-answer.test.mjs`, `test/e704-conductor-precheck.test.mjs`,
    `test/e726-conductor-start.test.mjs` and `test/e736-reply.test.mjs`. Each compares a printed usage line with the
    one copy in `test/fixtures/e466/harness.mjs:42`;
  - with the new part in that copy too: 0 failed, and the named tests passed again. No test file changes;
  - with the new part in that copy only, which is the state in which the test author hands over to the builder: 7
    failed, the five above and one in each of `test/e466-window-state.test.mjs` and
    `test/e488-conductor-target.test.mjs`, which look for the copy inside what was printed.
  With the prototype, `npm run check:no-comments`, `npm run check:agent-map` and
  `node scripts/check-no-comments.mjs --cites <the copy's first commit> docs/agent-map.md` exit 0: the prototype puts
  its code below every line of `tools/conductor.ts` that the map cites.
- **The document scenarios.** Each of the five `command` verifications of E750 (S14 to S18) was run in a copy before
  the change, where each exits 1, and after a prototype of the changes to the four documents, where each exits 0. S14
  failed at first on the phrase `exit code`, which the table of the contract writes `Exit code`; its command now
  compares without regard to case. `npm run check:md-tables` exits 0 with the changed documents.
- **With the documents of this record** (the record, the ticket, a row of the backlog and lines of the map's rulings
  index, as they were drafted on the recommendations of Q7 and Q8): `npm run check:md-tables`,
  `npm run check:bookkeeping`, `npm run check:agent-map`, `npm run check:no-comments` and `check-tickets.mjs` exit 0,
  and the whole suite has 0 failed of 5,596. With the documents and the whole prototype, code and four documents: 0
  failed again, the five commands of S14 to S18 exit 0, and `npm run check:dist` names the four built files of
  `dist/tools/conductor.*` as changed and not committed, which is what the allowed paths list. Run again with the
  documents as they were after the ticket review, the line of Q7 in the map's rulings index among them: the same five
  checks exit 0, and the whole suite has 0 failed of 5,596.
- **After the search for decided cases** (*Cases without a scenario*) the prototype was run once more, for every case
  that a scenario gained: a wave table whose rows are not in ascending order (S1); a ticket whose file is on origin and
  whose record lies only in the working tree, the checkout on another branch, and the refs that the calls moved, which
  was `refs/remotes/origin/main` alone although origin had got another branch and a tag (S2); a value that begins with
  a hyphen (S4); a `done` ticket in two approved records and in none (S5); a file with an approval row and no wave
  table (S6); `--target` (S8); an origin that names no default branch, and a fetch that ends with 128 and prints
  nothing (S9); `"artifacts": "local"` alone (S10); a file named after another id, and five forms of an id (S11); a
  status with a line break and two paths of the machine, in a `ticket` line and in the reason (S12); a fetch that
  throws (S13); and the states in which `start` answers `not ready` (S19): a run that has not ended, a note of a start
  whose window exists, the record of the run that ended last, a manifest that is not closed, a commit of the checkout's
  own on the target branch, and the launcher's checks and the look for a pull-request host replaced by functions that
  throw. The states of S13 and S19 were put in through the tests' fixture, which stands in for the windows, so no
  window was opened. Each call printed what its scenario states, and the conductor's files and the checkout were as
  before. The call through `agc conductor` gave the output and the exit code of the script.
- **An id with a combining mark was not found at first.** The prototype looked for the files of a ticket with
  `git grep -F -e <id>`. For an id that holds a letter and a combining mark as two characters, that call found no file
  on this Mac (git 2.54.0), and found the file with `-c core.precomposeunicode=false`: git composes the Unicode of its
  arguments there. The prototype now looks for the files that hold the header line of a wave table and compares the id
  in its own process. With that the five ids of S11 are found, what the earlier trials printed is the same line for
  line, and a call in the clone of this repository took 2.3 to 3.9 s over three runs of the trial. The ticket says
  that the id is handed to git in no argument.
- **The document scenarios, a second time.** The search split the scenario of the contract's new part in two, S14 and
  S20, and gave both more phrases; S14 also checks that each reason stands in a table row whose second cell has text.
  Each of the six `command` verifications (S14 to S18, S20) exits 1 in a copy before the change and 0 after the
  prototype of the documents, and did so again after the corrections of the ticket review. With a line citation of `tools/conductor.ts` added to the map's entry of the conductor,
  the command of S18 exits 1: `tools/conductor.ts changed and is cited a different number of times`.
- **What the definition of an approved record finds on `main`** (a scratch script with the built `parseWaveTable` and
  the rule of `approvedByHuman`, over every Markdown file of `origin/main`): 75 files hold the header of a wave table;
  70 of them have one table that can be read; 68 of those have an approval row decided by `human`, every one under
  `docs/discussions/`; the two others are fixtures of tests. None of the 1,216 paths has a form that `start` does not
  take, and each of the 224 ticket ids, that of E750 among them, has the form that the command takes.

## Rulings

B-numbered rows are the human's own decisions, recorded as given. Q-numbered rows are rulings made in this session.
Q1 and Q2 were put in one batch, each with a recommendation, and the human answered "是，兩題都照建議". Q3 to Q6 were put
in a second batch, each with a recommendation, and the human answered "是，四題都照建議" and added B2.
Q7 and Q8 were put in a third batch, each with a recommendation, and the human answered "Q7-Q8 照建議".

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| B1 | 2026-12-30 | What does this record discuss? | The third thing of the second version of the run bot: starting a run by assigning one ticket in the tracker. Given by the human at the start of the session, with a pointer to Q4 of the tmux record, once the answers in the chat program were merged. | — |
| Q1 | 2026-12-30 | What does the assignment of one ticket start: the run of the approved record that holds the ticket, or that ticket alone? | The record. The assignment names an approved record by one of its tickets, and the run is that of the whole record, by its approved wave table. Not the ticket alone: the unit of a run would change from the record to the ticket in three places (the refusal of the record of the run that ended last, the check that a manifest holds every ticket of the wave table, the condition on which the integrator goes on without the human) for every repository that uses agc, and the tickets of one record run one by one are a plan that the human did not approve. Said with the question: the run of E735 to E737 took 2 h 26 min as one run, and the run of one ticket, E749, took 52 min. The question's table said that the start command gets a way in that finds the record by the ticket's id; how that way in is built is a question of the second batch. | — |
| Q2 | 2026-12-30 | Who reads the tracker? | The program outside agc, as with the chat program. It learns of the assignment, checks the person against a list of its own and calls agc with the ticket's id and with nothing else from the tracker. agc connects to no tracker, keeps no token of one and gets no code for one. Not taken: agc asks the tracker itself, which needs code for each kind of tracker and a place for its tokens, and makes a repository with another tracker wait for agc. | — |
| Q3 | 2026-12-30 | Which item of the tracker can be assigned, and where does the outside program read the ticket's id? | The item that was created for the ticket, a `mirror` or a `child` item. Its title begins with the ticket's id in one fixed form, which the mirror rule of the ticket format gets, and the outside program reads the id there. An item that was created before keeps its title until a person changes it. Not taken: the source item as well, with agc looking its number up in the `source` fields of the tickets, which a public repository does not hold and which can lead to several tickets; and no rule at all, where each outside program searches the text of the item itself. The exact form of the title is settled while cutting. | — |
| Q4 | 2026-12-30 | Does an assignment on the tracker count as the human's start, and who checks the person? | Yes, on the terms of a start from the chat program: the outside program decides by a list of its own whose assignment counts, agc checks nobody and keeps no list, and such a start counts as the human's. The list is of the people who assign, not of the accounts that are assigned. Which action counts as an assignment (an account that is assigned, a label) is the outside program's to decide; the account of a bot is not decided here (Q2 of the tmux record). | — |
| Q5 | 2026-12-30 | When more than one approved record that can still run holds the ticket, which one is started? | None by agc's choice. agc names every such record and starts nothing, and the person names one. Not taken: the record that was approved last, which starts the wrong run when two records were approved on one day or when the human means the other one, and nothing stops a run from outside. | — |
| Q6 | 2026-12-30 | Does agc get a command that only looks, with the start left to the command that exists? | Yes. A new command of the conductor's script takes a ticket's id and answers with the approved record that holds it and with the tickets of that record; it opens no window and writes no file. The outside program then starts that record with `start --record`, and whether it asks the person in between is its own matter. The start command stays as it is. Not taken: a form of the start that takes a ticket's id and starts at once. This is how the way in of Q1 is built. | — |
| B2 | 2026-12-30 | What is this tried with first? | Slack, which the human has on their own machine, can serve as the test first. Given by the human with the answers to Q3 to Q6, not asked. How the cut takes it up is Q8. | — |
| Q7 | 2026-12-30 | Does the contract say what a program outside agc may write on an item of the tracker? | Yes. The contract gets a paragraph for the author of such a program. On the item the program may write what the start answered: which record was started, with which tickets, or the reasons why nothing was started. The whole text of a question of the run is not posted there; a question goes to the person through the chat program, as before. agc itself goes on writing nothing to a tracker. Not taken: no word on it, where each program decides for itself, and one that copies the event file to the item puts the whole text of a question on the tracker, which anybody can read in a public repository. Said with the question: agc's own rule that no tool posts a stop's open question to a tracker item (`docs/ticket-format.md:216-217`); the event file holds the whole text of every question, so a program that reads it can send that text off the machine (`docs/config.md:568`); the whole text may go to the chat program (B6 of the first record); and this repository is public (`gh repo view --json visibility`). | — |
| Q8 | 2026-12-30 | Where is the try with Slack (B2) made: after the merge, or as a scenario for a person in the ticket? | After the merge, as the trial of E737 was. The ticket is checked by automated tests and commands only and has no scenario for a person, so it is `done` when it is merged. After the merge one try is made in the repository that the human keeps for such trials; spec-workshop first writes two drafts for it, a scope for that repository and the steps of a session that stands in for the outside program, and what the try finds is cut as a ticket then. The reading of B2 that the question stated, and that the human did not correct: what is tried is the way from a ticket's id that a person gives, through the look-up, to the start; the id comes from Slack and no real tracker is connected; reading the title of an item and judging who assigned are the outside program's and are connected later. Not taken: a scenario for a person in the ticket (the human gives the id in Slack and the run goes to its last wave), which leaves the merged ticket at `stopped — awaiting manual verification` until the human has made that run, as S16 of E728 did. How the stand-in session gets the id that the human types in Slack is settled when the drafts are written. | — |

## Settled while cutting

Not asked: each follows from a ruling or from how `start` works, and each is in the ticket. The human sees this list
with the request for approval.

1. **The name** is `record-of --ticket <id>`, and it stands last in the usage line. `record --ticket` would read like
   an order to record something.
2. **Only a ticket that is `not started` has a record to start.** Q5 speaks of a record "that can still run". The
   check of `start` looks only at `done` (`tools/conductor.ts:863`), so by it the two records with abandoned tickets
   could still run (Survey, *From a ticket to its record*). For a ticket that is `done` or stopped the command names no
   record and gives the status as its reason.
3. **The command runs `git fetch`.** Q6 says that it "writes no file". It runs the fetch of the target branch that
   `precheck` and `start` run (`tools/conductor.ts:339-343`), which changes git's own copy of that branch and nothing
   else. Without it the command would not find a record that was merged a moment ago, or the outside program would
   have to bring the checkout up to date first. It changes no file of the checkout, moves no branch, and writes none
   of the conductor's files and no line of the event file; the trial shows it.
4. **Every Markdown file of the target branch is looked at**, not only `docs/discussions/`: the human may name another
   path for a record (`content/skill-spec-workshop.md:31`), and no config key names the folder. What that finds on
   `main` is in *Trial*.
5. **A record under a path that `start` does not take is not counted**, for example a path with a blank
   (`tools/conductor.ts:1688-1689`). So the outside program can hand the path on as it is.
6. **The command makes none of the other checks of `start`.** Exit 0 says which record holds the ticket, not that its
   run can start: whether a run is under way, and the rest, `start` says with its own reasons. One scenario puts the
   command into each state in which `start` answers `not ready` (S19).
7. **The answers** are those of `start` in form: exit 0, 1 and 2, and `not ready — <reason>` on standard error, so that
   the outside program passes the lines on as it passes those of `start`. A ticket in several records is exit 1 with
   the records on standard output (Q5).
8. **No label and no line of the event file**: the command keeps nothing.
9. **The id** has the form that `reply` takes for a ticket id (`tools/conductor.ts:1710`). A ticket whose id holds
   another character, such as a blank or a colon, cannot be looked up.
10. **The title of a created item** is `<id>: <title>` (Q3 left the form to the cut). An id of the form above holds no
    colon, so the id ends at the first one.
11. **The text that spec-workshop is served does not change.** It says that a created item holds the ticket's id, title
    and file path, and it names *Tracker mirror* of the ticket format as the format
    (`content/skill-spec-workshop.md:42`); the rule for the title goes there. A change of that text would ship to every
    repository that uses agc, and it would move a test that compares the paragraph word for word
    (`test/e428-tracker-mirror.test.mjs:172-179`) and the size limit of the text, which has no room left
    (`test/context-budget.test.mjs:314-321`).
12. **Under `"knowledge": "local"`** the command reads the Markdown files of the primary checkout that git does not
    ignore, as they are in the working tree, since `start` reads the record and the tickets there
    (`tools/conductor.ts:358-362`).
13. **One ticket, one wave.** The command, the part of the contract and the rule for the title are one ticket: the
    part of the contract cites both of the others.
14. **The second argument is the id, whatever it begins with.** `--ticket -x` asks for the ticket `-x` and is no wrong
    command line: the form of `reply` allows a hyphen in front, and the value reaches no shell.
15. **The id is handed to git in no argument.** Git on a Mac composes the Unicode of its arguments, so an id with a
    combining mark would not be found (*Trial*). The command compares the id in its own process.
16. **Where origin names no default branch, or does not answer,** the target is `main` and the target line says why,
    as for `start` (`tools/conductor.ts:345-350`). A fetch that fails without a line of git ends its reason with
    `exit <n>` (`tools/conductor.ts:334-337`).

## Not to do

- A run of one ticket alone (Q1).
- A connection from agc to a tracker, a token of one, or code for one (Q2).
- The source item as an item to assign, and a lookup of an item's number by agc (Q3).
- A list of people in agc, or any check by agc of who assigns; a rule for which action counts as an assignment (Q4).
- A choice by agc among several records (Q5).
- A form of the start that takes a ticket's id, or any change of the start command (Q6).
- The text of a question of the run on an item of a tracker, and any write to a tracker by agc (Q7).
- A scenario for a person in the ticket, and a try with a chat program before the merge (Q8).
- The outside program itself: it is in another repository (B10 of the first record).
- The account of a bot (Q2 of the tmux record).
- Teams: it has a record of its own (Q4 of the tmux record).

## Tickets

- `docs/tickets/E750.md` — `conductor.mjs record-of` names the approved record that holds a ticket; the contract with a
  program outside agc gets a part on a person who names a ticket and on an item assigned in a tracker; the ticket
  format gets the title of an item created for a ticket. P2, 20 scenarios, none for a device or a person.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E750 | — |

- Run time, as said to the human with the request for approval: about 1.5 hours for the one wave, not measured. The
  basis is two runs: E734, one ticket with 10 scenarios, took 56 minutes, of which about 29 were the lane's work and
  about 27 the closing of the wave; E735 to E737, 36 scenarios in one lane, took 2 hours 26 minutes
  (`docs/discussions/2026-12-29-answers-in-the-chat-program.md`, *Waves*, and Q1 above). E750 has 20 scenarios.

## Cases without a scenario

One fresh subagent read `docs/tickets/E750.md` and the section *Every decided case has a scenario* of
`docs/ticket-format.md`, and nothing else, and listed the cases that the prose decides and no scenario covers
(2026-12-30). It went through 105 points of the prose.

- E750: 22 items listed, some of them with several cases.
  - Nineteen were answered with a scenario or with lines of one. Two scenarios are new: S19, for the states in which
    `start` answers `not ready` and the command answers all the same, and S20, for the rules of an item that is
    assigned in a tracker, sentence by sentence and under their own heading. The others are lines: a table whose rows
    are not in ascending order (S1); a record that lies only in the checkout for a ticket whose file is on origin, the
    checkout on another branch, and the local branches that do not move (S2); a value that begins with a hyphen (S4);
    the status in front of the records, for a `done` ticket in two approved records and in none (S5); a file with an
    approval row and no wave table (S6); the flags of other commands, `--target` and `--by` (S8); an origin that names
    no default branch, and a fetch that fails without a line of git (S9); the key `knowledge` alone, against
    `"artifacts": "local"` (S10); a file named after another id, and an id with `.`, `_` and `-`, with a letter and a
    digit of other scripts, with a combining mark, of 64 characters and of one (S11); a line break and a path of the
    machine inside a status, in a `ticket` line and in the reason (S12, S13); the phrases of the contract's part that
    S14 did not ask for (what a person does about each reason, the third result and the exit codes, three of the five
    things that the command leaves alone, three of the five conditions of an approved record); and the map's entry
    without a line citation, which the citation check of S18 refuses (tried). Ten of these also got a corrected or an
    added sentence in the Context: the list of the other checks of `start`, which was not complete; the target where
    origin names no default branch; the file that is found by its `id` field; the key that moves the reading; the
    fetch; the reason why the map's entry gets no citation; the flags by name; the value that begins with a hyphen; a
    file without a wave table; and the reason of a fetch that fails without a line.
  - Two were answered with a corrected sentence and need no scenario. "Wrapped at 110" is gone: how a document wraps
    its lines is its own convention and no decision of this ticket. "This ticket corrects every citation that it
    moves" now says that the map is the only living document that cites a line of a file that the ticket changes
    (`git grep` over the tracked files outside the records, the tickets, the backlog, the state files and the tests,
    2026-12-30), and S18 checks the map.
  - One needs no scenario: that the call through `agc conductor` gives the script's answer. The hand-on is code that
    this ticket does not change, an existing test holds it for any list of arguments
    (`test/e724-agc-conductor.test.mjs:53-93`), and in the trial the call through `agc conductor` gave the same output
    and exit code as the script.
  - Answering the case of the id's form brought the finding on ids with a combining mark (*Trial*).

## Review

2026-12-30, `ticket-reviewer` as a subagent, two rounds: 2 challenges that blocked, each a fact that the ticket had
wrong in the text for the author of an outside program and none against a ruling, both corrected by this role; 5
pieces of advice, all taken. It replied `close` in the second round.

- The rule of Q1 in the contract said that the run is "every ticket of it that is not done". A lane works on no ticket
  that is `done` or stopped (`tools/lane-launch.ts:454`, `docs/lane-protocol.md:66`), and S1's own answer lists a
  stopped ticket beside one that is `not started`. Closed by saying what Q1 says: the whole record, by its approved
  wave table, never one ticket alone, with the tickets that the command listed and the status of each for the person;
  the phrases of S20 follow.
- The rule of Q7 in the contract allowed "what the start answered" only. Q7 also allows the tickets, which `start` does
  not print (`tools/conductor.ts:146`), and the reasons why nothing was started, which `record-of` gives when `start`
  is never called. Closed by naming the record with its tickets, and the `not ready` lines of `record-of` and of
  `start` alike; S20 has a phrase for each.
- Advice taken: the row of the contract for several approved records says that a record which plans the tickets of
  several records together replaces their own tables for that run (`content/skill-spec-workshop.md:18`); the Context
  quotes every wording that the commands of S14 and S20 look for; the Survey says that its counts are those of `main`
  without this cut, and the timing clone had 223 ticket files; the header of this record; one line wrapped again.
- What the reviewer ran itself: 84 test files in a scratch copy. With only the fixture changed, the seven tests that
  the ticket names fail; with the prototype and the four documents, 583 of 583 pass, and the build changes the four
  files of `dist/tools/conductor.*`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-30 | human | The ticket file E750; the wave table (one wave: E750, no dependency); the rulings Q1 to Q8; and the 16 points of *Settled while cutting*, each of which the request for approval listed. The request said that Q1 to Q8 were each taken as recommended and asked the human to confirm them as their own; the reply was the one word, which this role reads as the approval and as that confirmation. The request also said: the ticket review closed after two rounds, with two errors of fact corrected and no challenge to a ruling; the run takes about 1.5 hours, not measured; pull request #554, which is open and in conflict, has to merge `main` once more after this record, because both change `docs/backlog.md` and the rulings index of the map; and nothing is written to a tracker, because no mirror was asked for. | the human's reply "核准" to the request for approval, in this session |
