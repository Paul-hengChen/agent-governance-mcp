<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E610-01 [P0] qa-engineer: write ticket S1–S8 as automated tests in test/e610-post-split-wording.test.mjs (constitution in four modes raw + both strips, coordinator SOP, teamwork-lite prompt, rationale, manifest closed + validate); red before build | depends_on: none
- [ ] T-E610-02 [P0] qa-engineer: re-pin the existing pins in the ticket's Test impact (e425, e428 sha, e447, e449, e178a, e297/e492/e516, context-budget sentinel + moved caps, feature-scope-gate if moved, E604/E611/E612/E613/E615 pins of edited lines); regenerate the 12 compose goldens ONCE from the ticket text applied in a scratch copy; write qa_reports/expected-red_e610-post-split-wording.txt | depends_on: T-E610-01
- [ ] T-E610-03 [P0] sr-engineer: content edits for ticket changes 1–10 and 12 per the spec's Edit sites table (13 content files, no line added or removed); npm run build; suite green with no test edit | depends_on: T-E610-02
- [ ] T-E610-04 [P1] sr-engineer: close specs/fanout-e594-e596.md per ticket change 11 (status line, closing-form ## 接手步驟 with the four sub-items, one Decisions row); S8 command exits 0 | depends_on: T-E610-02
