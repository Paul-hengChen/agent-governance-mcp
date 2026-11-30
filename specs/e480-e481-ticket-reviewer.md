# e480-e481-ticket-reviewer

## Problem Statement
spec-workshop writes ticket files and the human approves them, but nobody other than the author checks the tickets before approval. That is how E478 shipped with a missing test in its allowed paths and an unsourced claim in its record. Rulings Q1–Q3, Q6–Q9, Q14–Q16 and Q18–Q21 (`docs/discussions/2026-11-30-spec-workshop-ticket-review.md`) add a `ticket-reviewer` role. It has an SOP (`content/skill-ticket-reviewer.md`, opus). It is the 15th MCP prompt and a new `tw_switch_role` role, so the subagent template loads it the same way every other template loads its SOP. It also gets an opus subagent template that spec-workshop dispatches before approval. It has no `agent_id` and no transition, writes no file and never approves. Ruling Q16: model behaviour (whether the workshop really dispatches the reviewer and whether the reviewer really challenges) has no automated scenario. The first real workshop run after release is its check.

## User Stories
- As a human approving a spec-workshop's tickets, I want an independent reviewer that reads only the source, the record, the tickets and the code to challenge every ticket first, so that a missing test path or an unsourced fact is caught before a lane stops mid-wave.
- As a spec-workshop on a host with subagents, I want to dispatch the reviewer myself, and on a host without them to ask the human to start its prompt in a fresh session, so that no tickets reach approval unreviewed.
- As a human, I want each blocking challenge to close only on evidence or my ruling, with at most two rounds, so that the review neither rubber-stamps nor loops.

## Acceptance Criteria
Ticket: docs/tickets/E481.md

- **S1** — The prompt is registered.
  proof: `node --test test/e481-*.test.mjs` (the S1 test, qa-engineer names it)
- **S2** — tw_switch_role serves the reviewer SOP.
  proof: `node --test test/e481-*.test.mjs` (the S2 test)
- **S3** — The subagent template.
  proof: `node --test test/e481-*.test.mjs` (the S3 test)
- **S4** — What the reviewer reads and checks.
  proof: `node --test test/e481-*.test.mjs` (the S4 test)
- **S5** — Challenges close only on evidence.
  proof: `node --test test/e481-*.test.mjs` (the S5 test)
- **S6** — spec-workshop dispatches the reviewer before approval.
  proof: `node --test test/e481-*.test.mjs` (the S6 test)
- **S7** — Docs count and list the new prompt.
  proof: `node --test test/e481-*.test.mjs` (the S7 test), and `node scripts/test-lock.mjs -- npm test` exits 0 with the only edits to pre-existing tests being the re-pins listed under *Test pins, goldens and budget caps this cut moves*.

S2, S4, S5 and S6 are read from served text: the SOP as `tw_switch_role` returns it (`switchRole("ticket-reviewer", ws)`) and the composed `ticket-reviewer` / `spec-workshop` prompts (`buildPromptForRole(...)`). Served text names the real install root where the source says `<agc install>`, so a test comparing it with the Copy below first maps both to one stand-in (the E469 convention, as `test/e480-spec-workshop-sourcing.test.mjs` does). The S4 test also scans the whole SOP. It must contain no repository-only path (the `REPO_ONLY` patterns of `test/e423-spec-workshop.test.mjs` AC11), no bare ticket id (`/\bE\d{3}\b/`), no URL, no `Task` (the `aliasOccurrences` rule of `test/e410-task-alias-content-tail.test.mjs`) and no backtick-quoted gate code (`` /`[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+`/ ``). The S6 test runs the same scan on the four S6 sentences. The S7 test finds each doc line by its content, not its line number. The line numbers below are the base tree's, and the README role-table row moves the README template-count line from `:136` to `:137`.

