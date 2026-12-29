# e735-e736-reply-command — architecture

Behaviour: `docs/tickets/E736.md` (S1 to S21). Exact strings: `specs/e735-e736-reply-command.md`, *Copy / Strings*. This
file gives the interfaces, the order of the steps and the places to change. Line numbers are those of the lane before
this ticket's build.

The change is one command of the conductor's script (`scripts/conductor.mjs`), which works on files of one machine only.
No `tw_*` tool, prompt, gate or `.current/` state file changes, and SQLite mode has no part in it. The switch, the
refusals and the marks are checked by the script. That the integrator asks again when a token fits no option is text in a
document; nothing checks it.

## Affected Files

| file | change | task |
|---|---|---|
| `tools/config.ts` | the key `conductorAnswers`, read as `conductorEvents` is | T-E736-05 |
| `tools/conductor-events.ts` | the line type `reply`; `readQuestion`, which finds the line of a mail | T-E736-06 |
| `tools/unattended.ts` | three optional fields of a stored reply; the cell 出處 in two forms | T-E736-07 |
| `tools/unattended.ts` | the reasons, `answerableQuestion` and `storeFromOutside` | T-E736-08 |
| `tools/conductor.ts` | usage line, argument parser, form checks, switch, `conductorReply`, `runReply` | T-E736-09 |
| `dist/tools/config.*`, `dist/tools/conductor-events.*`, `dist/tools/unattended.*`, `dist/tools/conductor.*` | build output, committed with the task that changes the source | T-E736-05 to 09 |
| `docs/bridge-contract.md`, `docs/config.md` | as the ticket's *Documents* says, and one sentence more (see *After the write*) | T-E736-10 |
| `docs/unattended-mode.md`, `docs/architecture.md` | as the ticket's *Documents* says | T-E736-11 |
| `docs/agent-map.md` | the two texts of the ticket; line numbers of moved citations (see *Citations that move*) | T-E736-12 |
| `test/e736-reply.test.mjs` (new), `test/e736-reply-events.test.mjs` (new), `test/fixtures/e466/harness.mjs` | qa-engineer | T-E736-01 to 04 |

## Data Structures

`tools/config.ts`, in `WorkspaceConfig` below `conductorEvents`:

```ts
conductorAnswers?: boolean;
```

Read by the conductor's script only. A value that is not a boolean is dropped, so it reads as absent; an absent key means
off. No `schema_version` changes: an old file loads as before, as it did when `conductorEvents` was added.

`tools/conductor-events.ts`:

```ts
export type ReplyAnswer =
  | { answer: "pick"; mail: number; token: string }
  | { answer: "recommended"; mail: number }
  | { answer: "ratify" | "overturn"; rulings: number[] }
  | { answer: "accept"; ticket: string; scenarios?: string[] };

// new member of ConductorEvent
| ({ type: "reply"; kind: "progress"; text: string; reply: number; manifest: string; by?: string } & ReplyAnswer)

export interface MailedQuestion extends QuestionSubject { mail: number; text: string; asked?: string; deadline?: string }
```

`tools/unattended.ts`:

```ts
interface StoredReply { number: number; at: string; rows: string[]; outside?: true; mail?: number; by?: string }

export type OutsideChoice =
  | { kind: "pick"; question: AnswerableQuestion; token: string }
  | { kind: "recommended"; question: AnswerableQuestion }
  | { kind: "ratify"; rulings: number[] }
  | { kind: "overturn"; ruling: number }
  | { kind: "accept"; id: string; scenarios?: string[] };

export interface AnswerableQuestion { mail: number; text: string; asked: string; deadline?: string; subject: string; ticket?: string }
export interface StoredFromOutside { number: number; line: string; hint?: string }
```

- `isStoredReply` accepts a line without the three fields as today, and a line with them only when each has its type
  (`outside` `true`, `mail` a count, `by` a string). `answer` never writes them.
- `Ledger` gets `replies: StoredReply[]`, every reply of the store. `waiting` holds only those not yet moved, and a mail
  whose reply has been moved is still answered.
- `subject` is the `ticket` or the `topic` of the line; `ticket` is there only when the line has one.

`tools/conductor.ts`:

```ts
interface OutsideRequest { answer: OutsideAnswer; manifest?: string; by?: string }
type OutsideAnswer =
  | { kind: "pick"; mail: number; token: string }
  | { kind: "recommended"; mail: number }
  | Extract<OutsideChoice, { kind: "ratify" | "overturn" | "accept" }>;
// new member of ConductorCommand
| { cmd: "reply"; request: OutsideRequest }
```

