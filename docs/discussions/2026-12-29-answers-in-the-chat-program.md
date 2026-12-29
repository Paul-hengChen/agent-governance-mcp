# The human answers a run's questions from a chat program

Spec-workshop run of 2026-12-29. Every question has a ruling, and three tickets are cut (E735 to E737). Whether the
cut is approved is in *Approval*.

This is the second of the four records of the second version of the run bot (Q4 of
`docs/discussions/2026-12-27-tmux-window-driver.md`). The first was tmux and Linux. Two things get a record of their
own after this one: a ticket assigned in the tracker, and Teams.

Source: the human's request in this session (B1); the record of the first version,
`docs/discussions/2026-12-27-start-command-and-conductor-events.md`; the record of the tmux windows, whose Survey
holds a part on answers in the chat program; and the human's discussion report of 2026-12-26 and 2026-12-27, an
untracked draft in the primary checkout, whose part on answers says that an answer from a chat program changes what
counts as the human's answer and needs a ruling of its own. Line numbers are those of `main` @ `de414745`.

## Survey

### What the earlier records settled

- **Not in the first version.** Answers keep to three ways: the conductor's window, the integrator's window, a pull
  request to the target branch (B7 of the first record). The contract says so twice: "No command takes an answer from
  your program" (`docs/bridge-contract.md:133-134`) and "Nothing is answered through this file"
  (`docs/bridge-contract.md:151-152`).
- **The guards of the start** (B3 of the first record): only user ids on the bridge's list count; the command carries
  only the record's path; the path goes to the script as data; the reply says who started what. agc itself checks
  nobody, and a start by the command counts as the human's start (`docs/bridge-contract.md:31-39`).
- **Who sends.** The script layer writes; no AI session posts anything (B4). The bridge never runs
  `conductor.mjs list` itself (B8). The bridge is in another repository and agc is tied to no chat program (B10); the
  human's private Slack comes first (B11); whatever is decided must work in every repository that uses agc (B12).
- **What is built.** The tickets of the first version and of the tmux windows are `done` (`docs/tickets/E723.md:8`,
  `docs/tickets/E724.md:8`, `docs/tickets/E725.md:8`, `docs/tickets/E726.md:8`, `docs/tickets/E727.md:8`,
  `docs/tickets/E728.md:8`) and released (`CHANGELOG.md:259-361` for 6.3.0, `CHANGELOG.md:110-214` for 6.4.0). In this
  repository the event file is on (`.current/.config.json:21`) and unattended mode waits 30 minutes
  (`.current/.config.json:3`).
- **The bridge** is in another repository. Nothing in this repository shows how far it is.

### How an answer is stored today

- **The rule.** The conductor's session turns each reply that the human gives in its window into an `answer` call, and
  never stores a reply the human did not give (`docs/unattended-mode.md:582`). The integrator stores an answer that is
  typed in its own window (`docs/unattended-mode.md:262-263`) and one that comes as a pull request
  (`docs/unattended-mode.md:250-253`).
- **Five forms of the command** for seven cases (`tools/conductor.ts:34-35`, `tools/unattended.ts:20-25`,
  `docs/unattended-mode.md:586-594`). Each becomes one or two rows of text (`tools/unattended.ts:497-524`):
  `追認 代理第 <n…> 項`; `推翻 代理第 <n> 項：<text>` with `裁決 <subject>：<text>`; `裁決 <ticket>：<text>`;
  `驗收 <ticket>：<text>` or `部分驗收 <ticket> <scenarios>：<text>`; `裁決 <topic>：<text>`.
- **What is kept of a reply**: its number, the time and the rows (`tools/unattended.ts:138`,
  `tools/unattended.ts:536-537`), one line each in `replies-<manifest>.jsonl` in the conductor's folder
  (`tools/unattended.ts:144-145`), written under a file lock (`tools/unattended.ts:529`). Nothing says who gave the
  reply or through which way it came.
- **What ties a reply to what it answers**: the manifest, and the ticket id, the topic or the ruling's number inside
  the row. `--ticket` and `--accept` ask only that a lane or an earlier row of the manifest names the id
  (`tools/unattended.ts:313-316`); neither asks whether a question is open there (*Trial*). No form takes the number of
  a question's mail.
- **`--ratify`** covers the rulings that have no answer yet and that the last `list` printed
  (`tools/unattended.ts:498-501`); every `list` without `--ticket` writes its numbers over those of the one before
  (`tools/unattended.ts:461-462`). With no such file it ratifies nothing (`tools/unattended.ts:162-163`).
- **After the store.** While an integrator of that manifest is open, `answer` mails it
  `reply #<n> is stored — run conductor.mjs take-answers …` (`tools/unattended.ts:67`, `tools/unattended.ts:539`,
  `tools/conductor.ts:1231-1235`); the mail does not hold the reply. Otherwise `answer` prints the command that opens
  an integrator, or says that `wave-done` will (`tools/unattended.ts:64-66`, `tools/unattended.ts:324-328`). At step
  `done` the conductor's session runs that command once the human has finished answering, and arms its mailbox watch
  again (`docs/unattended-mode.md:623-629`).
