# e735-e737-reply-tells-conductor — architecture

Behaviour: `docs/tickets/E737.md` (S1 to S10; S9 and S10 were added with this file). Exact strings:
`specs/e735-e737-reply-tells-conductor.md`, *Copy / Strings*. This file gives the interfaces, the order of the steps and
the places to change. Line numbers are those of the lane before this ticket's build.

The change is one more step at the end of one command of the conductor's script (`scripts/conductor.mjs reply`). The
script works on files and windows of one machine only. No `tw_*` tool, prompt, gate, config key or `.current/` state file
changes, and SQLite mode has no part in it. Whom `reply` tells, and that it opens one conductor and not two, is done by
the script. What the conductor does with the line is text in a document; nothing checks it.

## Affected Files

| file | change | task |
|---|---|---|
| `tools/conductor-events.ts` | the line type `conductor-told` | T-E737-03 |
| `tools/conductor.ts` | the note, the strings, `tellConductor` and its helpers, the last two lines of `conductorReply` | T-E737-04 |
| `dist/tools/conductor-events.*`, `dist/tools/conductor.*` | build output, committed with the task that changes the source | T-E737-03, T-E737-04 |
| `docs/unattended-mode.md` | the part that the ticket names | T-E737-05 |
| `docs/bridge-contract.md`, `docs/config.md` | as the ticket's *Documents* says, and the sentences under *Documents* below | T-E737-06 |
| `docs/agent-map.md` | the two texts of the ticket; line numbers of moved citations | T-E737-07 |
| `test/e737-reply-tells-conductor.test.mjs` (new) | qa-engineer | T-E737-01, T-E737-02 |

`tools/unattended.ts` does not change.

## Data Structures

`tools/conductor-events.ts`, a new member of `ConductorEvent`:

```ts
| { type: "conductor-told"; kind: "progress"; text: string; window: string; manifest: string }
```

`tools/conductor.ts`:

```ts
export const CONDUCTOR_REPLIES_FILE = "agc-conductor-replies.json";
interface OpenNote { startedAt: string }
type DoneRun = ConductorState & { manifest: string };
```

`ConductorPaths` gets `openNote`, the file `CONDUCTOR_REPLIES_FILE` beside the state file.

**The form of the note.** One JSON object with one field, `startedAt`: `deps.now().toISOString()` at the moment of the
claim. It is written with `writeJsonFile`, so a reader never sees half a note. A note **counts** when it parses, its
`startedAt` is a string, and `|deps.now() - startedAt|` is less than `START_NOTE_LIFE_MS`, the five minutes that the note
of a start has. A file that is missing, does not parse or holds no readable time does not count. A test can thus write a
note of a stopped `reply` by hand: `{ "startedAt": "<ISO time>" }`.

The normal bound of an open is below five minutes: a session gets 120 s to become ready, three resends take under a
minute, and closing a window that failed takes under half a minute (`tools/lane-launch.ts`). An open can only outlive its
note when the machine sleeps or calls to the window program hang. S10 says what holds then.

New strings in `CONDUCTOR_OUT`: `told`, `opened` and `being-opened` of the spec's table, and
`stateNotWritten: (why) => "conductor: state not written — <why>"`. `conductorNotOpened` and `conductorWindow` are used as
they are; `conductorOpened`, the line of the hand-over, does not change. The typed line is
`conductorRepliesLine(manifest)`, exported beside `conductorTakeoverLine`.

## Interface Contracts

The tests reach all of this through `runConductorCli(argv, deps, cwd)` with `argv[0]` `reply`. They read stdout, stderr,
the exit code, the state file, the note, the event file and what the stand-in window driver was asked to do. No test
imports a function below.

```ts
function doneRun(paths: ConductorPaths, manifestKey: string): DoneRun | undefined;
function openUnderWay(paths: ConductorPaths, now: Date): boolean;
function claimOpen(paths: ConductorPaths, deps: ConductorDeps, manifestKey: string, gone: string | null):
  Promise<{ run: DoneRun; note: OpenNote } | "nobody" | "being opened" | "changed">;
function endOpen(paths: ConductorPaths, deps: ConductorDeps, note: OpenNote, record?: { run: DoneRun; window: string }): Promise<void>;
async function tellConductor(ctx: ConductorContext, deps: ConductorDeps, paths: ConductorPaths, manifestKey: string): Promise<boolean>;
```

`conductorReply` ends with these two steps in place of its last `if`:

```ts
const settled = await tellConductor(ctx, deps, paths, manifestKey);
if (!settled && stored.hint !== undefined) deps.out(stored.hint);
return 0;
```

