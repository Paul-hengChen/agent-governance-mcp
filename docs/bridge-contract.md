# The contract with a program outside agc

This document is for the author of a program that is not part of agc and follows a run of the conductor from
outside, for example to pass its notices on to a chat program. It says what agc promises to such a program. agc knows
no chat program and does not care what the program does with what it reads.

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
{"v":1,"seq":4,"at":"2026-12-27T14:00:12Z","type":"question","kind":"timed-question","text":"Which port should the server use?\n\nThe ticket names none.","mail":3,"window":"4711","deadline":"2026-12-27T14:30:00Z"}
```

### The fourteen types

A field that does not apply is left out of the line; it is never `null`. `window` is always a string, the id of the
window as the conductor prints it. `wave` is a number. A `manifest` and a `record` are paths from the root of the
repository.

| Type | Kind | Written when | Its own fields |
|---|---|---|---|
| `run-started` | `progress` | a run begins: the checks have passed and the first integrator's window is open | `record`; `target`, the branch the run merges into |
| `integrator-opened` | `progress` | an integrator's session has started | `wave`, `window`, and `manifest` once the run has one |
| `wave-closed` | `progress` | a wave is done and its integrator's window is closed | `wave`, `manifest`, `prs` (array of numbers: the wave's pull requests) |
| `conductor-opened` | `progress` | a fresh conductor has taken over | `window` |
| `run-ended` | `progress` when every wave is done, `human-only` when lanes still wait | the run ends | `manifest`; `waiting`, an array with one `{ "lane": string, "why": array of strings }` for each waiting lane, empty when every wave is done |
| `question` | `timed-question` or `human-only` | `check` finds a question of the integrator that the file does not hold yet; `text` is the whole question | `mail` (number), `window`, and `deadline` on a `timed-question` |
| `list` | `human-only`, or `progress` when nothing waits | the conductor has shown the human its list of rulings and open questions; `text` is the whole list | `manifest` |
| `close-window-by-hand` | `human-only` | the earlier conductor's window is the human's to close | none |
| `integrator-gone` | `problem` | `check` finds that the integrator's window no longer exists | `wave`, `window` |
| `window-not-closed` | `problem` | a window that the script closes stays open | `window`; `of`, `"integrator"` or `"conductor"` |
| `conductor-not-opened` | `problem` | the fresh conductor could not be started | none |
| `pr-unverifiable` | `problem` | the state of a pull request cannot be read; the human has to confirm it | `pr` (number) |
| `refused` | `problem` | a command of the conductor was refused; `text` holds every reason, one below the other | `command`: `state`, `open`, `close`, `wake`, `wave-done` or `check` |
| `alive` | `alive` | every `check` that is not refused | `step`, the run's step as `conductor.mjs state` prints it; `wave`; `none` and 0 when no run is recorded |

- **`mail` names a question.** A question is written once in a file, however often the conductor prints it. A
  question that the integrator asks again is a new mail with a line of its own.
- **`deadline`** is written like `at`: the time of the integrator's mail plus `unattendedAfterMinutes`. A question is a
  `timed-question` when that key is set and the integrator's mail has the word `timed` in its subject. A
  `timed-question` has no `deadline` when the time of its mail cannot be read.
- **`list`** comes from runs in unattended mode: only there does a conductor run its list.

### When the file starts over

The first `conductor.mjs open --record <record>` of a run starts a new file. The file that is there is renamed
`agc-conductor-events.prev.jsonl` first, in place of an earlier file of that name. So there are never more than two
files, and agc deletes neither.

An `open --record` of the same record while its run is not over goes on in the same file, and so does every
`open --manifest`.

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
none.

Silence can mean that the conductor's session has ended, that the computer sleeps, or that a usage limit holds every
session. `alive` lines do not show that the integrator or a lane still works: the conductor can live while one of them
is stuck.

### What a line does not say

- **A line holds what the script saw, not what the conductor made of it.** A problem line can be followed by the
  conductor's own second try. While it replaces an integrator, for example, a `refused`, a `window-not-closed` or an
  `integrator-gone` line can be written although the conductor tries again by itself; an `integrator-opened` line for
  the same wave then follows.
- **A `list` line names its manifest, and that is not always the manifest of the run that begins.** A conductor runs
  its list as soon as it starts, before it opens anything. At the start of a run that is the list of the run before,
  and its line still goes to the file of that run.
- **`run-ended` is not always the last line of a run.** A run that ended with `no wave can open` (kind `human-only`)
  can go on once the human has settled what a lane waits for. It then goes on in the same file: `integrator-opened`,
  `wave-closed` and a second `run-ended` follow, without a second `run-started`.

### How this contract changes

`v` rises only when a field is renamed or changes its meaning. New types and new fields come without a new number, so
a reader ignores a type and a field that it does not know.