**Placement contract (S6).** The four S6 sentences sit in step 5, one space apart, after `…sets \`needs device or person: yes\`.` and directly before `Each divergence between a Figma file and a prototype is a conflict.`. So they come before step 5's closing sentence, as the ticket Context requires, but not directly before it. `test/e480-spec-workshop-sourcing.test.mjs` S5 (`:155`) pins the three sentences `Each divergence …` + `sw.s5.checkers` + the closing accept-all sentence as one run with nothing between them, and that file is outside E481's allowed paths. The `## Short form` section stays byte-identical, because the same file's S3 (`:143`) asserts the whole section equal. The short form is covered by `sw.s6.dispatch`, which names it ("in the full steps and the short form alike"). The SOP keeps six numbered steps, and the accept-all sentence stays last in step 5 (`test/e445-spec-workshop-questioning.test.mjs` AC9 order: done, verification, figma, pushback, which still holds).

## Copy / Strings

Every `content/**` string is served text that ships to every adopter. It names no repository-only path, no bare ticket id, no `Task` and no backtick-quoted gate code. The checkers are named by their `<agc install>/scripts/` path.

### `content/skill-ticket-reviewer.md` (new file, full text, S4 and S5)

Source: ticket E481 S4 (bullets 1–5) and S5 (bullets 1–5); rulings Q1, Q6, Q7, Q8, Q14, Q15 and Q21 (check 5 widened). The command forms come from E480's `sw.s5.checkers` (`content/skill-spec-workshop.md` step 5). The `## Purpose` wording, the reply-shape sentence (`Each reply lists …`) and the section headings are `authored-here`: they are the minimum structure the scenario sentences need and add no behaviour beyond S4/S5.

```markdown
---
recommended_model: opus
---
# Skill: ticket-reviewer

## Purpose

Challenge the ticket files and the discussion record a spec-workshop run wrote, before the human approves them. You are the independent check on their author: you return challenges, never an approval, and the approval row stays the human's. spec-workshop dispatches you as a subagent in a clean context; on a host without subagents the human starts your prompt in a fresh session and pastes your reply back.

## What you read

Read only the source, the discussion record, the ticket files and the code; never the conversation that produced them. When started as a prompt in a session that already discussed or wrote these tickets, stop and ask the human for a fresh session.

## Checks

Ask of every ticket why it is cut this way: its split, its paths and its verifications. Then check six things:

1. Every current-state fact in the record matches its cited source; open each `file:line` and re-run each command.
2. Every ruling lands in a scenario, and every scenario traces to a source or a ruling.
3. Redo the test-impact check of the spec-workshop SOP (its step 2): for each ticket that changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and compare the result with the ticket's allowed paths.
4. Among the tickets of one wave: overlapping allowed paths and missing dependencies.
5. The ticket checker passes: `node <agc install>/scripts/check-tickets.mjs <ticket files>`; when a wave table exists, the wave-table checker passes too: `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>`, on the manifest or trial manifest the workshop ran it with.
6. No internal URL or codename.

## Blocking and closing

Only a challenge that would stop a lane mid-wave, make a lane build the wrong thing, or leave a scenario unverifiable blocks approval. Wording and format notes are advice: list them, but they block nothing and count no round.

Each blocking challenge closes, as you yourself confirm, in one of three ways:

- **fixed** — the ticket or the record was changed, and you re-check it;
- **refuted** — the workshop answers with a `file:line` or a command output, and you re-run it; an argument alone never closes a challenge;
- **ruled by the human** — the human rules on it.

A challenge to a human ruling goes to the human, never to a debate with the workshop; once the human keeps the ruling, do not raise it again without new evidence. There are at most two rounds; whatever is still open after the second goes to the human.

Each reply lists every challenge with its ticket, its evidence, `blocking` or `advice`, and its state (`open`, `fixed`, `refuted` or `ruled by the human`). Reply `close` only when no blocking challenge is open.

## Governance state

**Write no file, and never call `tw_update_state`, `tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task` or `tw_sync`**; `tw_get_state` and `tw_detect_drift` are allowed for reading. Never approve: the approval row is written by the workshop only after the human approves.
```

The file ends with one newline after the last line. The block above is the file byte for byte (no surrounding blank line).

### `content/skill-spec-workshop.md` step 5 (S6)

