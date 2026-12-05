<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E511E-01 [P0] qa-engineer: E511e S1/S3 — in test/e425-stop-ticket-batch.test.mjs AC1: replace the fixed lane-protocol indexes LANE_LINES[38]/[40] with heading/text lookups (keep the C-LP1 check on §3's first bullet), replace the whole C-LP2 subsection copy and the "directly before ## 4." adjacency with a lookup of `### 批次 lane` inside §3 that checks its rule sentences, make the `##` heading list an in-order check that allows other sections between; keep the FROZEN constitution/coordinator lines (:237-257, R1); rename the AC1 title ("line 41 index kept") to what it still checks | depends_on: none
- [x] T-E511E-02 [P0] qa-engineer: E511e S1/S3 — test/e433-test-first-rules.test.mjs AC13: find the lane-protocol test-ownership line by its text, not lp.split("\n")[36] (closed-range diff :627-640 and the addendum line read stay, R1); test/e443b-served-text.test.mjs A2-21: delete the §1 line count (LP_S1_LINES) and rename the title (CLAUDE.md line count stays); test/e178a-integrator-role.test.mjs: AC1 watermark check becomes "the no-tier watermark rule is in ## Output" (R13), AC15 LANE_PROTOCOL.slice(0, 400) becomes "names content/skill-integrator.md before its first ## heading"; keep the stage4Layers literal (test/e292-integrator-sop.test.mjs:109-111) | depends_on: none
