# Review — T-E630-01

covers: T-E630-01, T-E630-02, T-E630-03

## Summary
The usage hook moves from PostToolUse to SubagentStop. It sums the subagent transcript's `message.usage` once per `message.id`, writes nothing on PostToolUse, and the agent-*.jsonl root fallback is deleted. The guides, coord-06, the agent map and E628 S1/S2 follow, and the S10 pins are re-baselined. 20 files, 0 out of bounds (fanout check vs 8f014f61).

## AC Completeness
AC1 (E630 S1) — implemented — bin/agent-governance-usage-hook.mjs:55-89 (per-id dedupe, id-less line counted alone), :162 (dispatch = agent_type)
AC2 (E630 S2) — implemented — bin/agent-governance-usage-hook.mjs:115 (records only on hook_event_name SubagentStop)
AC3 (E630 S3) — implemented — bin/agent-governance-usage-hook.mjs:56-62, :70-78, :157-158; root agent-*.jsonl fallback removed
AC4 (E630 S4) — implemented — bin/agent-governance-usage-hook.mjs:121-136 (opt-in gate unchanged)
AC5 (E630 S5) — implemented — docs/install.md:496,513; docs/arming.md:18-19; docs/config.md:137; CONTRIBUTING.md:90; CLAUDE.md:133
AC6 (E630 S6) — implemented — content/coord-06-host-token.md:7 (one word, R33)
AC7 (E630 S7) — implemented — docs/agent-map.md:137 cites usage-hook.mjs:169 = appendUsageRecord
AC8 (E630 S8) — manual — device-or-person; the ticket goes to stopped, awaiting manual verification
AC9 (E630 S9) — implemented — docs/tickets/E628.md:55 note; E628 S3–S7 bodies untouched (diff touches S1/S2 only); E628 S1/S2 tests deleted
AC10 (E630 S10) — implemented — test/e618-coordinator-post-split.test.mjs:52, compose golden :263, test/context-budget.test.mjs:707 (re-measured, cap stays 20052)

## Correctness
recommended — bin/agent-governance-usage-hook.mjs:79-82 — dedupe keeps the first line's usage for each id. That follows R26 ("lines that repeat the same usage"). If a future Claude Code build streams growing `output_tokens` across lines of one id, the first-wins rule would undercount. S8's hand recompute on a real dispatch is where this would show up.
optional — docs/tickets/E630.md S1–S4 — the Verification lines read "automated test" and name no test, so `scripts/check-scenario-tests.mjs` will not pin E630's tests once the ticket is done. The integrator or a later bookkeeping pass can point them at the `E630 S1:`…`E630 S4:` titles (qa_reports/tests_e630-usage-hook-subagent-stop.md maps them).
Tests: every automatable scenario has a test on the public interface (spawned hook, stdin to usage.jsonl), with exact-sum assertions. S3 covers an absent path, a directory, no `message.usage`, a torn line and a missing key, each with a root agent-*.jsonl decoy. S2 covers Agent and Task. Negative control: a scratch copy of the hook with the `seen` check removed recorded 7/4 against the real hook's 6/2 on a 2-line, same-id transcript plus a torn line and an id-less line, so the S1 assertion catches a dedupe regression. No-op assertions now check both the lane and the flat usage.jsonl.

## Quality
ok

## Architecture
ok — the hook still resolves the lane through dist/tools/lane-paths.js (lane, then flat), still uses a raw config read, appendUsageRecord, and always exits 0, as the spec requires.

## Security
ok — `agent_transcript_path` comes from the host, is only read, and its contents are JSON-parsed per line. Nothing from it is executed or written except four numeric sums.

## Performance
ok — one synchronous read and a linear pass per SubagentStop. The deleted root-directory scan removes one readdir and stat sweep.

## Verdict
APPROVED — S1–S7, S9 and S10 are met with sound tests and green command checks. S8 is device-or-person and stays with the human. No required finding. Coverage tooling is not wired for bin/*.mjs, so line coverage was not measured. sr-engineer and code-reviewer both ran on opus, so same-model bias is possible.