- **Into the manifest.** `take-answers`, which the integrator runs, adds each reply to the Decisions table as
  `| <date> | 人類 | <row> | reply #<n> |` (`tools/unattended.ts:561-572`, `docs/unattended-mode.md:466-469`). When a
  stopped ticket resumes on that row, the launcher types the whole row into the lane's new session
  (`tools/lane-launch.ts:148-154`).

- **Only in unattended mode do the roles use the store.** The served texts name `list`, `cap`, `answer` and
  `take-answers` once, in a clause on unattended mode (`content/skill-conductor.md:10`). The conductor follows *The
  conductor* of `docs/unattended-mode.md` only when `state` prints `unattendedAfterMinutes`
  (`content/skill-conductor.md:43`), and the integrator reads that document only when the key is set
  (`content/skill-integrator.md:245`). Without the mode the conductor tells the human which window waits, and the
  human answers there (`content/skill-conductor.md:15`); the integrator writes the ruling as a `人類` row itself
  (`docs/lane-protocol.md:69`). The script's commands do not look at the mode: the repository of the *Trial* had no
  config.

### What only the conductor's session does

A program that calls `answer` gets none of this:

- It looks at the open question first, with `list --ticket <id>` (`docs/unattended-mode.md:583-584`).
- It makes the text say by itself what was decided: what the words refer to comes first, quoted, because the lane is
  told to go by its row alone (`docs/unattended-mode.md:609-617`). It shows the human the line that `answer` prints
  (`docs/unattended-mode.md:619`).
- It stores an unclear reply at once under the topic `沒說回答哪一題` and asks afterwards
  (`docs/unattended-mode.md:600-607`).
- It acts on words of the human that are not a stored reply: a pull request's state confirmed
  (`content/skill-conductor.md:17`), a window closed by hand (`content/skill-conductor.md:19`), going on after the
  integrator is gone (`content/skill-conductor.md:35`, `docs/unattended-mode.md:631-632`). In those cases it only
  notifies and waits (`docs/unattended-mode.md:637-640`).
- It lives in a window that a person may close; a lost conductor is not restarted (`content/skill-conductor.md:47`).
  The last conductor of a run keeps its window open (`content/skill-conductor.md:31`).

### When the conductor's session cannot take words

Looked up after the human asked, on Q1, why the conductor's window would close by itself.

- **At a wave boundary, by design.** A run has one conductor session per wave (`content/skill-conductor.md:8`). When
  a wave is closed and another can open, `wave-done` opens a fresh conductor in a new window and the earlier session
  ends (`content/skill-conductor.md:18`, `content/skill-conductor.md:27`, `tools/conductor.ts:1139-1165`). The fresh
  conductor closes the earlier window when the script opened it (`tools/conductor.ts:1171-1178`); an earlier window
  that the human opened is theirs to close (`content/skill-conductor.md:30`, `tools/conductor.ts:1179-1180`). When the
  fresh conductor cannot be opened, the script says so, writes a `conductor-not-opened` line, and the human opens one
  (`content/skill-conductor.md:28`, `tools/conductor.ts:1143-1149`).
- **Nowhere else does the script close the window of a conductor that runs.** `tools/conductor.ts` calls `closeWindow`
  five times: twice on the integrator's window (`tools/conductor.ts:915`, `tools/conductor.ts:1034`), once on the
  earlier conductor's after a hand-over (`tools/conductor.ts:1173`), and twice on a fresh conductor's window whose
  session did not start, at a `start` (`tools/conductor.ts:847`) and at a hand-over (`tools/conductor.ts:1158`).
- **By accident.** For the integrator's window the SOP names the causes: a person who closes it, a crashed host, a
  restarted computer (`content/skill-conductor.md:35`). For the conductor's own window it names none and says only
  that a lost conductor is not restarted (`content/skill-conductor.md:47`).
- **At a usage limit.** All sessions share one account; after the reset of a session limit the conductor goes on by
  itself and wakes the others (`content/skill-conductor.md:39`). Until then its window is there and its session does
  nothing. What the host does with text that is typed meanwhile was not looked up.
- **Which window it is.** The state names the conductor's window only when the script opened it: at a `start`
  (`tools/conductor.ts:638`) or at a hand-over (`tools/conductor.ts:1154`). Otherwise the field is empty
  (`tools/conductor.ts:230`): in a run that the human started by hand, for the whole first wave.
- **The integrator finds a stored reply without the conductor's session.** The script mails it when a reply is stored
  (`tools/unattended.ts:539`), and it runs `cap` at seven moments, among them when a timer has ended and before the
  row of a ruling is written (`docs/unattended-mode.md:225-240`).

### What carries a stored reply out, and what a question's mail says

Looked up for the second batch.

- **What the integrator does with each row** (`docs/unattended-mode.md:471-505`). `追認` needs nothing more. `驗收` and
  `部分驗收` complete the ticket or the checks they name. `裁決 <ticket>` goes by the state of the ticket, in six cases; a
  ticket stopped on the question resumes on the row, and the launcher resumes a ticket only on a row of its own
  (`docs/unattended-mode.md:476-492`, `docs/lane-protocol.md:69`). `裁決 <topic>` answers the step that its question
  stopped. `裁決 沒說回答哪一題` starts nothing: the integrator asks again every open question that the reply can mean. So
  a row has to name the ticket or the topic when it is stored.
