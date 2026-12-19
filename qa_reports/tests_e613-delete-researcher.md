# Tests — e613-delete-researcher (qa-engineer, commit 74ebbb36)

Test-file placement: dispatch brief `Test-file placement` line (pre-authorized `test/e613-delete-researcher.test.mjs`, `test/fixtures/e613/research-body.txt`, and the Test-impact files of T-E613-01..09, T-E613-16).

## Scenario → Test Map

- S1 → `test/e613-delete-researcher.test.mjs` — `S1 — researcher is gone from the served surface`
- S2 → `test/e613-delete-researcher.test.mjs` — `S2 — No transition reaches or leaves researcher`
- S3 → `test/e613-delete-researcher.test.mjs` — `S3 — Routing and the chain no longer name the role`
- S4 → command (judge runs it): `grep -qx 'name: agc-research' .claude/skills/agc-research/SKILL.md && awk 'n>=2{print} /^---$/{n++}' .claude/skills/agc-research/SKILL.md | diff - test/fixtures/e613/research-body.txt`; fixture `test/fixtures/e613/research-body.txt`
- S5 → command (judge runs it): `node scripts/test-lock.mjs -- npm test`

## Open Interface Details

- S4 fixture: 30 lines = `content/skill-researcher.md` lines 6-7, 13-16, 18-36, 41-42 verbatim, one blank line between blocks, ending in a single `\n` after line 42 (no trailing blank line). The body starts on the line right after the closing `---` (no blank line between the front matter and `## Persona`), since the awk command prints every line after it. Checked with a synthetic SKILL.md: the command exits 0.
- S2: the researcher handoff is seeded with `writeHandoffState` (`lastAgent: "researcher"`) and pm's take-over is expected to be rejected with `TRANSITION_REJECTED` (no `researcher:*` key), with the handoff unchanged.
- S3: "the composed constitution's chain line" is checked on both design arms of `composeConstitution({ chain: true })`; the one line holding `→ qa-engineer → sr-engineer → code-reviewer` must equal the ticket text exactly.
- e38 re-seed: the probes that named researcher as an off-FAIL-row, on-PASS-row `next_role` now use `release-engineer`; S-RESUME seeds `architect:In_Progress`.
- visual-evidence-gate AC-6: the non-build target is `pm` (the ticket's suggestion).
- e431 `TABLE_22` keeps its name; the table now has 20 keys and the title says 20-key.
- check-version synthetic `researcher` fixture (T-E613-08, optional): left unchanged. It is a self-contained fixture fed to `scripts/check-transitions-sync.mjs` and does not read the real table.

## Re-baselined pins (Test impact)

T-E613-02: `test/researcher-deep-research.test.mjs` deleted; `skill-evolution-v3.11` AC-10 researcher block and the `AC7_FILES` entry removed; `e433` chainMain; `e428` coord-01 base sha → `fc3629861644a9f8051b91cdc143c329e988be804f1c3273f1b1b4ad94be91e0` (computed with the row deleted); `e453` `BASE_CONTENT_FILES` gone-file list and AC27 enums.
T-E613-03 / T-E613-16: the chain line in the 6 compose goldens, the routing row in `skill-coordinator-monolith.txt`; context-budget step-1 partial list (3 roles), chain sentinels, caps 9413→9407, 19829→19807, 7756→7750. The lean cap (6227), the design-only saving (1657) and the bundle delta (1784) do not move. Measured with change 5 applied in this worktree, then reverted. `skill-manifest` role list. `compose-equivalence` pins no count, so it is not edited.
T-E613-04: e481, e178a (AC3 indices and AC16 list gain `.claude/skills/agc-research/SKILL.md`, AC17 frontmatter-count regex 13), e466, e423, subagent-templates.
T-E613-05: e434 (11 templates), skill-frontmatter (13), e392 (9-value enum, 6 pin keys), dispatch-pins (6 pin roles), e478.
T-E613-06: render-structure, e139, reviewer-completed-tasks-gate (FM9 row), error-code-contract EDGE_RE, e446.
T-E613-07: qa-flow (AGENT_ROLES, researcher edges → AGENT_ID_REQUIRED, PASS rows, PRE_EXISTING_PM_TARGETS, sweep 69 → 56 with `E613_REMOVED_13`, differential), e431, e38, e151 (5 → 4), visual-evidence-gate.
T-E613-08: telemetry and dispatch-log comments, the e394 NEXT_ROLE_ENUM.
T-E613-09: eval bundle entry and the `researcher-findings-completion` scenario deleted; e612 prompt count 13.

No test outside the allowed paths needs a change: `e516`, `e517` and `e573` are red at this commit only because the caps and goldens moved ahead of content. A scratch run with change 5 applied turned them green.

## Red Reasons

45 red at commit 74ebbb36 (manifest `qa_reports/expected-red_e613-delete-researcher.txt`, one `#` reason per file group):
- content-driven, green once change 5 lands (T-E613-13): compose-equivalence ×6, skill-manifest golden, e573 capture, context-budget caps ×3, e516 S5, e517 S3, e428 AC9/AC12.
- code- and file-driven (changes 1-4, T-E613-10..12): e613 S1-S3, qa-flow ×9, e431 OVERLAY, e446 AC6, e151 AC9, dispatch-pins E308-S1, e392 AC4/AC5, e453 AC25/AC27, e178a AC3/AC16, e423 AC1, e466 S1, e481 S1/S2/S7, e612 S1, e434 AC1, skill-frontmatter, subagent-templates AC1.

Every other test is as it was before this change. The 10 reds in an earlier full run were all caused by edits made while that run was going, and none remains outside this list.

## sr return 1 (commit 6ca51a2b)

- `test/e613-delete-researcher.test.mjs` S3: `composeConstitution` is now imported from `dist/prompts/build.js`. The chain line is selected as the unindented line ending in `→ qa-engineer → sr-engineer → code-reviewer`; the indented rejection-route line no longer matches. The test also asserts that the composed constitution names no researcher.
- `test/qa-flow.test.mjs`: "ALLOWED_TRANSITIONS map has the 20 known keys, code-reviewer:PASS among them (E435, E613)" (was 22; no ticket cites the old name). Added to the manifest (46 entries).
- Full suite at 6ca51a2b on the build: 5342/5344 pass, 0 fail, 2 skipped, exit 0.