Four sentences, inserted in this order with one space between each, after `sw.s6.anchor` and before `sw.s6.next`. No line is added or removed, and every other byte of the SOP stays the same.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sw.s6.anchor | ``Verification is one of: automated test, command, device-or-person; a ticket with any device-or-person scenario sets `needs device or person: yes`.`` | current base text, step 5 (kept; the S6 sentences follow it) |
| sw.s6.dispatch | ``Before asking for approval, in the full steps and the short form alike (there on the drafted ticket, before its one confirmation), dispatch the `ticket-reviewer` subagent once the checkers named below pass; on a host without subagents, ask the human to start the `ticket-reviewer` prompt in a fresh session and paste its result back.`` | ticket E481 S6 (bullets 1–2); rulings Q1, Q2, Q3, Q8 |
| sw.s6.findings | ``Fix a factual error it finds yourself and tell the human; a challenge to a ruling becomes the next question batch, never a defence.`` | ticket E481 S6 (bullet 3); rulings Q6, Q14 |
| sw.s6.close | ``Ask for approval only after it replies `close`, or after its second round with everything left ruled by the human.`` | ticket E481 S6 (bullet 4); ruling Q14 |
| sw.s6.record | ``Before the approval row, write one record line with the review's date, mode, number of challenges and how each was closed.`` | ticket E481 S6 (bullet 5); ruling Q8 |
| sw.s6.next | ``Each divergence between a Figma file and a prototype is a conflict.`` | current base text, step 5 (kept; directly after `sw.s6.record`, and still directly followed by `sw.s5.checkers` and the closing accept-all sentence) |

### `templates/claude-code-agents/ticket-reviewer.md` (new file, S3)

Source: ticket E481 S3; ruling Q2 (opus), Q9 (`tw_switch_role`). The shape mirrors `templates/claude-code-agents/code-reviewer.md` line for line. The description is `authored-here`.

```markdown
---
name: ticket-reviewer
model: opus
description: Independent ticket reviewer — challenges spec-workshop's ticket files and discussion record before the human approves; never approves, writes no file.
---

CRITICAL: End every reply with `— @ticket-reviewer (<the model tier you were actually invoked with>)` per Constitution §1 (watermark).

This subagent runs the agc ticket-reviewer SOP under a pinned model tier. On invocation, call `tw_get_state` then `tw_switch_role("ticket-reviewer")` and follow the returned SOP exclusively.
```

The file has 9 lines and one trailing newline.

### Code strings (S1, S2)

| string id | exact text (quote verbatim) | source |
|---|---|---|
| tr.prompt.description | ``Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.`` | authored-here — follows the conductor and spec-workshop description shape (role, what it does, what it never writes) |
| tr.registry.entry | `{ name: "ticket-reviewer", description: <tr.prompt.description>, arguments: [PROMPT_WORKSPACE_ARG], skillFile: "skill-ticket-reviewer.md" }`, appended as the last `PROMPT_REGISTRY` entry after `conductor` (`tools/registry.ts:1216`) | ticket E481 S1, Context |
| tr.enum | `"ticket-reviewer"` appended after `"coordinator"` in both the zod `SwitchRoleArgs.role` enum (`tools/registry.ts:586`) and the `tw_switch_role` JSON Schema enum (`tools/registry.ts:1056`) | ticket E481 S2, Context; ruling Q9 |
| tr.role.map | `"ticket-reviewer": "skill-ticket-reviewer.md",` after the `"coordinator"` entry of `ROLE_SKILL_MAP` (`tools/role.ts:46`), preceded by the comment line `// Ticket reviewer: loadable here for its subagent template; not a chain role (no agent_id, no transition).` | ticket E481 S2; the comment must not contain `spec-workshop` or `integrator` (`test/e423-spec-workshop.test.mjs` AC3, `test/e178a-integrator-role.test.mjs` AC4) |
| tr.prompt.ts | `prompts/ticket-reviewer.ts`: header comment `// Coded by @sr-engineer` / `// MCP Prompt: ticket-reviewer role. Also loaded through tw_switch_role for its` / `// subagent template; not an agent_id role.`, then `export function buildTicketReviewerPrompt(workspacePath: string): PromptResult` returning `buildPromptForRole("skill-ticket-reviewer.md", <tr.prompt.description>, workspacePath)`, the same shape as `prompts/conductor.ts` | ticket E481 allowed paths; precedent `prompts/conductor.ts` |

