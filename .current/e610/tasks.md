<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E610-01 [P0] qa-engineer: write ticket S1–S8 as automated tests in test/e610-post-split-wording.test.mjs (constitution in four modes raw + both strips, coordinator SOP, teamwork-lite prompt, rationale, manifest closed + validate); red before build | depends_on: none
- [-] T-E610-02 [P0] qa-engineer: re-pin the existing pins in the ticket's Test impact (e425, e428 sha, e447, e449, e178a, e297/e492/e516, context-budget sentinel + moved caps, feature-scope-gate if moved, E604/E611/E612/E613/E615 pins of edited lines); regenerate the 12 compose goldens ONCE from the ticket text applied in a scratch copy; write qa_reports/expected-red_e610-post-split-wording.txt | depends_on: T-E610-01 (voided: Cut amendment: exceeds task_size (26 files); replaced by T-E610-05..T-E610-11)
- [-] T-E610-03 [P0] sr-engineer: content edits for ticket changes 1–10 and 12 per the spec's Edit sites table (13 content files, no line added or removed); npm run build; suite green with no test edit | depends_on: T-E610-02 (voided: Cut amendment: exceeds task_size (13 files); replaced by T-E610-12..T-E610-14)
- [ ] T-E610-04 [P1] sr-engineer: close specs/fanout-e594-e596.md per ticket change 11 (status line, closing-form ## 接手步驟 with the four sub-items, one Decisions row); S8 command exits 0 | depends_on: T-E610-11
- [ ] T-E610-05 [P0] qa-engineer: run the single golden regeneration (npm run build && node scripts/capture-constitution-golden.mjs on the ticket's content text applied in a scratch copy, output kept there for T-E610-06/07); copy in the 4 build-lite-* goldens | depends_on: T-E610-01
- [ ] T-E610-06 [P0] qa-engineer: copy in the 4 build-full-* goldens from T-E610-05's run | depends_on: T-E610-05
- [ ] T-E610-07 [P0] qa-engineer: copy in hook-lite, hook-full, constitution-monolith and skill-coordinator-monolith goldens from T-E610-05's run | depends_on: T-E610-06
- [ ] T-E610-08 [P0] qa-engineer: test/context-budget.test.mjs — re-pin the Design-baseline scope sentinel and move the zero-headroom caps by the amount measured in the scratch copy | depends_on: T-E610-07
- [ ] T-E610-09 [P0] qa-engineer: re-pin e425 (CUT_LINE, External-refs row), e428 (coord-01 sha), e447 (C-C08K), e449 (§7 line), e178a (Tool-internal ops, namespace sentence) | depends_on: T-E610-08
- [ ] T-E610-10 [P0] qa-engineer: re-pin the namespace-sentence pins of e297, e492, e516 as needed, and feature-scope-gate only if its cap moves | depends_on: T-E610-09
- [ ] T-E610-11 [P0] qa-engineer: re-pin the E604/E611/E612/E613/E615 test pins of edited lines; write qa_reports/expected-red_e610-post-split-wording.txt (every test red before the build) | depends_on: T-E610-10
- [ ] T-E610-12 [P0] sr-engineer: content changes 1a, 2, 3c, 3d, 5, 6a, 6b, 12 in const-01, const-02, const-04, const-05, const-08 (no line added or removed) | depends_on: T-E610-11
- [ ] T-E610-13 [P0] sr-engineer: content changes 1b, 3a, 3b, 4, 6c, 7 (const-11, rationale), 8a, 8c in const-11, const-15, constitution-rationale (no line added or removed) | depends_on: T-E610-12
- [ ] T-E610-14 [P0] sr-engineer: content changes 7 (coord-05), 8b, 9a, 9b, 10 in coord-01, coord-03, coord-05, coord-07, skill-coordinator-lite; npm run build; full suite green with no test edit | depends_on: T-E610-13