- **A question's mail does not name them in a form that a script reads.** The integrator asks in plain text and mails
  the text with the subject `question` (`content/skill-integrator.md:278-279`); in unattended mode the subject is
  `question timed` when a timer runs, and the mail names the manifest's path (`docs/unattended-mode.md:199-209`).
  Nothing asks for labelled options or for a recommendation. The script takes a mail for a question by its `type`
  header (`tools/conductor.ts:428-431`) and looks in the subject for the word `timed` among words that white space
  divides (`tools/conductor.ts:456`), anywhere in the subject. So more words in the subject change nothing it reads
  today, unless one of them is the word `timed`: the ticket review ran `check` on a mail with the subject
  `question manifest=specs/x.md topic=the timed job` and got a `timed-question` line with a `deadline`. A subject is
  one line (`scripts/mailbox-watch.mjs:130-133`).
- **In the first wave the script knows no manifest.** `list`, `cap`, `answer` and `take-answers` refuse without
  `--manifest` until the state holds one (`tools/conductor.ts:1242-1246`); the conductor's session passes the path that
  the integrator's mail names (`docs/unattended-mode.md:634-635`).
- **After the last wave nobody but the conductor's session opens an integrator for the replies.** At step `done` it
  runs the command that `answer` and `list` print, once the human has finished answering, and arms its watch again
  (`docs/unattended-mode.md:623-629`). A conductor session that starts runs `list` right after `state`
  (`docs/unattended-mode.md:574-575`). When the integrator's window is gone in the middle of a wave, the reply is
  stored and the command is run only on the human's word (`docs/unattended-mode.md:631-632`).
- **A new start waits for those replies.** `start` and `precheck` refuse while the manifest of the run before is not
  closed (`tools/conductor.ts:754`, `tools/conductor.ts:767`), and a manifest does not close while a ticket waits for
  the human, a `留給人類` row has no answer, or a `代理` ruling is neither ratified nor overturned
  (`docs/unattended-mode.md:538-539`).
- **Fixed lines that the script types into a window that is up, or starts a session with**: the wake line, into the
  integrator's window (`tools/conductor.ts:930`), and the line that starts a fresh conductor at a hand-over
  (`tools/conductor.ts:38`, `tools/conductor.ts:1150-1155`).
- **The label of a start** is 1 to 64 letters, marks, digits and `._@:-` (`tools/conductor.ts:1385`). agc keeps it only
  in files that git never tracks (the note of the start, the state file, the event file) and types it into no window
  (`docs/bridge-contract.md:25-27`). A Decisions row is in a tracked file, and the launcher types the row into the
  lane's new session when a ticket resumes on it (`tools/lane-launch.ts:148-154`).
- **How the contract changes**: new types and new fields come without a new `v` (`docs/bridge-contract.md:268-271`).

### What a program outside agc can and cannot do today

- **It can already call the command.** `agc conductor` passes every argument on to the conductor's script
  (`bin/agc-init.mjs:4249-4250`, `bin/agc-init.mjs:4214`), `answer` included (*Trial*). Only the contract's two
  sentences stand against it.
- **A question's line does not say what it is about.** A `question` line holds `mail`, `window`, `text` and, with a
  time limit, `deadline` (`tools/conductor-events.ts:25`, `tools/conductor.ts:447-459`, `docs/bridge-contract.md:197`).
  The mail itself has seven header lines and a body (`scripts/mailbox-watch.mjs:145-147`); its body is the question's
  text (`content/skill-integrator.md:278`), its subject is `question` or `question timed`
  (`docs/unattended-mode.md:207-209`), and in unattended mode it names the manifest
  (`docs/unattended-mode.md:199-200`). Neither names the ticket or the topic that `answer` needs.
- **A question is written to the event file once** (`tools/conductor-events.ts:105-106`), and nothing records that it
  was answered or settled. No line is written when a reply is stored, a ruling is ratified or one is overturned: the
  fourteen types are `tools/conductor-events.ts:19-33`, and of the unattended commands only a full `list` writes a
  line (`tools/conductor.ts:1268-1271`).
- **A `list` line** holds the whole text of the list and the manifest (`tools/conductor-events.ts:26`), not the
  numbers of the rulings it printed.
- **Only fixed text is typed into a window that is up**: the wake line (`tools/lane-launch.ts:44`), the lines that
  start an integrator or a fresh conductor (`tools/conductor.ts:36-38`), and the record's path of a `start`, which is
  checked character by character first (`tools/conductor.ts:1383-1385`). Text is typed and then entered
  (`tools/lane-launch.ts:1499-1505`); neither driver looks at it.
- **The conductor's mailbox carries data, never approval** (`content/skill-conductor.md:53`). `to-lane.md` takes mail
  from the integrator only (`scripts/mailbox-watch.mjs:442-443`).

### What this clone's runs show

Read on 2026-12-29 in the directory that `git rev-parse --git-common-dir` prints; none of these files is tracked.

- **The conductor's mailbox** holds 86 mails since 2026-12-18, 26 of them questions: 25 up to 2026-12-24 and one since
  2026-12-25. Every one has the subject `question`; none is `question timed`.
