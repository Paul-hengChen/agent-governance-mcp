# Review — T-E511E-02 (e511e-lane-protocol-pins)

## Round 1 — APPROVED — by code-reviewer

Scope of this report: `test/e433-test-first-rules.test.mjs` (AC13), `test/e443b-served-text.test.mjs` (A2-21),
`test/e178a-integrator-role.test.mjs` (AC1, AC15). Base: `git diff 501035a5..HEAD`, test changes in `9ff26de3`.
Ticket `docs/tickets/E511e.md`, spec `specs/e511e-lane-protocol-pins.md`.

## Summary
- e433 AC13: `lp.split("\n")[36]` becomes the single line starting `- 測試檔歸 qa-engineer` (asserted unique); the closed-range diff between two fixed commits and the `docs/lane-protocol-addendum.md` `[14]` read stay (R1).
- e443b A2-21: `LP_S1_LINES` and its assert are deleted, title drops "§1 keeps its line count", header comment updated; the CLAUDE.md line count (A2-25) stays (R1).
- e178a AC1: "SOP must end with the no-tier watermark rule" becomes a line inside `## Output` (to the next `## `) that holds both `` `— @integrator` `` and the no-tier sentence (R13). AC15: `LANE_PROTOCOL.slice(0, 400)` becomes the text before the first `## ` line.
- `stage4Layers` literal untouched in e178a; `test/e292-integrator-sop.test.mjs` green in the full suite. No done ticket's `Verification: test` line names any of these tests (grep of `docs/tickets/`), so none changes.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — ticket command verbatim on `git archive HEAD`: exit 0 (53 tests, 50 pass, 3 skip). Same trial on base `501035a5`: 3 fail (e178a AC1, e425 AC1, e433 AC13).
- S2 — implemented — `## Reverse check` below.
- S3 — implemented — full suite + named-test check, exit 0: "Check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed".

## Correctness
No required findings.
- `optional`: e433 AC13 keeps its title "every other line and heading is unchanged". That phrase now describes only the kept closed-range diff (R1), not a live-file pin, so R11/R14 do not require a rename; qa-engineer's reading is accepted.
- `optional`: in a `git archive` tree (no `.git`) e433 AC13 runs its live checks and then skips loudly on the closed range; that is pre-existing behaviour (`rangeSkipReason`), and the rewritten live lookup runs before the skip, so S1 and the reverse check still exercise it.
- e443b A2-21 had an assertion deleted, not rewritten; its surviving §1 step-1 check is reverse-checked anyway (row R13) to show the test still guards the rule.

## Quality
No findings. One-line ruling comments at e178a :86, :402 and e433 :608; kept.

## Architecture
No architecture spec; test-only change inside the allowed paths.

## Security
No findings. No absolute path or host URL added (e234 hygiene).

## Performance
No findings.

## Reverse check
Scratch tree: `git archive HEAD` extracted under the session scratchpad (never the repo); each row restores both served files, applies one deletion, and runs the named test alone with `node --test --test-name-pattern=…`. Baselines with no deletion: e433 AC13 no fail (skips after live checks, no `.git`), e443b A2-21 pass 1, e178a AC1 + AC15 pass 2.

| # | rewritten assertion | served file | deleted rule sentence (scratch copy) | exit | failing test |
|---|---|---|---|---|---|
| R10 | e433: test-ownership bullet names the reproduction-test exception | `docs/lane-protocol.md` | `由 sr-engineer 寫重現測試，` | 1 | AC13: lane-protocol test-ownership lines name the bug-ticket exception; every other line and heading is unchanged |
| R11 | e433: only when qa-engineer recorded no new test | `docs/lane-protocol.md` | `bug 票上 qa-engineer 沒記下新測試時，` | 1 | AC13: lane-protocol test-ownership lines name the bug-ticket exception; every other line and heading is unchanged |
| R12 | e433: one test-ownership bullet found by text | `docs/lane-protocol.md` | the whole `- 測試檔歸 qa-engineer…` bullet | 1 | AC13: lane-protocol test-ownership lines name the bug-ticket exception; every other line and heading is unchanged |
| R13 | e443b: §1 step 1 is lp.s1-step1 (surviving check after the line-count deletion) | `docs/lane-protocol.md` | `只做本步的 *確認位置*；` | 1 | A2-21: docs/lane-protocol.md §1 step 1 exempts a launcher-started lane (confirm location only), §3 批次 lane names the launcher |
| R14 | e178a: `## Output` holds the no-tier watermark rule | `content/skill-integrator.md` | ` (no tier: an MCP-prompt invocation is not a subagent, Constitution §1).` | 1 | AC1: content/skill-integrator.md — frontmatter, purpose, work-overview, permission table, you-are-not list, no-tier watermark |
| R15 | e178a: the rule is inside `## Output` | `content/skill-integrator.md` | the watermark line removed from `## Output` (re-inserted just above the heading) | 1 | AC1: content/skill-integrator.md — frontmatter, purpose, work-overview, permission table, you-are-not list, no-tier watermark |
| R16 | e178a: lane protocol names `content/skill-integrator.md` before its first `##` | `docs/lane-protocol.md` | `整合者的 SOP 是 \`content/skill-integrator.md\`（\`integrator\` MCP prompt）；` | 1 | AC15: provenance repointed to skill-integrator.md; PROMPT_TEMPLATE_3B's provenance comment names it, cites the E177a golden, and no longer cites .claude/commands/integrator.md |
| R17 | e178a: same, position | `docs/lane-protocol.md` | the same sentence moved from the top blockquote to under `## 1. 開工` | 1 | AC15: provenance repointed to skill-integrator.md; PROMPT_TEMPLATE_3B's provenance comment names it, cites the E177a golden, and no longer cites .claude/commands/integrator.md |

R16's assertion message: "docs/lane-protocol.md must name content/skill-integrator.md as the integrator's SOP before its first ## heading".

## Verdict
APPROVED — every pin the ticket table lists for e433 / e443b / e178a is gone or rewritten, the kept pins (R1) and the `stage4Layers` literal stay, the reverse check is 8/8 red, and S1-S3 pass.