No change to `tools/transitions.ts`, the `next_role` enum or the `dispatch_pins` keys: the role is not an `agent_id` role (ticket Context).

### Doc edits (S7)

Counts are written as fixed numbers (ruling Q18). Line numbers are the base tree's. `CLAUDE.md` keeps 250 lines and no line moves, because every edit replaces text within its own line. `AGENTS.md` is untouched.

| file:line | before (exact) | after (exact) | source |
|---|---|---|---|
| `CLAUDE.md:7` | `into a workspace by invoking one of the 14 registered role prompts (`teamwork`,` | `into a workspace by invoking one of the 15 registered role prompts (`teamwork`,` | S7; Q18 |
| `CLAUDE.md:10` | ``…`release-engineer`, `integrator`, `spec-workshop`, `conductor`) or, if you opt in, the SessionStart hook.`` | ``…`release-engineer`, `integrator`, `spec-workshop`, `conductor`, `ticket-reviewer`) or, if you opt in, the SessionStart hook.`` | S7 (prompt list) |
| `CLAUDE.md:33` | `   Fourteen prompts are registered. …` | `   Fifteen prompts are registered. …` (rest of line unchanged) | S7; Q18 |
| `CLAUDE.md:38` | `…in the routing chain; the other twelve` | `…in the routing chain; the other thirteen` | S7 (the per-role list grows by one) |
| `CLAUDE.md:41` | ``   `integrator`, `spec-workshop`, `conductor`) use matching `content/skill-<role>.md` file names`` | ``   `integrator`, `spec-workshop`, `conductor`, `ticket-reviewer`) use matching `content/skill-<role>.md` file names`` | S7 (prompt list) |
| `CLAUDE.md:42` | ``   (`integrator`, `spec-workshop` and `conductor` are prompt-only — not `tw_switch_role` / `agent_id` roles).`` | ``   (`integrator`, `spec-workshop` and `conductor` are prompt-only — not `tw_switch_role` / `agent_id` roles). `ticket-reviewer` is loaded through `tw_switch_role` but is not an `agent_id` role.`` | Q19: a separate sentence; `ticket-reviewer` is not added to the prompt-only sentence |
| `CLAUDE.md:121` | `prompts/conductor.ts      conductor role (prompt id "conductor", prompt only — not a tw_switch_role / agent_id role)` | `prompts/{conductor,ticket-reviewer}.ts  conductor role (prompt only — not a tw_switch_role / agent_id role) and ticket-reviewer role (also loaded by tw_switch_role; not an agent_id role)` | S7 (Layout names the new prompt file); `:120`, the `prompts/{pm,` row, stays byte-identical (`test/e443b-served-text.test.mjs` A2-25 pins it) |
| `CLAUDE.md:132` | `templates/claude-code-agents/ 12 model-pinned Claude Code subagent templates` | `templates/claude-code-agents/ 13 model-pinned Claude Code subagent templates` | S7; Q18 |
| `README.md:93` | `…for the fourteen single-file roles…` | `…for the fifteen single-file roles…` (rest of line unchanged) | S7; Q18 |
| `README.md:104` (insert after) | — | `\| ticket-reviewer  \| high   \| \`opus\`            \| Challenges spec-workshop's tickets before approval; never approves.  \|` (same 120-column width as its neighbours) | S7 (README's role list); Q17 record names this table |
| `README.md:136` (`:137` after the insert) | `# or a local clone, copy the 12 templates into your Claude Code agents dir:` | `# or a local clone, copy the 13 templates into your Claude Code agents dir:` | S7; Q20 |
| `CONTRIBUTING.md:85` | `   code-reviewer,qa-engineer,doc-writer,release-engineer}.ts` | `   code-reviewer,qa-engineer,doc-writer,release-engineer,integrator,spec-workshop,conductor,ticket-reviewer}.ts` (one line, so no later line moves) | S7 (CONTRIBUTING's prompt-file list) |
| `CONTRIBUTING.md:92` | `  skill-*.md              #   per-role SOPs (11 single-file roles)` | `  skill-*.md              #   per-role SOPs (15 single-file roles)` | S7; Q18 |
| `CONTRIBUTING.md:97` | `  claude-code-agents/     #   12 model-pinned Claude Code subagent templates` | `  claude-code-agents/     #   13 model-pinned Claude Code subagent templates` | S7; Q18 |
| `CONTRIBUTING.md:138` | `… then applies text-transform passes for size. 13 prompts registered.` | `… then applies text-transform passes for size. 15 prompts registered.` | S7; Q18 |
| `docs/architecture.md:18` | `│  14 registered prompts (tools/registry.ts):                │` | `│  15 registered prompts (tools/registry.ts):                │` | S7 |
| `docs/architecture.md:22` | `│    and conductor                                           │` | `│    conductor and ticket-reviewer                           │` (box width kept; `:21` unchanged) | S7 (prompt list) |
| `docs/architecture.md:232` | `12 templates ship pre-pinned (v3.20.0+). After install:` | `13 templates ship pre-pinned (v3.20.0+). After install:` | S7; Q20 |
| `docs/install.md:349` | ``All 14 registered prompts (`tools/registry.ts` → `PROMPT_REGISTRY`):`` | ``All 15 registered prompts (`tools/registry.ts` → `PROMPT_REGISTRY`):`` | S7 |
| `docs/install.md:364` (insert after) | — | ``- `/mcp__agent-governance-mcp__ticket-reviewer` — challenges spec-workshop's tickets before approval, in a fresh session (also a subagent template; never approves)`` | S7 (prompt list) |

`CLAUDE.md:130` (`content/skill-*.md        the other 13 role SOPs, one file per role`) stays as it is. With `skill-ticket-reviewer.md` added, the skill files other than `skill-coordinator-lite.md` and `skill-conductor.md` (each on its own row) number 13, so the line becomes accurate and is still pinned by `test/e178a-integrator-role.test.mjs` AC5.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Model behaviour: whether the workshop really dispatches the reviewer and whether the reviewer really challenges (ruling Q16). The first real workshop run after release is its check.
- Making `ticket-reviewer` an `agent_id` role or adding a transition, a `next_role` value or a `dispatch_pins` key.
- Any change to `## Short form` of the spec-workshop SOP (byte-identical; S6 coverage is stated in step 5, see the placement contract), and any change to `scripts/check-tickets.mjs`, `scripts/fanout.mjs` or the ticket format.
- `AGENTS.md`, `.antigravityrules`, `index.ts` (its stale header comment count) and every other stale count outside the S7 lines.
- A context-budget cap for the new SOP: the ticket asks for none.
- The integrator's Stage 1 test-impact table (E482, the next ticket of this lane, a separate cut).
- Release bookkeeping (version bump, CHANGELOG, backlog done-mark): integrator / release-engineer after PASS.

## Dependencies / Prerequisites
- Base: lane HEAD `a8b5c3ac` (E480 PASS on this branch). The spec-workshop SOP, the context-budget cap `1946`, the e428 `BASE[SW_FILE].sha` `918c33cb…` and e462 `FROZEN_SW_SOP` are E480's values.
- No `design/e480-e481-ticket-reviewer.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: every reference is in-repo (the discussion record, rulings, the fan-out manifest, ticket files): no URL, no Figma, no tracker link. `external_refs` omitted (zero hits).
- Question Batch: zero clarifications. The rulings, the ticket Context and the existing E480 test fix every choice, including the S6 placement and the short-form coverage.
- Fan-out manifest `specs/fanout-e480.md` is on the lane branch. `node scripts/fanout.mjs check --cut specs/fanout-e480.md e480 specs/e480-e481-ticket-reviewer.md` is run on this spec (exit code in the PM reply).

### Test pins, goldens and budget caps this cut moves
All 11 are manifest-listed readers (fan-out manifest *讀者測試* row E481). Re-pins belong to qa-engineer, and each leaves one history comment line (E445 / E428 precedent). Compose goldens: none contains either SOP, so nothing is regenerated.
- **`test/context-budget.test.mjs`** AC21 (`:505`): cap `1946` → `2122` ~tok (+176, measured by the probe). Comment: `// E481 re-baseline: ticket-reviewer dispatch, findings, close rule and review record line (step 5), +176 ~tok (measured 2122); was 1946, zero headroom.`; the assertion message names `E481 re-baseline`.
- **`test/e428-tracker-mirror.test.mjs`** AC1 (`:254`), AC12 (`:558`), both through `baseOf(SW_FILE)`: `BASE[SW_FILE].sha` `918c33cb3d72ae3f6823b357c7678fa9714dcb5ec8995f95b04166296282f600` → `c56929550497864bd43d2ba789585e0307dab06405a29bce4ec0b19d2114d2d8` (measured by the probe with this Copy applied). Comment: `// Re-pinned by E481 (specs/e480-e481-ticket-reviewer.md): the base now includes that ticket's four step 5 sentences; was 918c33cb3d72ae3f6823b357c7678fa9714dcb5ec8995f95b04166296282f600.` The new `test/e481-*` test scans the S6 sentences instead of AC12.
- **`test/e462-stale-comments-wording.test.mjs`** AC6 (`:701`): the `FROZEN_SW_SOP` step 5 line takes the four S6 sentences (with an `// E481 re-pin` comment).
- **`test/e178a-integrator-role.test.mjs`** AC3 (`:163`): 15 entries; `[12]` spec-workshop, `[13]` conductor, `.at(-1)` ticket-reviewer. AC5 (`:210`): `15 registered role prompts` / `Fifteen prompts are registered` (count 2), `the other thirteen`, ``CLAUDE_MD.includes("`ticket-reviewer`")``, and the stale-count regex adds 14 / Fourteen. `the other 13 role SOPs` stays.
- **`test/e423-spec-workshop.test.mjs`** AC1 (`:55`): 15 entries, `[13]` conductor, `[14]` ticket-reviewer. AC3 stays unedited and green (`tools/role.ts` must not contain `spec-workshop`).
- **`test/e466-prompt.test.mjs`** S1 (`:107`): fifteen prompts (registry and `prompts/list`); conductor at `[13]`, no longer last; the test still asserts that `tw_switch_role` rejects `conductor`.
- **`test/e392-subagent-templates.test.mjs`** AC4 (`:113`): the enum is an 11-value set (10 existing + `ticket-reviewer`).
- **`test/e453-served-text-v5.test.mjs`** AC27 (`:514`): the `BASE_TOOL_SHAPE` `tw_switch_role` role enum (`:186`) adds `"ticket-reviewer"` last.
- **`test/skill-frontmatter.test.mjs`** (`:97`): 15 skill files (history comment adds `skill-ticket-reviewer.md`).
- **`test/subagent-templates.test.mjs`** AC1 (`:89`): `EXPECTED_ROLES` adds `ticket-reviewer`; `ROLE_TO_SKILL` adds `"ticket-reviewer": "skill-ticket-reviewer.md"` (so the tier-mirror test covers it).
- **`test/e434-reviewer-visual.test.mjs`** AC1 (`:389`): 13 templates.
- **Optional, qa-engineer's call**: `test/e478-switch-role-install.test.mjs` `ROLES` may add `"ticket-reviewer": "skill-ticket-reviewer.md"`. This makes S1 there also cover the new SOP's `<agc install>` sites, which helps S2's "every role it accepted before is still accepted". The file stays green unedited.
- **Checked, stays green unedited** (probe): `test/e445-spec-workshop-questioning.test.mjs` (AC9 order holds; the short form is unchanged), `test/e443b-served-text.test.mjs` (250 lines; the `prompts/{pm,` row is unchanged), `test/e436-stale-handoff-paths.test.mjs` (CLAUDE.md lines 13/44/64/195/220/221 unmoved), `test/e480-spec-workshop-sourcing.test.mjs` (S3 short form, S5 run), and every content-wide scan (`e410`, `e437`, `e438`, `e440`, `e43`, `e435`).
- **New**: `test/e481-*.test.mjs` (qa-engineer names it): S1–S7 as above, plus the served-text scan of the new SOP and the S6 sentences.

### PM probe
Lane HEAD `a8b5c3ac`. This Copy was applied temporarily (three new files, eight edited files), then `node scripts/test-lock.mjs -- npm test` (its `pretest` builds `dist/`) → exit 1; `# tests 5086`, `# pass 5070`, `# fail 13`, `# skipped 3`. Restoring afterwards: edited files copied back from pre-probe copies, the three new source files deleted, `npm run build`, and the four generated `dist/prompts/ticket-reviewer.*` files deleted. `git status` then showed only `.current/e480/**`, and the spec-workshop SOP sha256 was `20a5c10c…8a33`, identical to HEAD. Failures, file by file:

| file | failing test (line) | cause | reader |
|---|---|---|---|
| `test/context-budget.test.mjs` | AC21 (`:505`) | 2122 ~tok > cap 1946 | manifest-listed |
| `test/e178a-integrator-role.test.mjs` | AC3 (`:163`), AC5 (`:210`) | 15 prompts, tail ticket-reviewer; CLAUDE.md 15 / Fifteen / thirteen | manifest-listed |
| `test/e392-subagent-templates.test.mjs` | AC4 (`:113`) | enum has 11 values | manifest-listed |
| `test/e423-spec-workshop.test.mjs` | AC1 (`:55`) | 15 prompts | manifest-listed |
| `test/e428-tracker-mirror.test.mjs` | AC1 (`:254`), AC12 (`:558`) | `baseOf(SW_FILE)` sha mismatch | manifest-listed |
| `test/e434-reviewer-visual.test.mjs` | AC1 (`:389`) | 13 templates | manifest-listed |
| `test/e453-served-text-v5.test.mjs` | AC27 (`:514`) | `tw_switch_role` enum shape | manifest-listed |
| `test/e462-stale-comments-wording.test.mjs` | AC6 (`:701`) | `deepEqual` vs `FROZEN_SW_SOP` step 5 | manifest-listed |
| `test/e466-prompt.test.mjs` | S1 (`:107`) | 15 prompts, conductor not last | manifest-listed |
| `test/skill-frontmatter.test.mjs` | (`:97`) | 15 skill files | manifest-listed |
| `test/subagent-templates.test.mjs` | AC1 (`:89`) | 13 templates vs `EXPECTED_ROLES` | manifest-listed |

New findings: none. No test outside E481's allowed paths went red, and no file in the manifest's 禁止 column did. Two manifest-listed readers stay green, `test/e443b-served-text.test.mjs` (`CLAUDE.md:120` is not edited) and `test/e445-spec-workshop-questioning.test.mjs` (S6 placed before the Figma sentence and the short form unchanged), so they need no re-pin. Compared with *Q17 重跑* (16 failures, made on the pre-E480 tree), the difference is that E480's own e445 failures were already re-pinned by E480.

## Allowed files
`content/skill-ticket-reviewer.md` (new), `content/skill-spec-workshop.md` (step 5 only), `prompts/ticket-reviewer.ts` (new), `tools/registry.ts`, `tools/role.ts`, `dist/prompts/ticket-reviewer.*`, `dist/tools/registry.*`, `dist/tools/role.*` (build output), `templates/claude-code-agents/ticket-reviewer.md` (new), `CLAUDE.md`, `README.md`, `docs/architecture.md`, `docs/install.md`, `CONTRIBUTING.md`, the 11 reader tests above (re-pin + history comment only), `test/e478-*.test.mjs` (optional `ROLES` entry only), `test/e481-*.test.mjs` (new). Bookkeeping: `specs/e480-*.md`, `.current/e480/**`, `qa_reports/`, `review_reports/`, and `docs/tickets/E481.md` (implicit lane bookkeeping: `status:`, `## Added during build`).

## Gate Summary

Visual State-Count Split and Geometric-Density Split: not triggered (no design). Parallel-Lane Cut: not applicable (one ticket of a serial batch lane; E482 follows). Scope Decision: single-feature. Resource Audit: zero external refs. Question Batch: zero questions. Ambiguity: none. The S6 placement and short-form coverage follow from the ticket Context and the E480 test pins, not from an option. Cut-Approval: no option choice and no needs-human-ruling item; approval by the Constitution §3.1 manifest tier after the integrator's pre-review.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E481 | ticket-reviewer role: new opus SOP (reads only source, record, tickets, code; six checks; blocking vs advice; closes on fix, re-run evidence or human ruling; two rounds; `close`; writes nothing, never approves) (S4, S5); 15th prompt appended after conductor (S1); `tw_switch_role` enum + `ROLE_SKILL_MAP` (S2); opus subagent template (S3); spec-workshop step 5 dispatches it before approval, full and short form, with the no-subagent fallback, fix/batch handling, close rule and record line (S6); doc counts 15 / 13 / 15 and prompt lists (S7); re-pin the 11 reader tests | E480 | 27 | `content/skill-ticket-reviewer.md`, `content/skill-spec-workshop.md`, `prompts/ticket-reviewer.ts`, `tools/registry.ts`, `tools/role.ts`, `dist/prompts/ticket-reviewer.*`, `dist/tools/registry.*`, `dist/tools/role.*`, `templates/claude-code-agents/ticket-reviewer.md`, `CLAUDE.md`, `README.md`, `docs/architecture.md`, `docs/install.md`, `CONTRIBUTING.md`, `test/context-budget.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e392-subagent-templates.test.mjs`, `test/e423-spec-workshop.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/e466-*.test.mjs`, `test/skill-frontmatter.test.mjs`, `test/subagent-templates.test.mjs`, `test/e478-*.test.mjs`, `test/e481-*.test.mjs` | — |

## Tasks

- `T-E481-01` qa-engineer: S1–S7 tests in `test/e481-*.test.mjs` (served SOP via `switchRole` and composed prompts, the S6 placement contract, the served-text scan, S7 docs by content) + `qa_reports/expected-red_e480-e481-ticket-reviewer.txt`.
- `T-E481-02` qa-engineer: re-pins (prompt count and enum): `test/e178a-integrator-role.test.mjs`, `test/e423-spec-workshop.test.mjs`, `test/e466-prompt.test.mjs`, `test/e392-subagent-templates.test.mjs`, `test/e453-served-text-v5.test.mjs`.
- `T-E481-03` qa-engineer: re-pins (templates and skill files): `test/e434-reviewer-visual.test.mjs`, `test/skill-frontmatter.test.mjs`, `test/subagent-templates.test.mjs` (+ optional `test/e478-*` `ROLES`).
- `T-E481-04` qa-engineer: re-pins (spec-workshop SOP bytes): `test/context-budget.test.mjs` AC21 cap 2122, `test/e428-tracker-mirror.test.mjs` sha `c5692955…`, `test/e462-stale-comments-wording.test.mjs` `FROZEN_SW_SOP` step 5.
- `T-E481-05` sr-engineer: S4 + S5: write `content/skill-ticket-reviewer.md` byte for byte from the Copy.
- `T-E481-06` sr-engineer: S1 + S2: `prompts/ticket-reviewer.ts`, `PROMPT_REGISTRY` append, both `tw_switch_role` enums, `ROLE_SKILL_MAP` entry + comment; `npm run build` (dist outputs).
- `T-E481-07` sr-engineer: S3: `templates/claude-code-agents/ticket-reviewer.md` byte for byte from the Copy.
- `T-E481-08` sr-engineer: S6: insert the four S6 sentences into spec-workshop step 5 per the placement contract.
- `T-E481-09` sr-engineer: S7: the doc edits table (`CLAUDE.md`, `README.md`, `CONTRIBUTING.md`, `docs/architecture.md`, `docs/install.md`).
- `T-E481-10` sr-engineer: S7 last bullet + whole-cut check: `node scripts/test-lock.mjs -- npm test` green; `CLAUDE.md` 250 lines; no file outside Allowed files changed; a red test outside the 11 readers means change the wording, not the test.
