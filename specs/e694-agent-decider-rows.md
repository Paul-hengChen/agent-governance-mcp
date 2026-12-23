# e694-agent-decider-rows

## Problem Statement
In unattended mode an agent may rule on a question the human has not answered in time, and the ruling is a row of the fan-out manifest's Decisions table. Today `裁決者` accepts only `人類` and `整合者`, in two separate lists (`tools/fanout-manifest.ts:30`, checked at `:865`; `scripts/check-bookkeeping.mjs:13`, checked at `:318`), so such a row is refused, and nothing checks that it holds the parts the human reads afterwards. No config key says how long to wait for the human first.

## User Stories
- As the human who was away, I want every agent ruling recorded under its own decider with its basis, its undo, its cause and its check, so that I can ratify or overturn it later.
- As the owner of a repository, I want one config key for the waiting time, so that without it everything waits for me as today.

## Acceptance Criteria
Ticket: docs/tickets/E694.md

S1, S2, S3, S4, S5, S6, S7, S8 (S8 under `## Added during build`).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| decider.agent | `代理` | docs/tickets/E694.md, Context (ruling Q5) |
| row.ruling | `裁決 <ticket id or topic>：<decision>；依據：…；改回：…；起因：…；檢查：…` | docs/tickets/E694.md, Context |
| row.ruling.change | `；改前：…；改後：…` | docs/tickets/E694.md, Context |
| row.simulated | `模擬驗收 <ticket id> <scenario ids>：<result>；依據：…；輸出：<file names>` | docs/tickets/E694.md, Context |
| config.key | `unattendedAfterMinutes` | docs/tickets/E694.md, Context |
| error.row-shape | wording left to the build; it starts with the row prefix the other row errors use (`Decisions row <n> (line <m>)`) and names the part | authored-here — an error message; S2, S3, S4 and S8 fix what it must name |
| error.bookkeeping-decider | wording of the existing message, now naming `人類`, `代理` and `整合者` | authored-here — an error message; S5 fixes what it must name |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Who writes the rows, the rules for them, and `docs/config.md` (E700); what the launcher does with them (E698); the list (E699).
- Any change to `.current/.config.json`, and any code that acts on `unattendedAfterMinutes`.
- The row shape in `scripts/check-bookkeeping.mjs`: it learns the decider only.
- `check --cut` itself (`tools/fanout-manifest.ts:2348-2363`): S6 holds with that code unchanged.

## Dependencies / Prerequisites
- None: E694 depends on no ticket.
- No architect hop. The change is one constant and one row check in `parseDecisions`, one constant and one message in a script, and one key in the config loader next to `laneLaunchLimit` (`tools/config.ts:314-316`). No new module, no `schema_version` change, no change to a tool's interface.
- Row-shape errors carry `scope: "decisions"`, like the other row errors, so `validate`, `check --cut` and the launcher's refusal (`tools/lane-launch.ts:363-364`) report them without further change.
- A topic may contain spaces (E699 uses `PR #12`), so it runs to the first `：`.
- `test/e299-check-bookkeeping.test.mjs:173-180` pins the old message and is in the ticket's allowed paths; qa-engineer updates it for S5. No other re-baseline is known.
- Visual Structural Assertions omitted: no design file.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E694 | `代理` as a decider in both lists, the shape check of its rows, and the config key `unattendedAfterMinutes` | none | 13 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*`, `scripts/check-bookkeeping.mjs`, `tools/config.ts`, `dist/tools/config.*`, `test/e299-check-bookkeeping.test.mjs`, `test/e694-*.test.mjs` |
