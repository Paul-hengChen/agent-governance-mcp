# e723-conductor-events — architecture

Contract: `docs/tickets/E723.md` (S1–S16) and `specs/e723-conductor-events.md`. This file settles what they leave open.
Line numbers are those of `tools/conductor.ts` and `tools/config.ts` on this branch before the build.

## Affected Files

| file | change | task |
|---|---|---|
| `tools/config.ts`, `dist/tools/config.*` | modify: `conductorEvents` in `WorkspaceConfig` and in `loadConfigEntry` | T-E723-05 |
| `tools/conductor-events.ts`, `dist/tools/conductor-events.*` | new: the switch, the two files, the lock, the numbered line, the path marks, the not-written line, the event types | T-E723-06 |
| `tools/conductor.ts`, `dist/tools/conductor.*` | modify: `ConductorDeps.events`, the wrapper in `runConductorCli`, the writes of a run | T-E723-07 |
| `tools/conductor.ts`, `dist/tools/conductor.*` | modify: the writes of `check`, questions, the list, problems and refusals | T-E723-08 |
| `docs/bridge-contract.md` | new: one H2 part, `## The event file` | T-E723-09 |
| `docs/config.md` | modify, all below line 22 | T-E723-10 |
| `docs/ticket-format.md`, `docs/architecture.md`, `README.md` | modify: one sentence, one layout line, one link | T-E723-11 |
| `docs/agent-map.md` | modify: one artifact entry, the moved citations | T-E723-12 |
| `test/e723-conductor-events.test.mjs`, `test/e723-events-concurrency.test.mjs` | new, qa-engineer's | T-E723-01 to T-E723-04 |

No file outside the lane's owned set is needed. `guards/file-lock.ts` and `tools/lane-launch.ts` are imported and not
changed; `tools/unattended.ts` and `test/fixtures/e466/harness.mjs` are not changed.

## Data Structures

### The key

```ts
export interface WorkspaceConfig {
  conductorEvents?: boolean;
}
```

Parsed as `prAutoMerge` is: a boolean is kept, anything else is dropped without a message. The switch itself is
`loadConfig(primary).conductorEvents === true`, so `false`, `"true"`, `1` and no key all mean off.

### The events (`tools/conductor-events.ts`)

```ts
export type RunStarted = { type: "run-started"; kind: "progress"; text: string; record: string; target: string };

export type RefusedCommand = "state" | "open" | "close" | "wake" | "wave-done" | "check";

export type ConductorEvent =
  | RunStarted
  | { type: "integrator-opened"; kind: "progress"; text: string; wave: number; window: string; manifest?: string }
  | { type: "wave-closed"; kind: "progress"; text: string; wave: number; manifest: string; prs: number[] }
  | { type: "conductor-opened"; kind: "progress"; text: string; window: string }
  | { type: "run-ended"; kind: "progress" | "human-only"; text: string; manifest: string; waiting: { lane: string; why: string[] }[] }
  | { type: "question"; kind: "timed-question" | "human-only"; text: string; mail: number; window: string; deadline?: string }
  | { type: "list"; kind: "human-only" | "progress"; text: string; manifest: string }
  | { type: "close-window-by-hand"; kind: "human-only"; text: string }
  | { type: "integrator-gone"; kind: "problem"; text: string; wave: number; window: string }
  | { type: "window-not-closed"; kind: "problem"; text: string; window: string; of: "integrator" | "conductor" }
  | { type: "conductor-not-opened"; kind: "problem"; text: string }
  | { type: "pr-unverifiable"; kind: "problem"; text: string; pr: number }
  | { type: "refused"; kind: "problem"; text: string; command: RefusedCommand }
  | { type: "alive"; kind: "alive"; text: string; step: string; wave: number };
```

One written line is `{ v: 1, seq, at, ...event }`, keys in that order, then a line break. An absent optional field
(`manifest`, `deadline`) is left out of the line, never `null`.

Types of the fields: `v`, `seq`, `wave`, `pr`, each of `prs` and `mail` are numbers; `window` is a string, because it is
the window driver's id, as in the state file. `wave` 0 and `step` `"none"` stand for "no run recorded".

Settled points about the data:

- **`mail`** is a number: the mail's `seq:` when that is a whole number, else the mail's place in the mailbox counted
  from 1, which is what the printed `to-lane#<n>` already falls back to for a mail without a `seq:` (line 362).