- **What the questions look like**, read in the latest twelve. Seven list their options, by letter, by number or
  as list items in the text, and name the integrator's recommendation (mails 40, 45, 46, 49, 57, 60, 63); one asks
  yes or no to a recommendation (47); two ask for a check by a person (37, 43) and one whether such a check has passed (61);
  the latest (84) is a stop at a usage limit with nothing to rule on, which asks the human to say in the integrator's
  window that it may go on. Eleven of the twelve name the integrator's window as the place to answer. They are 170 to
  380 characters long. The fourteen before them were not read.
- **Rulings of agents.** None. No `代理` row is in the last version of any fan-out manifest that was deleted (100
  deletions in `git log --diff-filter=D -- 'specs/fanout-*.md'`, each read with `git show <commit>^:<path>`) or in the
  one on `main`. Fourteen of those manifests are of runs made since unattended mode was switched on here (`ca2be855`,
  2026-12-24): `specs/fanout-e701.md` to `specs/fanout-e734.md`.
- **Stored replies.** Two in all, one in each of two manifests: `驗收 E728：…` and a ruling on the topic of a manifest's
  approval, whose text quotes the question in front of the words.
- **The event files.** The current one has 6 lines, the one before 15. Between them: two `run-started`, two
  `integrator-opened`, two `wave-closed`, two `run-ended`, one `question`, four `list`, eight `alive`. Neither holds a
  `conductor-opened`, a `conductor-not-opened` or a `window-not-closed` line: each run had one wave, so no conductor
  was replaced. The state of the latest run (`agc-conductor.json`, step `done`) names no conductor's window and no
  starter: the human started it by hand.
- **What unattended mode keeps for the human** is what a reply from outside would reach. An agent never rules on,
  among others, a new fan-out manifest, a check that only a person can do and a release
  (`docs/unattended-mode.md:134-151`). The one `question` line of these files has the kind `human-only`.

## Trial

Made on 2026-12-29 in a scratch git repository outside the checkout, which held a copy of `specs/fanout-e734.md` and
nothing else; the command was `node <checkout>/bin/agc-init.mjs conductor answer …`, as a program outside agc calls
it. This clone's own store was not touched.

- `answer --topic 試驗 --text … --manifest specs/fanout-e734.md` printed `recorded as reply #1: 裁決 試驗：…` and the
  command that opens an integrator, and exited 0. The store held `{"number":1,"at":…,"rows":["裁決 試驗：…"]}`.
- `answer --ticket E734 --text B`, for a ticket that is `done` and has no open question, printed
  `recorded as reply #2: 裁決 E734：B` and exited 0.
- `answer --ticket E999 --text B` was refused with `no lane and no ruling row of specs/fanout-e734.md names E999`,
  exit 1.

### The whole suite with a prototype

Three runs of the whole suite on 2026-12-29, one after the other, each in a copy of `de414745` that `agc trial` made
and that was made a git repository of its own; the suite was run as CI runs it, with `check-scenario-tests` after it.

1. With the record, the three ticket files and the backlog lines: 5,559 tests, 0 failures, 1 skipped;
   `check-scenario-tests` passed (884 named tests of 212 done tickets).
2. With a prototype of what existing tests can see: the `reply` part in the usage line of `tools/conductor.ts` and of
   the built file, `asked` on every `question` line, and `rulings` and `checks` on every `list` line. 10 tests failed.
   Four are in `test/e723-conductor-events.test.mjs` (its S3, S4, S8 and S9), which compares whole lines of the event
   file. Six compare the usage line, one in each of `test/e466-window-state.test.mjs`,
   `test/e488-conductor-target.test.mjs`, `test/e490-wave-done-host.test.mjs`, `test/e699-answer.test.mjs`,
   `test/e704-conductor-precheck.test.mjs` and `test/e726-conductor-start.test.mjs`.
3. The same, with the new part also in the tests' one copy of the usage line (`test/fixtures/e466/harness.mjs:42`)
   and with the eight lines of the map's rulings index: 4 tests failed, the four of
   `test/e723-conductor-events.test.mjs`. So the six read the usage line from that one copy.

The tickets name these files (E735 the event test, E736 the fixture). The prototype shows nothing about the new
behaviour, which no existing test covers. No test opens `docs/bridge-contract.md`, `docs/unattended-mode.md`,
`docs/config.md` or the tracked `docs/architecture.md`, and none holds one of the sentences that the tickets change
(`grep` over `test/*.test.mjs` for the calls that open them and for `take-answers of`,
`A window that you open yourself` and `the fourteen types`: no match).

## Rulings

