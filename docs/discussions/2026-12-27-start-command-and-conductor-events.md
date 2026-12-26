# A program starts an approved run, and the conductor's notices leave through an event file

Spec-workshop run, 2026-12-27. Source: the human's scope draft, given in this session in four parts (background, current
state, to do, not to do) with six open points. The draft's background holds eleven decisions the human had already
made; they are recorded below as B1–B11, as given, and were not asked again. Line numbers are those of `main` @
`06eb4875`.

The work is for this repository only: a command that starts the first conductor without a person typing, an event file
that the conductor's script writes, the document that describes both to the author of an outside program, and the rule
texts. The outside program (the bridge) and every line of chat-program code are in another repository.

## Survey

Every clue of the draft was checked against the code and the documents. All of them hold; the points below add what the
check found beside them.

- **How a run starts today.** The human opens a window in the primary checkout, invokes the `conductor` prompt and sends
  the record's path as the next message (`content/skill-spec-workshop.md:50-66`, `docs/config.md:605`). A window opened
  by hand gets neither the deny rules nor `launchOptions`, and the refuse-instead-of-ask setting only when the human
  types it (`docs/config.md:396`; the command of a script-opened window is built by `launchCommand`,
  `tools/lane-launch.ts:699-705`).
- **What the script opens.** `conductor.mjs open --record` opens the first integrator window, not a conductor
  (`tools/conductor.ts:527-531`). The only code that opens a conductor window is the hand-over inside `wave-done`
  (`handOver`, `tools/conductor.ts:799-829`): it types the conductor prompt line, then
  `接手調節 <manifest>，第 <n> 波次已關閉` (`tools/conductor.ts:30`, `tools/conductor.ts:810-818`). Text reaches a window
  as an `osascript` argument, never through a shell string (`tools/lane-launch.ts:1486-1492`,
  `tools/lane-launch.ts:1604-1613`), and a session counts as started only once the window shows that it is ready
  (`startSession`, `tools/lane-launch.ts:1501-1518`; two minutes, `docs/config.md:395`).
- **What `precheck` looks at.** The start conditions of `open`, and where the record is (`tools/conductor.ts:572-585`,
  `docs/config.md:605-614`). Of the record it compares only the bytes with the copy on the target branch
  (`tools/conductor.ts:558-564`); it never reads its tables. See *Trial*.
- **Nothing stops a second run.** `open --record` refuses only while the recorded integrator window still exists
  (`tools/conductor.ts:492-495`). Otherwise it writes the new run over the recorded one
  (`tools/conductor.ts:528-529`); only the SOP tells a conductor to resume instead (`content/skill-conductor.md:14`).
  The same holds inside one run: once the window is gone, a second `open --record` of the same record is accepted, after
  an integrator's session that did not start and after an integrator found gone in the first wave (the ticket
  reviewer's trial with the conductor fixture, *Review*, C1).
  The state file is written by temporary file and rename, with no lock (`tools/conductor.ts:208-212`).
- **When a run has ended.** `wave-done` sets the step `done` both for `all waves done` and for `no wave can open`
  (`tools/conductor.ts:748-749`). After a run with nothing left for the human, the manifest's status line reads
  `狀態：已結案` (`specs/fanout-e722.md:5`, and the six manifests deleted before it). In unattended mode a manifest does
  not get that line while a ticket waits for the human, a `留給人類` row has no answer or a `代理` ruling is neither
  ratified nor overturned (`content/skill-integrator.md:200`, `docs/unattended-mode.md:530-531`). Without
  `unattendedAfterMinutes` it gets the line as soon as no later wave remains to open, also while a lane that is not
  merged holds a ticket at `stopped — awaiting manual verification` (`content/skill-integrator.md:176`,
  `content/skill-integrator.md:200`); the script then prints `all waves done` for it (`tools/conductor.ts:759`). Such a
  lane keeps its worktree until it is merged or the human abandons it (`content/skill-integrator.md:176`,
  `content/skill-integrator.md:199`). The first wording of this point left the mode out; the ticket review found it
  (*Review*, C3). The test for the line is `isManifestClosed` (`tools/fanout-manifest.ts:1013-1020`). The count of agent
  rulings in a row is kept for each manifest (`tools/unattended.ts:489-495`).
- **Who started a run** is recorded nowhere: no code reads the record's approval table or keeps a name (searched in
  `tools/`, `scripts/`, `bin/`, `guards/`, `gates/`, `prompts/`).
- **The rules on the start.** "The human starts it in the primary checkout" (`content/skill-conductor.md:8`); "a new
  manifest always needs the human" (`content/skill-conductor.md:23`); a lost conductor is not restarted
  (`content/skill-conductor.md:47`). The prompt's description says "Human-started" (`tools/registry.ts:1052`,
  `prompts/conductor.ts:6`). A new fan-out manifest is one of the questions an agent never rules on
  (`docs/unattended-mode.md:142`).