- **`waiting`** is always there on `run-ended`, and `[]` when every wave is done. `why` is an array of strings, one for
  each reason: the array that `noWaveOpen` joins with `; ` for the printed line (line 68).
- **An empty mail body** gives an empty `text`. The printed line still shows `—`.

Example, S2 and S3 in one file (fixture values):

```json
{"v":1,"seq":1,"at":"2026-11-28T10:30:00Z","type":"run-started","kind":"progress","text":"run started — record docs/discussions/r.md, target main","record":"docs/discussions/r.md","target":"main"}
{"v":1,"seq":2,"at":"2026-11-28T10:30:00Z","type":"integrator-opened","kind":"progress","text":"opened integrator — wave 1, window 100","wave":1,"window":"100"}
{"v":1,"seq":3,"at":"2026-11-28T10:30:00Z","type":"alive","kind":"alive","text":"conductor alive — step integrator-open, wave 1","step":"integrator-open","wave":1}
{"v":1,"seq":4,"at":"2026-11-28T10:30:00Z","type":"question","kind":"human-only","text":"First paragraph.\n\nSecond paragraph.","mail":1,"window":"100"}
```

## Interface Contracts

### `tools/conductor-events.ts`

```ts
export const CONDUCTOR_EVENTS_FILE = "agc-conductor-events.jsonl";
export const CONDUCTOR_EVENTS_PREV_FILE = "agc-conductor-events.prev.jsonl";

export const EVENTS_OUT: {
  notWritten: (why: string) => string;
  runStarted: (record: string, target: string) => string;
  waveClosed: (wave: number, manifest: string, prs: number[]) => string;
  alive: (step: string, wave: number) => string;
};

export const formatUtcSecond: (d: Date) => string;

export interface ConductorEventLog {
  begin(first: RunStarted): Promise<void>;
  add(...events: ConductorEvent[]): Promise<void>;
}

export function runStartedEvent(record: string, target: string): RunStarted;

export function openConductorEvents(
  ctx: ConductorContext,
  deps: Pick<ConductorDeps, "now" | "err">,
): ConductorEventLog | undefined;
```

`EVENTS_OUT` gives the four texts of *Copy / Strings* in the spec, word for word. `formatUtcSecond` moves here from
`tools/conductor.ts` line 399, which imports it back for `appendConductorReply`. `ConductorContext` and `ConductorDeps`
are `import type` from `./conductor.js`, as `tools/unattended.ts` line 5 does, so there is no cycle at run time.

`openConductorEvents` returns `undefined` when the key is not `true`. It creates nothing in either case. The off state
is therefore "there is no log": no lock file, no rename and no path of the event file is ever reached.

`begin` and `add` never throw and never reject. Both run one routine:

1. `add()` without an event returns at once.
2. Take `withFileLock` on `<event file>.lock`, in the git common directory. Everything below runs under this one lock.
3. `begin` only: `fs.renameSync(<event file>, <prev file>)`. `ENOENT` (there is no event file) is ignored; every other
   error ends the routine at step 8, so `run-started` is not added to the file of the run before.
4. Read the event file; `ENOENT` reads as empty, every other error goes to step 8. Parse each line; a line that does not
   parse is skipped.
5. `add` only: drop each `question` whose `mail` equals the `mail` of a `question` line that the file already holds. When
   nothing is left, stop without writing.
6. `seq` is the highest `seq` in the file plus 1, and one more for each further event of the call; `at` is
   `formatUtcSecond(deps.now())`, read here, under the lock.
7. Write all lines of the call with one `fs.appendFileSync`. When the file is not empty and does not end in a line break
   (a writer was killed, or the disk was full), the text starts with one, so that the new line is whole.
8. On any error: `deps.err(EVENTS_OUT.notWritten(<first line of the error's message>))`, one line for each call.

**Path marks.** They apply to every string of the line (a `JSON.stringify` replacer), not only to `text`. In this order,
and within each pair the longer spelling first:

1. the primary checkout, as `ctx.primary` and with its links resolved, becomes `<primary>`;
2. the home directory, as `os.homedir()` gives it and with its links resolved, becomes `~`.

A path counts only when no ASCII letter, digit, `_` or `-` follows it directly. So `/x/repo-lanes/a` is not written
`<primary>-lanes/a`, while a path that a Chinese character follows directly is still replaced. A spelling that is empty,
relative or the file system's root is skipped. The function stays private to this file in this ticket.

### `tools/conductor.ts`

```ts
export interface ConductorDeps {
  events?: ConductorEventLog;
}
```

