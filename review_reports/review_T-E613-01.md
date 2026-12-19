# Review — T-E613-01

covers: T-E613-01, T-E613-02, T-E613-03, T-E613-04, T-E613-05, T-E613-06, T-E613-07, T-E613-08, T-E613-09, T-E613-10, T-E613-11, T-E613-12, T-E613-13, T-E613-14, T-E613-15, T-E613-16

## Round 1 — APPROVED — by code-reviewer

## Summary
E613 deletes the researcher role (SOP, prompt + dist output, subagent template, routing row, chain-line mention, role map, next_role / dispatch_pins / tw_switch_role enums, PROMPT_REGISTRY entry, NEXT_ROLE_VALUES, ALL_AGENT_NAMES, PIN_ROLES, AgentName/isAgent, both researcher keys and every researcher destination in ALLOWED_TRANSITIONS, with no exit key and no migration). It saves the method as `.claude/skills/agc-research/SKILL.md` and updates the docs, the CHANGELOG and the install upgrade notice. Range 84c5dfde...e2df1321; `fanout.mjs check ... e613 --base 84c5dfde`: 98 files, 0 out of bounds.

## AC Completeness
AC1 (S1) — implemented — tools/registry.ts (PROMPT_REGISTRY entry and the enums removed), tools/role.ts, tools/fanout-manifest.ts PIN_ROLES; the three files are deleted
AC2 (S2) — implemented — tools/transitions.ts (AgentName, isAgent, keys researcher:In_Progress/Blocked deleted, destinations removed from null:null, pm:In_Progress, code-reviewer:PASS, qa-engineer:PASS, release-engineer:PASS); 20 keys; check:transitions-sync OK
AC3 (S3) — implemented — content/coord-01-core-head.md routing row deleted, not replaced; content/const-12-chain-r10-s4.md chain line
AC4 (S4) — implemented — .claude/skills/agc-research/SKILL.md: front matter name/description, body = base skill-researcher.md :6-7, :13-16, :18-36, :41-42 verbatim with blank-line separators (reviewer rebuilt the blocks from `git show 84c5dfde:content/skill-researcher.md` and diffed them against the fixture: identical). Not in roleGuides (no code reference besides the e178a ls-files pin)
AC5 (S5) — implemented — full suite green (see qa_suite_result)
Change 6 — implemented — templates/agent-adapters/claude.md, CLAUDE.md Execution Profile, bin/agent-governance-context.mjs, scripts/measure-context-cost.mjs, scripts/smoke-qa-flow.mjs
Change 7 — implemented — CLAUDE.md (13 prompts, list, "eleven" x2), README (:63, :93, :158), docs/architecture.md (count/list, routing row, chain), docs/install.md (count, prompt line, "researcher is deleted" paragraph under Upgrading to 6.0.0), docs/config.md (override entry, bullet), docs/agent-map.md (generated block regenerated, :156 bullet gone, chain routing "(start) → pm" and "pm or release-engineer", citations moved), docs/qa-flow-enforcement-architecture.md (:63 AgentName, table -2 keys, footnote, "researcher-direct" dropped), CHANGELOG [Unreleased] entry with the hand-edit and agents-file notice; no cleanup command added
Kept-as-history files — untouched (prompt-audit, backlog-refactor-report, discussions, backlog.md not in the diff; docs/tickets/E613.md changed only on Verification: lines, which is permitted bookkeeping)

## Correctness
recommended — test/e613-delete-researcher.test.mjs:111,113 — the dispatch_pins / next_role boundary probes assert only `rejected(...)`, not the rejection code. A pm→pm write rejected for an unrelated gate would also satisfy them. The schema-enum assertions just above them carry the scenario, so this is not blocking.
optional — scripts/measure-context-cost.mjs:63 — "The 6 registered prompts" counts the script's own list, not the 13 registered prompts. The wording was already loose before this change; the ticket only asked for the count to follow.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario and ticket change is implemented and tested, the full suite and check-scenario-tests are green, and no out-of-scope file is touched.