- **Notices today.** A notice is the conductor session's reply in its own window. The texts say "notify the human" or
  "tell the human" and name no channel (`content/skill-conductor.md:15`, `content/skill-conductor.md:23`,
  `content/skill-conductor.md:35`, `docs/unattended-mode.md:213`, `docs/unattended-mode.md:631`). What the script prints
  for them is the fixed table `CONDUCTOR_OUT` (`tools/conductor.ts:60-125`). No script sends a notice. The one file
  written for an outside watcher is `staleDispatchNotifyFile`: one JSON object, written over the last one, and only
  when `tw_get_state` runs (`docs/config.md:197-213`, `tools/stale-notify.ts:33-36`).
- **Questions.** Under a conductor the integrator asks in plain text in its own window and sends each question to the
  conductor's mailbox as a `type: question` message that holds the whole text (`content/skill-integrator.md:278`).
  `conductor.mjs check` prints one `integrator waiting for an answer — window <id>, to-lane#<n>: <question>` line for
  each such message, and prints it again at every run (`tools/conductor.ts:356-365`, `tools/conductor.ts:868-873`).
- **The time limit of a question is stored nowhere.** In unattended mode the integrator starts a background timer of
  `unattendedAfterMinutes` in its own session (`docs/unattended-mode.md:199-201`). A question that stays with the human
  starts no timer (`docs/unattended-mode.md:263`), a new session asks again with a new timer
  (`docs/unattended-mode.md:554`), and nothing in the mail says which of the two a question is, or that it was
  answered. A step where the integrator only notifies the human and waits is not mailed at all
  (`docs/unattended-mode.md:211-213`).
- **The list.** `conductor.mjs list` prints the rulings not yet ratified, what waits for the human and the stored
  replies, and stores the numbers of the rulings it printed (`tools/unattended.ts:443-464`); `answer --ratify` covers
  only those (`tools/unattended.ts:498-502`). The conductor runs it when its session starts and when the run has ended
  (`docs/unattended-mode.md:566-568`).
- **Signs of life.** The conductor's mailbox watch ends after 29 minutes at the latest
  (`scripts/mailbox-watch.mjs:6`), and the conductor runs `conductor.mjs check` before it arms the watch again
  (`content/skill-conductor.md:15`). `check` writes nothing while the integrator's window exists
  (`tools/conductor.ts:868-873`); the state file changes only at `open`, `close`, `wave-done` and when the integrator
  is found gone.
- **Where the conductor's files are.** `agc-conductor.json` and the folder `agc-conductor/`, both in the directory
  `git rev-parse --git-common-dir` prints, so never tracked (`tools/conductor.ts:21-22`, `tools/conductor.ts:170-178`,
  `docs/config.md:603`). `.current/` is tracked in this repository (`git ls-files .current`: 1,217 files), and a new
  file under it is not ignored (`git check-ignore .current/<new file>` exits 1).
- **Config keys.** A key is declared in `WorkspaceConfig` and parsed by hand (`tools/config.ts:23-45`); an unknown key
  is ignored without a message (`test/config-versioning.test.mjs:136-140`). The conductor reads
  `unattendedAfterMinutes` always from the primary checkout (`tools/conductor.ts:481`, `tools/conductor.ts:627`), and
  `waveDoneAt`, `launchOptions` and `prHost` from the target branch unless `"artifacts": "local"`
  (`tools/conductor.ts:268-272`, `tools/conductor.ts:312-329`). `docs/config.md:601-603` says that the conductor has no
  key of its own.
- **The human's answers** come in three ways: in the conductor's window, in the integrator's window, or as a pull
  request to the target branch (`docs/unattended-mode.md:203-205`).
- **The tracker rule** "A stop's open question is never posted by a tool" speaks of tracker items only
  (`docs/ticket-format.md:196-197`).
- **Agent rulings and new tickets.** With `unattendedAfterMinutes` set, as in this repository (`.current/.config.json`,
  30 minutes), a ruling of an agent may change a ticket or add one to the current manifest
  (`docs/unattended-mode.md:118-132`, `docs/unattended-mode.md:142`).
- **A defect found on the way.** `open --record` carries the conductor-window fields of the recorded run into the new
  one (`tools/conductor.ts:528`). After a finished run, a conductor that the human opens by hand in a new window is
  therefore not known to the script: the next hand-over takes the earlier run's last conductor window for the one to
  close and prints no reminder for the real one (`tools/conductor.ts:801-802`, `tools/conductor.ts:831-843`).
- **This repository is public** (`gh repo view --json visibility`). A file that holds the full text of questions must
  never reach a commit here.

Checked again after B12, for a repository other than this one:

- **Where the state folder is.** `agc init` records `"artifacts": "local"` by default, and `.current/` then stays out of
  git through `.git/info/exclude` (`docs/config.md:235`, `docs/config.md:241`); this repository tracks it. With
  `"knowledge": "local"` the conductor reads the record and the manifest in the primary checkout, not on the target
  branch (`docs/config.md:267`, `tools/conductor.ts:268-272`).
