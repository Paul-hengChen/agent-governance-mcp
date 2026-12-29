# e735-e736-reply-command

## Acceptance Criteria

Ticket: docs/tickets/E736.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22 (added during build, in the ticket's `## Added during build`: the reply is stored and the mail to the integrator fails; one stderr line `conductor: integrator not mailed — <why>` without a path of the machine, exit 0, the reply stays in the store)

| scenario | tested by | built by |
|---|---|---|
| S1, S2 | T-E736-01 | T-E736-08, T-E736-09 |
| S3 | T-E736-01 | T-E736-07, T-E736-08, T-E736-09 |
| S4 | T-E736-04 | T-E736-06, T-E736-08, T-E736-09 |
| S5, S6, S7 | T-E736-01 | T-E736-08, T-E736-09 |
| S8 | T-E736-02 | T-E736-05, T-E736-09 |
| S9, S10, S11, S12 | T-E736-02 | T-E736-08, T-E736-09 |
| S13 | T-E736-03 | T-E736-09 |
| S14, S20, S21 | T-E736-03 | T-E736-08, T-E736-09 |
| S15, S16, S17 | `command` | T-E736-10 |
| S18 | `command` | T-E736-11 |
| S19 | `command` | T-E736-11, T-E736-12 |
| S22 | T-E736-03 | T-E736-09, T-E736-10 |

## Copy / Strings

The ticket's tables are the contract for these strings; a `\|` below is a `|` in the text. The sentences that the ticket says `reply` shares with `answer` (manifest, ruling, ticket, store, state file, launch record, no manifest recorded, `recorded as reply #…`, the mail to the integrator, the two lines for no open integrator) do not change.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| usage-part | ` \| reply (--mail <n> (--recommended \| --pick <token>) \| (--ratify <n>[,<n>…] \| --overturn <n> \| --accept <id> [--scenarios <ids>]) [--manifest <manifest>]) [--by <label>]` | ticket E736, Context, *The command line* |
| mode-unset | `reply needs unattended mode — unattendedAfterMinutes is not set` | ticket E736, Context, *The switch* |
| mode-merge | `reply needs unattended mode — prAutoMerge is not true` | ticket E736, scenario S8 |
| mode-wave-done | `reply needs unattended mode — waveDoneAt is pr-open` | ticket E736, scenario S8 |
| mode-both | `reply needs unattended mode — prAutoMerge is not true and waveDoneAt is pr-open` | ticket E736, scenario S8 |
| switch-off | `reply is switched off — "conductorAnswers" is not true in .current/.config.json` | ticket E736, Context, *The switch* |
| events-off | `reply needs the event file — "conductorEvents" is not true in .current/.config.json` | ticket E736, Context, *The switch* |
| wrong-token | `conductor: reply takes a token of 1 to 8 letters or digits` | ticket E736, Context, *The command line* |
| wrong-id | `conductor: reply takes a ticket id and scenario ids of 1 to 64 letters, digits, ".", "_" and "-"` | ticket E736, Context, *The command line* |
| wrong-manifest | `conductor: reply takes a manifest path of letters, digits, ".", "_", "-" and "/", relative to the repository root` | ticket E736, Context, *The command line* |
| wrong-label | `conductor: reply takes a label of 1 to 64 letters, digits, ".", "_", "-", "@" and ":"` | ticket E736, Context, *The command line* |
| mail-unknown | `mail <n> is no question of this run` | ticket E736, Context, *What stops a reply* |
| mail-no-time | `mail <n> has no readable time; answer it at the machine` | ticket E736, Context, *What stops a reply* |
| mail-no-text | `mail <n> has no text; answer it at the machine` | ticket E736, Context, *What stops a reply* |
| mail-no-subject | `mail <n> names no ticket and no topic; answer it at the machine` | ticket E736, Context, *What stops a reply* |
| mail-no-manifest | `mail <n> names no manifest and none is recorded; answer it at the machine` | ticket E736, Context, *What stops a reply* |
| mail-replied | `mail <n> has reply #<number> already` | ticket E736, Context, *What stops a reply* |
| mail-late | `the time to answer mail <n> ended at <deadline>; ratify or overturn the agent's ruling by its number` | ticket E736, Context, *What stops a reply* |
| mail-outdated | `mail <n> is out of date — <ticket or topic> has a later reply` | ticket E736, Context, *What stops a reply* |
| ruling-answered | `agent ruling <n> has an answer already` | ticket E736, Context, *What stops a reply* |
| ruling-no-part | `agent ruling <n> has no 改回 part; overturn it at the machine` | ticket E736, Context, *What stops a reply* |
| check-none | `<id> has no check that waits for a person` | ticket E736, Context, *What stops a reply* |
| check-unknown | `<scenario> is no check of <id> that waits for a person` | ticket E736, Context, *What stops a reply* |
| not-repo | `conductor: refused — this directory is not inside a git repository` | ticket E736, Context, *No path of the machine* |
| row-pick | `裁決 <ticket or topic>：問題「<question>」：選 <token>` | ticket E736, Context, *The command* |
| row-recommended | `裁決 <ticket or topic>：問題「<question>」：照整合者的建議` | ticket E736, Context, *The command* |
| row-ratify | `追認 代理第 <n>、<n> 項` | ticket E736, Context, *The command* |
| row-overturn | `推翻 代理第 <n> 項：<text>` | ticket E736, Context, *The command* |
| row-overturn-ruling | `裁決 <subject of the ruling>：<text>` | ticket E736, Context, *The command* |
| overturn-text | `不採用代理第 <n> 項的決定「<decision>」，照它的改回做：<its 改回 part>` | ticket E736, Context, *The command* |
| row-accept | `驗收 <id>：驗收通過` | ticket E736, Context, *The command* |
| row-accept-part | `部分驗收 <id> <scenario>、<scenario>：驗收通過` | ticket E736, Context, *The command* |
| source-outside | `reply #<number>，外部程式` | ticket E736, Context, *The row in the manifest* |
| event-type | `reply` | ticket E736, Context, *The event line* |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | feature has no visual literals | authored-here: no design source |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- Batch lane `e735` of `specs/fanout-e735-e737.md`, wave 1. E735 is built and reviewed on this branch; E737 comes after this ticket and owns what follows a reply after the last wave.
- What E735 left to build on: the types `QuestionSubject` and `ListWaiting` and the line types of `tools/conductor-events.ts`; the `question` line's `asked`, `manifest`, `ticket` and `topic`, written by `questionSubject` and `questionEvents` in `tools/conductor.ts`; the callback `UnattendedContext.listed` in `tools/unattended.ts`, which `list` calls with the rulings and checks that wait. Its spec is `specs/e735-event-fields.md`.
- Line numbers in the ticket are of `main` @ `de414745`. E735 moved lines of `tools/conductor.ts`, `tools/unattended.ts`, `tools/conductor-events.ts`, `docs/bridge-contract.md` and `docs/unattended-mode.md`: find a place by its name or its text.
- `conductor.mjs` reads and writes the primary checkout from any worktree. Never run its `reply`, `answer`, `check` or `list` in this worktree or in the primary checkout: run them only in the fixture repositories of the tests or in a separate scratch git repository.
- The citations of changed files in `docs/agent-map.md` change their line numbers only. None is added and none is removed, and a new sentence that mentions such a file carries no line number.
- Expected red from the commit of the tests until the code is built: the new tests, and six usage-line tests, one in each of `test/e466-window-state.test.mjs`, `test/e488-conductor-target.test.mjs`, `test/e490-wave-done-host.test.mjs`, `test/e699-answer.test.mjs`, `test/e704-conductor-precheck.test.mjs` and `test/e726-conductor-start.test.mjs`. Those six files do not change; only the usage line in `test/fixtures/e466/harness.mjs` does.
- A task that adds a member to a type that `tools/conductor.ts` builds keeps it optional until the task that writes it, so that each task builds.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E736-01 | qa-engineer: tests of the stored choices and the row mark (S1, S2, S3, S5, S6, S7) | none | 1 | `test/e736-reply.test.mjs` |
| T-E736-02 | qa-engineer: tests of the switch and the refusals of a choice (S8, S9, S10, S11, S12) | T-E736-01 | 1 | `test/e736-reply.test.mjs` |
| T-E736-03 | qa-engineer: tests of the command line, the paths, the manifest and no open integrator (S13, S14, S20, S21) | T-E736-02 | 1 | `test/e736-reply.test.mjs` |
| T-E736-04 | qa-engineer: test of the event line (S4), the usage line of the shared fixture (turns six named files red), the expected-red list | T-E736-03 | 2 | `test/e736-reply-events.test.mjs`, `test/fixtures/e466/harness.mjs` |
| T-E736-05 | sr-engineer: the config key `conductorAnswers` (S8); build | T-E736-04 | 5 | `tools/config.ts`, `dist/tools/config.*` |
| T-E736-06 | sr-engineer: the `reply` line type of the event file (S4); build | T-E736-05 | 5 | `tools/conductor-events.ts`, `dist/tools/conductor-events.*` |
| T-E736-07 | sr-engineer: the three new fields of a stored reply and the cell 出處 of a reply from outside, read in both forms (S3); build | T-E736-06 | 5 | `tools/unattended.ts`, `dist/tools/unattended.*` |
| T-E736-08 | sr-engineer: the rows of the five choices and their refusals, checked and stored under the lock of the store (S1 to S7, S9 to S12, S14, S20, S21); build | T-E736-07 | 5 | `tools/unattended.ts`, `dist/tools/unattended.*` |
| T-E736-09 | sr-engineer: the command `reply`, its usage line and argument forms, the switch, the event line, the marked paths (S1 to S14, S20, S21); build | T-E736-08 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E736-10 | sr-engineer: the answering part, table of types and other places of the contract document, and the row and part of the key in the config document (S15, S16, S17) | T-E736-09 | 2 | `docs/bridge-contract.md`, `docs/config.md` |
| T-E736-11 | sr-engineer: the fourth way and the rule for the integrator in the unattended rules, and `reply` in the source layout (S18, S19) | T-E736-10 | 2 | `docs/unattended-mode.md`, `docs/architecture.md` |
| T-E736-12 | sr-engineer: the paragraph, the event-file line and the moved citations of the architecture map (S19) | T-E736-11 | 1 | `docs/agent-map.md` |
