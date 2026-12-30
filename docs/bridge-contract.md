# The contract with a program outside agc

This document is for the author of a program that is not part of agc and starts a run of the conductor or follows it
from outside, for example for a chat program: it takes the human's word to start a run, passes the run's notices on
and hands the human's answers back. It says what agc promises to such a program. agc knows no chat program and does
not care what the program does with what it reads.

## Starting a run

```bash
agc conductor start --record <record> [--by <label>]
```

The command starts the run of one approved discussion record. It makes the checks of a start by hand and three checks
of the record, opens one conductor window, waits until the session in it is up and types the record's path into it.
From there the conductor does what it does when a person starts it. It opens the run itself; `start` opens no
integrator.

- **Where to run it.** In the primary checkout of the clone that holds the runs, not in a lane's worktree. How a
  program calls `agc`, and in which version, is in
  [docs/install.md](install.md#running-the-conductors-script-agc-conductor).
- **`--record`** is the path of the record from the root of the repository, 1 to 240 characters: letters, marks and
  digits of any script, `.`, `_`, `-` and `/`. It does not start with `-` or `/` and has no part `.` or `..`. Pass it
  as one argument and never through a shell.
- **`--by`** is a label for the person who gave the word, 1 to 64 characters: letters, marks and digits of any script,
  `.`, `_`, `-`, `@` and `:`. agc keeps it only in files that git never tracks (the note of the start, the run's state
  file and the event file) and types it into no window.
- **The target branch** is the origin's default branch. There is no option for another one: a run to another branch is
  started by hand.

### Who may start

agc checks nobody. Your program decides who may start a run, for example with a list of its own. The label proves
nothing; agc decides nothing by it. The approval row that `start` looks for is text in a file: it stops a wrong file,
not a forged one. The gate is the target branch: `start` takes only a record that is there in the same version, so what
guards that branch guards the start.

A start by this command is made on the human's word and counts as the human's start. So call it only when a person
has named this record, or a ticket of it, and asked for its run. For a ticket, see
[When a person names a ticket](#when-a-person-names-a-ticket). An approval of a record does not start its run.

### What comes back

| Result | Exit code | Lines |
|---|---|---|
| started | 0 | on standard output the target branch, `target <branch> (…)`, then `started conductor — window <id>, record <record>` |
| not ready | 1 | on standard error one line `not ready — <reason>` for each reason; nothing is left open |
| wrong command line | 2 | one line on standard error: the usage, or what form a path or a label must have; nothing is fetched, opened or written |

- **The answer can take about two minutes**, because `start` waits for the session. Do not stop the command before it
  answers: a start that was cut off can leave its window open, and it keeps the next one refused for five minutes.
- **`started` means that the conductor's session is up and that the path was sent to it.** It does not mean that the
  run has opened. With the event file on, an `integrator-opened` line shows that; a `refused` line shows that the
  conductor's own `open` was refused.
- **When a start opened no run**, its conductor's window is still there and keeps the next `start` refused. A person
  looks into it and closes it. Close the window of a start that opened no run before that record is started by hand:
  otherwise the run takes that window for its conductor's window and carries the label of that start.
- **Read the exit code, not the number of lines.** Standard error can also hold a line that does not start with
  `not ready — `: a value of `launchOptions` that cannot be used, or an event that was not written. Neither changes
  the result.
- **No line holds a path of the machine.** The path of the primary checkout is written `<primary>` and the path of the
  home directory `~`. A wrong path is not repeated.

### What `start` does to the checkout

`start` runs `git fetch` for the branches it reads. When it has found nothing against the start so far and the checkout
is on the target branch, it moves that branch to `origin/<branch>` by fast-forward: it writes no merge commit, rewrites
nothing and discards nothing. When git refuses, nothing is changed. It never moves another branch: with another branch
checked out it moves nothing. A fast-forward that was made stays, also when a later check stops the start.

### The reasons for "not ready"

Pass a reason on to the human unchanged. `start` goes through the reasons of the first table and prints every one it
finds.

| Reason | What a person does about it |
|---|---|
| `this directory is not inside a git repository` | call the command in the primary checkout; nothing else was checked |
| `the conductor state <file> does not parse; move it aside` | move that file aside |
| `a run is under way — record <record>, wave <n>, step <step>` | wait until that run has ended. A run that was given up stays under way and keeps `start` refused until a person starts the next run by hand or moves the state file aside (`agc-conductor.json` in the directory that `git rev-parse --git-common-dir` prints) |
| `an earlier start is not finished — conductor window <id>, record <record>` | wait until that conductor has opened its run; when it opened none, close its window. The line names no window while that start still waits for its session; such a start counts for five minutes |
| `<record> is the record of the run that ended last; a conductor does not open it a second time` | put the tickets that are left into another approved record |
| `no origin remote (prHost none): …` | start the run with the `integrator` prompt, as the line says |
| `the lane launcher would refuse: <why>` | meet the condition; all of them are in [docs/config.md](config.md#the-conductor--what-it-reads) |
| `git fetch origin <branch> failed: <why>` | see to it that the computer reaches origin and is signed in there |
| `the run before is not closed — <manifest>; something there still waits for the human` | settle it: answer the question, ratify or overturn the ruling, or do the check that the run's conductor or integrator asks for. The reason goes once the manifest reads as closed on the branch of that run |
| `a lane of the run before still waits — <manifest>, lane <lane>: <id> <status>` | do the human's check that the ticket waits for, so that the lane can be merged, or abandon the lane. Both remove its worktree, and the reason goes with it |

The two reasons about the run before stop only `start`: a person can start the next run by hand while something of the
run before still waits.

When none of these is found, `start` brings the checkout up to date and then looks at the record. It reads the record
and its tickets on the target branch, or in the primary checkout under `"knowledge": "local"`.

| Reason | What a person does about it |
|---|---|
| `the checkout cannot be fast-forwarded to origin/<branch>: <git's first line>` | look at the checkout: it holds a commit or an edit of its own |
| `<record> is not in this checkout; fix: …` | merge the record into the target branch; with another branch checked out, switch to the target branch |
| `<record> is not on origin/<branch>; fix: …`, or `origin/<branch> has another version of <record>; fix: …` | merge the record, or the change to it, into the target branch |
| `<record> is not in the primary checkout; fix: …` | name the copy of the record in the primary checkout, not the one in another worktree |
| a line about the wave table, which names the record and, for a wrong row, its line number | give the record one wave table that can be read |
| `<record> holds no approval row decided by human` | approve the record in spec-workshop, or name the right record |
| `ticket <id> has no file in <ticket directory>` | merge the ticket's file into the target branch, or name the right record |
| `every ticket of <record> is done` | nothing: there is nothing left to run |

The last ones come from the window. `start` has then closed the window, and the next `start` is free to try again.

| Reason | What a person does about it |
|---|---|
| `conductor window <id>: <why>` | the session did not start, or its window could not be read: open Claude Code once in the primary checkout and see what it asks |
| `conductor window not opened: <why>` | with iTerm2, see whether it runs and may be controlled; with tmux, see whether the calling program can run `tmux` (see [Before the first start](#before-the-first-start)) |
| `not closed conductor — window <id>; close it by hand` | close that window: `start` could not |

## When a person names a ticket

```bash
agc conductor record-of --ticket <id>
```

A person who assigns a ticket in an issue tracker names a ticket, and `start` takes a record. This command names the
approved record that holds the ticket, and every ticket of that record. Call it in the primary checkout, as `start`, and
pass the id as one argument, never through a shell.

The command only looks:

- **It makes no other check of `start` and `precheck`.** It answers the same whether or not a run is under way, an earlier
  start is not finished, the record is the one of the run that ended last, the run before left something that still
  waits, the conditions of the lane launcher are met, the checkout can be fast-forwarded, and every ticket of the record
  has a file. Exit code 0 says which record holds the ticket, not that its run can start. `start` makes these checks and
  gives its own reasons.
- **It opens no window** and sends no key.
- **It writes none of the conductor's files**: no state file, no note of a start, no mailbox, no stored reply and no line
  of the event file, also when it answers `not ready`.
- **It changes no file of the checkout and moves no branch of it.** It runs the `git fetch` of the target branch that
  `start` runs, which brings git's own copy of that branch up to date.
- **It takes no label** (`--by`): it keeps nothing that a label could be kept with.

| Result | Exit code | Lines |
|---|---|---|
| one approved record holds the ticket | 0 | on standard output the target branch, `target <branch> (…)`, then `record <path>`, then one line for each ticket of that record's wave table, in the order of the table: `ticket <id> — wave <n>, <status>`; nothing on standard error |
| not ready | 1 | on standard error one line `not ready — <reason>`; on standard output the target branch, once the command has found it. Standard output holds `record` lines only when several approved records hold the ticket: then it names each of them, in the order of their paths, with its `ticket` lines |
| wrong command line | 2 | one line on standard error: the usage, or what form an id must have; nothing on standard output, and git is not called |

- **`<id>`** has 1 to 64 characters: letters, marks and digits of any script, `.`, `_` and `-`. The value behind
  `--ticket` is the id whatever it begins with.
- **`<path>`** is a path that `start` takes: hand it on to `--record` as it is.
- **`<status>`** is the status in the ticket's file: `not started`, `done` or `stopped — <reason>`. It is `no file` for a
  ticket of the table that has no file, and `no status` for a file whose status is missing or is none of these three.
- **The target branch** is the origin's default branch, as for `start`, and there is no option for another one.
- **No line holds a path of the machine**, as with `start`, and each item is one line.

### Which record is found

An approved record of the ticket is a file for which all of this holds:

- It is a Markdown file: its name ends in `.md`.
- Its path is a path that `start` takes for a record. The folder decides nothing.
- It holds one wave table, and `start` finds no fault in it.
- In one row of that table the whole ticket cell is the id. `T1` is not found in the row of `T10`, and not in the other
  text of the file.
- It holds an approval row decided by `human`.

The command reads the ticket files and the records where `start` reads them: on the target branch as the fetch left it,
`origin/<branch>`, or in the primary checkout under `"knowledge": "local"`. So the checkout need not be up to date: a
record that was merged a moment ago is found, and a record or a ticket file that is only in the checkout is not. Under
`"knowledge": "local"` the records are the Markdown files of the primary checkout that git does not ignore, tracked or
not, as they are in the working tree.

### The reasons why no record is named

Pass the reason on to the human unchanged. The command stops at the first reason that it finds, in the order of this
table.

| Reason | What a person does about it |
|---|---|
| `this directory is not inside a git repository` | call the command in the primary checkout |
| `git fetch origin <branch> failed: <why>` | see to it that the computer reaches origin and is signed in there |
| `ticket <id> has no file in <ticket directory>` | look at the id; when it is right, merge the ticket's file into the target branch |
| `ticket <id> has status <status>; a run is started only for a ticket that is not started` | for `done`, nothing: there is nothing left to run. For a ticket that stopped, answer its question or do the check that it waits for |
| `ticket <id> has no status; a run is started only for a ticket that is not started` | give the ticket's file a status that the ticket format knows |
| `no approved record holds ticket <id>` | approve the record of the ticket in spec-workshop and merge it into the target branch |
| `ticket <id> is in <n> approved records; name one of them` | name the record that is to run. That is usually the one that plans the tickets of several records together: for that run it replaces their own tables |

Any other reason is the text of an error that the command did not expect; no record is named then either.

### An item that is assigned in a tracker

- **agc reads no tracker** and keeps no token for one. Your program reads the tracker and passes agc only the ticket's
  id.
- **The item is the one that was created for the ticket**, a mirror item or a child item. Your program reads the id from
  its title, up to the first colon (see [docs/ticket-format.md](ticket-format.md#tracker-mirror)). Do not take an item
  that a ticket was cut from: several tickets can be cut from one item.
- **What starts is the run of the whole record**, by its approved wave table. There is no run of one ticket alone. Say
  so to the person who assigned, with the tickets that the command listed and the status of each.
- **Your program decides whose assignment counts** and which action in the tracker is an assignment. What counts is the
  person who assigns, not the account that the item is assigned to. agc checks nobody and keeps no list. An assignment
  that your program accepts counts as the human's start.
- **With several approved records**, ask the person which one is to run. agc chooses none.
- **On the item your program may write the answer**: which record was started, with its tickets, or each
  `not ready — <reason>` line, of `record-of` and of `start` alike. It writes no question of the run there: a question
  goes to the person through the chat program or waits at the machine. agc itself writes nothing to a tracker.

## Before the first start

The computer and the clone need this before the first start:

- **Trust in the folder**: run `claude` once in the primary checkout and choose "Yes, I trust this folder".
- **The bypass warning accepted once**: run `claude --permission-mode bypassPermissions` once and accept it.
- **agc registered in the host** under the name `agent-governance-mcp`, in the version that `agc conductor` calls.
- **iTerm2 or tmux**: every window opens there. iTerm2 is in `/Applications` or `~/Applications`; `tmux` must be on the `PATH` of the calling program. Which of the two a clone uses, and how to look at a tmux window: [docs/config.md](config.md#the-windows--iterm2-or-tmux).
- **The pull-request tool signed in**: `gh` for GitHub, `az` for Azure DevOps.
- **The config keys**: `cutApprovalAutoTier.manifest` `true`, without which no run starts, and `conductorEvents` `true`, without which there is no event file. To answer from your program also `conductorAnswers` `true` and the keys of unattended mode (see [What must be switched on](#what-must-be-switched-on)).
- **A clone of its own for the runs**: a run switches the branches of its primary checkout, `start` moves the checkout forward, and a clone holds one run at a time. In a clone where a person works too, the two get in each other's way.
- **A user that is not root**: Claude Code refuses to run without permission prompts for root, and every window runs that way.
- **With tmux, logins that come from files or from the shell's start files**: a tmux window does not get the calling program's environment, so a token that is set only there is missing in it.
- **A computer that stays awake.** With iTerm2 a user must be signed in at the screen: the windows are those of that user. tmux windows need no screen; a Mac with nobody signed in at the screen was not tried.
- **The permission that macOS asks for** the first time one program controls another, here for iTerm2: call `start` once while somebody is at the computer and can allow it. With tmux, macOS does not ask for it.

agc does not check the last four.

Two things stay by hand:

- **The answers that no choice covers.** Your program can hand on a choice of the human with `agc conductor reply`; what
  it cannot hand on is in [What stays at the machine](#what-stays-at-the-machine).
- **The last conductor's window of a run**, which stays open when the run has ended, also when a `reply` opened it. A
  person closes it.

## Answering from your program

```bash
agc conductor reply --mail <n> --pick <token> [--by <label>]
agc conductor reply --mail <n> --recommended [--by <label>]
agc conductor reply --ratify <n>[,<n>…] [--manifest <manifest>] [--by <label>]
agc conductor reply --overturn <n> [--manifest <manifest>] [--by <label>]
agc conductor reply --accept <id> [--scenarios <ids>] [--manifest <manifest>] [--by <label>]
```

The command stores one choice of the human at once, as the human's reply; no session reads it first. The integrator then
writes it into the manifest's Decisions table and carries it out. The command takes a choice, never words of the human's
own.

| The human chose | Command | What is stored |
|---|---|---|
| an option of a question | `--mail <n> --pick <token>` | `裁決 <ticket or topic>：問題「<question>」：選 <token>` |
| the option that a question recommends | `--mail <n> --recommended` | `裁決 <ticket or topic>：問題「<question>」：照整合者的建議` |
| to ratify rulings of the agents | `--ratify <n>`, or several numbers with `,` between them | `追認 代理第 <n>、<n> 項`: the rulings that are named, and no others |
| to overturn one ruling of the agents | `--overturn <n>` | `推翻 代理第 <n> 項：<text>` and `裁決 <subject of the ruling>：<text>`; the text says to do what the `改回` part of the ruling says |
| that a check by a person passed | `--accept <id>`, or with `--scenarios <ids>` for some of the ticket's scenarios | `驗收 <id>：驗收通過`, or `部分驗收 <id> <scenario>、<scenario>：驗收通過` |

- **`--mail <n>`** is the `mail` of a `question` line of the event file. The question in the stored row is the `text` of
  that line.
- **`--pick <token>`** is the token with which the question labels the option, 1 to 8 letters or digits of any script.
  agc does not read the options: a token that the question does not offer is stored too, and the integrator asks the
  question again. The integrator also asks again when `--recommended` answers a question that recommends no option.
- **`--ratify` and `--overturn`** take the numbers of rulings, and **`--accept`** the id of a ticket. The `list` line of
  the event file holds both, in `rulings` and `checks`. `--scenarios` takes ids with `,` between them.
- **`--manifest <manifest>`** is the manifest's path from the root of the repository, in the form of a record's path.
  Without it, the manifest of the recorded run counts. It does not go with `--mail`: there the manifest is that of the
  question's line, and that of the recorded run when the line names none.
- **`--by <label>`** is a label for the person who chose, in the form of the label of `start`. agc keeps it only in the
  reply store and in the event file, which git never tracks. It is written into no row, no mail and no window.
- **Where to run it.** In the primary checkout, as `start`. Pass each value as one argument and never through a shell.

### What must be switched on

`reply` works only when all three of these conditions hold in the primary checkout's `.current/.config.json`:

- unattended mode: `unattendedAfterMinutes` is set, `prAutoMerge` is `true` and `waveDoneAt` is not `pr-open`;
- `conductorAnswers` is `true`;
- `conductorEvents` is `true`: `reply` finds a question in the event file and writes every stored reply there.

The key `conductorAnswers` holds back a program that keeps to this contract. It is no security boundary: any program
on the machine can call `conductor.mjs answer`, which does not look at the key. See
[docs/config.md](config.md#conductoranswers--answers-from-a-program-outside-agc-optional).

### Who may answer

agc checks nobody. Your program decides who may answer, for example with a list of its own. The label proves nothing;
agc decides nothing by it. A reply by this command counts as the human's own answer. So call it only when a person has
made this choice.

### What `reply` answers

| Result | Exit code | Lines |
|---|---|---|
| stored | 0 | on standard output `recorded as reply #<number>: <first row>`, and one line more when no integrator is open; after the last wave that line can come on standard error (see [After the last wave](#after-the-last-wave)) |
| refused | 1 | on standard error `conductor: refused — <reason>`; nothing is stored |
| wrong command line | 2 | one line on standard error: the usage, or what form a token, an id, a manifest or a label must have; nothing is read or stored |

- **Read the exit code.** With exit code 0 the reply is stored, whatever else was printed. Standard error can then
  hold `conductor: integrator not mailed — <why>`: the integrator was not told, and finds the reply at its next look
  for an answer. It can also hold `conductor: event not written — <why>`: the event file lacks a line of this reply.
  And it can hold `conductor: state not written — <why>`: agc could not note the end of its try to open a conductor. A
  conductor that it opened has got its line; a later `reply` may open another one or, for five minutes, none.
- **When no integrator is open**, the reply is stored all the same. After the last wave a conductor is told (see
  [After the last wave](#after-the-last-wave)). In every other case a second line on standard output begins `no
  integrator is open` or `wave <n> is closed`. After the first, the reply waits until a person opens an integrator at
  the machine; the line holds the command. After the second, it waits until the next wave opens one.
- **A `reply` that is refused writes no event line**: your program has its answer already.
- **No line holds a path of the machine**, as with `start`. A wrong argument is not repeated.
- **The command can take some seconds**, because it waits while another command holds the reply store. After the last
  wave it can take some minutes, because it waits until the session of the conductor that it opens is up. The `recorded
  as reply …` line comes at once. Do not stop the command before it ends: a `reply` that was cut off while it opened a
  conductor keeps the next one from opening one for five minutes.

### After the last wave

When the last run has ended, with `all waves done` or with `no wave can open`, no integrator is open to take a reply. A
`reply` for the manifest of that run then tells the run's conductor, or opens a fresh one, and the conductor opens an
integrator. After the `recorded as reply …` line comes one of these:

| Line | On | What happened | Event line |
|---|---|---|---|
| `told conductor — window <id>, replies of <manifest>` | standard output | the run's conductor window exists, and one line was typed into it | `conductor-told` |
| `opened conductor — window <id>, for the replies of <manifest>` | standard output | no conductor's window was known, or the one that was known is gone; a fresh conductor's session was started with that line | `conductor-opened` |
| `conductor not opened — <why>; open a conductor session by hand` | standard error | no conductor could be told or opened; a person opens one at the machine | `conductor-not-opened` |
| `conductor being opened — it takes this reply too` | standard output | another `reply` is opening a conductor at this moment, and that conductor finds this reply too | none |

- **The reply is stored in each of these cases**, and `reply` exits 0, whatever happens to the conductor.
- **`told` and `opened` mean that the line was sent**, not that an integrator has opened. An `integrator-opened` line of
  the event file shows that.
- **agc does not know whether the session in a window still runs.** It types the line into a window that exists. When no
  `integrator-opened` line follows, a person looks into that window.
- **After a run that a person started in a window of their own**, agc may not know that window: it knows a conductor's
  window only once it has opened one itself. Then a fresh conductor opens beside that window. So a run that is to be
  answered from outside is best started with `start`.
- **The typed line holds the path of the manifest** and nothing that came with the reply.

### The reasons for "refused"

Pass a reason on to the human unchanged. For the first three reasons `reply` prints a line for each condition that does
not hold. Otherwise it prints one line, the first reason that it finds.

| Reason | What a person does about it |
|---|---|
| `reply needs unattended mode — <what does not fit>` | set `unattendedAfterMinutes`, set `prAutoMerge` to `true` or remove `waveDoneAt` `pr-open`, whichever the line names; without unattended mode, answer at the machine |
| `reply is switched off — "conductorAnswers" is not true in .current/.config.json` | set the key to `true`, or answer at the machine |
| `reply needs the event file — "conductorEvents" is not true in .current/.config.json` | set the key to `true` |
| `this directory is not inside a git repository` | call the command in the primary checkout |

For a choice by `--mail`:

| Reason | What a person does about it |
|---|---|
| `mail <n> is no question of this run` | look at the number; a question of an earlier run is answered at the machine |
| `mail <n> has no readable time; answer it at the machine` | answer in the integrator's or the conductor's window |
| `mail <n> has no text; answer it at the machine` | the same |
| `mail <n> names no ticket and no topic; answer it at the machine` | the same |
| `mail <n> names no manifest and none is recorded; answer it at the machine` | the same |
| `mail <n> has reply #<number> already` | nothing, when that reply is right; to change it, answer at the machine |
| `the time to answer mail <n> ended at <deadline>; ratify or overturn the agent's ruling by its number` | wait until a `list` line names the ruling, then ratify or overturn it |
| `mail <n> is out of date — <ticket or topic> has a later reply` | nothing, when the later reply is right; to change it, answer at the machine |

For the other choices:

| Reason | What a person does about it |
|---|---|
| `no manifest is recorded yet; name it with --manifest <manifest>` | call the command again with `--manifest` |
| `agent ruling <n> has an answer already` | nothing, when that answer is right; to change it, answer at the machine |
| `agent ruling <n> has no 改回 part; overturn it at the machine` | overturn it in the conductor's window, with words that say what holds instead |
| `<id> has no check that waits for a person` | nothing: no check of that ticket is left to accept |
| `<scenario> is no check of <id> that waits for a person` | look at the ids; a scenario that has passed already needs nothing |

For every choice:

| Reason | What a person does about it |
|---|---|
| `cannot read <manifest> in the primary checkout` | name the right manifest, or bring the primary checkout to the branch that holds it |
| `<manifest> has no readable ## Decisions table` | name the right manifest, or repair the table |
| `<manifest> has no agent ruling <n>` | look at the number: it counts the agents' rulings in that manifest |
| `no lane and no ruling row of <manifest> names <id>` | look at the ticket's id and at the manifest |

A file of agc's own that does not parse stops a `reply` in the same way, with a reason that names the file: the reply
store, the conductor's state file, and the launch record where `reply` reads it. It reads the launch record for every
`--accept`, and for every choice when no integrator is open and no run is recorded for the manifest. The file is
repaired at the machine. Any other reason, such as a file that cannot be written, also means that nothing is stored.

### What stays at the machine

These are answered or settled in the conductor's window or the integrator's window, never by `reply`:

- an answer in words of the human's own;
- a question whose mail names no ticket and no topic;
- a question of an earlier run;
- the overturn of a `模擬驗收`, a simulated acceptance;
- what the conductor asks for after an integrator is gone, a pull request cannot be read or a window does not close.

**An answer of the same day can be missed.** `reply` refuses a choice for a question that has been answered since. An
answer that the human gave in the integrator's window or by a pull request stands in the manifest with its day and no
time. When that was on the day of the question, `reply` does not see it, and a choice for that question is still
stored. The integrator reads the question in the stored row.

## The event file

The conductor's script (`scripts/conductor.mjs`) can write each notice of a run as one line of a file. A program
outside agc reads that file. agc itself sends nothing.

### Where it is and what switches it on

- **Switch.** The key `conductorEvents` in the primary checkout's `.current/.config.json`. Only the value `true`
  switches the file on; without it no line is written. See [docs/config.md](config.md#conductorevents--the-conductors-event-file-optional).
- **Place.** `agc-conductor-events.jsonl` in the directory that `git rev-parse --git-common-dir` prints. That is
  git's own storage, so git never tracks the file, and every worktree of the clone names the same file.
- **Form.** One JSON object on each line, in UTF-8. Lines are only added at the end.
- **Only read it.** agc numbers its next line from the lines it finds, so a program that writes to the file breaks
  the numbering. While agc writes, a file with the same name and `.lock` at its end lies beside it; leave it alone.
- **Nothing is answered through this file.** agc takes no answer from it. The human answers in one of four ways:
  in the integrator's window, in the conductor's window, by a pull request to the target branch, or through your program
  with `agc conductor reply`.

> **The text leaves the machine with your program.** The whole text of every question and of every list is in the
> file. In every line the path of the primary checkout is written `<primary>` and the path of the home directory `~`.
> agc looks for nothing else in a text: a name or a secret that a question quotes stays in it.

### The fields of every line

| Field | Type | Meaning |
|---|---|---|
| `v` | number | the version of this contract, `1` |
| `seq` | number | the number of the line in its file: 1 for the first line, one more for each line after it |
| `at` | string | when the line was written, in UTC to the second: `2026-12-27T14:00:00Z` |
| `type` | string | what happened: one of the types below |
| `kind` | string | what it asks of the human: one of the five kinds below |
| `text` | string | the notice in words; it can hold line breaks |

| Kind | Meaning |
|---|---|
| `progress` | the run goes on or is done; nobody has to act |
| `timed-question` | a question for the human with a time limit; when the time is over, agents settle it in the human's place |
| `human-only` | something that waits for the human, however long it takes |
| `problem` | something went wrong |
| `alive` | no notice, only the sign that the conductor lives |

```json
{"v":1,"seq":1,"at":"2026-12-27T13:20:05Z","type":"run-started","kind":"progress","text":"run started — record docs/discussions/2026-12-27-login.md, target main","record":"docs/discussions/2026-12-27-login.md","target":"main"}
{"v":1,"seq":2,"at":"2026-12-27T13:20:31Z","type":"integrator-opened","kind":"progress","text":"opened integrator — wave 1, window 4711","wave":1,"window":"4711"}
{"v":1,"seq":3,"at":"2026-12-27T14:00:12Z","type":"alive","kind":"alive","text":"conductor alive — step integrator-open, wave 1","step":"integrator-open","wave":1}
{"v":1,"seq":4,"at":"2026-12-27T14:00:12Z","type":"question","kind":"timed-question","text":"Which port should the server use?\n\nThe ticket names none.","mail":3,"window":"4711","asked":"2026-12-27T14:00:00Z","manifest":"specs/fanout-e745.md","ticket":"E745","deadline":"2026-12-27T14:30:00Z"}
```

### The types

A field that does not apply is left out of the line; it is never `null`. `window` is always a string, the id of the
window as the conductor prints it. `wave` is a number. A `manifest` and a `record` are paths from the root of the
repository.

| Type | Kind | Written when | Its own fields |
|---|---|---|---|
| `run-started` | `progress` | a run begins: `start` has passed, or, for a run that a person starts, the checks have passed and the first integrator's window is open | `record`; `target`, the branch the run merges into; after a `start` also `window`, the conductor's window, and `by`, the label, when one was given |
| `integrator-opened` | `progress` | an integrator's session has started | `wave`, `window`, and `manifest` once the run has one |
| `wave-closed` | `progress` | a wave is done and its integrator's window is closed | `wave`, `manifest`, `prs` (array of numbers: the wave's pull requests) |
| `conductor-opened` | `progress` | a fresh conductor has taken over, or a `reply` after the last wave has opened one | `window` |
| `conductor-told` | `progress` | a `reply` after the last wave has typed its line into the window of the run's conductor | `window`, the conductor's window; `manifest` |
| `run-ended` | `progress` when every wave is done, `human-only` when lanes still wait | the run ends | `manifest`; `waiting`, an array with one `{ "lane": string, "why": array of strings }` for each waiting lane, empty when every wave is done |
| `question` | `timed-question` or `human-only` | `check` finds a question of the integrator that the file does not hold yet; `text` is the whole question | `mail` (number), `window`, `asked`, `manifest`, `ticket` or `topic`, and `deadline` on a `timed-question` |
| `list` | `human-only`, or `progress` when the list is empty | the conductor has shown the human its list of rulings and open questions; `text` is the whole list | `manifest`; `rulings`, an array of numbers; `checks`, an array with one `{ "ticket": string, "scenarios": array of strings }` for each ticket with a check that waits |
| `reply` | `progress` | `agc conductor reply` has stored a reply; `text` is the `recorded as reply …` line. A reply that the human gives at the machine writes no such line | `reply`, the number of the reply; `manifest`; `answer`, one of `pick`, `recommended`, `ratify`, `overturn` and `accept`; `mail` (number) for `pick` and `recommended`; `token` for `pick`; `rulings`, an array of numbers, for `ratify` and `overturn`; `ticket` for `accept`, and `scenarios`, an array of strings, when some were named; `by`, the label, when one was given |
| `close-window-by-hand` | `human-only` | the earlier conductor's window is the human's to close | none |
| `integrator-gone` | `problem` | `check` finds that the integrator's window no longer exists | `wave`, `window` |
| `window-not-closed` | `problem` | a window that the script closes stays open | `window`; `of`, `"integrator"` or `"conductor"` |
| `conductor-not-opened` | `problem` | the fresh conductor could not be started, or a `reply` after the last wave could not tell or open one | none |
| `pr-unverifiable` | `problem` | the state of a pull request cannot be read; the human has to confirm it | `pr` (number) |
| `refused` | `problem` | a command of the conductor was refused; `text` holds every reason, one below the other | `command`: `state`, `open`, `close`, `wake`, `wave-done` or `check` |
| `alive` | `alive` | every `check` that is not refused | `step`, the run's step as `conductor.mjs state` prints it; `wave`; `none` and 0 when no run is recorded |

- **`mail` names a question.** A question is written once in a file, however often the conductor prints it. A
  question that the integrator asks again is a new mail with a line of its own. `reply --mail` takes this number.
- **`asked`** is the time of the mail, written like `at`. It is left out when that time cannot be read.
- **`manifest`, `ticket` and `topic` of a question** come from the words `manifest=`, `ticket=` and `topic=` in the
  subject of the integrator's mail. The integrator writes them in unattended mode. `ticket` is the id of the ticket
  that the question is about; `topic` names what any other question is about. A line has `ticket` or `topic`, never
  both. A field whose word is missing is left out, and so is one whose word does not fit, such as a manifest outside the
  repository; the line is written all the same.
- **`deadline`** is written like `at`: the time of the integrator's mail plus `unattendedAfterMinutes`. A question is a
  `timed-question` when that key is set and the subject of the integrator's mail has the word `timed` in front of
  `topic=`; inside a topic the word does not count. A `timed-question` has no `deadline` when the time of its mail
  cannot be read.
- **`list`** comes from runs in unattended mode: only there does a conductor run its list.
- **`rulings`** holds the numbers of the agent's rulings that are neither ratified nor overturned, in rising order.
- **`checks`** holds, for each ticket, the scenarios that a person still has to check, in the order of the list. Both
  arrays are always there; each is empty when the list shows none.
- **The kind of a `list` line** is `progress` only when the list is empty. A list also holds what neither array names,
  such as the open items of the manifest and the replies that wait for an integrator. So a line can be `human-only`
  while `rulings` and `checks` are both empty: read from the two arrays, not from the kind, whether `--ratify`,
  `--overturn` or `--accept` has something to answer.

### When the file starts over

A run starts a new file: with the `start` that passed or, when a person starts the run, with its first
`conductor.mjs open --record <record>`. The file that is there is renamed `agc-conductor-events.prev.jsonl` first, in
place of an earlier file of that name. So there are never more than two files, and agc deletes neither.

After a `start` the conductor's `open --record` goes on in the file that the start began, with no second
`run-started`. An `open --record` of the same record while its run is not over goes on in the same file too, and so does
every `open --manifest`. When a start opened no run and a person closes its window and starts a run by hand, that run
starts a file of its own, and the earlier file holds what the start wrote.

A `start` that is not ready writes no line, not even a `refused` one, and renames nothing: your program has its answer
already.

A file can start with another line than `run-started`: in a clone where no run was recorded yet, and when the key was
switched on during a run.

### How to read it

1. Take a line only once its line break is there. Skip a line that is no JSON object: a write was cut off there.
2. Remember the first line of the file and the `seq` of the last line you have handled.
3. When you find another first line than the one you read, the file has started over. Read the lines you have not
   handled yet in `agc-conductor-events.prev.jsonl`, if its first line is the one you remember. Then start again from
   the top of the new file.

A line that agc could not write is lost and leaves no gap in `seq`; the command then prints
`conductor: event not written — <why>` on its standard error and goes on. A lost question is the exception: the next
`check` writes it.

### How long is silence too long

While a conductor watches a run, it runs `check` at every question and at least every 29 minutes, and each `check`
writes an `alive` line. So a run is silent when, between its `run-started` and its `run-ended`, no new line comes for
longer than that. We suggest 45 minutes without a new line as the limit. The limit is the reader's to set; agc has
none. After a `start`, a `run-started` that no `integrator-opened` follows is a start that opened no run.

Silence can mean that the conductor's session has ended, that the computer sleeps, or that a usage limit holds every
session. `alive` lines do not show that the integrator or a lane still works: the conductor can live while one of them
is stuck.

### What a line does not say

- **A line holds what the script saw, not what the conductor made of it.** A problem line can be followed by the
  conductor's own second try. While it replaces an integrator, for example, a `refused`, a `window-not-closed` or an
  `integrator-gone` line can be written although the conductor tries again by itself; an `integrator-opened` line for
  the same wave then follows.
- **A `list` line names its manifest, and that is not always the manifest of the run that begins.** A conductor runs
  its list as soon as it starts, before it opens anything. At the start of a run that is the list of the run before.
  When a person started the run, its line still goes to the file of the run before; after a `start` it goes to the new
  file, behind `run-started`.
- **`run-ended` is not always the last line of a run.** A run that ended with `no wave can open` (kind `human-only`)
  can go on once the human has settled what a lane waits for. It then goes on in the same file: `integrator-opened`,
  `wave-closed` and a second `run-ended` follow, without a second `run-started`.

### How this contract changes

`v` rises only when a field is renamed or changes its meaning. New types and new fields come without a new number, so
a reader ignores a type and a field that it does not know.