`tellConductor` gives `false` only when the run is not at step `done` for this manifest. It then has printed nothing, and
`reply` does what E736 says. In every other case it gives `true` after exactly one of the four lines of the ticket.

- **`doneRun`** reads the state file anew and gives its state when the step is `done` and `manifest === manifestKey`,
  else `undefined`; a file that does not parse gives `undefined`. The state that `conductorReply` read before the store
  is not used: a start of a conductor by another `reply`, or the end of a wave, can lie between the two.
- **`openUnderWay`** says whether the note counts.

### The steps of `tellConductor`

| step | what | outcome |
|---|---|---|
| 1 | `doneRun` | none: `false` |
| 2 | `openUnderWay` | yes: print `conductor being opened …`; `true` |
| 3 | the state names window W: `deps.driver.exists(W)`, under no lock | throws: failed, `<why>` with W |
| 4 | W exists: `sendText(…, W, conductorRepliesLine(run.manifest))` | typed: told. Throws: failed, `<why>` with W |
| 5 | W does not exist, or none is named: `claimOpen` with `gone` = W or `null` | `"nobody"`: `false`. `"being opened"`: as step 2. `"changed"`: go back to step 1 |
| 6 | `openConductorWindow` with the command of `conductorLaunchCommand(ctx, deps, "conductor", run.target)` and the prompt `conductorRepliesLine(run.manifest)`; no `onOpen` | no window: `endOpen`, then failed, `<why>` without a window. Window but no session: `closeWindow`, its error caught, `endOpen`, then failed, `<why>` with the window |
| 7 | the session is up: `endOpen` with the window | opened |

- **told**: `told conductor …` on stdout, then the event `conductor-told` with the same text, `window` and `manifest`.
- **opened**: `opened conductor …, for the replies of …` on stdout, then the event `conductor-opened` with `window`.
- **failed**: `conductorNotOpened(<why>)` on stderr, then the event `conductor-not-opened`. `<why>` is the first line of
  the error; with a window it is `conductorWindow(<id>, <first line>)`.
- `<manifest>` in the typed line and in every line and event is `run.manifest`, never what the caller gave.
- `closeWindow` comes before `endOpen`, so the next `reply` starts no conductor while the failed window is still there.

### Two replies can never both open a window

A window is opened only after `claimOpen` has given a claim, and `claimOpen` decides under a lock,
`withFileLock` on the note's path with `.lock` at its end. Its callback is synchronous, with no `await` and no call of
the window driver, so it ends long before the lock counts as stale after 30 seconds. Under the lock, in this order:

1. `doneRun` again: none gives `"nobody"`.
2. `openUnderWay` again: yes gives `"being opened"`.
3. `run.conductorWindowId !== gone` gives `"changed"`: another window was recorded since this process looked.
4. Write the note; give the claim, with the `run` read in 1.

`endOpen` works under the same lock. It records the window and removes the note in one hold of it. So the second of two
processes, whatever it read before, finds one of these:

| the first process, when the second one holds the lock | what the second does |
|---|---|
| has claimed and not ended its open | `"being opened"`: opens nothing |
| has ended with a recorded window | `"changed"`: back to step 1, finds the window and types the line into it. This is the process that read the state file before the first one had finished |
| has ended with a failed open | claims: the first window is closed, and S5 asks for a new try |
| has recorded nothing because another run was recorded | `"nobody"`, unless that run is at `done` for the same manifest |
| has ended its open and could not write the state file (S9) | claims: the first open is over, and nothing names its window |

So no two opens are under way at once, and a recorded window is always seen: it is written and the note removed in one
hold of the lock. The guarantee has the bounds of the note and of the lock: five minutes for an open (S10), and one machine.

Between steps 2 and 5 nothing is held, because a call of the window driver can take 30 seconds. Two replies that both find
W alive both type the line; no scenario forbids it, and the line said twice asks for the same thing.

### Recording the window, then removing the note

`endOpen`, in one synchronous callback under the lock:

1. With `record`: read `doneRun(paths, run.manifest)`. When it is the same run, `save` its fields with
   `conductorWindowId` set to the window; `save` renews `updatedAt`. When it is not, write nothing.
2. In a `finally`: remove the note, only when its text is `jsonText(note)`, the text that this process wrote. Any other
   text belongs to a later `reply` and stays.

The time alone tells two notes apart: while a note counts nobody else writes one, so a note that replaced it has a time
at least five minutes away.

