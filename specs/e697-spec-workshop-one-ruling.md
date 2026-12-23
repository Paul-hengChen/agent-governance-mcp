# e697-spec-workshop-one-ruling

## Problem Statement

In unattended mode a question the human has not answered goes to a spec-workshop subagent, and its ruling to a ticket-reviewer subagent. Today `tw_switch_role` refuses spec-workshop, it has no subagent template, its SOP forbids the dispatch, and ticket-reviewer has no round limit. This feature adds that second way in, and the one file that holds its rules.

## User Stories

- As an integrator in unattended mode, I want to dispatch spec-workshop for one question, so that a lane goes on without the human.
- As the human, I want one list of what an agent never rules on, so that those questions still reach me.

## Acceptance Criteria

Ticket: docs/tickets/E697.md

S1, S2, S3, S4, S5, S6, S7, S8 (S8 added at the cut).

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sw.purpose | ``The human starts this role by invoking its prompt; the one other way in is named under *Governance state*. It is not a routing-chain role: no `agent_id`, no feature lease, and it hands nothing to the chain itself — the human or the integrator takes the approved tickets from here.`` | authored-here — replaces the last two sentences of the spec-workshop SOP's *Purpose* |
| sw.exception | ``This role is never dispatched as a subagent, because a subagent has no channel for rounds of dialogue with the human, with one exception: in unattended mode it is dispatched for one agent ruling, or to write the ticket that a human's reply calls for. When you were dispatched that way, read *An agent ruling* in `<agc install>/docs/unattended-mode.md` first and follow it instead of the steps above, except for what it takes from them.`` | authored-here — replaces the SOP's last line |
| tr.section | ``## An agent ruling`` | authored-here — new section between *Blocking and closing* and *Governance state* of the ticket-reviewer SOP |
| tr.paragraph | ``When the dispatch names one agent ruling in unattended mode, or a ticket written from a human's reply, read *An agent ruling* in `<agc install>/docs/unattended-mode.md` first. Where it differs from this SOP, it wins for that review only, its limit on the number of replies included; the review of a ticket cut before the human approves keeps no round limit.`` | authored-here — the only text of `tr.section` |
| tpl.description | `Rules on one question the human has not answered in unattended mode, or writes the ticket a human's reply calls for; asks the human nothing.` | authored-here — the `description:` of the new template |
| doc.row-ruling | `裁決 <ticket or topic>：<decision>；依據：…；改回：…；起因：…；檢查：…` | E697 *Context* |
| doc.row-before-after | `裁決 <ticket or topic>：<decision>；依據：…；改回：…；起因：…；檢查：…；改前：…；改後：…` | E697 *Context* |
| doc.row-simulated | `模擬驗收 <ticket> <scenario ids>：<result>；依據：…；輸出：<file names>` | E697 *Context* |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Implementation notes

