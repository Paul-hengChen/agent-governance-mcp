# The trial of E737 on real windows, and what it found

Spec-workshop run, 2026-12-30.

Source: no tracker item. The closing list of the run of E735 to E737 said that E737 had been checked only with the
stand-in windows of the tests, and asked for one try of `reply` on real windows before a chat program is connected
(`specs/fanout-e735-e737.md`, `### 待人類決定`). The human asked this session for the prompts of such a trial, ran it
the same day and brought its report back. Line numbers are those of `main` @ `84aabc0b`.

## The trial

Made by the human on 2026-12-30 in a repository of theirs that is kept for trials. agc ran there from this checkout at
`84aabc0b`: the `agc` command of the machine is a link into the checkout, and the host starts the server from its
`dist/`. Claude Code 2.1.358 (the version in the session records of the windows), windows of iTerm2, unattended mode
with `unattendedAfterMinutes` 1, `conductorEvents` and `conductorAnswers` `true`.

- **What ran.** One ticket with two tested scenarios and four `device-or-person` scenarios, which the human there ruled
  are not to be simulated, in one wave. A plain session, with no agc role, stood in for the program outside agc. It
  started the run with `agc conductor start --record <record> --by <label>`, read the event file, and sent each reply
  only after the human had made the check and said so.
- **Who looked.** The stand-in wrote the report. This session read the event file and the state file of that
  repository, the manifest and the ticket on its `origin/main`, and the session records of its windows.

| round | what was done | what happened (lines of the event file, UTC) |
|---|---|---|
| start | `start` | `started conductor — window 46384, record <record>`; `run-started` 05:13:40, `integrator-opened` 05:14:06, `run-ended` (`all waves done`) 05:23:34, then a `list` with `checks` of the four scenarios |
| 1 | `reply --accept <ticket> --scenarios S3`, the conductor's window open | `told conductor — window 46384, replies of <manifest>`; `reply` 05:30:59, `conductor-told` 05:31:00, `integrator-opened` 05:31:20, `run-ended` 05:33:31. The state file did not change |
| 2 | the human closed window 46384; then `reply` for S4 and, five seconds later, `reply` for S5 | the first: `opened conductor — window 46551, for the replies of <manifest>`; the second: `conductor being opened — it takes this reply too`, and no second window. `reply` 05:36:31 and 05:36:36, `conductor-opened` 05:36:46, `integrator-opened` 05:37:14, `run-ended` 05:39:26. The state file names window 46551 as the conductor's |
| 3 | `reply --accept <ticket>` | `told conductor — window 46551, replies of <manifest>`; `reply` 05:56:30, `conductor-told` 05:56:31, `integrator-opened` 05:56:52, `run-ended` 05:59:02 |

The lines and their times are those of the event file. That the state file stayed as it was in round 1, that round 2
added one window and no more, and how long each command took are findings of the stand-in.

In each round the conductor ran `state` and `list` and opened the integrator without asking. The manifest on
`origin/main` holds the four rows, each with the source `reply #<n>，外部程式`, and is closed; the ticket is `done`; the
label of `--by` is in no tracked file. The report gives 16 seconds for `start`, about 1.3 seconds for a `reply` that
told a conductor, 15.9 seconds for the one that opened a conductor and 0.13 seconds for the one behind it.

**So E737 does on real iTerm2 windows what its S1, S2 and S5 say**, with one difference in S2 that is the host's and
not the ticket's: the fixed line did not arrive "as the next message" but in the message of the prompt (*Survey*, 1).

Not tried: windows of tmux; the line `conductor not opened` (S4); a failed write of the note or of the state file
(S9); a run that a person started by hand; `--ratify`, `--overturn` and `--mail`.

## Survey

### 1. The text behind a prompt's name

- **What the launcher sends.** The start routine types the slash line and Enter, waits, and then types the text and
  Enter (`tools/lane-launch.ts:1522`, `tools/lane-launch.ts:1530`). The stand-in windows of the tests take that for two
  messages, and so does the wording of E737's S2 (`docs/tickets/E737.md:137`).
