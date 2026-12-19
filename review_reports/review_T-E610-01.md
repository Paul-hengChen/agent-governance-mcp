# Review — T-E610-01

covers: T-E610-01, T-E610-04, T-E610-05, T-E610-06, T-E610-07, T-E610-08, T-E610-09, T-E610-10, T-E610-11, T-E610-12, T-E610-13, T-E610-14

## Round 1 — APPROVED — by code-reviewer

## Summary
E610 post-split wording: 13 content files edited in place (changes 1–10, 12; line counts unchanged), the stack-pack fan-out manifest closed (change 11), the 12 compose goldens regenerated once, the pins and four zero-headroom caps the ticket names re-pinned, and a new scenario test file for S1–S7; diff `dfdec6fe..HEAD`.

## AC Completeness
S1 — implemented — content/const-01-core-head.md:26, content/const-05-core-standards.md (pre-flight list, Test strategy, Escalation call format), content/const-15-core-tail.md (dependency audit, Tool-internal ops, namespace sentence); test/e610-post-split-wording.test.mjs S1
S2 — implemented — content/const-08-chain-31-mid.md:1,2,5; test S2
S3 — implemented — content/const-04-design-surgical.md, content/const-02-design-mvp.md:3-4, content/const-11-design-chain-32.md:7; test S3
S4 — implemented — content/const-15-core-tail.md (§7 External-reference policy tail), content/coord-03-core-fallback.md (External-refs row); test S4
S5 — implemented — content/coord-01-core-head.md (Feature-Scope Gate), content/coord-07-core-sop.md:6; test S5
S6 — implemented — content/skill-coordinator-lite.md:35; test S6
S7 — implemented — content/constitution-rationale.md:44, :145 area, the §7 sentence, the self-converge note; test S7
S8 — implemented — specs/fanout-e594-e596.md:5, ## 接手步驟, last Decisions row; S8 command run by the judge, exit 0
S9 — implemented — full suite run by the judge (see qa_suite_result)

## Correctness
ok

Independent checks run by the judge:
- Every ticket replacement text (changes 1–10, 12; the spec's Copy / Strings table) was matched byte for byte against the content files with a scratch script; all present. Two apparent misses were not defects: the rationale's change 6 phrase wraps across lines 44–45 exactly as the base did, and `gh pr create` still appears in const-15 only in the integrator clause, which the ticket says is not changed. The removed texts ("QA still independently verifies", "Figma node", `docs/dependency-advisories.md`, `git switch main`) are gone.
- `git diff --numstat` on content/: every file is N added / N removed, one line per change site, so no line was added or removed (agent-map citations do not move).
- Golden diffs: every changed golden line maps to a changed content line (scratch script, word-diff on the stripped goldens shows only the ticket's texts); per-file line counts match the ticket's Test-impact table (const-01/05/15 in all 11 constitution goldens, const-08 in the full/hook-full/monolith, const-02/04/11 in design/hook/monolith, coord-01/03/05/07 in skill-coordinator-monolith only). Regenerating from HEAD reproduces the committed goldens (see the suite's compose-equivalence pass and the regeneration check below).
- Moved caps: test/e516-spec-workshop-git-grant.test.mjs S5 measures each cap with the context-budget method and asserts equality (zero headroom); green in the judge's run. Ticket names four moves (lean 6485, design-arm 9624, coordinator bundle 20001, non-design 7935); AC21 spec-workshop is unchanged; feature-scope-gate cap not moved.
- Allowed paths: every file the lane changed is in the ticket's allowed paths, or lane-owned (`specs/e610-post-split-wording.md`, `qa_reports/`, `.current/e610/`), or the ticket file's Verification lines (S1–S7 only; a permitted part).
- Change 11, sr-engineer's two calls: (1) dropping the generator intro line "（事實欄位由 `node scripts/fanout.mjs handoff` 產生…）" — the ticket rewrites the whole section from `:87` (the `## 接手步驟` heading) to `## Decisions` and lists only the four sub-items; the closing form has no generated facts and no `<待填>`, so the line would be untrue. Accepted. (2) Dropping the old 查證 line under 已結案 — the ticket says 已結案 holds "the two existing wave 1 and wave 2 lines, then" the new wave 3 line, which excludes the 查證 line and the old wave-3 line. Accepted, ticket-faithful.
- Tests: each S1–S7 test exists under its Verification title, reads the served text through the real composers (four modes × both strip settings, both hook outputs, raw concatenation), and asserts the exact replacement text plus the absence of the old text; each would fail on a wrong result. S8 is a command scenario, run by the judge.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every ticket change lands byte-exact with no line added or removed, goldens and caps move only as the Test-impact section predicts, and S1–S9 pass.