- **Where a conductor can run.** On a Mac with iTerm2, in a repository whose origin has a pull-request host; anywhere
  else `open` and `precheck` refuse and name the reason (`docs/config.md:609-611`).
- **How a program finds agc's scripts.** The server fills its own folder into the texts it serves for `<agc install>`
  (`prompts/install-root.ts:14-18`), so only an AI session is told the path. With the install the guide gives, that
  folder is in npm's cache (`docs/install.md:35`). The `agc` command has no subcommand that prints the folder or runs
  the conductor's script (`bin/agc-init.mjs:20-45`).
- **Names of records.** All 66 records here have names of ASCII letters, digits, `.`, `_` and `-`; the SOP lets the
  human name any other path (`content/skill-spec-workshop.md:31`).
- **Two runs in one clone get mixed up.** While no manifest is recorded, in a run's first wave, a reply stored for any
  manifest is mailed to the integrator that is open (`tools/conductor.ts:885-889`). For a manifest other than the
  recorded one, `answer` prints the command that opens an integrator for it (`tools/unattended.ts:324-328`); run between
  two waves of the recorded run, that command writes the other run over it (`tools/conductor.ts:492-495`,
  `tools/conductor.ts:528-529`).

## Trial

Run in this checkout on 2026-12-27; `precheck` opens nothing and only fetches.

- `conductor.mjs precheck --record docs/discussions/2026-12-26-review-followups-run-2.md` printed
  `ready — start the conductor prompt, then send … as the next message` and exited 0, although the record's one ticket,
  E722, is `done`.
- `conductor.mjs precheck --record README.md` printed the same `ready —` line and exited 0: any file that is on the
  target branch passes.
- A path that does not exist printed `conductor: cannot read <path>: ENOENT …` with the absolute path of the checkout,
  then the usage.
- `conductor.mjs state` printed the last run at step `done`, with its manifest.
- Of the 66 records under `docs/discussions/`, all 66 hold an approval table with a row decided by `human`; 61 hold a
  wave table; in 59 of those 61 every ticket of the table is `done`, and the other two hold tickets that are stopped for
  good.
- The conductor's mailbox of this clone, nine days of runs: 76 mails to the conductor, 25 of them questions, each with
  the subject `question`, and 49 reports, 47 of them wave-done reports; the mailbox folder is 112 KB and nothing clears
  it.
- `agc conductor state` printed the usage of `agc`: the command has no such subcommand.
- With the conductor tests' fixture and its stand-in window driver: a state file of a finished run that names conductor
  window 77, then a hand start (`open --record`), then `wave-done` twice, as the conductor and its successor run it.
  The new run kept window 77 as its own conductor window. At the first hand-over the script printed
  `closed conductor — window 77` and never the reminder `close the earlier conductor's window by hand`; the window of
  the conductor that the human had opened was not named.
- `git ls-remote --exit-code --heads origin refs/heads/<branch>` against this repository's origin: exit 2 for a branch
  that origin does not have, exit 0 for `main`, and exit 128 with the origin's address made unreachable; `git fetch`
  of the missing branch exits 128 with `fatal: couldn't find remote ref <branch>`.
- With the same fixture: a record committed and pushed to `origin/main` from a second clone, then
  `precheck --record <that record>` in the first checkout, which had not pulled. It printed
  `conductor: cannot read <record>: ENOENT …` with the checkout's absolute path, then the usage, and exited 2. After
  `git -c pull.rebase=false pull --ff-only origin main` in that checkout the same command printed `ready —` and exited
  0. A hand start pulls first (`content/skill-spec-workshop.md:54`); a start from a chat program has nobody at the
  checkout to do it. After a run the integrator leaves the checkout on the target branch, pulled
  (`content/skill-integrator.md:206`).
- The surface of the planned change, applied to a scratch copy of `06eb4875` with `agc trial`, then the build, the
  checks and the whole suite (5,435 tests) there. Applied: the usage line with `start` in it; the conductor-window
  fields set anew at `tools/conductor.ts:528`; the key `conductorEvents` in `tools/config.ts`; a new source file
  `tools/conductor-events.ts`; a new bullet after `content/skill-integrator.md:278`; a `conductor` entry in the usage
  and the dispatch of `bin/agc-init.mjs`; the edits of `docs/config.md`, `docs/ticket-format.md` and
  `docs/unattended-mode.md`, and a new `docs/bridge-contract.md`. The build, `check:agent-map` and `check:no-comments`
  passed. Nine test files failed. Five failed through the one copy of the usage line in the tests' fixture
  (`test/fixtures/e466/harness.mjs:41`): `e466-window-state`, `e488-conductor-target`, `e490-wave-done-host`,
  `e699-answer`, `e704-conductor-precheck`. Four failed only because the copy is not a git repository
  (`e178a-integrator-role`, `e522-check-doc-reads`, `e538-no-doc-reads`, `release-staging`), as did
  `check:md-tables` and `check:bookkeeping`. No test that pins the integrator's text, the config keys, the usage of
  `agc`, the prompt composition or the context budget failed.
