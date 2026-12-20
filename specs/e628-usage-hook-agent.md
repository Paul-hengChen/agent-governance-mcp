# e628-usage-hook-agent

## Problem Statement

The opt-in `PostToolUse` usage hook (`bin/agent-governance-usage-hook.mjs`) returns at once unless the hook input's
`tool_name` is exactly `"Task"` (line 109), and the guides register it with matcher `Task`. Claude Code's hooks
documentation names the subagent tool `Agent`, so on a current Claude Code the hook most likely never records a
dispatch and `.current/<lane>/usage.jsonl` stays empty. The human ruled (discussion
`docs/discussions/2026-12-20-doc-staleness-sweep.md`, R9, R13) to accept both names in the hook and to register it
with matcher `Agent|Task`, in wave 2 after E624.

## User Stories

- As a Claude Code user who opted into the token budget brake, I want the usage hook to record dispatches made
  through the `Agent` tool, so that the coordinator's budget sum reflects real subagent usage.
- As a user on an older Claude Code that still reports `Task`, I want the hook to keep recording, so that the fix
  does not break my setup.

## Acceptance Criteria

Ticket: docs/tickets/E628.md

Scenarios: S1, S2, S3, S4, S5 (the ticket file is the contract; each carries its own verification line). S5 is
`device-or-person`: after code-reviewer PASS the ticket goes to `stopped — awaiting manual verification`
(lane protocol §3 *批次 lane*, *待人工驗收*).

## Copy / Strings

| string id | exact text (quote verbatim) | source |
|---|---|---|
| install.matcher | `"matcher": "Agent\|Task",` | `docs/tickets/E628.md` S4 |
| arming.tool-name | names the `Agent` tool, with `Task` as the older name (exact wording is sr-engineer's, inside the arming sentences listed in Edit scope 2) | `docs/tickets/E628.md` S4 |
| config.hook-desc | the `The usage hook (Claude Code only)` bullet names the `Agent` tool (exact wording is sr-engineer's) | `docs/tickets/E628.md` S4 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Edit scope

1. **Hook** — `bin/agent-governance-usage-hook.mjs:109`: return unless `tool_name` is `"Agent"` or `"Task"`. The
   header comments that name `Task` as the only tool (`:2`, `:5`, `:7`) are updated in place. The file's line count
   does not change: `docs/agent-map.md:137` cites `bin/agent-governance-usage-hook.mjs:166`
   (`mod.appendUsageRecord`), and that citation is E629's, so line 166 must stay that call.
2. **Guides** — every sentence that describes the hook and names `Task` as its tool. Wording: `Agent` first,
   `Task` as the older name, except the two "result" sentences, which become tool-neutral ("the dispatch's
   result", no tool name; integrator pre-review, mailbox to-lane#2). The lines are located by their text, not by line number: the ticket's line numbers
   (`docs/config.md:135`) drifted after E624 merged (that bullet is now `:137`), and they may drift again. The
   numbers below are a snapshot of this branch's base, for orientation only.
   - `docs/install.md`, section `## PostToolUse usage hook (Claude Code only, opt-in)`:
     - the opening sentence `` … Token Budget Brake: after each `Task` subagent dispatch, … `` (wraps across
       ~`:498`–`:499`);
     - the JSON block's `"matcher": "Task",` (~`:514`) becomes `"matcher": "Agent|Task",`;
     - `` Best-effort by contract: … never blocks or alters the `Task` result. `` (~`:525`) becomes tool-neutral: `` … never blocks or alters the dispatch's result. ``
   - `docs/arming.md`, section `## 1. Token-usage sidecar …`:
     - step 1 `` … `PostToolUse` hook with matcher `Task` in … `` (~`:18`);
     - `` **Effect**: after each `Task` subagent dispatch, … `` (~`:25`);
     - `` … hook always exits 0 and never changes the `Task` result. `` (~`:31`) becomes tool-neutral: `` … never changes the dispatch's result. ``;
     - `` **Verify it's live**: dispatch any subagent via `Task`, … `` (~`:33`).
     After the edit the S4 grep pattern (``matcher `Task`|after each `Task` subagent dispatch|via `Task` ``)
     counts 0.
   - `docs/config.md`: the bullet that begins `- **The usage hook (Claude Code only).**` (~`:137`) names the
     `Agent` tool.
   A line that wraps when edited may push its tail onto the next line of the same paragraph; no other sentence of
   the three guides changes. These sentences were E624's in wave 1 (manifest: E624 kept only the matcher lines
   out); E624 is merged, so this lane, which owns the three files, now owns them (integrator pre-review,
   mailbox to-lane#1, to-lane#2).
3. **`dist/`** — not affected. The hook lives under `bin/` and is not compiled; `git ls-files dist` has no copy of
   it. The hook imports `dist/tools/usage-accounting.js`, whose source (`tools/usage-accounting.ts`) does not name
   the tool and is not changed. `npm run build` after the change yields no `dist/` diff.

## Out of Scope

- Every sentence of `docs/install.md`, `docs/arming.md`, `docs/config.md` that does not describe the usage hook
  (E624, merged).
- `docs/agent-map.md` and its `:166` citation (E629, wave 3).
- `content/**`, `CHANGELOG.md`, `docs/backlog.md`, `specs/fanout-*.md`, every `test/**` file but
  `test/usage-accounting.test.mjs`.
- Changing what the hook records or where `tool_response.usage` is read; S5 checks on a real dispatch whether the
  `Agent` tool's response carries the four fields, and the ticket stops with that finding if not.

## Dependencies / Prerequisites

- E624 merged into `main` (wave 1, PR #436); this lane starts from that `main`.
- No question batch: no external reference beyond the ticket's own description of the hooks documentation by
  class (read 2026-12-20 at ticket cut), and the discussion record in this repo. No design file (`design:` empty),
  so Visual Structural Assertions are omitted.
- S5 needs a person on a real Claude Code with the hook registered per the updated install guide and
  `tokenBudgetPerFeature` set; the integrator records the acceptance as a `人類` Decisions row.

Scenario coverage: S1 → T-E628-01, T-E628-02; S2 → T-E628-01, T-E628-02; S3 → T-E628-01, T-E628-02;
S4 → T-E628-03; S5 → T-E628-03 (the registration a person follows) plus the person's check.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E628-01 | qa-engineer: S1 (`Agent` appends one line), S2 (`Task` still appends), S3 (`Read` writes nothing, exit 0) as tests; record the expected-red set (S1 test, S4 command) in `qa_reports/expected-red_e628-usage-hook-agent.txt` | none | 1 | `test/usage-accounting.test.mjs` |
| T-E628-02 | sr-engineer: the hook accepts `tool_name` `Agent` and `Task`; header comments updated in place, line count unchanged (line 166 stays `appendUsageRecord`); no `dist/` diff (S1–S3) | T-E628-01 | 1 | `bin/agent-governance-usage-hook.mjs` |
| T-E628-03 | sr-engineer: every guide sentence that describes the hook names `Agent` first, `Task` as the older name (matcher `Agent\|Task`); the two "result" sentences become tool-neutral ("the dispatch's result"); lines located by text per Edit scope 2, not line number; S4 command exits 0 (S4, S5 registration) | T-E628-01 | 3 | `docs/install.md`, `docs/arming.md`, `docs/config.md` |
