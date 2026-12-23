# e699-conductor-list-answers

## Problem Statement

In unattended mode agents rule while the human is away. Afterwards the human has no single place that shows what was decided and what still waits, and no place to answer: the conductor's window is the only one left open, and the conductor may not edit the manifest, because the integrator commits it. This feature gives `scripts/conductor.mjs` four commands: `list` and `cap` read the manifest, `answer` stores a reply word for word next to the conductor's mailbox, and `take-answers` lets the integrator move the stored replies into the Decisions table. `state` and `open` also say whether the mode is on and whether merges would wait for a person.

## User Stories

- As the human who comes back after a run, I want one list of the agent rulings and of everything that waits for me, so that I need not read the manifest and every ticket.
- As the human, I want to answer in the conductor's window and have my words recorded unchanged, so that no agent acts on a paraphrase.
- As the integrator, I want to move the replies with one command that never writes one twice, so that a restarted session cannot lose or repeat an answer.
- As the integrator about to rule, I want an exit code that says whether the limit of ten is reached and any reply that has come in meanwhile.

## Acceptance Criteria

Ticket: docs/tickets/E699.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15

## Design

The ticket's Context is the contract; this section settles what it leaves open, so no architect hop is needed.

### Modules

- `tools/unattended.ts` (new) holds everything about the list, the count, the store and the rows. It has no run-time import from `tools/conductor.ts` (type-only imports are fine), so there is no cycle.
- `tools/conductor.ts` keeps the argv parser, the usage line, the choice of the manifest, the window check and the mailbox writer (`appendConductorReply`). It passes to `tools/unattended.ts`: the primary checkout, the git common directory, the mailbox folder, the manifest key, `out`, `err`, `now`, the run's step and wave when the run is this manifest's, whether an integrator is open, and a function that mails the integrator. `ConductorDeps` gets no new member.
- Reused, not copied: `readAgentDecision`, `AgentDecision`, `AGENT_DECIDER`, `splitRow`, `parseManifest`, `ticketIds`, `resolveWorktree`, `findHandoffSections`, `isNamedHeading`, `readsNone` (`tools/fanout-manifest.ts`); `readLaunchState`, `launchStatePaths`, `hasFinishRecord` (`tools/lane-launch.ts`, owned by e698: import only); `parseTicketFile` (`tools/ticket-file.ts`); `withFileLock` (`guards/file-lock.ts`); `loadConfig`, `resolveTicketDir`, `resolveWaveDoneAt` (`tools/config.ts`).

### The manifest

- `--manifest <manifest>`, else the one the run recorded. A relative path is read from the root of the primary checkout, whatever directory the command runs in; a path outside the primary checkout cannot be read. The key is the path relative to the primary checkout, as everywhere in the conductor.
- Always the file in the primary checkout's working tree. Nothing is fetched.
- `list`, `cap`, `answer` and `take-answers` exit 2 and say why on stderr when there is no manifest, it cannot be read, or it has not exactly one `## Decisions` section with the expected table header. `cap` never exits 1 for a failure, because 1 means the limit is reached: every failure of `cap` is exit 2, an unreadable conductor state or store and a directory outside a repository included.

### The Decisions table

- Read the rows of the table directly with `splitRow`. `parseManifest(...).decisions.rows` leaves out a row that has a problem, and `<n>` counts every row whose `裁決者` is `代理`, well-formed or not (S14).
- A `代理` row whose `problems` is not empty is listed with its whole content instead of its parts. Whether it counts for `cap` depends only on its content beginning `裁決`.
- Row content is shown with `\|` read back as `|`.
- A number is ratified or overturned by a `人類` row, or a stored reply, whose content begins `追認 代理第 <n>[、<n>…] 項` or `推翻 代理第 <n> 項`. Overturning a number that is already ratified is allowed.
- A row is on a ticket or topic `<s>` when its content begins `裁決 <s>：`. For `驗收 <s>` the next character is `：` or a space, as the launcher reads it.
- Scenario ids are separated by `、`, `,`, `，` or white space, on reading and in `--scenarios`; `answer` writes them joined by `、`.