An optional member; the tests' fixture does not set it. The signatures, the printed lines and the exit codes of every
exported function stay as they are. A caller that uses an exported function directly writes no event; only
`runConductorCli` sets the member.

**`runConductorCli`**: the `switch` of lines 1030–1039 moves, unchanged, into a private
`runCommand(command, ctx, deps): Promise<number>`. After `ctx` is known:

```ts
const events = openConductorEvents(ctx, deps);
if (events === undefined) return runCommand(command, ctx, deps);
```

With a log, `runCommand` gets a copy of `deps` with `events` and with an `err` that passes each line on and also keeps
those that start with `CONDUCTOR_OUT.refused("")`. When the command has returned, and at least one line was kept, and the
command is a `RefusedCommand`, it adds one `refused` event: `text` is the kept lines joined with a line break, `command`
is the command's name. `precheck` and the four unattended commands are not in that list, so they add none. A command that
runs outside a git repository has no place for the file and writes nothing, and neither does a wrong command line.

**Begin or continue** (private; the one place that decides it):

```ts
function beginsRun(state: ConductorState | undefined, record: string): boolean;
```

`true` when there is no state, or `state.step === "done"`, or `state.record !== record`, where `record` is the key that
`toPrimaryKey` gives. It gets the state that `openWith` read at its start, before anything is saved.

**Questions** (private, beside `findQuestions`):

```ts
function questionEvents(messages: MailboxMessage[], floor: number, window: string, minutes: number | undefined): ConductorEvent[];
```

It takes the same mails as `findQuestions`: from `floor` on, `type:` `question`. Both take them from one shared helper,
so that a line that is printed and an event that is written cannot come to differ; `findQuestions` keeps its result.

- `text`: the body without the empty lines (white space only) before and after it; nothing inside it changes.
- `kind`: `timed-question` when `minutes` is set and the subject, split at white space, holds the word `timed` exactly;
  else `human-only`. So `untimed` and `timed-out` do not count, and the unclear case falls on the human's side.
- `deadline`: only on a `timed-question`: the mail's `time:` plus `minutes`, through `formatUtcSecond`. A `time:` is
  readable when it is an ISO date and time with seconds and a zone (`Z` or an offset) that `Date.parse` accepts and the
  sum is a valid date; otherwise the kind stays and the field is left out.

`minutes` is `loadConfig(ctx.primary).unattendedAfterMinutes`.

**Where each event is written.** At each place the command first prints and saves as it does today and then awaits the
write, so a slow or failed write never stands before a step of that place.

| type | place | after |
|---|---|---|
| `run-started` | `openWith`, target is a record and `beginsRun` is `true`: `events.begin(runStartedEvent(record, branch))` | `save` of step `opening` (line 529), before `startSession` |
| `integrator-opened` | `openWith`, for `open` and for `wave-done` | line 537 |
| `wave-closed` | `conductorWaveDone`; `prs` is `parsed.prs` | `save` of step `wave-closed` (line 727), before the plan |
| `conductor-opened` | `handOver` | line 827 |
| `conductor-not-opened` | `fail` in `handOver`, which becomes async | line 805 |
| `run-ended` | `conductorWaveDone`; `human-only` when `plan.waiting` is not empty | line 749 |
| `window-not-closed`, `of` `integrator` | `conductorClose` and `conductorWaveDone` | line 606, line 721 |
| `window-not-closed`, `of` `conductor` | `settlePreviousConductor` | `save` at line 839 |
| `close-window-by-hand` | `settlePreviousConductor` | `save` at line 842 |
| `pr-unverifiable` | the pull-request loop of `conductorWaveDone`, once for each | line 710 |
| `alive` | `conductorCheck` | `load` (line 857), before the window is looked at |
| `question` | `conductorCheck`: one `add` with every event of `questionEvents` | the loop of lines 870–872 |
| `integrator-gone` | `conductorCheck` | `save` at line 881 |
| `list` | `conductorUnattended`, only for `list` without `ticket`: `out` passes each line on and keeps it | `runUnattended` returned and one line or more was kept |
| `refused` | `runConductorCli` | the command returned; so it is the last line of its command |

`list`: `text` is the kept lines joined with a line break; the kind is `progress` when the first of them is
`UNATTENDED_OUT.empty(manifestKey)`, else `human-only`; `manifest` is `manifestKey`.