- **What a real window receives.** One message: the prompt, with the text as its argument. The session record of each
  of the seven windows that the scripts opened in the trial shows it: two conductors, four integrators and one lane.
  Why the first Enter does not send was not looked into; it may be that the host only completes the name of a prompt
  that declares an argument. A person who presses Enter once and then sends the text gets the same; a person who
  presses Enter twice gets two messages.
- **What the server gets.** The first word of that text. The conductor that `reply` opened got
  `接手調節 <manifest>，有回覆待處理` and was served the project state. Had the whole text been the argument, the server
  would have taken it for a path, as it does when it is asked so directly (the second row of the table below).
- **What the server does with it** (`index.ts:34-62`). Asked on 2026-12-30 over stdio, the built server of `84aabc0b`
  answered the `conductor` prompt like this. `W` is a managed workspace without a handoff; the server was started in
  `W`, and `CLAUDE_PROJECT_DIR` names `W`:

| the argument | what it names | the workspace that was served |
|---|---|---|
| `docs/discussions/r.md`; `./docs/discussions/r.md`; the path of that file from the root; `~/ws/docs/discussions/r.md` with the home directory one level above `W` | a file | that file's path: `resolution suspect`, `resolved via workspace_path arg` |
| `docs/discussions/absent.md`; `續做盤點：docs/discussions/r.md（未切票`; the whole line `接手調節 docs/discussions/r.md，有回覆待處理`; `.看一下`; `~看一下`; `a\b` | nothing | a path made of the text, below `W`: `resolution suspect`, `resolved via workspace_path arg` |
| a path from the root; `~/name-not-there` | nothing | that path: `resolution suspect`, `resolved via workspace_path arg` |
| a second managed workspace, from the root or behind `~/` | a directory | that workspace, `resolved via workspace_path arg` |
| a directory that is no workspace, from the root; `docs/discussions` | a directory | that directory: `resolution suspect`, `resolved via workspace_path arg` |
| `接手調節`; no argument | — | `W`, `resolved via CLAUDE_PROJECT_DIR env` |

  Without `CLAUDE_PROJECT_DIR` the first row is the same. With the server started in another folder,
  `docs/discussions/r.md` and `docs/discussions` name nothing there, and each is served as a path below that folder.
  An argument with a name that the file system refuses, `看` written 300 times and followed by `docs/x.md`, is served
  a third block, `Lookup Failed`, for a path made of the text below `W`: a look at such a path throws
  (`ENAMETOOLONG`), where a look at a path that names nothing does not. `/` followed by `看` 300 times is served that
  block too.
