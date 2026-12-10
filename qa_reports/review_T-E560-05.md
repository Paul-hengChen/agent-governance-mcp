# Review — T-E560-05

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-10T12:28:18.504Z — FAIL — by code-reviewer

suite-result: 5320/5323 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED. required: docs/agent-map.md:184 (Rule enforcement, §3.1 scope/cut/external-refs line) and :159 (pm row Gates) present SCOPE_DECISION_REQUIRED as server-enforced on every build-entry edge; it arms only when design/<feature>.md mode != no-design (gates/registry.ts:197, tools/handoff-orchestrator.ts:416-424, generated Gates block line 58). The ticket requires per-rule modes incl. design-armed. Fix: qualify SCOPE_DECISION_REQUIRED as design-armed only in both places (and SOURCE_CREDIBILITY_UNVERIFIED in the pm row as design-source-only), then rerun npm run build && npm run check:agent-map. Optional: name tools/usage-accounting.ts as a usage.jsonl reader. Everything else verified: S1 13 artifact rows, six facts, all instances open (4 history paths at 2a532143 via git show); S2 15 rows = 15 prompt ids; S3 three processes, 11 sourced invariants incl. same-wave and shared-lane; ~50 cited ranges spot-checked for content; S4 exit 0; md-tables OK; S5 both CLAUDE.md lines outside the adapter block, content/ grep empty; S7 rulings ids opened and match; no absolute paths; generated blocks unchanged. Full report: review_reports/review_T-E560-01.md

## Expected-Red Diff

- manifest entries: 0
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — read genealogy; git ls-files on tracked instances; git show 2a532143:<path> x4; opened cited ranges — 13 R7 rows, six facts each, every instance opens — pass
- S2 — compared role rows with generated prompts block; checked tools/role.ts:29-48 — 15 rows for 15 prompt ids, six facts each — pass
- S3 — read Rule enforcement + Process sections; opened every invariant source; checked gate arm conditions in gates/registry.ts — processes and sourced invariants present; SCOPE_DECISION_REQUIRED mode misstated (design-armed only) — fail
- S4 — npm run build && npm run check:agent-map — exit 0; map 37,753 bytes — pass
- S5 — read CLAUDE.md:239-244; grep -rn agent-map content/ — both lines present outside agc-adapter block; grep exit 1 — pass
- S6 — human judges a fresh agent's answers; reviewer dry-read only — left to the human; dry-read leads to the expected answers — manual
- S7 — read Rulings index; opened R99, R91, R18, Q1, R10, R4, Q2, Q4, R5-R14 rows; npm run check:agent-map — three acceptance topics covered, ids match, checker exit 0 — pass