### The reply store

- One file per manifest in the conductor's mailbox folder: `replies-<encodeURIComponent(manifest key)>.jsonl`, one JSON object per line, only appended to: `{"number": 3, "at": "<ISO time>", "rows": ["<content>", …]}`. `rows` holds the contents exactly as given, before any escaping: one, or two for an overturned `裁決` (`推翻 代理第 <n> 項：<reply>`, then `裁決 <its ticket or topic>：<reply>`).
- What the last `list` without `--ticket` printed: `listed-<encodeURIComponent(manifest key)>.json` in the same folder, `{"rulings": [1, 2]}`, replaced by each such `list`, also by one that lists no ruling.
- A stored reply is in the table when a `人類` row's `出處` is exactly `reply #<number>`. The next number is one higher than the highest in the store and in those cells.
- `answer` decides, numbers, appends and mails inside one `withFileLock` on the store's sibling `.lock`; `take-answers` reads the store and writes the manifest inside the same lock. The window check runs before the lock, because it can take up to 30 seconds.
- A store line that does not parse is refused, naming the file; no command guesses past it.
- The date of a reply is the local calendar day of `at`.
- When a reply is shown as one line (`recorded as reply`, `stored reply`, the fourth section), it is its first row, with a line break shown as `<br>`.

### `list`

- The warning stands on the second line, below the title. It appears at 10 and more.
- Section one: rulings whose `檢查：` is `無` (a trailing `；` or `。` ignored) come first, the others and the simulated acceptances after them, each group by number. Parts the row does not have are left out.
- Section two, in this order; the count is the number of lines:
  1. one line per stopped ticket of a lane, in manifest order, except `waiting on …`, `abandoned by …` and `awaiting manual verification`. The question's text is on one line; without an `## Open question` section the line ends after the status. The line stays as long as the status does, because dates cannot tell whether an answer came before or after the question;
  2. one line per lane whose `approval` is `human`, with no launch record under this manifest and no finish record in the primary checkout;
  3. one line per open `留給人類` row that has no line of 1. to join. A ticket awaiting manual verification has only scenario lines, so its row gets a line of its own and the question is not lost. Two open rows on one ticket join its line in order, reasons separated by `；`;
  4. one line per uncovered `device-or-person` scenario of a ticket awaiting manual verification; its title when it does not say what to check.
- An open `留給人類` row is closed only by a later `人類` row, not by a stored reply. A row on `reply #<number>` is closed by a later `人類` row whose content names that number, digits compared whole.
- Which scenario is covered: walk the rows in table order, then the stored replies by number. `模擬驗收` and `部分驗收` cover the scenarios they name, `驗收` covers all. A row by any decider that begins `裁決 <ticket>：` uncovers all. An overturn of a `模擬驗收` uncovers the scenarios that row names, whatever covered them before, except those that a later `模擬驗收`, itself not overturned, names (S15).
- A ticket's file is found by its `id` field in the ticket directory (`ticketDir` of the primary checkout's config): first in the lane's worktree, then in the primary checkout.
- Section three: the items under `### 待人類決定` of the `## 接手步驟` section, without the list marker, continuation lines joined by a space; `無` is no item.
- Section four counts replies, one line each, then the line on the integrator when none is open.
- An unreadable launch record is refused with the reader's error, exit 1, as in `wave-done`.

### `list --ticket <id>`

- The id must be named by a lane of the manifest, or be the ticket or topic of a `代理` row or of a `人類` row beginning `裁決`, `驗收` or `部分驗收`. Otherwise it is refused, exit 1. `answer --ticket` and `answer --accept` use the same rule.
- The first line shows `—` for a lane or a status that does not exist.
- One line per ruling and simulated acceptance, with every answer it got appended in order, and one line per reply on the ticket: its `裁決`, `驗收` or `部分驗收` row, or, for an overturned `模擬驗收`, its `推翻` row. A ratification shows only at the ruling's line. Table order first, then the stored replies.
- A `人類` row that was not written by `take-answers` shows its `出處` in the place of `reply #<m>`.
- It does not change what `--ratify` covers.

