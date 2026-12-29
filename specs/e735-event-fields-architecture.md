# e735-event-fields — architecture

Behaviour: `docs/tickets/E735.md` (S1 to S7). This file gives only the interfaces and the places to change. Line numbers
are those of the lane before the build.

The change is in the conductor's script (`scripts/conductor.mjs`), which works on files of one machine only. No `tw_*`
tool, prompt, gate, config key, exit code or persisted `.current/` file changes, and SQLite mode has no part in it. The
rule for the integrator is text in a document; nothing on the server checks it. That is why the script leaves out a
field it cannot read and still writes the line.

## Affected Files

| file | change |
|---|---|
| `tools/conductor-events.ts` | the types of *Data Structures*; `appendEvents` and the `v` of a line stay as they are |
| `tools/unattended.ts` | `UnattendedContext` gets `listed`; `waitingLines` also returns the waiting checks; `list` calls `listed` |
| `tools/conductor.ts` | `questionEvents` reads the subject and the time; `conductorCheck` passes the primary checkout; `conductorUnattended` puts the two arrays on the `list` line |
| `dist/tools/conductor.*`, `dist/tools/conductor-events.*`, `dist/tools/unattended.*` | build output, committed with each task |
| `docs/bridge-contract.md` | the rows of `question` and `list`, the notes below the table, and the `question` line of the example (see *Documents*) |
| `docs/unattended-mode.md` | *Asking and waiting*: the two sentences at lines 207-208 are replaced by the rule |
| `docs/agent-map.md` | line numbers of moved citations only (see *Documents*) |
| `test/e735-event-fields.test.mjs` (new), `test/e723-conductor-events.test.mjs` | qa-engineer |

## Data Structures

In `tools/conductor-events.ts`, in the form that `RunStart` and `RunStarted` have there:

```ts
export interface QuestionSubject { manifest?: string; ticket?: string; topic?: string }
export interface ListWaiting { rulings: number[]; checks: { ticket: string; scenarios: string[] }[] }
```

The two members of `ConductorEvent`:

```ts
| ({ type: "question"; kind: "timed-question" | "human-only"; text: string; mail: number; window: string; asked?: string; deadline?: string } & QuestionSubject)
| ({ type: "list"; kind: "human-only" | "progress"; text: string; manifest: string } & ListWaiting)
```

T-E735-03 writes the second one as `& Partial<ListWaiting>`, so that `tools/conductor.ts` still compiles; T-E735-05
drops the `Partial`. The question fields stay optional.

## Interface Contracts

The tests reach all of this through `check` and `list` of the command line and the lines of the event file. No
function below is exported, and no test imports one.

### `tools/unattended.ts`: what `list` hands back

```ts
export interface UnattendedContext {
  // the fields of today, unchanged
  listed?: (waiting: ListWaiting) => void;
}
function waitingLines(ctx: UnattendedContext, ledger: Ledger): { lines: string[]; checks: ListWaiting["checks"] };
```

- `runUnattended` keeps its signature and its exit codes.
- `waitingLines` works out the open checks once, from `stopped.filter(awaitsPerson)` and `coveredScenarios`, and makes
  both the printed lines and `checks` from that one result. A ticket with no open check gives no entry. The order is
  that of the lines.
- `list` takes the numbers once, `rulings.map((r) => r.ruling as number)`, for `listed` and for the file that
  `answer --ratify` reads. `unanswered` already gives them in rising order; `rulingLines` reorders only the text.
- `list` calls `ctx.listed?.(…)` after everything is worked out and before the first `ctx.out`. A `list` that is
  refused never calls it, and one that fails later, while it writes its files, has called it. `listTicket`, `cap`,
  `answer` and `take-answers` never call it.

### `tools/conductor.ts`: the `question` line