B-numbered rows are the human's own decisions, recorded as given. Q-numbered rows are rulings made in this session.

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| B1 | 2026-12-29 | What does this record discuss? | The second thing of the second version of the run bot: answering in the chat program. Given by the human at the start of the session, after the release of 6.5.0, with a pointer to Q4 of the tmux record. | — |
| Q1 | 2026-12-29 | Who stores a reply that comes from the chat program? | agc's script, at once, from what the outside program passes. No AI session is between the chat program and the store. The script checks that the mail named is a question of this run that has no reply yet, and puts the question's whole text in front of the choice. First asked with the example of a conductor's window that happened to be closed; the human asked why that window would close by itself. It does not (Survey, *When the conductor's session cannot take words*), and the question was asked again with a run that the human started by hand, and with what Q3 changed: a choice leaves a session nothing to put into words. Cost said with the question: a reply given after the last wave is stored while no integrator is open, and who opens one is asked next. | — |
| Q2 | 2026-12-29 | Does a reply that the outside program passes count as the human's own answer, and who checks the person? | Yes, on the terms of the start: the outside program decides who may answer, and agc checks nobody. With each such reply agc keeps that it came from an outside program and the label of the person, and the reply's row in the manifest's Decisions table shows both. Said with the question: an answer is a new ruling, so whoever can write as the human in the chat program can answer for them; the mark makes such a reply visible afterwards and does not stop it. | — |
| Q3 | 2026-12-29 | How much does a reply from the chat program carry? | A choice only, and no words of the human's own. Five choices: the integrator's recommendation for one question; one option of one question; the ratification of the rulings that one list shows; the overturning of one agent ruling, carried out as the `改回：` part of that ruling says (today's text for a bare overturn, `docs/unattended-mode.md:617`); a check by a person passed, for a ticket or for named scenarios. The stored row holds the question's whole text in front of the choice. agc limits the form of a reply and does not parse the options of a question; a choice that the question does not offer is asked again by the integrator, and the rules say so. A question that asks for an approval can be answered this way too, as the question said. Words of the human's own (another way, why a check failed, what to change) stay at the machine, and so do the words that are no stored reply: going on after the integrator is gone, a pull request's state confirmed, a window closed. | — |
| Q4 | 2026-12-29 | Where does this cut take replies from outside? | Only where unattended mode is on, that is, where `unattendedAfterMinutes` is set. Elsewhere the command refuses and says why. This cut does not change the rules of a run without the mode. | — |
| Q5 | 2026-12-29 | Does a repository take replies from outside only after it has set a key of its own? | Yes: a new config key, off by default (working name `conductorAnswers`), beside the condition of Q4. Without it the command refuses and says why, so that the outside program can pass the reason on. Other repositories change nothing until they set the key; this repository sets it in this cut. Taking the key away switches replies from outside off again, and the notices go on. The key bounds an outside program that keeps to the contract; any program on the machine can still call the earlier forms of `answer`, which Q2 leaves as it is. | — |
| Q6 | 2026-12-29 | How is a reply tied to its question? | In four parts, as recommended. (1) In unattended mode the integrator writes into the subject of a question's mail the manifest's path and the ticket or the topic, labels each option with a short token and names its recommendation; the rule goes into `docs/unattended-mode.md`, not into the served SOP. (2) The event file's `question` line gets the manifest and the ticket or topic; its `list` line gets the numbers of the agent rulings that have no answer and the tickets and scenarios whose check by a person is still to be made; a ratification from outside covers only the numbers it names. (3) An outside program uses a command of its own, `reply`, which names the mail and the choice, or the manifest with ruling numbers or a ticket; `answer` stays the conductor's own and does not change. (4) The script refuses, with the reason: a mail that is no question line of this run's event file; a mail whose subject names neither a ticket nor a topic; a mail that a stored reply names already; a question with a time limit that has passed; a question whose ticket or topic got another reply after the mail; a token that is not 1 to 8 letters or digits. Costs said with the question: a question whose mail lacks those words is answered at the machine; one question takes one reply from outside, and a change of it is made at the machine; after the time limit the human ratifies or overturns the agent's ruling from the list. | — |
| Q7 | 2026-12-29 | After the last wave, who carries out a reply from outside? | The script tells a conductor when it has stored such a reply while the run is at step `done` and no integrator is open: it types one fixed line into the conductor's window when the state names one that is still there, and otherwise starts a fresh conductor with that line. The line is fixed text with the manifest's path and holds nothing from the chat program. The conductor then does what its rules say today: the list, the integrator for the replies, its report, its closing. Nothing is opened when the integrator's window is gone in the middle of a wave: that stays on the human's word at the machine. Costs said with the question: a reply from the chat program makes windows open on the machine, as a start from there does, and each time costs the use of an integrator session, and of a conductor session when none is there. | — |
| Q8 | 2026-12-29 | Where is the label of the person kept and shown? | Only in files that git never tracks: the reply store, and a new line of the event file that the script writes for every reply stored from outside (the reply's number, what it answers, what was stored, the label). The row in the manifest says only that the reply came from an outside program. A reply given at the machine writes no such line in this cut. Reasons given: the contract keeps a start's label out of tracked files and out of every window; a manifest is committed, in this repository in public; the launcher types a Decisions row into a lane's session. | the part of Q2 that shows the label in the manifest |

Said to the human as an assumption on 2026-12-29, and not objected to in the reply that ruled Q1 and Q5: a command
stands in for the outside program in every scenario of this cut, and no scenario needs the real chat program. How far
the bridge is was not asked, because the cut does not depend on it.

## Settled while cutting

Points that the tickets needed and that no ruling names. None overturns a ruling. Each is told to the human in the
request for approval, and the approval covers them.

1. The command is `conductor.mjs reply`, in five forms: `--mail <n> --pick <token>`, `--mail <n> --recommended`,
   `--ratify <n>[,<n>…]`, `--overturn <n>` and `--accept <id> [--scenarios <ids>]`. Each takes `--by <label>`; the last
   three take `--manifest <manifest>`. A choice by `--mail` takes its manifest from the question's line.
2. The key keeps its working name, `conductorAnswers`. Only `true` switches it on.
3. Q4 says "where unattended mode is on" and names `unattendedAfterMinutes`. The mode is on when four things hold
   (`docs/unattended-mode.md:10-15`). `reply` tests the three that a script can read: `unattendedAfterMinutes` set,
   `prAutoMerge` `true`, `waveDoneAt` not `pr-open`. The fourth, that a conductor runs the fan-out, it cannot read.
4. `reply` also needs `conductorEvents` `true`: it finds a question in the event file, and Q8's line is written there.
5. The rows. A choice for a question: `裁決 <ticket or topic>：問題「<question>」：選 <token>`, or `：照整合者的建議`.
   A ratification: `追認 代理第 <n>、<n> 項`. An overturn: `推翻 代理第 <n> 項：<text>` and `裁決 <subject>：<text>`, with
   `<text>` = `不採用代理第 <n> 項的決定「<decision>」，照它的改回做：<its 改回 part>`. A check: `驗收 <id>：驗收通過` or
   `部分驗收 <id> <scenarios>：驗收通過`. The question's text comes from its line of the event file, where the paths of
   the machine are already written `<primary>` and `~`.
6. Three results: exit 0 and `recorded as reply #<n>: <row>` when the reply is stored; exit 1 and a
   `conductor: refused — <reason>` line when it is not (one line for each condition of the switch that does not hold,
   and otherwise one line, for the first reason that holds); exit 2 for a wrong command line. `answer` exits 2 for a
   manifest that cannot be read; `reply` exits 1 there, so that 2 always means a fault of the calling program.
7. What comes from the caller has a form: a token is 1 to 8 letters or digits; a ticket id and a scenario id are 1 to 64
   letters, digits, `.`, `_` and `-`; a manifest path and a label have the forms of `start`. A value of another form is
   exit 2 with one sentence that does not repeat it. Q6 counts the token among the refusals; it is refused this way.
8. The `question` line also gets `asked`, the time of the mail. Without it the script could not tell whether a reply
   came before or after the question. A line without `asked` is answered at the machine. The topic is the rest of the
   subject and holds no `：`; a subject that names a ticket gives no topic.
9. "A time limit that has passed" (Q6) is read from the `deadline` of the question's line. This is stricter than the
   rule for an answer at the machine, which counts until the row of the agent's ruling is in the manifest
   (`docs/unattended-mode.md:203`).
10. "Another reply after the mail" (Q6) is exact for replies in the store, which carry a time. A row that the integrator
    wrote itself, for an answer in its window or by a pull request, carries a day only
    (`tools/unattended.ts:126-128`): it counts when its day is later than the day of the question on the clock of the
    machine. So such an answer on the day of the question is not seen, and a choice for that question is stored. The
    integrator reads the question in the row. The contract document names this limit. A row of an agent never counts
    as a later reply.
11. From outside, an overturn is taken only for a ruling that has a `改回` part and no answer yet. A `模擬驗收` has no
    such part and is overturned at the machine. Q3 words the overturn by that part.
12. A ratification is taken only for rulings without an answer, and a check that passed only for checks that the list
    still shows as waiting. `answer` makes neither test; no session reads a reply from outside before it is stored.
13. The mark in the manifest (Q2, Q8) is the cell `出處`: `reply #<n>，外部程式`, where a reply of `answer` has
    `reply #<n>`. `list --ticket` shows the same words. The script reads the cell in both forms, so that a reply is
    moved once.
14. Q8's event line has the type `reply`, of kind `progress`, with `reply`, `manifest`, `answer` (which of the five
    choices) and, as they apply, `mail`, `token`, `rulings`, `ticket`, `scenarios` and `by`. A `reply` that is refused
    writes no line: its caller has the reason.
15. The `list` line always has `rulings` and `checks`, empty when the list shows none. The fields of a `question` line
    come from the subject whether the mode is on or not.
16. The contract document stops counting the types (`docs/bridge-contract.md:165`, `docs/bridge-contract.md:184`), so
    that a new type changes no number.
17. Three things follow from Q6 and are said in the contract: a question of an earlier run, whose event file was
    renamed, is answered at the machine; so is a stop that the integrator mails with no question to put, whose mail
    keeps the subject `question`; and when no integrator is open in the middle of a run, `reply` prints the line that
    `answer` prints there, which is meant for a person at the machine.
18. Q7's fixed line is `接手調節 <manifest>，有回覆待處理`. The manifest in it is the one the state file records, and the
    script tells a conductor only when the reply's manifest is that manifest and the run is at step `done`. So nothing
    that the caller passed reaches a window.
19. When no conductor can be told, the reply stays stored, `reply` exits 0, and one line says
    `conductor not opened — <why>; open a conductor session by hand`, with a `conductor-not-opened` line in the event
    file. `told conductor` and `opened conductor` promise only that the line was sent; an `integrator-opened` line
    shows that an integrator has opened. The typed line gets a new type, `conductor-told`.
20. Two replies close together: while one `reply` starts a conductor, another starts none and prints
    `conductor being opened — it takes this reply too`. A note beside the state file marks the start that is under
    way; one that a stopped `reply` left counts for five minutes, like the note of `start`.
21. No file under `content/` changes. The rules for the integrator (subject, tokens, rows from outside) and for the
    conductor (the fixed line) go into `docs/unattended-mode.md`, which both read in unattended mode
    (`content/skill-conductor.md:43`). Q6 says so for the first; the others follow it.
22. After a run that a person started in a window of their own, the state file names no conductor window until the
    first hand-over, so `reply` starts a fresh conductor beside that window. The contract says that a run which is to
    be answered from outside is best started with `start`.
23. No ticket sets `conductorAnswers` in a workspace. In this repository the line is written with the record, by this
    role and only on the human's word (Q5; the precedent is Q7 of
    `docs/discussions/2026-12-28-open-items-after-the-tmux-run.md`).