### `answer`

- Exactly one of `--ratify`, `--overturn`, `--ticket`, `--accept`, `--topic`; `--scenarios` only with `--accept`; `--text` with all but `--ratify`. Anything else prints the usage line, exit 2. A value may begin with `-`.
- The text is stored unchanged, spaces included; one of only white space counts as empty.
- A topic that is empty or holds `：` or a line break is refused, because its row could not be read back.
- `--scenarios` is checked against the ticket's file; when no file is found, every scenario is refused.
- A refusal exits 1 and stores nothing. `--ratify` with nothing to ratify exits 0.
- An integrator is open when the run is this manifest's (or has recorded none yet), its step is `opening` or `integrator-open`, and its window exists. A window check that fails or times out counts as open: the reply is stored either way, and a second integrator must not be opened on a guess.
- With an integrator open each stored reply sends one message to the integrator's mailbox. Otherwise `answer` prints the line for step `wave-closed`, or the open command.
- The wave in the open command is the run's wave. Without a run of this manifest it is the highest wave with a launch record under the manifest, else 1.

### `take-answers`

- Appends below the last row of the Decisions table, in number order, one row per entry of `rows`: date, `人類`, content, `reply #<number>`. In the cell `|` is written `\|` and a line break `<br>`. The file is replaced by a temporary file and a rename, its line endings kept.
- It prints one `appended:` line per row, nothing when there is nothing to append, exit 0. It never changes the store.

### `state` and `open`

- `state` prints the extra line after its own, from the primary checkout's config.
- The warning belongs to the command `open` only, not to an integrator that `wave-done` opens. It goes to stderr after the window has opened. With both reasons they are joined by ` and `.

## Copy / Strings

The list, the history and the strings of the ticket's own table are copied from there without a change.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| list.title, list.sections, list.empty | the block and the sentence above it | docs/tickets/E699.md, Copy / Strings |
| history | the block below `list --ticket <id>` | docs/tickets/E699.md, Copy / Strings |
| answer.recorded, state.minutes, cap.stored, integrator.none, integrator.wave-closed, answer.nothing, take.appended, open.warning | the rows of the table | docs/tickets/E699.md, Copy / Strings |
| cap.count | `agent rulings since the last human answer: <k> of 10` | docs/tickets/E699.md, Context |
| list.simulated | `代理第 <n> 項（<date>）模擬驗收 <ticket> <scenario ids>：<result>`, then `  依據：…` and `  輸出：…` | authored-here — S1 asks for the result, the basis and the output files, and the ticket's block shows only a ruling |
| list.malformed | `代理第 <n> 項（<date>）：<row content>` | authored-here — the history's form, for a row whose parts cannot be read |
| refused.no-manifest | `conductor: refused — no manifest is recorded yet; name it with --manifest <manifest>` | authored-here — error message |
| refused.unreadable | `conductor: refused — cannot read <manifest> in the primary checkout` | authored-here — error message |
| refused.no-table | `conductor: refused — <manifest> has no readable ## Decisions table` | authored-here — error message |
| refused.store | `conductor: refused — the reply store <file> does not parse; repair the line or move the file aside` | authored-here — error message |
| refused.ruling | `conductor: refused — <manifest> has no agent ruling <n>` | authored-here — error message |
| refused.text | `conductor: refused — the reply has no text` | authored-here — error message |
| refused.ticket | `conductor: refused — no lane and no ruling row of <manifest> names <id>` | authored-here — error message |
| refused.scenario | `conductor: refused — <scenario id> is not a device-or-person scenario of <id>` | authored-here — error message |
| refused.topic | `conductor: refused — a topic is not empty and holds no "：" and no line break` | authored-here — error message |
| mail | `type: reply`, `re: take-answers`, body `reply #<number> is stored — run conductor.mjs take-answers --manifest <manifest>` | authored-here — S8: names the command, does not carry the reply |