## Interface Contracts

The tests reach all of this through `runConductorCli(argv, deps, cwd)` with `argv[0]` `reply`, or through
`scripts/conductor.mjs reply`, and read stdout, stderr, the exit code, the store `replies-<encoded manifest>.jsonl`, the
event file, the mailbox and the manifest. No test imports a function below.

### The order of the steps

| step | where | on failure |
|---|---|---|
| 1 command line, then the form of each value | `parseConductorArgv`, `runReply` in `tools/conductor.ts` | usage line or one sentence, exit 2 |
| 2 the repository | `runReply` | `refused` line without a directory, exit 1 |
| 3 the switch | `conductorReply` in `tools/conductor.ts` | one `refused` line for each condition, exit 1 |
| 4 the conductor's state file | `load`, unchanged | `refused` line, exit 1 |
| 5 for `--mail`: the line of the mail, reasons 1 to 5 of the ticket's table | `readQuestion` in `tools/conductor-events.ts` finds it, `answerableQuestion` in `tools/unattended.ts` judges it | `refused` line, exit 1 |
| 6 which manifest: none recorded, or a path outside the checkout | `conductorReply` | `refused` line, exit 1 |
| 7 whether an integrator is open | `integratorOpen`, unchanged | none: it catches its own errors |
| 8 the lock of the store | `storeFromOutside` in `tools/unattended.ts` | `refused` line, exit 1 |
| 9 manifest, store, then the other reasons of the ticket's tables in their order | `storeFromOutside`, under the lock | `refused` line, exit 1 |
| 10 the line for no open integrator, which can read the launch record | `storeFromOutside`, under the lock | `refused` line, exit 1 |
| 11 **the write**: one line is added to the store | `storeFromOutside`, under the lock | `refused` line, exit 1; nothing is stored |
| 12 the mail to an open integrator | `storeFromOutside`, under the lock | one line on stderr, exit 0 |
| 13 `recorded as reply …`, the event line, the line of step 10 | `conductorReply` | an event that cannot be written prints its line of today, exit 0 |

**Two replies for one mail at once.** The check and the write are both inside the lock of the store. Steps 9 to 12 run
in one callback of `withFileLock`, on the lock file that `answer` and `take-answers` take: `storeFile(ctx)` with `.lock`
at its end. The callback is synchronous: it holds no `await`, so it ends long before the lock counts as stale after 30
seconds (`guards/file-lock.ts`). The store is read inside the callback, never before it. Step 5 stays outside because the
line names the manifest, which names the lock. That is safe: the line of a mail is written once and never changed, and
nothing of the store is judged there.

**Every path on which `reply` fails is before the write.** Steps 1 to 10 store nothing. Step 11 is the write; when it
throws, no reply counts as stored. After it only exit 0 is possible, so exit 1 and 2 always mean "not stored", and a
calling program can never report a stored reply as failed.

### `tools/conductor-events.ts`

```ts
export function readQuestion(gitCommonDir: string, mail: number): MailedQuestion | undefined;
```

- Reads `CONDUCTOR_EVENTS_FILE` with `readIfThere` and `writtenLines`, never the `.prev` file, and gives the line whose
  `type` is `question` and whose `mail` is the number. No file and no such line both give `undefined`. It takes no lock:
  lines are only added, and a line that is cut off is skipped.
- A field of another type than string counts as missing, `text` then as empty, and so does an `asked` or a `deadline`
  that `Date.parse` cannot read.
- A file that exists and cannot be read throws. `conductorReply` turns that into a `refused` line and exit 1.
- `appendEvents` does not change. It looks for asked mails in lines of type `question` only, so the `mail` of a `reply`
  line hides no question.

### `tools/unattended.ts`

```ts
export function answerableQuestion(mail: number, line: MailedQuestion | undefined, recorded: string | undefined):
  { ok: true; question: AnswerableQuestion; manifest: string } | { ok: false; reason: string };
export function storeFromOutside(ctx: UnattendedContext, choice: OutsideChoice, by: string | undefined): Promise<StoredFromOutside | undefined>;
```

**`answerableQuestion`** gives the first of: no line; no `asked`; empty `text`; neither `ticket` nor `topic`; no
`manifest` in the line and none in `recorded`.

**`storeFromOutside`** gives `undefined` after exactly one `ctx.refuse`, for every error, a `Refusal` or not. It never
looks at `Refusal.exitCode`. It prints nothing: `line` is `UNATTENDED_OUT.recorded(…)` with the first row on one line, and
`hint` is `noIntegratorLine(ctx)`, missing when an integrator is open. Order inside the lock:

1. `readLedger(ctx)`: the manifest, then the store.
2. The rows of the choice, with the reasons in the ticket's order:
   - **`pick`, `recommended`**: `requireNamed`, only when `question.ticket` is set; a reply in `ledger.replies` with the
     same `mail`; the deadline, past when `ctx.now()` is later than it; a later reply.
   - **`ratify`**: every number is a ruling (`refusedRuling` names the first that is not); then every ruling is without an
     answer (`answersTo` is empty; the first that has one is named). It never calls `readListed`. The row keeps the
     order in which the numbers were given.
   - **`overturn`**: is a ruling; has no answer; `readAgentDecision` gives `kind` `裁決`, no `problems` and a `改回` part.
     `<decision>` is its `outcome`, the subject its `subject`.
   - **`accept`**: `requireNamed`; then the checks of the ticket in `waitingLines(ctx, ledger).checks`: none, or, with
     `scenarios`, the first named one that is not among them.
3. `noIntegratorLine(ctx)`, when no integrator is open.
4. `fs.appendFileSync` of the line, with `outside: true`, and `mail` and `by` as they apply. The row keeps the line
   breaks of the question, as `answer` keeps those of its text; `oneLine` is applied where a row is printed or moved.
5. `ctx.mailIntegrator(…)` with the words of `answer`, when one is open.

**A later reply** than `question.asked` is one of:

- a reply of `ledger.replies` whose `at`, as a time, is later than `asked` and of which any row has
  `ruledSubject(row) === question.subject` (the second row of an overturn counts);
- a row of `ledger.table.rows` with the human as decider, `ruledSubject(content) === question.subject`, `replyNumber(row)`
  `undefined` and a date later than `localDay(asked)`. Both dates are `YYYY-MM-DD` and are compared as text; a cell of
  another form is no later reply.

**The cell 出處.** One function `replySource(reply)` gives `reply #<n>` or `reply #<n>，外部程式`, and `readLedger` uses it
for the entries of stored replies; `takeAnswers` and `listTicket` take it from there without a change. `replyNumber`
reads both forms, anchored at both ends: `/^reply #(\d+)(?:，外部程式)?$/`. The label reaches no `Entry`, so no row,
list or mail can hold it.

`answer`, `rowsOf`, `list`, `listTicket`, `cap`, `takeAnswers`, `runUnattended`, `UnattendedCommand` and `ReplyRequest`
do not change.

### `tools/conductor.ts`

```ts
function parseOutside(rest: string[]): ConductorCommand | undefined;
function replyFormProblem(request: OutsideRequest): string | undefined;
function replySwitchReasons(primary: string): string[];
async function conductorReply(ctx: ConductorContext, deps: ConductorDeps, request: OutsideRequest): Promise<number>;
async function runReply(request: OutsideRequest, deps: ConductorDeps, cwd: string): Promise<number>;
```

**Command line.** `parseOutside` settles which flags stand together, that none comes twice, that each but
`--recommended` has a value, and the numbers, `/^[1-9]\d{0,14}$/`; everything it refuses prints the usage line.
The numbers of `--ratify` are split at `,` alone, and a repeated one is refused. `--scenarios` goes through `splitScenarioIds` and loses
repeats, as for `answer`.

**Form of the other values.** They come from outside and reach a file path, a row that a later session reads and a JSON
line. `replyFormProblem` checks them before anything is read, in this order, gives a sentence of the *Copy / Strings*
table, and never the value:

| value | allowed |
|---|---|
| token | `/^[\p{L}\p{M}\p{Nd}]{1,8}$/u` |
| ticket id, each scenario id (none left after the split does not fit) | `/^[\p{L}\p{M}\p{Nd}._-]{1,64}$/u` |
| manifest | `isStartPath`; after it is joined to the primary checkout, `insideKey(toPrimaryKey(…))` as for `--manifest` of `answer` |
| label | `isStartLabel` |

**`runReply`** follows `runStart`: form check, `resolveConductorContext`, then `deps` whose `out` and `err` go through
`pathMarker(ctx.primary)`. It opens the event log with those marked `deps`, so the line about an event that could not be
written is marked too, and hands `{ …marked, events }` to `conductorReply`. Outside a repository it prints
`CONDUCTOR_OUT.refused(CONDUCTOR_OUT.startNotRepo)`. `runConductorCli` calls it beside `runStart`, before the common path;
`REFUSED_COMMANDS` gets no entry, so a refused `reply` writes no event line.