- **Role**: `spec-workshop` goes last in `ROLE_SKILL_MAP` (`tools/role.ts`) and in both role lists of `tw_switch_role` (`tools/registry.ts`: the zod enum and the JSON Schema enum). Nothing else is needed for the map index: `ARCHITECTURE_MAP_SKILL_FILES` holds the SOP already. `tools/transitions.ts`, `next_role` and `dispatch_pins` do not change.
- **Template**: `templates/claude-code-agents/spec-workshop.md` has the shape of `ticket-reviewer.md` in the same folder, with the role name exchanged and `tpl.description`.
- **SOPs**: only the strings above change. The *Outputs*, *Short form* and numbered-step texts are frozen by `test/e516-spec-workshop-git-grant.test.mjs`, `test/e481-ticket-reviewer.test.mjs` and others. No `releas` in either SOP.
- **`docs/unattended-mode.md`**: starts with one line that defines `<agc install>` and where agc's scripts are, because the file is read from disk and nobody fills the placeholder. Then `## An agent ruling` with these parts: `### What spec-workshop does`, `### The shape of a ruling`, `### A changed or new ticket`, `### What stays with the human`, `### What ticket-reviewer checks`. The content is E697's *Context*, all of it. E700 adds its parts as further `## ` sections.
- **Row shapes**: one per line in a fenced `text` block in *The shape of a ruling*. The file also says what `readAgentDecision` enforces: the order of the parts, `改前：` and `改後：` after `檢查：` and only together, no empty part, full-width `；` and `：`, quotes and backticks in pairs. A row stands in a table cell, so it holds no line break and no bare `|`.
- **Fixed phrases**: the commands of S3, S4, S5 and S7 look for literal phrases, some in a fixed order. Read them before writing the file; the rest of the prose is free.
- **`docs/agent-map.md`**: run `npm run agent-map` for the Prompts block. By hand: the role-map sentence, the spec-workshop and ticket-reviewer role lines, and the citations that this lane's changes move (`tools/role.ts`, and the ticket-reviewer SOP below *Blocking and closing*). Leave citations into files of e698 and e699.
- **`docs/architecture.md`**: the prompt-only list, and the count of templates (`9 templates ship pre-pinned`, now 10). **`docs/config.md`**: the `architectureMap` table row, its section (the sentence on `tw_switch_role` and *Read on every prompt*), and *Who reads them* under `.current/skill-<role>.md`. **`docs/install.md`**: the spec-workshop prompt line. **`CLAUDE.md`**: the prompt-only sentence.
- **Tests that move** (trial on a scratch clone with the code, template and SOP changes above, whole suite: 5137 tests, 10 red, every one in an allowed file): `e423` AC3, AC4, AC7; `e392` AC4; `subagent-templates` AC1; `e481` S2 and S4 (titles stay, done ticket E481 names them); `context-budget` AC21; `e516` S5 (turns green with the cap, no edit; title stays); `e559` S4 (deleted). `test/e622-ticket-reviewer-docs.test.mjs` did not turn red and needs no edit.
- **Cap**: with `sw.purpose` and `sw.exception` as written the spec-workshop SOP measures 3432 (3339 before). Title, assertion and message of AC21 name the new number and the reason: the exception for one agent ruling.
- **E559 S4**: its verification becomes `Verification: command test "$(git show --numstat --format= 1492046c -- content/skill-ticket-reviewer.md | cut -f1,2 | tr '\t' ' ')" = '2 1'` (run at the cut: exit 0).

## Out of Scope

- When the integrator dispatches the two roles, the simulated acceptance run, and the integrator's and conductor's parts of `docs/unattended-mode.md` (E700).
- `docs/ticket-format.md`, `scripts/check-doc-reads.mjs`, `README.md`, `docs/lane-protocol.md`.

## Dependencies / Prerequisites

- E694 and E695 are merged in this lane's base. `readAgentDecision` accepts the three row shapes (checked at the cut with the built code: no problems).
- The human ruled on 2026-12-23 (option (a) of the ticket's question at commit d8abb08f): S3, S4, S5 and S7 keep their Given, When and Then and are verified by the commands on their verification lines. code-reviewer reads `docs/unattended-mode.md` for whatever each Then says and the command does not check. The SOP halves of S3 and S4 are pinned by automated tests as well (T-E697-01, T-E697-02).
- No external references, no design source.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E697-01 | qa-engineer: new tests for S1, S2 and the SOP halves of S3 and S4; re-pin e423 AC3, AC4, AC7; spec-workshop cap 3432; expected-red list | none | 3 | `test/e697-spec-workshop-subagent.test.mjs`, `test/e423-spec-workshop.test.mjs`, `test/context-budget.test.mjs` |
| T-E697-02 | qa-engineer: re-pin the role and template counts and the ticket-reviewer SOP copy (E481 titles stay); delete e559 S4 and make E559 S4's verification a command | T-E697-01 | 5 | `test/e392-subagent-templates.test.mjs`, `test/subagent-templates.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e559-premise-check.test.mjs`, `docs/tickets/E559.md` |
| T-E697-03 | sr-engineer: S1, S2 — the role in `tw_switch_role`, the subagent template, `dist` | T-E697-02 | 3 plus generated `dist` | `tools/role.ts`, `tools/registry.ts`, `dist/tools/role.*`, `dist/tools/registry.*`, `templates/claude-code-agents/spec-workshop.md` |
| T-E697-04 | sr-engineer: S3, S4 (SOP halves) — the paragraphs in the two SOPs | T-E697-03 | 2 | `content/skill-spec-workshop.md`, `content/skill-ticket-reviewer.md` |
| T-E697-05 | sr-engineer: S3, S4, S5, S7, S8 — write *An agent ruling* | T-E697-04 | 1 | `docs/unattended-mode.md` |
| T-E697-06 | sr-engineer: S6 — the documents that list the roles | T-E697-05 | 5 | `CLAUDE.md`, `docs/agent-map.md`, `docs/architecture.md`, `docs/config.md`, `docs/install.md` |