- **Who is hit.** `agc conductor start` sends a record's path as the text (`tools/conductor.ts:877`), and a person who
  starts a run by hand sends the same. The conductor that `start` opened in the trial was served
  `resolution suspect` for `<repository>/docs/discussions/<record>` in place of the project state. In this repository,
  of the 97 conductor sessions whose records changed since 2026-11-20, 21 were served that block, the first on
  2026-11-30: 20 began with a record's path and one with a sentence that holds one. Of 100 spec-workshop sessions,
  three were: one began with a record's path, one with a manifest's path, one with a sentence that holds a path. So 22
  of the 24 began with the path of a file, and two with a sentence, written without a blank, that holds one. The texts
  that the scripts send otherwise begin with a word (`接手調節 …`, `接手 …`, `fan-out …`, a lane's brief) and load the
  right workspace: all 108 integrator sessions did.
- **What it costs.** The session gets the block `resolution suspect` in place of the project state
  (`prompts/build.ts:438-444`), and what the server reads from the workspace for a prompt comes from the wrong folder:
  the parts of the constitution, a role guide, a text that the workspace replaces (`prompts/build.ts:408-420`) and, for
  three of the prompts, the index of the architecture map (`prompts/build.ts:451-452`). Every one of those runs went
  on, the trial's too; nothing was seen to break.
- **What was decided before.** Backlog item D1 (`docs/backlog.md:116`, 2026-07-10) made a word that does not look like
  a path fall back to `CLAUDE_PROJECT_DIR`, and left a path that names nothing as it was:
  `test/prompt-state-footer.test.mjs:377-391` holds `resolution suspect` for one that is written from the root. Two
  documents and one SOP warn of the rule: `docs/install.md:478`, `README.md:208` (without a reason) and the last
  paragraph of spec-workshop's *Start of the run* (`content/skill-spec-workshop.md:66`), which a test of E705 asks for
  (`test/e705-role-check-and-start.test.mjs:169-172`).

### 2. The same argument in HTTP mode

Found while the ticket was drafted, after Q1 had been ruled; Q1 did not speak of it.

- In HTTP mode the state is kept in a database under the workspace path, which every client passes from the root, and
  the guide tells the client to give that path to the prompts as their argument too (`docs/http-mode.md:58`). The
  folder need not be on the server's machine: the state and the task list are read from the database
  (`docs/http-mode.md:61`), and a prompt reads the state from whatever storage is active (`prompts/build.ts:381`).
- Asked on 2026-12-30 over HTTP, the built server of `84aabc0b`, started with `--port` and a scratch database in an
  empty folder, without `CLAUDE_PROJECT_DIR`, answered the `conductor` prompt like this:

| the argument | the workspace that was served |
|---|---|
| a path from the root that names nothing on the server's machine, with a state in the database | the state of that workspace |
| such a path with no state in the database | that path: `resolution suspect`, `resolved via workspace_path arg` |
| a managed folder on the server's machine, from the root | that folder, `resolved via workspace_path arg` |
| the path of a file in that folder, from the root; `docs/discussions/r.md`, which names nothing in the server's folder | the path that the argument names: `resolution suspect`, `resolved via workspace_path arg` |
| `接手調節`; no argument | the server's own folder: `resolution suspect`, `resolved via cwd fallback` |

- So a rule that takes only a directory that exists, which is how Q1 was worded, would serve the first row the
  server's own folder in place of its state. No test holds that row: the suite passed it by (part 5, the second run).

### 3. The kind of a `list` line

- The script writes a `list` line with the kind `progress` only when the list is the one line `沒有等你的事`; any other
  list is `human-only` (`tools/conductor.ts:1327`, `tools/unattended.ts:494`).
- A list holds more than `rulings` and `checks` name: a ticket that stopped for another reason, a lane whose cut waits
  for an approval, a question that was left to the human (`tools/unattended.ts:437-447`), the open items under
  `### 待人類決定` and the replies that wait for an integrator (`tools/unattended.ts:487-493`).
- The contract says of the kind "`human-only`, or `progress` when nothing waits" (`docs/bridge-contract.md:366`), and
  of the arrays that each is empty when the list shows none (`docs/bridge-contract.md:390-391`).
- In the trial, three of the eight `list` lines had both arrays empty and the kind `human-only`: the list of the run
  before at the start (four open items), the list behind the last reply (three open items and the reply that waited),
  and the last list (three open items). The stand-in, which had read the contract and nothing else, reported them as
  unexpected. In the three manifests that this session read, the open items were never none: each holds at least the
  sentence that no pull request was taken as an answer (`docs/unattended-mode.md:551`).

### 4. What needs no change

- **The first `list` line of the trial named the manifest of the run before.** The contract says so
  (`docs/bridge-contract.md:439-442`).
- **The stand-in's shell did not find `agc`** and called it by the folder of its Node. That is the environment of that
  session; why it differed from the windows was not looked into.
- **Twice the human said the window was closed while it was still open.** The stand-in checked, sent nothing and asked
  again.

### 5. The whole suite on prototypes

In scratch copies that `agc trial` made of `84aabc0b`, each made a git repository of its own, with the suite run as CI
runs it (`node --test` over `test/*.test.mjs`, then `scripts/check-scenario-tests.mjs`):

- **The commit as it is:** 5,589 tests, 0 failures, 1 skipped; 914 named tests of 215 finished tickets found.
- **With the rule as Q1 worded it** (only a directory that exists is taken, built; the paragraph of the SOP removed;
  the two documents edited): four tests fail, and no other test changes its result.
  - `test/prompt-state-footer.test.mjs:377`, the earlier rule for a path from the root that names nothing.
  - `test/e705-role-check-and-start.test.mjs:122`, S3 of E705, which asks for two phrases of the paragraph.
  - `test/e516-spec-workshop-git-grant.test.mjs:204`, S5 of E516, and `test/e719-context-budget.test.mjs:43`, S12 of
    E719: the cap of the SOP's size, 17418 characters, is no longer its measured size, 17254. The cap stands in
    `test/context-budget.test.mjs:314-322`, whose own test passes, because it allows a smaller text.

  The check of the named tests names the last three; their titles stay.
- **With the documents of this record alone** (this record, the ticket, the backlog row and the line of the map's
  rulings index): 5,589 tests, 0 failures, 1 skipped; 914 named tests found. The five commands of the ticket's
  scenarios (S6, S8, S9, S10 and S11) each exit 1 there, and `check:agent-map`, `check:no-comments`,
  `check:md-tables`, `check:dist`, `check:bookkeeping` and `check:tickets` exit 0.
- **With the rule of Q3 and everything else the ticket changes, on top of those documents** (the rule built; the
  paragraph removed; the two documents edited; the cap set to 17254; the two phrases no longer asked for; the four
  citations of the map moved): 5,589 tests, 0 failures, 1 skipped; 914 named tests found. The five commands each exit
  0. `node scripts/check-no-comments.mjs --cites <the commit of the documents> docs/agent-map.md` exits 0 and prints
  two lines `check by hand` for the range whose last line went away, and the six checks exit 0. Asked as in parts 1
  and 2, that build serves `W` (`resolved via CLAUDE_PROJECT_DIR env`; without the variable
  `resolved via cwd fallback`) for every argument of the first two rows of the table of part 1 and for the two
  arguments of the note below it. Every other row of that table is served as before, and so are the first three rows
  of the table of part 2; for the two arguments of its fourth row the build serves the server's own folder, as it
  does for a plain word. A build of the same rule, asked after the ticket review with the two arguments of the last
  note of part 1, serves `W` for the one that is not written from the root and the block `Lookup Failed`, as before,
  for the one that is.

## Rulings

Q-numbered rows are rulings made in this session. Q1 and Q2 were put in one batch, each with a recommendation, and the
human answered "是，兩題都照建議". Q3 was put alone, after the draft of the ticket had shown what Q1 left out
(*Survey*, 2), with a recommendation and with one other way: the rule as Q1 worded it, with HTTP mode left as it is
today, which mends the same 24 sessions, needs a switch by mode and a test in HTTP mode, and gives up the warning of
D1. The human answered "是，照建議". The recommendations of Q1 to Q3 were accepted unchanged; the request for approval
said so, and the human confirmed the three rulings as their own with the approval (*Approval*). Q4 was put with the
request for approval, after the ticket review had closed, and the human ruled against its recommendation.

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| Q1 | 2026-12-30 | Is a ticket (P3) cut so that the server takes the word behind a prompt's name for the workspace path only when it names a directory that exists? | Yes. A path that is a file falls back to the project directory, as a plain word does today. | — |
| Q2 | 2026-12-30 | Does the bridge contract get a sentence on the kind of a `list` line, in the ticket of Q1? | Yes. | — |
| Q3 | 2026-12-30 | Q1 was asked without what part 2 of the *Survey* found, and without saying that it removes the warning that D1 left for a mistyped path. Is its rule narrowed to the table below? | Yes. | Q1, where it says "only when it names a directory that exists" |
| Q4 | 2026-12-30 | This cut and the open pull request #554 each add a row behind the last row of the backlog and a line at the end of the map's rulings index, so the one that is merged second is in conflict in both files. Is #554 merged first, and this cut's documents behind it? | No. This cut is approved and merged first. #554 stays open for now: the human has more to discuss on it. | — |

The rule of Q3, in the words of the question. "Not taken" is what happens to a plain word today: the project directory
is the workspace.

| the argument names | written from the root or from the home directory | written any other way |
|---|---|---|
| a directory | taken, as today | taken, as today |
| a file | not taken | not taken |
| nothing | taken, as today | not taken |

## Open questions

None.

## Not to do

- A change of what the launcher types: a second Enter behind the slash line, or a look at the window to see whether the
  prompt was sent.
- A change of which argument looks like a path (`index.ts:34-36`).
- A line in the served text that says an argument was not taken.
- The rule as Q1 worded it, with a switch that leaves HTTP mode out of it (Q3).
- A change of the kind of a `list` line, or of what a list holds.
- A second trial on windows of tmux. It needs a new ticket with checks by a person in the trial repository; this
  session's advice was to make it before the bridge moves to tmux.
- The other open items of the list of the run of E735 to E737: when to release, two comments of the review, the
  read-only token.
- A write to a tracker. The human asked for none.

## Settled while cutting

Decided by spec-workshop while the ticket was written, inside the rulings above. None was a question of its own; the
human sees this list before the approval.

1. **The path is read as today.** `~` is the home directory and a path that does not start at the root is read from the
   folder the server was started in (`prompts/build.ts:165-175`). `CLAUDE_PROJECT_DIR` is not tried for it.
2. **A directory is taken whether it is a managed workspace or not** (S4 of the ticket). "Only a managed workspace"
   would turn away the first prompt of a new project in a client that names the workspace by the argument
   (`docs/config.md:837`).
3. **An argument that is not taken leaves no word in the served text.** It is handled as a plain word has been since
   D1; the argument is in the message that the session reads.
4. **S4 and S5 of the ticket are scenarios for what stays**, because they are the borders of the new rule: a build
   that takes only a directory that exists passes S1 to S3.
5. **No scenario in HTTP mode.** The rule does not look at the mode, S5 holds the cell that HTTP mode needs, and the
   built prototype was asked over HTTP (*Survey*, 5).
6. **No scenario for what stays otherwise:** a word that does not look like a path and a prompt without an argument
   (`test/prompt-state-footer.test.mjs:347-375`, `test/prompt-state-footer.test.mjs:420-436`), and a directory behind
   `~` (`test/prompt-state-footer.test.mjs:438-476`).
7. **An argument that the file system refuses to look at names nothing** (S2 holds a name that is too long). The
   draft of the ticket left that open; the ticket review showed that such a look throws, so that a build without a
   guard would answer the request for the prompt with an error. What holds for a link the ticket does not say: the
   build follows the file system.
8. **The paragraph of spec-workshop's SOP is removed, not reworded.** Its reason is wrong after the change for every
   second message that the section gives. The section keeps the two messages of each start.
9. **The test of E705 that asks for two phrases of the paragraph stops asking for them and keeps its title.** No
   scenario holds that: the whole suite does, and `scripts/check-scenario-tests.mjs` looks for the title in CI.
10. **The size cap of the SOP moves with the paragraph**, from 17418 characters to 17254, as it moved with the
    sentences of E734. S8 of the ticket follows S9 of E734 and names the new number.
11. **`docs/install.md:478` changes four words** and keeps its advice. `README.md:208` gives no reason, and
    `docs/config.md:837` ("when a prompt names no workspace path") stays true: both keep their text.
12. **The ticket corrects the four citations of the architecture map that it moves** (S9), as E735 to E737 did.
13. **The contract's new paragraph names the three forms that the arrays serve**, `--ratify`, `--overturn` and
    `--accept`. The question to the human said that such a list holds only what `reply` cannot answer. That is too
    much: a mailed question is answered by `--mail`, which goes by the `question` line and not by the arrays
    (`docs/bridge-contract.md:160-161`).
14. **The kind in the table of the types is reworded as well** ("when the list is empty"), so that the table and the
    new paragraph say the same.
15. **How the new paragraph is wrapped has no scenario.** S11 compares its words; the review of the diff sees its form.
16. **One ticket**, as Q2 says. Its parts share no file.
17. **The finished ticket E737 keeps its wording** ("as the next message", `docs/tickets/E737.md:137`). This record
    says what a real window receives.
18. **The architecture map gets one line** in its rulings index, for the rule of the argument.
19. **The ticket is E749.** At `84aabc0b` the next free number is E738, and the ticket was drafted and reviewed under
    it. E738 to E748 are taken, though, by the eleven tickets of an approved record whose pull request, #554, was
    open on 2026-12-30, so the ticket was given the number behind them before the approval. With the number, the
    name of its test file changed (`test/e749-*.test.mjs`), and one reference of its Context was corrected: the
    finding on the `list` line is part 3 of the *Survey*.
20. **E749 shares two files with tickets of that pull request**, and each changes another part of them: in
    `docs/agent-map.md` its E738 corrects the citations of `CLAUDE.md` and of `.github/workflows/ci.yml`, one of them
    in the line whose citations of `index.ts` this ticket corrects, and in `docs/install.md` its E739 changes a
    bullet of the section on feature lanes and adds a section, while this ticket changes one sentence of
    *Invoke roles*. E749 depends on none of them and they do not depend on it. The two records are run one after the
    other, in either order, and not as one run: in two lanes that are open at the same time, the line of the map that
    both tickets correct would be in conflict. `agc conductor start` refuses a record while a run is under way
    (`tools/conductor.ts:751-755`, `:804`). The line numbers of this ticket are those of `84aabc0b`; after the other
    run the sentence of the install guide may stand on another line. The documents of the two cuts collide too: each
    adds a row behind the last row of the backlog and a line at the end of the map's rulings index, so the pull
    request that is merged second is in conflict in both files (tried in a scratch clone during the ticket review),
    and spec-workshop has no merge in its grant. By Q4 this cut is merged first. Until that pull request is merged,
    `main` holds no ticket E738 to E748, and that pull request is in conflict in both files: its eleven rows and
    its four lines have to be added again behind this cut's.

## Tickets

- **E749**, `docs/tickets/E749.md`: the argument of a prompt (Q1, Q3), the two texts that give the old rule, the
  citations of the architecture map, and the kind of a `list` line in the bridge contract (Q2).

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E749 | — |

## Review

- **The search for decided cases**, 2026-12-30. One fresh subagent read the ticket and the section
  *Every decided case has a scenario* of the ticket format, and nothing else. It ran on the ticket as it was drafted on
  the recommendation of Q3, before the human answered; the answer left the ticket as it was. It listed five cases:
  1. The folder that a relative path is read from, when the server was started in another folder than the one that
     `CLAUDE_PROJECT_DIR` names: answered with a line in S2, for a directory of `W`.
  2. That the paragraph of the SOP goes together with its empty line, and
  3. that the new size is 17254: answered in S8, which names the number now. Measured as the budget test measures,
     the text has 17254 characters without the paragraph and its empty line, 17255 with the empty line kept and 17253
     without a line break at its end.
  4. That the test of E705 stops asking for the two phrases: no scenario, for the reason of *Settled while cutting*, 9.
  5. That the new paragraph of the contract is wrapped: no scenario, for the reason of *Settled while cutting*, 15.
- **The ticket review**, 2026-12-30, by the `ticket-reviewer` subagent in a clean context: three replies, four
  challenges, each of them advice and none blocking, and `close` each time. The first reply had two points, both taken
  into the ticket: an argument that the file system refuses to look at, a name that is too long for example, names
  nothing, and S2 holds one (*Settled while cutting*, 7); and the Context names the form of the home directory on
  Windows, a leading `~\`. The second reply, on the changed text: both `fixed`. The third, after the ticket had been
  renumbered, had two points on this record, both taken: point 19 of *Settled while cutting* names what changed with
  the number, and point 20 and Q4 say that the documents of the two cuts collide.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-30 | human | The ticket file E749; the wave table (one wave: E749, no dependency); the rulings Q1 to Q3, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval; and the 20 points of *Settled while cutting*. The request named these by themselves: the last paragraph of *Start of the run* is removed, not reworded (point 8); the test of E705 stops asking for two phrases and keeps its title (point 9); the size cap moves from 17418 to 17254 (point 10); the contract's new paragraph names three forms (point 13); no scenario in HTTP mode (point 5); the install guide changes four words, and the README and the config guide keep their text (point 11); an argument that the file system refuses to look at names nothing (point 7); the number E749 (point 19); and the two files shared with tickets of pull request #554 (point 20). It also named the cost of the rule: a relative path that was mistyped no longer gets the warning. With the approval the human ruled Q4. | the human's reply "等等, 這份先核准先 merge 你這份, PR 554 先繼續放著, 那份之後還有要討論的地方" to the request for approval, in this session |
