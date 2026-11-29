# e468-slash-fallback

## Problem Statement
The lane launcher's start routine (`startSession` in `tools/lane-launch.ts`) sends
`/mcp__agent-governance-mcp__teamwork` and, on a new `Unknown command`, sends the same line again up to
`RESEND_BOUND` (3) times before it records the lane `start-failed`. When Claude Code no longer knows the old
slash form, every resend fails the same way and the lane never starts. Claude Code's newer form is
`/agent-governance-mcp:<prompt>` (ruling Q8, `docs/discussions/2026-11-30-conductor-s9-findings.md`). The
conductor (E466, wave 2) also needs to start its integrator session the same way, with a different prompt name.
This feature makes the exported start routine take the prompt name and switch to the new form after an
`Unknown command` on the old one, keeping the existing bounded failure when both forms are unknown.

## User Stories
- As an integrator running the lane launcher, I want a lane to start even when Claude Code only knows the new slash-command form, so that a Claude Code update does not leave every lane `start-failed`.
- As an integrator, I want a session where neither form is known to still fail after the existing resend bound, so that a broken session never holds a launch slot forever.
- As the conductor (E466), I want to call the same exported start routine with prompt name `integrator`, so that the integrator session starts by exactly the launcher's rules.

## Acceptance Criteria
Ticket: docs/tickets/E477.md

Scenarios: S1, S2, S3, S4 (no `## Added during build` scenarios at the cut). No scenario is
`device-or-person`; the ticket's `## Open question` is answered by ruling Q14 (see *Dependencies*).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| slash.old | `/mcp__agent-governance-mcp__<prompt>` (for `teamwork`: existing `SLASH_LINE`, unchanged) | E477 S4; existing `SLASH_LINE` |
| slash.new | `/agent-governance-mcp:<prompt>` | ruling Q8; E477 S1, S4 |
| start.unknownFailed | `Unknown command after 3 resends` (existing reason, unchanged) | existing `startSession` reason; pinned by `test/e443b-window.test.mjs` A2-17 |
| start.failedLine | `start failed <lane> — <why>` (existing `OUT.startFailed`, unchanged) | pinned by `test/e443b-window.test.mjs` A2-17 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The conductor's own use of the start routine (E466, wave 2).
- Any change to `launchCommand`'s return value, to `sessionOpenCommand`, to the string the launch run passes to
  `driver.open`, or to the E468 close routine (`closeWindow`, `WindowDriver.close`).
- Any change to the ready wait, settle, `UNKNOWN_CHECK_MS` / `RESEND_GAP_MS` timing, `RESEND_BOUND`, or the
  failure reason text.
- Any edit to `test/e465-*.test.mjs`, to `test/e443b-*.test.mjs` other than `test/e443b-window.test.mjs`, or to
  `test/fixtures/e443b/**` other than `harness.mjs` (forbidden to this lane; all stay green).
- Release bookkeeping (version, CHANGELOG, backlog) — release-engineer, post-PASS.

## Dependencies / Prerequisites
- **E468 at PASS** (`e468-close-window`, HEAD `1c9acff4`): `tools/lane-launch.ts` already carries `closeWindow`,
  `sessionOpenCommand` and `WindowDriver.close`; this feature leaves them untouched.
- **Ruling Q14 (human, 2026-11-30)**, `specs/fanout-conductor-s9.md` Decisions, answers the ticket's
  `## Open question`: qa-engineer may change `test/e443b-window.test.mjs` A2-17 (re-pin the resend assertions to
  the new-form fallback with the existing bounded failure) and `test/fixtures/e443b/harness.mjs` (the stand-in
  window can also answer `Unknown command` to the new form). Both are in the ticket's `allowed paths` and the
  lane's `擁有` cell.
- **Planner decision (resend rule, extends behaviour the code already decides):** the first slash line is the old
  form; every resend after a new `Unknown command` sends the new form; the resend bound stays `RESEND_BOUND` (3),
  so the all-unknown case is one old-form send plus three new-form sends, then `start-failed` with the unchanged
  reason. This keeps the existing bound and timing (the bounded retry still covers an MCP server that is not yet
  connected) and satisfies S1, S3 and S4.
- **Readers that must change (qa-engineer, T-E477-01):** `test/e443b-window.test.mjs` A2-17 — sub-test "always
  Unknown command" counts four sends of the old `SLASH` (re-pin to one old-form plus three new-form sends, prompt
  never sent, same reason and output line, 10 s resend gap); sub-test "one Unknown command, then accepted"
  expects `[SLASH, "", SLASH, "", prompt, ""]` (re-pin to old form, then new form, then the prompt once). The
  harness's `unknownOnSlash` budget today answers only the old form, so "Infinity" would accept the new form and
  start the lane; the harness must let the new form answer `Unknown command` too (shape is qa-engineer's call),
  keeping every other write byte-identical.
- **Readers that must stay green unedited:** `test/e443b-window.test.mjs` other than A2-17 (line 62 happy-path
  sends `[SLASH, false]` first; line 246 `launchCommand` verbatim; line 275–278 slash ordering), the other
  `test/e443b-*.test.mjs`, `test/e465-*.test.mjs`, `test/e468-*.test.mjs` — all import the harness or the
  launcher; on a session where the old form is accepted nothing changes.
- **Interface details left to qa-engineer** (recorded in its report): how the prompt name is passed to the
  exported start routine (parameter position / default), whether the two slash forms are exported as
  constants or builders, the harness switch name. The launcher's own call keeps using prompt name `teamwork`.
- **PM probe:** see *Probe*.
- External refs: none (no URL, design or tracker reference in the ticket; the discussion record is in-repo).

## Lane Tasks
Lane tasks: T-E477-01 (qa-engineer: harness new-form `Unknown command`, A2-17 re-pin, S1–S4 red tests,
expected-red list), T-E477-02 (sr-engineer: start routine takes the prompt name and falls back to the new form;
dist).

## Probe
PM probe, 2026-11-30, on HEAD `1c9acff4` (`node scripts/test-lock.mjs -- npm test`): exit 0, 5016 tests,
5013 pass, 0 fail, 3 skipped. No test is red on the base.

Expected readers of the change (by grep, not a patched run): `startSession`, `SLASH_LINE` and `unknownOnSlash`
appear only in `tools/lane-launch.ts`, `test/fixtures/e443b/harness.mjs` and `test/e443b-window.test.mjs`.
A2-17 turns red once the fallback lands (it pins old-form resends) and is re-pinned by T-E477-01. No compose
golden or context-budget cap moves (no `content/**` change).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E477 | New slash-form fallback (S1–S4): the exported start routine takes the prompt name; after a new `Unknown command` on `/mcp__agent-governance-mcp__<prompt>` it sends `/agent-governance-mcp:<prompt>`; both forms unknown still end in the existing bounded failure; A2-17 and the stand-in window re-pinned per Q14 | none | 6 | `tools/lane-launch.ts`, `dist/tools/lane-launch.*`, `test/e443b-window.test.mjs`, `test/fixtures/e443b/harness.mjs`, `test/e477-*.test.mjs`, `specs/e468-*.md` | — |