```ts
function mailTime(time: string): Date | undefined;
function questionDeadline(asked: Date, minutes: number): string | undefined;
function questionSubject(primary: string, re: string): { timed: boolean; fields: QuestionSubject };
function questionEvents(primary: string, messages: MailboxMessage[], floor: number, window: string, minutes: number | undefined): ConductorEvent[];
```

- `mailTime` holds the test with `MAIL_TIME_RE` and the check for `NaN` that `questionDeadline` makes today. `asked` is
  `formatUtcSecond(mailTime(…))`, written with or without `minutes`. `questionDeadline` keeps its own check for `NaN`.
- `questionSubject` splits the subject at the first `topic=` that starts a word, `/(?:^|\s)topic=/`:
  - **head**, the part in front of it (the whole subject when there is none), is divided at white space. `timed` is
    true when one word is exactly `timed`. `manifest` and `ticket` come from the first word that begins with
    `manifest=` or `ticket=`. The first word counts also when its value does not fit; a second one never replaces it.
  - **topic** is the part behind it, without white space at its two ends and otherwise unchanged. It is left out when it
    is empty, when it holds `：`, or when the field `ticket` is written. A `ticket=` with an empty id gives no
    ticket, so it does not keep a topic out.
- `questionEvents` spreads `fields` into the line for both kinds. `findQuestions`, whose lines `check` prints, does not
  change.

**Form check of `manifest`.** The value comes from a mail and is used as a path. It goes through the same two helpers as
the `--manifest` of `list` (line 1247): `insideKey(toPrimaryKey(primary, path.resolve(primary, value)))`. An empty
value, the checkout itself and a path outside it give `undefined`, and the field is left out; nothing is printed and
nothing is refused. The check opens no file, so a manifest that is not in the checkout still gives its path. `ticket`
and `topic` are only written into the JSON line, which escapes them; they reach no path, shell or window.

### `tools/conductor.ts`: the `list` line

`conductorUnattended` passes `listed` and keeps what it gets in a local variable (`let waiting: ListWaiting | undefined;`).
It writes the `list` event when `listed` was called, in place of today's test of `command` and `printed.length`; the two
are true in the same cases. `text`, `kind` and `manifest` are worked out as today, and the event spreads the
`ListWaiting`.

### Documents

- `docs/bridge-contract.md`, example (line 181): its `question` line has a `deadline`, so it now needs `asked`
  `2026-12-27T14:00:00Z`; give it a `manifest` and a `ticket` too. The note on `deadline` (lines 209-211) says that
  `timed` is read in front of `topic=` only. No new type, and the number of types in the heading stays.
- `docs/agent-map.md`: citations that move are `tools/conductor.ts:944-949` and `tools/conductor.ts:1077-1116`.
  `tools/conductor.ts:346` stays only while no line is added above it. `docs/unattended-mode.md:203-205` stays while
  nothing is added above line 206, so the new rule goes below it. No citation names a line of `tools/unattended.ts` or
  `tools/conductor-events.ts`. The command of S7 checks the result.

## Decisions

| choice | options | taken, and why | what shows it in the diff |
|---|---|---|---|
| How `list` hands its numbers to the caller | (a) `runUnattended` returns an object instead of the exit code; (b) a callback on the context | (b): `out`, `refuse` and `mailIntegrator` are callbacks already, the other three commands stay untouched, and as an optional field it lets T-E735-04 build without `tools/conductor.ts` | `runUnattended` still returns `Promise<number>`; one new field in `UnattendedContext` |
| How the path in `manifest=` is brought to its form | (a) a text rule of its own; (b) the helpers of `--manifest` | (b): the `question` line and the `list` line then spell the same manifest in the same way. Its limit: an absolute path that goes through a symbolic link to a file that does not exist reads as outside, and the field is left out | `questionSubject` calls `insideKey` and `toPrimaryKey`; no new path code |

The ticket and the record `docs/discussions/2026-12-29-answers-in-the-chat-program.md` (Q6, *Settled while cutting* 8, 15
and 25) made every other choice.

## Deferred Resources

_None._

## Open Questions

_None._
