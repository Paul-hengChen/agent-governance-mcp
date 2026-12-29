# The contract with a program outside agc

This document is for the author of a program that is not part of agc and starts a run of the conductor or follows it
from outside, for example for a chat program: it takes the human's word to start a run and passes the run's notices
on. It says what agc promises to such a program. agc knows no chat program and does not care what the program does
with what it reads.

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

A start by this command is made on the human's word and counts as the human's start. So call it only when a person has
named this record and asked for its run. An approval of a record does not start its run.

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

## Before the first start

The computer and the clone need this before the first start:

- **Trust in the folder**: run `claude` once in the primary checkout and choose "Yes, I trust this folder".
- **The bypass warning accepted once**: run `claude --permission-mode bypassPermissions` once and accept it.
- **agc registered in the host** under the name `agent-governance-mcp`, in the version that `agc conductor` calls.
- **iTerm2 or tmux**: every window opens there. iTerm2 is in `/Applications` or `~/Applications`; `tmux` must be on the `PATH` of the calling program. Which of the two a clone uses, and how to look at a tmux window: [docs/config.md](config.md#the-windows--iterm2-or-tmux).
- **The pull-request tool signed in**: `gh` for GitHub, `az` for Azure DevOps.
- **The config keys**: `cutApprovalAutoTier.manifest` `true`, without which no run starts, and `conductorEvents` `true`, without which there is no event file.
- **A clone of its own for the runs**: a run switches the branches of its primary checkout, `start` moves the checkout forward, and a clone holds one run at a time. In a clone where a person works too, the two get in each other's way.
- **A user that is not root**: Claude Code refuses to run without permission prompts for root, and every window runs that way.
- **With tmux, logins that come from files or from the shell's start files**: a tmux window does not get the calling program's environment, so a token that is set only there is missing in it.
- **A computer that stays awake.** With iTerm2 a user must be signed in at the screen: the windows are those of that user. tmux windows need no screen; a Mac with nobody signed in at the screen was not tried.
- **The permission that macOS asks for** the first time one program controls another, here for iTerm2: call `start` once while somebody is at the computer and can allow it. With tmux, macOS does not ask for it.

agc does not check the last four.

Two things stay by hand:

- **The answers to questions.** The human answers in one of three ways: in the conductor's window, in the integrator's
  window, or by a pull request to the target branch. No command takes an answer from your program.
- **The last conductor's window of a run**, which stays open when the run has ended. A person closes it.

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
- **Nothing is answered through this file.** agc takes no answer from it. The human answers where the human always
  does: in the integrator's window, in the conductor's window, or by a pull request to the target branch.

> **The text leaves the machine with your program.** The whole text of every question and of every list is in the
> file. In every line the path of the primary checkout is written `<primary>` and the path of the home directory `~`.
> agc looks for nothing else in a text: a name or a secret that a question quotes stays in it.

### The fields of every line

| Field | Type | Meaning |
|---|---|---|
| `v` | number | the version of this contract, `1` |
| `seq` | number | the number of the line in its file: 1 for the first line, one more for each line after it |
| `at` | string | when the line was written, in UTC to the second: `2026-12-27T14:00:00Z` |
| `type` | string | what happened: one of the fourteen types below |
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

### The fourteen types

A field that does not apply is left out of the line; it is never `null`. `window` is always a string, the id of the
window as the conductor prints it. `wave` is a number. A `manifest` and a `record` are paths from the root of the
repository.

| Type | Kind | Written when | Its own fields |
|---|---|---|---|
| `run-started` | `progress` | a run begins: `start` has passed, or, for a run that a person starts, the checks have passed and the first integrator's window is open | `record`; `target`, the branch the run merges into; after a `start` also `window`, the conductor's window, and `by`, the label, when one was given |
| `integrator-opened` | `progress` | an integrator's session has started | `wave`, `window`, and `manifest` once the run has one |
| `wave-closed` | `progress` | a wave is done and its integrator's window is closed | `wave`, `manifest`, `prs` (array of numbers: the wave's pull requests) |
| `conductor-opened` | `progress` | a fresh conductor has taken over | `window` |
| `run-ended` | `progress` when every wave is done, `human-only` when lanes still wait | the run ends | `manifest`; `waiting`, an array with one `{ "lane": string, "why": array of strings }` for each waiting lane, empty when every wave is done |
| `question` | `timed-question` or `human-only` | `check` finds a question of the integrator that the file does not hold yet; `text` is the whole question | `mail` (number), `window`, `asked`, `manifest`, `ticket` or `topic`, and `deadline` on a `timed-question` |
| `list` | `human-only`, or `progress` when nothing waits | the conductor has shown the human its list of rulings and open questions; `text` is the whole list | `manifest`; `rulings`, an array of numbers; `checks`, an array with one `{ "ticket": string, "scenarios": array of strings }` for each ticket with a check that waits |
| `close-window-by-hand` | `human-only` | the earlier conductor's window is the human's to close | none |
| `integrator-gone` | `problem` | `check` finds that the integrator's window no longer exists | `wave`, `window` |
| `window-not-closed` | `problem` | a window that the script closes stays open | `window`; `of`, `"integrator"` or `"conductor"` |
| `conductor-not-opened` | `problem` | the fresh conductor could not be started | none |
| `pr-unverifiable` | `problem` | the state of a pull request cannot be read; the human has to confirm it | `pr` (number) |
| `refused` | `problem` | a command of the conductor was refused; `text` holds every reason, one below the other | `command`: `state`, `open`, `close`, `wake`, `wave-done` or `check` |
| `alive` | `alive` | every `check` that is not refused | `step`, the run's step as `conductor.mjs state` prints it; `wave`; `none` and 0 when no run is recorded |

- **`mail` names a question.** A question is written once in a file, however often the conductor prints it. A
  question that the integrator asks again is a new mail with a line of its own.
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