**Order of the lines that one `check` adds**: `alive` first, then either one `question` for each new mail, in the order of
the mailbox, or `integrator-gone`. The `alive` line names the step and the wave that `check` read when it started. A
`check` that finds the integrator gone therefore writes `alive` with step `opening` or `integrator-open`, then
`integrator-gone`; the next `check` writes `alive` with step `integrator-gone`. A refused `check` writes only `refused`.

### When the lock cannot be taken

`withFileLock` tries every 50 ms, for at most 10 s, and takes over the lock of a dead process or one that is older than
30 s. When the 10 s are over it throws, and the call ends at step 8: one line
`conductor: event not written — Could not acquire lock at …` on stderr. The call is not tried again and nothing is
stored for later; the command goes on, and its other lines, its effect and its exit code are as without the key. The
next write takes the next number, so a lost line leaves no gap in `seq`. A question is the one line that comes back: the
next `check` finds no line for its mail and writes it.

S11 stays far from that limit. A write holds the lock for one read and one append. Measured with this routine on the
built `withFileLock`, six processes with ten lines each, on a computer with 10 cores:

| writers | other load | rounds | lines | not written | `seq` repeated | torn | longest wait | longest hold |
|---|---|---|---|---|---|---|---|---|
| a new process for each line, as in S11 | none | 12 | 720 | 0 | 0 | 0 | 338 ms | 42 ms |
| ten lines in a tight loop | none | 60 | 3600 | 0 | 0 | 0 | 370 ms | 31 ms |
| a new process for each line | 24 busy processes | 12 | 720 | 0 | 0 | 0 | 234 ms | 72 ms |
| ten lines in a tight loop | 24 busy processes | 60 | 3600 | 0 | 0 | 0 | 385 ms | 44 ms |

At worst a writer waits for the 59 other lines; to pass 10 s each of them would have to hold the lock for about 170 ms on
average. S11 needs no longer wait and no change of `guards/file-lock.ts`.

### What E726 needs

- **Two more fields of `run-started`.** `RunStarted` is a type of its own and `runStartedEvent` is the only place that
  builds one. E726 adds `window?: string` and `by?: string` to the type, gives `runStartedEvent` an optional third
  parameter with the two, and adds `, by <label>` to `EVENTS_OUT.runStarted`. `begin` writes the event as it gets it, so
  the writer does not change, and `v` stays 1, because a new field does not raise it.
- **A second caller of `begin`.** `begin(first)` holds everything that starts a file: the rename and the first line, under
  one lock. It does not read the conductor's state and does not know which command calls it. The `start` command reaches
  it as `deps.events?.begin(…)` once its session is up; a start that fails before that writes and renames nothing.
- **One condition to extend.** `openWith` calls `begin` at one place, under `beginsRun`. E726 adds "and it took no note of
  a start" there. It uses the same `beginsRun` for the conductor-window fields and for the removal of the note.
- **No `refused` line for `start`.** The commands that write one are a list of names; `start` is not in it.
- **The path marks for what `start` prints.** The function is in `tools/conductor-events.ts`, which E726 owns too; E726
  adds the `export`.
- **The document.** E723's part of `docs/bridge-contract.md` is one H2 part, `## The event file`, with H3 parts below it,
  so that E726 adds `## Starting a run` and `## Before the first start` as further H2 parts.

### Sequence

```mermaid
sequenceDiagram
  participant H as conductor session
  participant C as conductor.mjs
  participant W as window driver
  participant F as event file (under its lock)
  participant P as program outside agc
  H->>C: open --record (no run, or another record, or step done)
  C->>W: open the integrator's window
  C->>C: save step opening
  C->>F: begin: rename the file, then run-started as seq 1
  C->>W: start the session
  C->>C: save step integrator-open, print
  C->>F: add integrator-opened
  loop every expiry of the mailbox watch and every question
    H->>C: check
    C->>F: add alive
    C->>W: does the window exist
    C->>F: add question for each new mail, or integrator-gone
  end
  H->>C: wave-done
  C->>W: close the integrator
  C->>F: add wave-closed
  C->>W: open a fresh conductor
  C->>F: add conductor-opened
  P->>F: reads each new whole line, starts again from the top when the first line is another one
```

### Documents

- **`docs/bridge-contract.md`** (S13): the points of the scenario, plus four that follow from this design. A reader takes
  a line only once its line break is there. After a rename it finds the rest of the lines it has not read in the file
  with the kept name. A file can start with another line than `run-started`: in a clone where no run was recorded yet,
  and when the key was switched on during a run. `mail` identifies a question, and a question is written once in a file.
  The table of the types gives the fields with the types of *Data Structures*; `waiting[].why` is an array of strings.