24. A question whose line has an empty `text` is refused (`mail <n> has no text; answer it at the machine`): the
    choice would stand behind no question. Found by the search for cases without a scenario.
25. The word `timed` of a subject is read in front of `topic=` only (E735), so that a topic which holds the word does
    not make a question of the human's a timed one. A subject without `topic=` is read as today. Found by the ticket
    review.
26. The reply store or the conductor's state file that does not parse stops `reply` as it stops `answer`, with exit 1
    and before anything is stored. The launch record does so only where the script reads it: for `--accept`, and for
    every choice when no integrator is open and no run is recorded for the manifest. Found by the ticket review.
27. Before it records the window of a conductor that it opened, `reply` reads the state file again, and records the
    window only when the file still records the same run at step `done` (E737). Found by the ticket review.

## Open questions

None. Every question of the two batches has a ruling.

## Not to do

- Words of the human's own through `reply` (Q3).
- An AI session between the chat program and the store (Q1).
- Any check by agc of who answers (Q2).
- Reading the options of a question in the script (Q3).
- The label in a tracked file, a mail or a window (Q8).
- An event line for a reply that `answer` stores (Q8).
- A change to `answer`, `list`, `cap` or the mail to the integrator (Q6).
- A change to a served text under `content/`.
- Replies from outside in a run without unattended mode (Q4).
- A conductor opened while the integrator's window is gone in the middle of a wave (Q7).
- Closing the window of a conductor that `reply` opened.
- The outside program itself, the ticket assigned in the tracker, and Teams: each has a record of its own
  (`docs/discussions/2026-12-27-tmux-window-driver.md`, Q4).