- The architecture map cites, by line, 25 places of `bin/agc-init.mjs` (the last: lines 3811-3815), 29 of
  `content/skill-integrator.md` (the last: line 245), 3 of `tools/conductor.ts`, 5 of `tools/config.ts`, 3 of
  `docs/ticket-format.md` (the last: lines 277-279), 2 of `docs/install.md` (the last: lines 387-389), and one each of
  `docs/config.md` (line 22) and `docs/unattended-mode.md` (lines 203-205); counted with a script over
  `docs/agent-map.md`. Its citation check asks for a map edit only when a cited line moves
  (`scripts/check-no-comments.mjs`, `checkCitations`).

## Rulings

B1–B12 are the human's own decisions, recorded as given: B1–B11 from the scope draft, B12 given during the session.
Q-numbered rows are rulings made in this session.

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| B1 | 2026-12-27 | What may the program run? | Only tickets the human approved: those of a record discussed and approved in spec-workshop. It pulls no item from a tracker and cuts no ticket. | — |
| B2 | 2026-12-27 | What starts a run? | A person assigns it: the human gives the command and names the one discussion record to run. An approval does not start a run. | — |
| B3 | 2026-12-27 | Where does the first version's trigger come from, and what guards it? | From Slack, and the chat program takes this one command only. Four guards: only user ids on an allow-list count; the command carries only the record's path; the path goes to the script as data and is never put into a prompt or a shell string; the reply says who started which record. | — |
| B4 | 2026-12-27 | Who sends a notice? | The script layer: agc's script writes events to a file, and a bridge program outside agc sends them to the chat program. An AI session posts nothing itself. | — |
| B5 | 2026-12-27 | Which kinds of notice are there? | Four: progress (the human is not mentioned); a question with a time limit (mentioned, with the limit); something that can only wait for the human (mentioned); something went wrong (mentioned). | — |
| B6 | 2026-12-27 | May the whole text of a question go to the chat program? | Yes. | — |
| B7 | 2026-12-27 | Are questions answered in the chat program? | Not in the first version. Answers keep to the three existing ways: the conductor's window, the integrator's window, a pull request to the target branch. | — |
| B8 | 2026-12-27 | Does the bridge run `conductor.mjs list`? | No. What it forwards is the list that the conductor itself ran. | — |
| B9 | 2026-12-27 | How are the sessions run, and where? | As interactive sessions (conductor, integrator, lane), not with `claude -p`. The first version runs on the human's present Mac. | — |
| B10 | 2026-12-27 | Where does the bridge live? | In another repository. agc is tied to no chat program. | — |
| B11 | 2026-12-27 | Which chat program first? | The human's private Slack. Teams is tried separately, later. | — |
| B12 | 2026-12-27 | Is this for this repository only? | No. Whatever is decided here must also work in the other repositories that use agc: every such repository is to be able to use it. Given by the human after the first batch of questions, not asked. | — |
| Q1 | 2026-12-27 | B1 lets the program run only approved tickets, yet in unattended mode a ruling of an agent may change a ticket or add one during a run. Does B1 limit only what a run starts from? | Yes. B1 limits the start: only an approved record is accepted. Once a run has started it is like a run the human started, and the rules of unattended mode stay as they are. | — |
| Q2 | 2026-12-27 | Where is the event file, what switches it on, and does it carry a version? | A file with the fixed name `agc-conductor-events.jsonl` in the directory `git rev-parse --git-common-dir` prints, beside the conductor's state file and mailbox, so git never sees it in any repository. The key `conductorEvents`, set to `true` in the primary checkout's `.current/.config.json`, switches it on; without the key nothing is written. One JSON object on each line, lines only added at the end; every line carries `"v": 1`, and only a renamed field or a changed meaning raises the number. The human then asked whether such files pile up and can be deleted: Q6. | — |
| Q3 | 2026-12-27 | What does the human get back after the command that starts a run? The first wording was not understood; it was put again in plainer words and split (Q5 took who started the run). | A new command of the conductor's script, for the program outside agc to call, makes the checks that are made before a hand start today, then opens a conductor window and gives it the record's path. It ends in one of three ways. Started: one line that names the record, and a conductor window is open. Not ready: one line for each reason, and nothing is opened. Wrong command or wrong path: one line, and nothing is opened. The reasons are agc's own English sentences, passed on unchanged. "Started" is reported only once the session in the window is up, which can take about two minutes. | — |
| Q4 | 2026-12-27 | May the program start a run while the run before it still has something that waits for the human? The first wording was not understood; it was put again as three options. | No (option 1). The command refuses while a run is under way, while an earlier start has not finished, and while the run before it has ended but still has something that waits for the human: a ruling of an agent not yet ratified, a question not yet answered, or a ticket not yet checked by hand. The first two were stated as given and not objected to. A refused start leaves the hand start as it is today. | — |
| Q5 | 2026-12-27 | Does agc keep who started a run? | Yes. The calling program may give a label (for example the chat program's id of the user). agc writes it only into the two files that git never sees: the run's state file and the first line of the event file. agc decides nothing by it; who may start is decided by the calling program's list (B3). | — |
| Q6 | 2026-12-27 | The event file is one file that only grows. Is it ever cleared? | Each new run starts a new event file, and the file of the run before it is kept under one fixed name, so there are never more than two. A reader that finds the file has started over reads it from the top; the contract document says so. The conductor's other files (the mailbox) are not touched by this cut. | — |
| Q7 | 2026-12-27 | At which moments does the script write a line, and of which of B5's four kinds is each? | Progress: a run starts (which record, who started it); the integrator of a wave is open; a wave has ended (which pull requests); a fresh conductor has taken over; every wave is done. Question with a time limit: the integrator asks a question that an agent rules on once the time is over. Only the human: the integrator asks a question that only the human can answer; the integrator has stopped and waits for the human; the run has ended while lanes still wait; the whole text of the list that the conductor ran; an earlier conductor window is the human's to close. Problem: the integrator's window is gone; a window does not close; the fresh conductor does not open; the state of a pull request cannot be read; a command of the conductor is refused. The integrator's rule changes with it: it mails the conductor every stop where it waits for the human, not only its questions. | — |
| Q8 | 2026-12-27 | What is the sign of "no activity for too long"? | The script writes one line at every `check` of the conductor, which a conductor that follows its loop runs at least every 29 minutes and at every question. The reader judges: a run under way with no new line for longer than the reader's own limit is silent; the contract document suggests 45 minutes and no more. It shows a conductor that has died, a computer that sleeps and a pause at a usage limit. It does not show a conductor that lives while an integrator or a lane is stuck without a word; this cut leaves that as it is. | — |
| Q9 | 2026-12-27 | How does the script learn that a question has a time limit, and when it ends? | The integrator writes the word `timed` into the subject of the mail of a question whose timer it starts. For such a mail the script works out the end as the time of the mail plus `unattendedAfterMinutes`. A mail without the word is a question only the human can answer, and so is every question where `unattendedAfterMinutes` is not set. When a question with a time limit is later left to the human, the integrator mails it once more without the word. | — |
| Q10 | 2026-12-27 | Does the start command read the record? | Yes, three things, each a reason for "not ready": the record holds a wave table; its approval table holds a row decided by `human`; at least one ticket of the wave table is not `done`. `precheck` stays as it is (Q4 of 2026-12-25 stands). The approval row is text in a file: the check stops a wrong file, not a forged one; the gate is still that the record is on the target branch. | — |
| Q11 | 2026-12-27 | How does a program outside agc call the conductor's script, whose folder only an AI session is told? | The `agc` command gets a subcommand `conductor` that passes the arguments after it on to the conductor's script, unchanged (option A). The program runs `agc conductor start --record <record>` the way an adopter runs `agc init`. The version it calls has to be the version of agc that is registered in the host; the contract document says so. Not taken: a subcommand that only prints the install folder (B); a path kept in the program's own settings (C). | — |
| Q12 | 2026-12-27 | Where are the three statements of the draft's part D written? | In documents only; the text served to the conductor and the description of its prompt stay as they are, because the conductor does the same whoever started it. A start by the command is made on the human's word and counts as the human's start: `docs/config.md`, the conductor's part, and the contract document. Notices have a channel, the script writes the event file and agc itself sends nothing: `docs/config.md`, the part of the new key, and the contract document. With the event file on, the whole text of a question is written to it and the program that reads it can send it off the machine: the same two places, as a warning; and the sentence of `docs/ticket-format.md` about a stop's open question says that it speaks of the tracker. The only rule texts that change are the integrator's two of Q7 and Q9. | — |
| Q13 | 2026-12-27 | Does the contract document also say what a machine and a clone need before the first start? | Yes, as a list of one line each: trust in the folder, the bypass warning accepted once, agc registered, iTerm2, the pull-request tool signed in, the config keys, why a clone of its own, a computer that stays awake with a user signed in, and the permission the system asks for the first time. | — |
| Q14 | 2026-12-27 | A new run takes over the conductor-window fields of the run before it (trial). Is that repaired in this cut? | Yes. A run that begins sets these fields anew: the window of the conductor that the start command opened, or none for a hand start, so that the first hand-over reminds the human to close the conductor they opened. | — |
| Q15 | 2026-12-27 | A record that was just merged is not in a checkout that nobody has pulled (trial), and a start from a chat program has nobody at the checkout. Does the start command bring the checkout up to date itself? The first wording was not understood; the human asked whether it means that the main branch is pulled before the feature branches are cut, which it does, and the question was put again as: who makes that first step. | Yes (option A). Before its checks the start command moves the checkout forward to the newest target branch, by fast-forward only: no merge commit, nothing rewritten, nothing discarded. It does so only while the checkout is on the target branch. When git refuses the fast-forward, nothing is changed and the reason is one of the "not ready" lines. On any other branch it changes nothing and the checks decide as before. Not taken: the command only refuses, and the calling program or the human pulls first (B). | — |
| Q16 | 2026-12-27 | Four tickets in two waves, or the two tickets that change the conductor's source as one ticket in one wave? Measured on earlier runs: a lane takes 20 to 36 minutes, a wave adds about 17, one ticket alone took about 75 from dispatch to merge; two waves were put at 2 to 2.5 hours, one wave at about 1.5. | Four tickets, two waves: the event file, the `agc` subcommand and the integrator's rules in wave 1, the start command in wave 2. The half hour that one ticket would save is not worth tying the start command and the event file to one stop. | — |

## Open questions

None.

## Not to do

From the scope draft, as given: the bridge program itself and any Slack or Teams code; answering a question, ratifying
or overturning a ruling in the chat program; Linux, tmux and a cloud deployment (a second version); `claude -p`;
scanning a tracker for items or cutting tickets; a self-hosted runner on the human's Mac.

## Settled while cutting

Decided by spec-workshop while the tickets were written, inside the rulings above. None of them was a question of its
own; the human sees this list before the approval.

The event file (E723):

1. The earlier run's file is kept as `agc-conductor-events.prev.jsonl` (Q6 asked for one fixed name).
2. Every line holds `v`, `seq`, `at`, `type`, `kind` and `text`. `kind` is one of B5's four, written `progress`,
   `timed-question`, `human-only` and `problem`, or `alive` for the sign of life of Q8. There are fourteen types; the
   table is in the ticket.
3. A run's file begins when an `open --record` begins a run, or when the start command has passed. An `open --record`
   of the recorded run's own record, while that run has not ended, continues it: nothing begins again, in the event
   file (E723) or in the state file (E726). A run that a person starts by hand writes events too. (The second sentence
   was added after the ticket review, C1.)
4. A question is written once, at the first `check` that prints it, with the mail's whole body as its text.
5. The list is written whenever `list` runs without `--ticket`, whoever runs it; it is progress when nothing waits.
6. A refused command is a problem line for `state`, `open`, `close`, `wake`, `wave-done` and `check` only. `precheck`
   and the start command answer their caller. `cap`, `answer`, `take-answers` and `list` write none: the integrator
   reads the exit codes of the first and third, the second is typed for a person at the window, and `list` is refused
   whenever a conductor starts in a clone with no manifest recorded yet (`docs/unattended-mode.md:566-570`). (Corrected
   after the ticket review, A1: it read "at every start of a run's first conductor".)
7. A problem line says what the script saw. While a conductor replaces an integrator it tries a refused step again by
   itself (`content/skill-conductor.md:21-22`); the lines of those tries are written all the same, and the contract
   document says that an `integrator-opened` line for the same wave can follow them.
8. In every text the path of the primary checkout is written `<primary>` and the home directory `~`. agc looks for
   nothing else in a text: the whole text of a question goes out as the integrator wrote it (B6).
9. An event that cannot be written is one line on stderr and never changes what a command does or returns.
10. No line is written for a wave whose facts are not met yet, for a ruling of an agent (the list carries those, B8),
    for a window whose check timed out, or for a wave that is skipped.

The integrator's rules (E725):

11. A stop with no question is mailed as a `type: question` with the subject `question`, not as a new type of mail: the
    conductor's rule for a question then carries it, and the conductor's text stays as it is (Q12).
12. The mark of Q9 is the subject `question timed`. The three statements about it go into `docs/unattended-mode.md`,
    which the integrator reads when the mode is on, because a timer exists only in that mode. The served SOP gets only
    the bullet about a stop; its bullet about a question stays byte for byte.

The `agc` subcommand (E724):

13. `agc conductor` reads no argument of its own. Its usage entry is a constant of its own below the last line of
    `bin/agc-init.mjs` that the architecture map cites.

The start command (E726):

14. It is `conductor.mjs start --record <record> [--by <label>]`, with the exit codes of `precheck`: 0 started, 1 not
    ready, 2 a wrong command line. It takes no `--target`: the conductor it opens is given the record's path and nothing
    else, so the run opens on the origin's default branch (`content/skill-conductor.md:10`), and a target that only the
    start command knew would be checked and then not used. A run to another branch is started by hand.
15. How B3's "the path is never put into a prompt or a shell string" is read: the calling program builds neither; it
    gives the path as one argument. The script types the path as the conductor's first message, which is how a
    conductor is given its record and what part A of the draft asks for. It does so only for a path of 1 to 240
    characters that holds nothing but letters, marks and digits of any script, `.`, `_`, `-` and `/`, does not start
    with `-` or `/` and has no part `.` or `..`, and only after the record was found on the target branch. A path of
    another form is answered with one line that does not repeat it.
16. The label is 1 to 64 characters of the same kinds plus `@` and `:`. It is never typed into a window.
17. A run is under way at the steps `opening`, `integrator-open`, `wave-closed` and `integrator-gone`. So a run that was
    given up half-way keeps the start command refused until a person starts the next run by hand or moves the state
    file aside.
18. A start leaves a note, `agc-conductor-start.json`, beside the state file. An earlier start is not finished while
    its note is there and its conductor window exists (or, before the window is known, for five minutes). Only an
    `open --record` that begins a run removes the note. So a conductor that the command opened and that never opened
    a run keeps the command refused until its window is closed. A run takes the note's window and label only while
    that window exists; otherwise it begins as a hand start (added after the ticket review, C6).
19. Whether the run before still has something for the human is read, after a fetch, from two things: the status line
    of its manifest on that run's target branch (`isManifestClosed`), and whether a lane of that manifest still has its
    worktree with a ticket at `stopped — …`. A manifest that is no longer there stops nothing. So a lane that the human
    neither checks nor abandons keeps the command refused, until that is done or a person starts the next run by hand.
    (The fetch and the second test were added after the ticket review, C2 and C3: without unattended mode a manifest
    is closed while a ticket still waits for a check by hand, which Q4 names.)
20. Every reason that is found before the fast-forward is printed, as `precheck` prints all of its own, and the
    checkout is then not touched; a fetch moves nothing of it. A fast-forward that was made stays, whatever the later
    checks find.
21. The record's tables and the ticket files are read where the conductor reads its files: on the target branch, or in
    the primary checkout under `"knowledge": "local"`. A ticket without a file is a reason of its own. A ticket that is
    `stopped — …` is not `done`.
22. A record that is not in the checkout is a "not ready" reason with exit 1, not the exit 2 of `precheck`.
23. The label is kept as `startedBy` in the state file; what `state` prints does not change.
24. A start that is refused, or whose session does not come up, writes no event: its caller has the lines.
25. No line that the start command prints holds the path of the primary checkout or the home directory.
26. *Start of the run* in spec-workshop's text does not change: after an approval the human still gets the hand start.
27. The last conductor's window of a run stays open, as today; the start command does not close it.
28. No scenario needs a device or a person. The window is opened by the code that the hand-over already uses. Two needs
    of a Mac that runs unattended (it stays awake with a user signed in; the permission macOS asks for the first time
    one program controls another) were not tried in this repository: the contract document lists them as needs that
    agc does not check.

The cut:

29. `docs/agent-map.md` belongs to E723 in wave 1 and to E726 in wave 2. E724 and E725 change only lines below the last
    line of each file that the map cites, and each has a scenario that checks it.
30. E726 depends on E723, whose code it uses, and on E724, whose command its documents name.
31. The tickets switch `conductorEvents` on nowhere. In this repository the human switches it on.

Added after the ticket review (*Review*):

32. The start command refuses the record of the recorded run that has ended. A conductor does not open the same record
    a second time (`content/skill-conductor.md:14`), so the command would report a start that opens nothing, and the
    window it opened would keep every later start refused (C4).
33. "Started" says that the conductor's session is up and that the path was sent to it, not that the run has opened;
    with the event file on, an `integrator-opened` line shows that (A2).
34. Outside a git repository the start command answers `not ready` with exit 1 and names no directory (A6).
35. A `list` line names its manifest. The list that a run's first conductor runs is that of the run before, when the
    clone has had one (A1).
36. `run-ended` is not always a run's last line: a run that ended with `no wave can open` goes on in the same file once
    the human says so (A3).
37. When origin no longer has the target branch of the run before, as after a run to a feature branch that was merged
    and deleted, that run stops nothing: it counts as a run whose manifest is no longer there. An origin that cannot be
    reached stays a reason (C5).
38. The note gets the window's id only once the session is up. An `open --record` that begins a run while a start still
    waits for its session begins as a hand start, and that start then closes its window and answers that a run is under
    way. So a person at the computer always goes first (C6).
39. One case the script cannot tell apart: the window of a start is still open, its conductor never opened the run, and
    a person starts the same record by hand in another window. The run then takes the start's window and label. The
    contract document says to close the window of a start that opened no run before that record is started by hand
    (A8).

## Not taken

- A key that holds the path of the event file (Q2): a fixed name beside the state file needs no setting in a second
  repository.
- A subcommand that only prints the install folder, and a path kept in the calling program's settings (Q11).
- A start command that only refuses a checkout that is behind (Q15).
- One ticket for the event file and the start command together (Q16).
- A line for each ruling of an agent, and one for each unmet fact of a wave (Q7).
- A change to the conductor's served text or to the description of its prompt (Q12).
- Checks of the record's content in `precheck` (Q10; Q4 of 2026-12-25 stands).
- A new step in the state file for a start that is under way: the note beside the state file does it, and a state file
  of today still reads.
- The start command as what spec-workshop hands to the human after an approval.
- A new type of mail for a stop with no question.
- Holding back the problem lines while a conductor replaces an integrator: the script cannot tell that case apart.
- Closing the last conductor's window of the run before when the next one starts.
- Ready patches for the lanes: the tickets carry scenarios only.
- A ruling that makes Q4 narrower where unattended mode is off (the ticket reviewer's other way to close C3): the check
  was widened instead, so that Q4 holds as ruled.

## Tickets

- E723 — With `conductorEvents` on, the conductor's script writes each of its notices as one line of an event file
  (`docs/tickets/E723.md`; 16 scenarios). Rulings B4–B8, Q2, Q6–Q9, Q12.
- E724 — `agc conductor` passes its arguments on to the conductor's script (`docs/tickets/E724.md`; 5 scenarios).
  Ruling Q11.
- E725 — Under a conductor the integrator mails every stop where it waits for the human, and marks the mail of a
  question whose timer it starts (`docs/tickets/E725.md`; 3 scenarios). Rulings Q7, Q9.
- E726 — `conductor.mjs start` starts the first conductor of an approved record for a program outside agc
  (`docs/tickets/E726.md`; 19 scenarios). Rulings B1–B3, Q3–Q5, Q10, Q12–Q15.

## Waves

No two tickets of one wave share an allowed path. Run time as put in Q16: 2 to 2.5 hours.

| wave | ticket | depends on |
|---|---|---|
| 1 | E723 | — |
| 1 | E724 | — |
| 1 | E725 | — |
| 2 | E726 | E723, E724 |

## Review

2026-12-27, ticket-reviewer as a subagent, in the full steps, 3 rounds, 14 challenges (6 blocking, 8 advice), all
closed. Round 3 replied `close`. None was a challenge to a ruling, and no ruling changed; each was checked against the
code by spec-workshop before the change.

- C1, blocking, closed by a change: a second `open --record` inside one run was treated as a new run, so that the label
  and the conductor window of a start were lost and the event file started again. E723 and E726 now share one rule for
  an `open --record` that begins a run and one that continues it (E723 S16, E726 S19).
- C2, blocking, closed by a change: whether the run before is closed was read before the fetch, so a clone that nobody
  pulls would refuse for good. The fetch comes first, and the branch that is read is named (E726 S6).
- C3, blocking, closed by a change: the test of Q4 held only in unattended mode; without `unattendedAfterMinutes` a
  manifest is closed while a ticket still waits for a check by hand, and the Survey had said otherwise. A second test
  was added, a lane of the run before that keeps its worktree with a stopped ticket (E726 S17), and the Survey point
  is corrected. The reviewer named a ruling that narrows Q4 as the other way; it was not taken, because Q4 names a
  ticket not yet checked by hand.
- C4, blocking, closed by a change: for the record of the run that ended last, the command would report a start, and
  the conductor would open nothing. That record is refused with a reason of its own (E726 S18).
- C5, blocking, closed by a change: it came from the fix of C2. After a run to a branch that was then deleted on
  origin, the fetch of that branch would refuse every later start. Such a branch now stops nothing (E726 S6).
- C6, blocking, closed by a change: a hand start after a start whose conductor never opened the run took over that
  start's window, also when it was gone, and its label. The note counts only while its window exists (E726 S3); what
  a start does when a run begins while it waits for its session was left open by that rule and is now stated
  (E726 S10, S11).
- Advice, closed by changes: whose list a `list` line holds at the start of a run (A1); "started" promises that the
  path was sent, not that the run opened (A2); a run can go on after `run-ended` (A3); the architecture map's rulings
  index has twelve lines for this record (A4); the start command outside a git repository (A6); 47 of the 49 reports
  in the mailbox are wave-done reports, not all 49 (A7); the contract document says to close the window of a start
  that opened no run before that record is started by hand (A8).
- Advice, closed in the request for approval: point 15 of *Settled while cutting*, the reading of B3's "never put into
  a prompt", is named to the human by itself (A5).
- The reviewer ran the checkers and the twelve `Verification: command` lines, opened the cited lines, and tried with
  the conductor tests' fixture: the two second `open --record` of C1, a manifest closed from a second clone (C2),
  `laneStoppedTickets` with and without the worktree (C3), a run to a branch that is then deleted (C5), and it ran
  `git ls-remote --exit-code --heads` again. It did not repeat the full-suite run on the scratch copy, the trial with
  conductor window 77, the trial of a record pushed from a second clone, or the run of the document commands against
  sample documents.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-27 | human | The ticket files E723, E724, E725 and E726; the wave table (wave 1: E723, E724 and E725, no dependency; wave 2: E726, which depends on E723 and E724); the rulings Q1–Q16, each taken as recommended, which the request for approval said and which the human confirmed as their own with this approval; and the 39 points of *Settled while cutting*, each told to the human in the request. Five things were named there by themselves: the reading of B3 (point 15), that the start command takes no `--target` (point 14), that agc checks nobody (point 16), the four cases that keep the start command refused until a person acts (points 17, 18, 19 and 32), and the two needs of a Mac that were not tried (point 28). The request also gave the result of the review (*Review*), and said that the tickets switch `conductorEvents` on nowhere. | the human's reply "核准" to the request for approval, in this session |