- **`docs/config.md`** (S12): the table row `| conductorEvents | boolean | the conductor |` with the key in backticks,
  after the row of `unattendedAfterMinutes`; the key's part ``### `conductorEvents` — the conductor's event file (optional)``
  after the part of that key; the conductor's part with its new heading and the three links to
  `#the-conductor--what-it-reads` (lines 244, 465 and 495 today).
- **`docs/architecture.md`**: `tools/conductor-events.ts` follows `tools/conductor.ts` in *Source layout*. The name takes
  25 characters, so one space brings the text to the column of the other lines.
- **`README.md`**: the link's text names the contract with a program outside agc and not the event file alone, because
  E726 widens the document and may not change `README.md`.
- **`docs/agent-map.md`** (S15): the new entry names writer, reader, "deleted" (renamed at the next run's start, never
  deleted by agc) and mode (file), and cites no line number of a file that this lane changes or adds. The citations to
  correct: `tools/conductor.ts` 274, 632-637, 756-795; `tools/config.ts` 424, 445 (twice), 449, 472;
  `docs/ticket-format.md` 277-279 when the changed sentence takes a line more.

### Notes for the tests

- S1 to S10 and S16 run in one process through `runConductorCli` with the fixture's `makeDeps`. `at` is then the
  fixture's fixed time.
- `os.homedir()` follows `HOME` at each call, so S9 can set it for the test.
- S11 runs `scripts/conductor.mjs check` as real processes in a repository of its own under the temporary directory.
  `check` with no run recorded opens no window and needs no origin.
- Give each value of the config a workspace of its own: `loadConfig` keeps a parsed file until its modification time
  changes.

## Decision Records

| Context | Decision | Consequences |
|---|---|---|
| How the functions below `runConductorCli` reach the log | An optional member `events` of `ConductorDeps`, set by `runConductorCli` only. Not taken: a further parameter of every exported function (changes their signatures), and reading the events off the printed lines (the numbers, the body of a mail and the reasons of a lane are not in the lines) | The fixture stays as it is; without the key the command runs with the `deps` it was given |
| Refusals are printed at fifteen places | Collected once around the command, by the prefix of the printed line | One event holds every reason, in the printed order; a new refusal is covered without a new write |
| `mail`: number or string | Number | It is the mail's `seq`, and `seq` is a number in the line itself |
| `waiting[].why`: one string or an array | Array of strings | The reader joins the reasons as it likes; the code passes `plan.waiting` on unchanged |
| When `alive` is written within `check` | First, right after the state was read | The sign of life is there although the question about the window hangs, times out or fails. It names the step before `integrator-gone`; the line after it says what was found |
| One lock for a rename, a number and "already written" | One routine under `withFileLock` of `guards/file-lock.ts`; not a lock of its own | The repository's one lock, unchanged. Two limits of it stay. It takes a lock for left over when the process named in it has ended; a waiter that is stopped exactly between reading that name and testing it could, in theory, remove the lock of the next writer (not seen in the 8,640 measured writes). And it retries without a pause when a left-over lock cannot be deleted, which needs a git directory in which files can be neither deleted nor made; the conductor cannot save its state there either |
| A rename that fails at a run's start | `run-started` is not written; the lines after it go to the file that is there | The file of the run before never gets a second `run-started`; the stderr line names the reason |
| Which strings get the path marks | Every string of the line, and the home directory in both spellings. The ticket asks for `text` | A status with a path in `waiting[].why` would otherwise carry the path that `text` hides; the state file's path is printed with links resolved |
| A `list` that printed its lines and then could not store the numbers (exit 1) | The `list` event is written, because the list was printed | Matches the table's "has printed its list"; a `list` that was refused before it printed writes nothing |
| The key is read with `loadConfig` in every command; no second reader that does not upgrade | The ticket says the key is read as `unattendedAfterMinutes` is, which is through `loadConfig`. Its "no command writes, creates or renames anything" is about the switch of the event file, and S1 checks the two event files and the output. Bringing an old config file up to date is behaviour of the conductor that `docs/config.md` states, and the conductor's loop runs `state` or `open` before any `check` | `check`, `close` and `wake`, which read no config today, now also bring an old config file up to the present schema version, as `open`, `state` and `wave-done` do and `docs/config.md` line 40 states for the conductor |

## Deferred Resources

_None._

## Open Questions

None.