- Ready patches for the lane: the tickets carry scenarios only.

## Tickets

- E735 — The `question` and `list` lines of the event file name the manifest, the ticket or topic, the rulings and
  the checks, and in unattended mode the integrator writes them into the subject of a question's mail
  (`docs/tickets/E735.md`; 7 scenarios). Ruling Q6, parts 1 and 2.
- E736 — `conductor.mjs reply` stores the choice that a program outside agc passes on as the human's reply, where
  unattended mode and the new key `conductorAnswers` are on (`docs/tickets/E736.md`; 21 scenarios). Rulings Q1 to Q6
  and Q8.
- E737 — After the last wave, a reply that `reply` stores tells the run's conductor, or starts a fresh one, so that an
  integrator takes the reply (`docs/tickets/E737.md`; 8 scenarios). Ruling Q7.

## Waves

| wave | ticket | depends on |
|---|---|---|
| 1 | E735 | — |
| 1 | E736 | E735 |
| 1 | E737 | E736 |

- The three tickets run in one lane, in this order. Each builds on the one before, and all three change
  `tools/conductor.ts`, `tools/conductor-events.ts`, `tools/unattended.ts`, `docs/bridge-contract.md`,
  `docs/unattended-mode.md` and `docs/agent-map.md`, which one lane may own in a wave.
- Run time, as said to the human with the request for approval: about 2.5 to 3 hours for the one wave. The basis is
  the run of E734 on 2026-12-29, one ticket with 10 scenarios: 56 minutes from `run-started` to `wave-closed` by the
  clone's event file, of which about 29 were the lane's work (its review was approved in commit `245268a9`) and about
  27 the closing of the wave. This lane runs three tickets one after the other, with 7, 21 and 8 scenarios: by the
  number of scenarios about 1 hour 45 minutes of lane work, and about 2 hours 10 minutes with one closing. The figure
  said to the human has a margin on top, because the one measured run had 10 scenarios and E736 has 21, and no batch
  lane of this size has been measured. One wave for each ticket would add two closings and two hand-overs, about an
  hour, and nothing would run side by side either way.

## Cases without a scenario

One fresh subagent for each ticket file read that file and the section *Every decided case has a scenario* of
`docs/ticket-format.md`, and nothing else, and listed the cases that the prose decides and no scenario covers
(2026-12-29).

- E735: 13 cases listed, each answered with lines of a scenario. Five were words that the document scenarios S5 and S6
  did not ask for (the rule holds for a question timed or not; where the manifest's path starts; when `ticket=` and
  when `topic=`; a topic can hold spaces and holds no `：`; where `asked` comes from). Eight were cases of the fields:
  a `time` with another offset or with fractions of a second (S1); a `manifest=` after `topic=`, and a topic in a
  timed question (S2); the fields that stay when one is left out, and `asked` on a line whose subject carries no word
  (S3); an overturned ruling, the order of the numbers against the order of the text, and two tickets with checks that
  wait (S4).