**`replySwitchReasons`** takes the reasons in the ticket's order. Its first line uses the two texts that
`mergesWaitForAPerson` gives today when `unattendedAfterMinutes` is set.

**`conductorReply`** runs steps 3 to 13. `recorded` of step 5 is `state.manifest`. A choice by `--mail` then uses the
manifest that `answerableQuestion` gives, any other `request.manifest`, else `state.manifest`. The state is read once.

**Shared with `conductorUnattended`.** Two parts of it become functions that both call: the manifest key from a name, and
the `UnattendedContext` from `ctx`, `deps`, `state` and the key. What `conductorUnattended` prints and its exit codes, 2
for no manifest included, stay in it.

### After the write

- **The mail fails** (the mailbox cannot be written): the `mailIntegrator` that `conductorReply` passes catches the
  error and prints `conductor: integrator not mailed — <why>` on stderr, `<why>` being the first line of the error. The
  reply is stored and the exit code stays 0. The integrator finds the reply without the mail: it runs `cap`, which
  prints stored replies.
  `docs/bridge-contract.md` names this line in the part on exit 0.
- **Printing**: `recorded as reply …` on stdout, then the `reply` event with the same text, then `hint` on stdout.

### Where E737 goes on

`conductorReply` ends with the one place that prints `hint`, after the event line. There it holds the marked `deps` with
the window driver, the `state` read in step 4, the manifest key and `StoredFromOutside`; the lock is released. E737 puts
its branch in front of that print: at step `done`, for the manifest of the recorded run, it tells a conductor instead. At
that step no integrator is open, so `hint` is set and no mail has gone out. A window start can take minutes and must not
run under the lock of the store. This ticket builds no hook, empty function or note for it.

### Citations that move

In `docs/agent-map.md`: `tools/config.ts:429`, `:450`, `:454`, `:477`; `tools/conductor.ts:346`, `:970-975`, `:1103-1142`;
`docs/unattended-mode.md:203-205` when the text there gets longer. `docs/config.md:22` stays. No citation names a line of
`tools/unattended.ts`, `tools/conductor-events.ts` or `docs/bridge-contract.md`. The number of citations of each file
stays, and the command of S19 checks the result.

## Decisions

| choice | options | taken, and why | what shows it in the diff |
|---|---|---|---|
| Where the refusal order lives | (a) all in `tools/conductor.ts`; (b) reasons about a question, a manifest or the store in `tools/unattended.ts`, the rest in `tools/conductor.ts` | (b): the reasons after the manifest must run under the lock of the store, and the ledger helpers they need are private to `tools/unattended.ts` | no refusal about a ruling, ticket, mail or deadline is written in `tools/conductor.ts` |
| Where the line of the event file is read | (a) `tools/unattended.ts` opens the file; (b) `readQuestion` beside the writer | (b): one module knows the file's name and form | only `tools/conductor-events.ts` names `CONDUCTOR_EVENTS_FILE` |
| Exit 1 where `answer` exits 2 | (a) other codes on `Refusal`; (b) a flag in `runUnattended`; (c) an entry of its own that turns every error into "not stored" | (c): `answer`, `cap` and their codes stay untouched, and 2 can come from the command line only | `runUnattended` has no change; `storeFromOutside` never reads `exitCode` |
| When the line for no open integrator is worked out | (a) before the lock, as in `answer`; (b) under the lock, after the reasons and before the write | (b): a reason of the ticket's tables then goes before a broken launch record, and both are still before the write | `noIntegratorLine` is called between the rows and `appendFileSync` |
| Where the mail is sent | (a) after the lock; (b) under it, as in `answer` | (b): the mail takes its number from the mailbox file, which has no lock of its own; two replies at once could take the same number | `ctx.mailIntegrator` is called inside the callback |
| A mail that fails after the write | (a) exit 1; (b) exit 0 and nothing said; (c) exit 0 and a line on stderr | (c): exit 1 would call a stored reply not stored; the form is that of `conductor: event not written — <why>`. The ticket names no such case, so this line is an addition | the `try` around the append in the `mailIntegrator` of `conductorReply`, and the sentence in the contract document |
| How a row is matched to the ticket or topic | (a) compare the beginning of the text; (b) `ruledSubject` | (b): it is the reader that `list` and `answer` use, and it matches every row that begins so | no new pattern for `裁決` |

The ticket and the record `docs/discussions/2026-12-29-answers-in-the-chat-program.md` (Q1 to Q6, Q8, *Settled while
cutting*) made every other choice.

## Deferred Resources

_None._

## Open Questions

_None._