The usage line, one line, the part up to `check` as today (authored-here — the ticket's table of commands):

```
usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | close | wake | wave-done [--pr-confirmed] | check | list [--ticket <id>] [--manifest <manifest>] | cap [--manifest <manifest>] | answer (--ratify | --overturn <n> --text <reply> | --ticket <id> --text <reply> | --accept <id> [--scenarios <ids>] --text <reply> | --topic <topic> --text <reply>) [--manifest <manifest>] | take-answers [--manifest <manifest>]
```

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Dependencies / Prerequisites

- E694 and E695 are merged. e698 changes `tools/lane-launch.ts` in the same wave: this lane only imports what the file exports today.
- No architect hop: one new module and its wiring, and *Design* fixes the store format, the reading rules and the module boundary.
- `agc-conductor.json` and `agc-lane-launch.json` keep their shape. The two new files are the conductor's own, in git's storage, never tracked.
- **What the edits move**, from a trial on a scratch clone of the branch (a longer usage line, a stub `tools/unattended.ts` that `tools/conductor.ts` imports, the extra `state` line; every test file that names the conductor, the `tools` directory, `CLAUDE.md` or the agent map, 1948 tests): one red, E490 S3 in `test/e490-wave-done-host.test.mjs`. It compares the usage line with `USAGE` in `test/fixtures/e466/harness.mjs`, so only the harness changes. `check:agent-map` and `check:no-comments` pass. No baseline update outside the allowed paths.
- Tests that compare all of `state`'s output set no `unattendedAfterMinutes` and stay as they are.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E699-01 | qa-engineer: S11, S12; the new usage line in the harness, with helpers that write Decisions rows and tickets with scenarios (~150 lines) | none | 2 | `test/e699-state-open.test.mjs`, `test/fixtures/e466/harness.mjs` |
| T-E699-02 | qa-engineer: S1, S2, S3, S5, S6, S14 (~250 lines) | T-E699-01 | 1 | `test/e699-list.test.mjs` |
| T-E699-03 | qa-engineer: S4, S13, S15 (~280 lines) | T-E699-01 | 1 | `test/e699-waiting.test.mjs` |
| T-E699-04 | qa-engineer: S7, S8, S9 (~280 lines) | T-E699-01 | 1 | `test/e699-answer.test.mjs` |
| T-E699-05 | qa-engineer: S10, the concurrent case with two real processes (~180 lines) | T-E699-01 | 1 | `test/e699-take-answers.test.mjs` |
| T-E699-06 | sr-engineer: S11, S12 — the extra `state` line and the warning of `open`, with the build output (~30 lines) | T-E699-01 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |
| T-E699-07 | sr-engineer: S1, S2, S3, S5, S6, S14 — the Decisions reader, the store reader, `cap`, and the list's warning and sections one, three and four, with the build output (~250 lines) | T-E699-02 | 5 | `tools/unattended.ts`, `dist/tools/unattended.*` |
| T-E699-08 | sr-engineer: S4, S13, S15 — the ticket lookup, the covered scenarios, section two and `list --ticket`, with the build output (~230 lines) | T-E699-03, T-E699-07 | 5 | `tools/unattended.ts`, `dist/tools/unattended.*` |
| T-E699-09 | sr-engineer: S7, S8, S9, S10 — `answer`, the record of the last list, the line on the integrator and `take-answers`, with the build output (~230 lines) | T-E699-04, T-E699-05, T-E699-08 | 5 | `tools/unattended.ts`, `dist/tools/unattended.*` |
| T-E699-10 | sr-engineer: S1–S10, S13–S15 — the argv parser, the usage line, the choice of the manifest, the integrator check and the dispatch of the four commands, with the build output; these scenarios turn green here (~160 lines) | T-E699-06, T-E699-09 | 5 | `tools/conductor.ts`, `dist/tools/conductor.*` |

## Out of Scope

- Every SOP text, when an agent may rule, and how the integrator carries out a reply (E700); any file under `content/`.
- The line for `tools/unattended.ts` in `CLAUDE.md`, `docs/config.md` and `docs/agent-map.md` (E700).
- Waking the integrator's window after `answer`: its session watches the mailbox (E700).
- Cleaning up the store of a closed manifest.
