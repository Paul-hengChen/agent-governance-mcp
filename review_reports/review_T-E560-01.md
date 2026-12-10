# Review — T-E560-01

covers: T-E560-01, T-E560-02, T-E560-03, T-E560-04, T-E560-05

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
Fills the five hand-written sections of docs/agent-map.md (genealogy, roles, rule enforcement, processes and invariants, rulings index; +104 lines, 0 removed, generated blocks untouched) and adds a two-bullet `## Architecture map` section to CLAUDE.md outside the agc-adapter block; diff base 883227a2.

## AC Completeness
S1 — implemented — docs/agent-map.md `## Artifact genealogy`: 13 R7 artifacts, six facts each; tracked instances confirmed with git ls-files; 2a532143:{qa_reports/tests_e559-premise-check.md, qa_reports/expected-red_e559-premise-check.txt, qa_reports/review_T-E559-01.md, review_reports/review_T-E559-01.md} all open with git show (2a532143 descends from E557's 5fa2f79e); design/* and exemptions.json point at writing/reading code (gates/visual.ts:50, tools/exemptions.ts:51)
S2 — implemented — `## Role responsibilities`: 15 rows matching the 15 prompt ids of the generated prompts block, six facts each; the differing role maps noted (tools/role.ts:29-48 confirmed)
S3 — partial — three processes present; 11 invariants each sourced, same-wave (tools/fanout-manifest.ts:943-945, tools/lane-launch.ts:81) and shared-lane (tools/fanout-waves.ts:248-266, content/skill-integrator.md:91) both present and confirmed; but the Rule enforcement mode column misstates one gate (see Correctness)
S4 — implemented — npm run build && npm run check:agent-map exit 0; check:md-tables exit 0; 37,753 bytes
S5 — implemented — CLAUDE.md:239-244, both lines present, outside the agc-adapter block (253-267); grep -rn agent-map content/ exit 1
S6 — manual — human only; reviewer dry-read the three questions against the map: Q1 (Spec Schema sections, AC-only pointer, PM probe/Mechanism, sourced readers), Q2 (worked case: C never launched, integrator marks `stopped — waiting on B`), Q3 (opt-in hook, prompt-invoked loading) all lead to the expected answers
S7 — implemented — Rulings index is last, 15 lines; R99/R91 (stop-producing-artifacts), R18 (conductor-launcher-precheck), Q1 (e478-e479), R10 (readme-v5.1.0) opened and say what the lines claim

## Correctness
required — docs/agent-map.md:184 (`## Rule enforcement`, §3.1 line) and docs/agent-map.md:159 (pm row Gates) — SCOPE_DECISION_REQUIRED is presented as unconditionally server-enforced on the build-entry edge, but it arms only when the design is armed (gates/registry.ts:197 armCondition `hasDesignModeRequiringVisual().required`; tools/handoff-orchestrator.ts:416-424 "reject when the design is armed (mode != no-design)"; the map's own generated Gates block line 58 says the same). The ticket requires each rule's modes (design-armed among them); the line qualifies cut approval and external refs as file only yet leaves scope decision unqualified, so a reader concludes a no-design feature is blocked without `scope_decision` — the wrong-premise class the map exists to prevent. Fix: state "design-armed only" for SCOPE_DECISION_REQUIRED in the §3.1 line and in the pm row (SOURCE_CREDIBILITY_UNVERIFIED in the pm row is likewise design-source-only, per generated line 61).
optional — docs/agent-map.md:146 (usage.jsonl) — tools/usage-accounting.ts is a library reader of usage.jsonl (not wired into a tool today); naming it would complete the "read by" fact.
Spot-checked as accurate (beyond existence): content/skill-pm.md:16-35 and :20, specs/e552-resume-ruled-ticket.md:26,91, tools/lane-launch.ts:81,88-100,139,309-318,446-452,497-515,655-658,915-921, tools/fanout-waves.ts:248-266, tools/fanout-manifest.ts:943-945,2667, content/skill-integrator.md:72,91,167,188, docs/lane-protocol.md:65-70, tools/transitions.ts:177-335,386-407, guards/session.ts:92,102-105, tools/storage-sqlite.ts:98,111,284, tools/registry.ts:515,1248, tools/tasks.ts:72-73, tools/lane-paths.ts:26-43, tools/handoff-orchestrator.ts:153,168,279,1660,1700, content/const-05-core-standards.md:5-7,17,21, content/const-08-chain-31-mid.md:4,7, content/const-15-core-tail.md:3-6,46, docs/install.md:379-381, CLAUDE.md:210,215-229, bin/agc-init.mjs:1491-1499, scripts/release.mjs:405, content/skill-spec-workshop.md:20-21,30-34,42-44, content/skill-ticket-reviewer.md:42, content/skill-conductor.md:47, content/skill-code-reviewer.md:78-79, gates/visual.ts:50,81, tools/exemptions.ts:51-52, and the gate arm conditions of CUT_APPROVAL_REQUIRED, EXTERNAL_REFS_UNRESOLVED, NON_REVIEWER_VERDICT_REJECTED, MISSING_EVIDENCE.
Tests: no new test file is correct (test/** forbidden, no-doc-reads rule); expected-red manifest has 0 entries; S4 is the existing checker run verbatim.

## Quality
ok — indexes and pointers only; no SOP or constitution text copied; no absolute local paths in either file.

## Architecture
ok — only the two allowed paths changed (plus lane state, qa report, spec); generated blocks byte-unchanged (0 removed lines, checker confirms).

## Security
ok

## Performance
ok

## Verdict
CHANGES_REQUESTED — one mode misstatement in the Rule enforcement section (SCOPE_DECISION_REQUIRED is design-armed only); everything else checks out, and the fix is a qualifier on two lines.

## Round 2 — APPROVED — by code-reviewer

## Summary
Re-judge of the round 1 fix af6f3298: docs/agent-map.md only, 3 lines changed (146, 159, 184), 0 lines removed vs base 883227a2 outside those, generated blocks untouched; covers T-E560-01..05.

## AC Completeness
S1 — implemented — unchanged from round 1; usage.jsonl line now also names tools/usage-accounting.ts:62 (sumUsageForFeature, confirmed at that line; no code caller, only comments in tools/telemetry.ts:6 and tools/lane-migrate.ts:220)
S2 — implemented — pm row (docs/agent-map.md:159) now qualifies SCOPE_DECISION_REQUIRED design-armed only and SOURCE_CREDIBILITY_UNVERIFIED fetch-based only (figma/sketch/xd/penpot), matching gates/registry.ts:197,241 and gates/visual.ts:871
S3 — implemented — Rule enforcement §3.1 line (docs/agent-map.md:184) now states SCOPE_DECISION_REQUIRED design-armed only (gates/registry.ts:197 armCondition hasDesignModeRequiringVisual().required); CUT_APPROVAL_REQUIRED / EXTERNAL_REFS_UNRESOLVED file only (gates/registry.ts:210 "unconditional; FileHandoffStorage only"); consistent with generated Gates block lines 58-61
S4 — implemented — npm run build exit 0; npm run check:agent-map exit 0; 38,055 bytes <= 40,960
S5 — implemented — unchanged from round 1 (CLAUDE.md not touched by af6f3298)
S6 — manual — human only; the round 1 dry-read still holds (the fix only adds qualifiers)
S7 — implemented — unchanged from round 1

## Correctness
ok — round 1 required finding resolved; optional usage.jsonl finding taken and accurate.

## Quality
ok

## Architecture
ok — only docs/agent-map.md changed in the fix (plus lane state); check:md-tables OK.

## Security
ok

## Performance
ok

## Verdict
APPROVED — the mode misstatement is fixed on both lines and agrees with gates/registry.ts; no regression found.