- E737: 9 cases listed. Eight were answered with lines of a scenario: a `reply` that is refused at step `done` tells
  nobody (S3); the line of `answer` is absent in every outcome (S2, S4, S5); a `--manifest` that names the run's own
  manifest, and the manifest in the typed line (S1); `launchOptions.conductor` on the window (S2); a typing failure in
  a window that `reply` opened, and the window in the reason (S4); the time before the window is open (S5); the part
  lies in *The conductor* (S6). One was answered with a corrected sentence and a line: the note holds the time only,
  not the manifest, and the `reply` that did not write it leaves it (S5).
- E736: 32 cases listed. Twenty-nine were answered with lines of a scenario: a token that the question does not offer,
  and the only line printed while an integrator is open (S1); the cell `出處` for the rows of every choice, and the
  label in what `list` prints (S3); a label with each of the five choices (S4); a ratification after a `list` that
  noted other numbers, and the first reason of two (S5); a row that cannot be read, and the line printed for an
  overturn (S6); the line printed for a check, and a ticket that only a ruling row names (S7, S9); the switch for the
  other choices, the settings of unattended mode one by one, the switch in front of every other reason, and the config
  of the primary checkout when the command runs in a lane's worktree (S8); a manifest without a Decisions table, a
  recorded run without a manifest, and the first of two reasons (S9, S10, S11, S20); a later reply for a topic, a row
  of an agent, a reply that was moved into the table later, the day on the clock of the machine, and the next number
  in a store that holds replies (S12); the command line, that is a choice flag beside another choice, each flag twice,
  each flag without a value, an unknown flag, a loose word, numbers of 16 digits, an id of 65 characters and tokens
  with digits (S13); `~` for a path under the home directory (first in S14; the ticket review showed that the case
  cannot occur there, and it is S4 of E737 now); where the row and the part stand in
  `docs/config.md` (S15); the key as no security boundary in the contract (S16); two phrases of the integrator's rule
  (S18); `--manifest` against a recorded run, and the other choices where no manifest can be read (S20); and the
  stream of each line, said once in front of the scenarios. Two were answered with a corrected sentence and need no
  scenario: `agc conductor` hands its arguments on unchanged (`docs/install.md:429`), and `agc init` writes no such
  key today and the ticket changes no file of it. One was answered with both: a question whose `text` is empty is
  refused (a new row of the table and `mail` 75 of S9; point 24 above), and the ticket now says that a timed question
  without a `deadline` has no `asked` either.

## Review

2026-12-29, `ticket-reviewer` as a subagent, three rounds: 4 challenges that blocked, each a fact that the tickets had
wrong and none against a ruling, all corrected by this role; 11 pieces of advice, of which 10 went into the tickets
and the record and one goes into the request for approval. It replied `close` in the third round.

- E735: a topic that holds the word `timed` made a question of the human's a timed one, shown by a run of `check`.
  Closed with the rule that `timed` is read in front of `topic=` only, and a line of S2 (point 25).
- E736: the case of S14 in which a line names the store as `~/…` cannot occur, because the script takes the first
  worktree that git lists for the primary checkout. Closed by dropping the line; S4 of E737 shows `~` with the text of
  a window driver.
- E737: at step `opening` with the integrator's window open, `answer` mails the integrator and prints no line. Closed
  by correcting *When it tells nobody* and S3.
- E736 (second round): a launch record that does not parse stops `answer` only where the script reads it. Closed with
  that condition in the Context, S14, S16 and point 26.
- Advice taken: the second sentence of the contract that names three ways to answer; the files of agc's own that do
  not parse, and the line for "no integrator open" worked out before the reply is stored; the two sentences of
  `docs/unattended-mode.md` that the subject rule replaces; `updatedAt`; the state file read again before the window
  is recorded (point 27); the header of this record; the case list of E736; the basis of the run time.
- Advice carried into the request for approval: Q5 says that this repository sets `conductorAnswers` in this cut, and
  no ticket does (point 23).

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-29 | human | The ticket files E735, E736 and E737; the wave table (one wave: E735, then E736, then E737, in one lane); the rulings Q1 to Q8, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval; and the 27 points of *Settled while cutting*. The request named these by themselves: `reply` asks for three settings of unattended mode where Q4 names one (point 3), and for `conductorEvents` (point 4); a timed question is refused after its `deadline` (point 9); an answer that the human gave on the day of the question in the integrator's window or by a pull request is not seen (point 10); an overturn from outside needs a `改回` part, and a ratification and a check are taken only for what still waits (points 11 and 12); a question without a readable time, without a ticket and a topic, or with an empty text is answered at the machine (points 8, 17 and 24); exit 1 for a refusal and exit 2 for a wrong command line (point 6); what the script cannot tell about a conductor's window (points 19 and 22); and that no file under `content/` changes (point 21). It gave the run time as about 2.5 to 3 hours, and one wave for each ticket as the other plan. With the same reply the human said to write `"conductorAnswers": true` into `.current/.config.json` in the commit of this record (Q5, point 23): that line is the one exception in this run to the rule that this role writes no file under `.current/`. | the human's reply "核准，設定：是" to the request for approval, in this session |
