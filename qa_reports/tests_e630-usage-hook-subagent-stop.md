# Tests — e630-usage-hook-subagent-stop (T-E630-01)

Placement: existing test files only (brief's `Test-file placement` line); transcript fixtures built in-test under os.tmpdir().

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| S1 | test/usage-accounting.test.mjs | E630 S1: a finished subagent's transcript is summed once per reply |
| S2 | test/usage-accounting.test.mjs | E630 S2: PostToolUse writes nothing |
| S3 | test/usage-accounting.test.mjs | E630 S3: no usable transcript means no line |
| S4 | test/usage-accounting.test.mjs | E630 S4: the opt-in still holds |
| S5 | — | command (judge runs the ticket's grep line) |
| S6 | — | command (judge runs the ticket's grep line) |
| S7 | — | command (judge runs the ticket's line incl. `npm run check:agent-map`) |
| S8 | — | device-or-person (real background dispatch, hand-summed) |
| S9 | test/usage-accounting.test.mjs | E630 S9: no test title names the reversed E628 S1 or S2 (the ticket's command line stays the verification; the test pins the test-file half) |
| S10 | test/e618-coordinator-post-split.test.mjs | S6 — Smaller wording fixes (HOOK constant, line 52) |
| S10 | test/skill-manifest.test.mjs | t-golden-byte-identity (AC1/AC5) … (golden line 263 of test/fixtures/compose-golden/skill-coordinator-monolith.txt) |
| S10 | test/context-budget.test.mjs | AC8/AC-P2-7: teamwork coordinator bundle (design-arm, both strips) is at/below the floor (≤ 20052 ~tok) |

Rewritten as SubagentStop inputs (coverage kept): t-hook-writes-record, t-hook-missing-usage-fields-default-zero,
t-hook-feature-null-when-no-handoff, AC9 flat handoff, t-hook-no-usage-anywhere-all-zeros (all-zero transcript usage, R23),
t-hook-noop-no-config-file, -config-without-budget-key, -invalid-budget-*, -malformed-config-json, -no-current-dir.
t-hook-noop-wrong-tool-name → t-hook-noop-wrong-event-name (R31 drops the matcher; event name is the selector).
Deleted: `E628 S1: …`, `E628 S2: …` (R34). E628 S3 and S6 kept unchanged in body (done ticket names them); they hold under E630.
No-op assertions now check both the lane and the flat usage.jsonl (they previously checked only the flat path, which the writer no longer targets).

## Open Interface Details
- Transcript line shape: `{type:"assistant", message:{id, usage:{…}}}` per R26 (what Claude Code writes today). Lines whose `usage` sits outside `message` (e.g. a top-level `usage`) do not count (S3 "holds no message.usage" case).
- SubagentStop input shape: hook reference fields (`hook_event_name`, `agent_type`, `agent_transcript_path`, `cwd`, …); workspace still from `cwd` then `CLAUDE_PROJECT_DIR`, as today.
- "Unreadable" transcript in S3 is exercised as a directory at the path (portable; chmod 000 is unreliable under root). Also covered: path absent, no `agent_transcript_path` key, torn/malformed lines.
- S1 fixture: reply A (3 lines, same id+usage), reply B (1 line), one id-less line, plus user lines; expected sums 118/28/1013/69.
- Record keeps `ts`, `feature`, `dispatch` (= `agent_type`), `usage` keys.

## Red Reasons
- E630 S1, t-hook-writes-record, t-hook-missing-usage-fields-default-zero, t-hook-feature-null-when-no-handoff, AC9 flat: hook returns early unless tool_name is Agent/Task; SubagentStop never writes (T-E630-02).
- E630 S2: hook still records PostToolUse Agent/Task from tool_response.usage (T-E630-02).
- e618 `S6 — Smaller wording fixes`, skill-manifest `t-golden-byte-identity`, e573 `S1: a capture on a scratch copy…`: pins/golden hold `opt-in SubagentStop hook`; content/coord-06-host-token.md:7 still says PostToolUse (T-E630-03).

Already green (behaviour exists or holds trivially): E630 S3, E630 S4 (current hook no-ops any SubagentStop input), E630 S9, all t-hook-noop-*, t-hook-no-usage-anywhere-all-zeros, E628 S3/S6, t-hook-empty-stdin. S3/S4 stay meaningful after T-E630-02 because S1 proves the same fixture shape records.

## S10 bundle re-measure
Measured on a scratch `git archive HEAD` copy with only `opt-in PostToolUse hook` → `opt-in SubagentStop hook` in content/coord-06-host-token.md: 20052 ~tok (+1 char, ceil(chars/4) unchanged). Cap stays 20052; a history comment records the measure. Test stays green.

## Notes for downstream
- Ticket `Verification:` lines not rewritten: docs/tickets/E630.md is outside qa's owned files in this lane's brief; sr-engineer (T-E630-03 edits docs/tickets/E628.md) or the integrator may point S1–S4 at the test names above.
- `scripts/check-scenario-tests.mjs` will flag E628 (done) naming the deleted `E628 S1/S2` tests until T-E630-03 removes S1/S2 from docs/tickets/E628.md.
- Full suite at hand-off: 5272 tests, 5261 pass, 9 fail — exactly the 9 manifest entries.
