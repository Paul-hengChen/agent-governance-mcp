# e630-usage-hook-subagent-stop

## Problem Statement
The opt-in usage hook (`bin/agent-governance-usage-hook.mjs`) feeds the coordinator's token budget brake, but it runs
on `PostToolUse` and reads `tool_response.usage`. Claude Code's `Agent` tool returns a background dispatch at launch
with no usage, so those dispatches write no line and the brake does not count them (E628's real dispatch saw 0 in
all four fields). Rulings R25–R34 (`docs/discussions/2026-12-20-doc-staleness-sweep.md`) move the hook to
`SubagentStop`: it reads the finished subagent's transcript and sums each reply's `message.usage` once per
`message.id`; on `PostToolUse` it writes nothing. The guides, the coordinator's brake sentence and the agent map
follow, and E628's S1/S2 (which R29 reverses) are removed with their tests.

## User Stories
- As a coordinator running a token budget, I want every finished subagent's true token counts in `usage.jsonl`, so
  that the brake counts background dispatches too.
- As a user with an old `PostToolUse` registration, I want that registration to write nothing, so that no dispatch is
  counted twice.
- As an adopter reading the install guide, I want it to register the hook on `SubagentStop` with no matcher, so that
  the wiring I copy is the one the hook reads.

## Acceptance Criteria
Ticket: docs/tickets/E630.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10

S8 is device-or-person: after code-reviewer PASS the ticket goes to `stopped — awaiting manual verification`; a
person runs one real background dispatch and recomputes the transcript sums by hand.

## Build notes (from the ticket, for the build roles)
- Record only when `hook_event_name` is `SubagentStop` (R29); no matcher, every `agent_type` counts (R31); `dispatch`
  is the input's `agent_type`.
- Read `agent_transcript_path` (JSONL). For each line with a `message.usage` object: key by `message.id`, count each
  id once (a reply spans several lines repeating the same usage); a line with no `message.id` counts once on its own.
  Sum the four fields (`input_tokens`, `output_tokens`, `cache_read_input_tokens`, `cache_creation_input_tokens`),
  missing or non-numeric fields as 0.
- No line when the transcript is absent, unreadable, or yields no field above 0 (R23 kept); no wait or retry (R30).
- Delete the `agent-*.jsonl` workspace-root fallback (old lines 56–79); S3 holds with such a file present.
- Keep the opt-in gate (`.current/` present, positive finite `tokenBudgetPerFeature`), the lane-then-flat handoff
  resolution through `dist/tools/lane-paths.js` (`test/lane-paths.test.mjs:320`, `:620` list the hook as a caller),
  the `appendUsageRecord` write, and always-exit-0.
- `content/coord-06-host-token.md:7`: only the word `PostToolUse` becomes `SubagentStop` (R33).
- `docs/agent-map.md`: the `usage.jsonl` line names the `SubagentStop` hook; run `npm run agent-map` after the hook
  rewrite so the cited hook line holds `appendUsageRecord`, then `npm run check:agent-map`.
- `docs/tickets/E628.md`: remove `### S1` and `### S2` and add the note `S1 and S2: replaced by E630 S2 (R34)`;
  S3–S7 unchanged. Delete the tests `E628 S1: …` and `E628 S2: …` in `test/usage-accounting.test.mjs`.
- Rewrite the existing hook tests that send a `PostToolUse`-shaped input and expect a line
  (`t-hook-writes-record`, `t-hook-missing-usage-fields-default-zero`, `t-hook-feature-null-when-no-handoff`,
  `AC9: hook records active_feature from the FLAT handoff.md…`) as `SubagentStop` inputs with a transcript fixture,
  keeping their feature-null, flat-handoff, partial-fields coverage; the `t-hook-noop-*` tests keep their
  malformed-config and no-`.current` coverage with `SubagentStop` inputs.
- Install guide heading becomes `## SubagentStop usage hook (Claude Code only, opt-in)` (anchor
  `#subagentstop-usage-hook-claude-code-only-opt-in`); update both links in `docs/arming.md` and `docs/config.md`.
  Remove the "runs the subagent in the background … does not count those dispatches" sentence from the three guides
  (R24 reversed).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| coord06.hook | `opt-in SubagentStop hook` | docs/tickets/E630.md S6 (R33) |
| install.heading | `SubagentStop usage hook` (heading start) | docs/tickets/E630.md S5 |
| e628.note | `S1 and S2: replaced by E630 S2 (R34)` | docs/tickets/E630.md S9 (R34) |
| install.json.key | `"SubagentStop"` | docs/tickets/E630.md S5 (R29, R31) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The coordinator's `agent-*.jsonl` reads in `content/coord-06-host-token.md` (`:3` retrospective, `:7` hand-sum
  directory) — backlog E631.
- Every other line of the guides.
- Waiting for or retrying a lagging transcript (R30); a matcher on subagent type (R31).

## Dependencies / Prerequisites
- E628 and E629 merged (base 8f014f61 holds both). Ships after 6.0.0 (R28).
- No design source; no external references beyond the ticket's citation of Claude Code's hooks reference (read by
  spec-workshop on 2026-12-21; the ticket carries the facts it needs). No question for the human.
- Re-baselines (S10) of the e618 pin, the compose golden and the teamwork bundle cap belong to qa-engineer (lane
  scope cut); the cap is re-measured on a scratch copy with the coord-06 change applied.
- S8 (device-or-person) leaves the ticket at `stopped — awaiting manual verification` after PASS.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E630 | usage hook records on SubagentStop from the subagent transcript (once per `message.id`); PostToolUse writes nothing; guides, coord-06, agent map follow; E628 S1/S2 removed (S1–S10) | E628, E629 | 13 | `bin/agent-governance-usage-hook.mjs`, `docs/tickets/E628.md`, `CONTRIBUTING.md`, `CLAUDE.md`, `test/usage-accounting.test.mjs`, `docs/install.md`, `docs/arming.md`, `docs/config.md`, `content/coord-06-host-token.md`, `test/e618-coordinator-post-split.test.mjs`, `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs`, `docs/agent-map.md` |