**The same run** is: step `done`, and `record`, `manifest` and `target` equal to those of the `run` that the claim read.
`wave`, `windowId` and `reportFloor` are left out: they change when the same run opens an integrator for replies and is
done again, and the window is still right for it then. The fields that `save` keeps are those of the file as read here,
not those of the claim.

The other writers of the state file take no lock. The callback reads and writes without a pause, and an `open` that falls
between the two writes the whole state again when its integrator is up (`openWith`), so no run is lost. The new conductor
cannot be that `open`: its window is recorded right after the line is typed, before a session can run a command.

### After the reply is stored, only exit 0

`conductorReply` returns 0 whatever `tellConductor` does, and `tellConductor` never throws:

| what fails | what `reply` prints beside `recorded as reply …` | event |
|---|---|---|
| the window driver, at any call | `conductor not opened — <why>; …` | `conductor-not-opened` |
| `claimOpen`: the lock cannot be taken or the note cannot be written | the same, `<why>` without a window; nothing is opened, because a second `reply` could not see the open | `conductor-not-opened` |
| `endOpen` after a session is up: the state file or the note cannot be written | `opened conductor …`, and `conductor: state not written — <why>` on stderr; the window stays open | `conductor-opened` |
| `endOpen` after a failed open | `conductor not opened — …`, and `conductor: state not written — <why>` | `conductor-not-opened` |
| the state file does not parse any more | the line of E736, if there is one | none |
| the event file | `conductor: event not written — <why>`, as today | none |

To hold this for an error that nobody foresaw, the steps run in one `try`; its `catch` ends as failed with the first
line of the error. `endOpen` catches its own errors and prints the `state not written` line itself. The marked `deps` of
`runReply` write `<primary>` and `~` into each of these lines, and the event log does so in the event file.

A test makes one write fail with a directory at the path of the temporary file of `writeJsonFile`,
`<file>.<process id>.tmp`, for the note or for the state file.

### Documents

Beside what the ticket names:

- `docs/bridge-contract.md`, in the part on answering: after the last wave `reply` can take some minutes, because it waits
  until the conductor's session is up; the `recorded as reply …` line comes at once. A program does not stop it before it
  ends; an open that was stopped holds back the next one for five minutes. The sentence on *some seconds*, the row
  `stored` of the table of results and the point *When no integrator is open* are brought in line. The bullet *Read the
  exit code* names `conductor: state not written — <why>`: the conductor is told, but a later `reply` may open another one
  or, for five minutes, none.
- `docs/config.md`, the sentence that names the files beside `agc-conductor.json`: `reply` leaves its note
  `agc-conductor-replies.json` there while it opens a conductor.
- `docs/agent-map.md`: the citations `tools/conductor.ts:357`, `:981-986` (the conductor's line) and `:1114-1153` move;
  `docs/unattended-mode.md:203-205` and `docs/config.md:22` stay when the new text comes below them. The number of
  citations of each file stays, and the command of S8 checks the result.

## Decisions

| choice | options | taken, and why | what shows it in the diff |
|---|---|---|---|
| When the note is written | (a) before the question whether the window exists; (b) once the open is decided | (b): the ticket has the note mark an open. With (a) a reply that only types a line would hold back others and tell them that a conductor is being opened | `claimOpen` is called only after `exists` gave `false` or no window is named |
| How a stale read is caught | (a) hold the lock over the window driver's call; (b) look without it, compare the window under it and look again when it changed | (b): the lock counts as stale after 30 seconds, and one call of the driver can take that long; `settleStartNote` works this way too | the callback of `claimOpen` has no `await`; `"changed"` leads back to step 1 |
| Which state decides | (a) the one read before the store; (b) one read after it | (b): the reply waits for the store's lock and may be the second of two; a wave can end meanwhile | `tellConductor` takes no `state` |
| How a note is known as one's own | (a) an owner field; (b) the text with the time | (b): two notes that follow each other are at least five minutes apart, and the note of `start` is compared so | `OpenNote` has one field |
| The state file cannot be written after the session is up | (a) close the window and print `conductor not opened`; (b) keep it, print `opened` and a line on stderr | (b): the session has the line and may already work on the reply; the ticket prints `opened` also where the window is not recorded | no `closeWindow` after `startSession` succeeded |
| An open that outlived its note | (a) does not record its window; (b) records it when the run is the same | (b): the ticket names the run as the only condition, and either window is a live conductor. It never removes the later note | the text of the note is compared only before the removal |

The ticket and the record `docs/discussions/2026-12-29-answers-in-the-chat-program.md` (Q7, *Settled while cutting* 18
to 20 and 27) made every other choice.

## Deferred Resources

_None._

## Open Questions

_None._
