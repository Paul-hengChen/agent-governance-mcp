# e512-config-key-cleanup

## Problem Statement
This repo's `.current/.config.json` lists 950 ids under `driftBaselineIds`. Only 159 of them match a task row id in `.current/_primary/tasks.md` (re-counted at this lane's base: 950 listed, 159 matching, the config and ledger unchanged since `789c2d8f`). The other 791 name rows that were compacted away and change no drift result. Separately, the `host` key that `agc init` writes has no section in `docs/config.md`, although every role prompt and `tw_switch_role` read it. This ticket drops the 791 unmatched ids once (rulings R1–R3) and documents `host` after the Conductor section (rulings R5, R6).

## User Stories
- As a maintainer, I want `driftBaselineIds` to list only ids that still name a task row, so that the key shows which rows it actually affects.
- As an adopter, I want `docs/config.md` to explain the `host` key, so that I know what `agc init` wrote and what changes when the value changes.

## Acceptance Criteria
Ticket: docs/tickets/E512.md

Scenarios: S1, S2, S3, S4, S5.

Test placement: one new test file, `test/e512-config-key-cleanup.test.mjs`, covers S4 (its verification line is "automated test"). S1, S2 and S3 are verified by the commands on their verification lines, and S5 by `npm test`. None of them gets a test file.

### Facts in S4, checked against the code at the lane base
- **`agc init` writes `claude-code` whatever adapter is chosen.** A new config file is written from `configTemplate`, which always carries `"host": "claude-code"` (`bin/agc-init.mjs:654-663`). The template has no adapter branch: `adapter` is used only for the CLAUDE.md block placement (`bin/agc-init.mjs:609-651`, `:837-897`). An existing file goes through `upsertHostKey` (`bin/agc-init.mjs:701`).
- **`agc init` never overwrites a non-empty string.** `upsertHostKey` returns `"has-host"` without a write when `host` is a non-empty string (`bin/agc-init.mjs:247-252`). Otherwise it splices in `"claude-code"`, replacing an empty or non-string value (`bin/agc-init.mjs:254`).
- **Only `claude-code` loads the Claude-Code-marked segments.** `hostCapabilitiesFor` returns `{ taskTool: host === "claude-code" }` (`prompts/skill-manifest.ts:46-48`). `includeSkillSegment` keeps `host:claude-code` segments only when `taskTool` is true (`prompts/skill-manifest.ts:51-61`). Today the marked segments are the coordinator fragments `coord-02-host-dispatch.md`, `coord-04-host-watermark.md` and `coord-06-host-token.md` (`prompts/skill-manifest.ts:26-33`).
- **An absent key or any other value leaves them out.** Same exact-equality check. `loadConfig` surfaces `host` only when it is a non-empty string (`tools/config.ts:401-403`).
- **Who reads it.** Every role prompt, at `prompts/build.ts:478`, and `tw_switch_role`, at `tools/role.ts:95`. Both call `hostCapabilitiesFor(loadConfig(workspacePath).host)`.
- **A whole-file override is served unfiltered.** `composeSkill` returns `load(skillFile)` first when `hasOverride` is true (`prompts/skill-manifest.ts:68-80`, "precedence 1"). Both call sites pass the `.current/` existence probe (`prompts/build.ts:479-484`, `tools/role.ts:93-98`, whose comment at `:91-92` says the same).

## Copy / Strings
The `host` section of `docs/config.md`. sr-engineer writes it exactly as below. The test from T-E512-01 asserts the heading prefix, the placement and the S4 facts, and leaves the prose around them free.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| docs.host-heading | ``### `host` — the agent host role guides are composed for (optional)`` | authored-here — S4 fixes only the prefix ``### `host` ``; the rest follows the `### \`<key>\` — <what> (optional)` pattern of the neighbouring sections |
| docs.host-section | see the block below | authored-here — S4 lists the facts; the wording is written here |

~~~markdown
### `host` — the agent host role guides are composed for (optional)

Names the agent host the workspace runs under, so the server knows which role-guide segments to serve. `agc init` writes it.

```json
{
  "host": "claude-code"
}
```

| Value | The served role guides |
|---|---|
| `"claude-code"` | include the segments marked for Claude Code (subagent dispatch, subagent reply watermark checks, subagent token observability) |
| absent, or any other value | leave those segments out |

Semantics:

- **Written by `agc init`.** A new `.current/.config.json` is created with `"host": "claude-code"`, whatever `--adapter` is chosen. On an existing file, `agc init` adds the key when it is absent or does not hold a non-empty string, and never overwrites a key that already holds a non-empty string.
- **Only `claude-code` is recognised.** Only the exact value `claude-code` loads the role-guide segments marked for Claude Code. An absent key, an empty string or any other value leaves them out; it is never an error.
- **Who reads it.** Every role prompt, where it is composed, and `tw_switch_role`, both through `loadConfig`.
- **Whole-file overrides are not filtered.** A whole-file `.current/skill-<role>.md` override (see that section below) is served as written, without this filtering.
- **No schema version change.** Config `schema_version` stays 2.

---
~~~

Placement: this block goes on the blank line after the Conductor section's closing `---` (`docs/config.md:357`). It is followed by one blank line and then `## \`.current/const-*.md\` — constitution override`. The block brings its own closing `---`, so the sequence around it stays `---`, blank line, heading.

Wording limits for this block and for all of `docs/config.md`, from the manifest boundary note (`specs/fanout-merged-waves.md:17`):
- No line may start with "The conductor (the `conductor` MCP prompt" (`test/e490-wave-done-host.test.mjs:549-551` requires exactly one such line, the existing one).
- No match for `/tracker|write-?back/i` (`test/e428-tracker-mirror.test.mjs:502-503`).
- The Conductor section must still come right after the `prAutoMerge` section (`test/e498-pr-auto-merge.test.mjs:258-261`). The new block goes after the Conductor section, so it does not affect this.
- No absolute paths and no full host URLs (`test/e234-hygiene-scan.test.mjs`).

The block above meets all four.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any change to `scripts/release.mjs` (step 7b still only appends) or to the release-engineer SOP (R2, R3).
- A `driftBaselineIds` section in `docs/config.md`. `docs/arming.md` already documents the key (R5).
- Any change to the config loader or other server code (`tools/config.ts`, `prompts/**`, `bin/**`).
- Adding ids to `driftBaselineIds`, reordering kept ids, or changing any other config key.

## Dependencies / Prerequisites
- Rulings R1–R3, R5, R6 in `docs/discussions/2026-12-05-config-key-cleanup.md` are final and are not reopened.
- Cleanup rule (R1 and the ticket's builder notes): the new `driftBaselineIds` is the old list filtered to the ids that match a task row id in `.current/_primary/tasks.md`. Match the row id exactly with `/^- \[[ x-]\] (\S+)/gm`, not with a substring search. Keep the old order and add no ids. Leave every other key and its order as it is. Write the file as `JSON.stringify(obj, null, 2) + "\n"` (the release step 7b format), so the expected result is 159 ids.
- Merge-conflict recovery (ticket note): if a release lands on main before this merges, take main's `.current/.config.json`, run the filter again, then run S1–S3 again.
- `.current/_primary/tasks.md` is read only. This lane does not write it.
- Other readers of `docs/config.md` (`test/e289-*`, `e292-*`, `e342-*`, `e422-*`, `e443b-*`, `e457-*`, `e465-*`, `e489-*`, `e498-*` and others) assert on other sections. The manifest's reader test ran an approximate version of this change across the full suite with 0 failures (`specs/fanout-merged-waves.md:16`). S5 confirms it.
- No `design/<feature>.md`; mode = no-design. Visual Structural Assertions are omitted.
- External references: none. The ticket and discussion record cite only repo paths.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E512-01 | qa-engineer: write S4 as `test/e512-config-key-cleanup.test.mjs`. It checks for exactly one heading starting with ``### `host` ``, placed after the Conductor section's closing `---` and before `## \`.current/const-*.md\``, and for the S4 facts: `claude-code` written whatever the adapter, a non-empty string never overwritten, only `claude-code` loads the Claude-Code-marked segments, absent or other values leave them out, whole-file `.current/skill-<role>.md` override unfiltered. Red before T-E512-03. | none | 1 | `test/e512-config-key-cleanup.test.mjs` | — |
| T-E512-02 | sr-engineer: filter `driftBaselineIds` in `.current/.config.json` to the ids that match a task row id in `.current/_primary/tasks.md` (old order, no ids added, other keys unchanged, `JSON.stringify(obj,null,2)+"\n"`). Proof: the S1, S2 and S3 commands each exit 0. | none | 1 | `.current/.config.json` | — |
| T-E512-03 | sr-engineer: add the `host` section from Copy / Strings to `docs/config.md` after the Conductor section's closing `---`, then run `npm test` (S5) | T-E512-01 | 1 | `docs/config.md` | — |
