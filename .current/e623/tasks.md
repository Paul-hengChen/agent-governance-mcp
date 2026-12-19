<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E623-01 [P0] qa-engineer: rewrite the geometric-density item in test/fixtures/e611/design-extract-body.txt to the S2 text (sentence "The extraction only **flags**; PM owns the split decision (`skill-pm` Geometric-Density Split Gate)."; no .current/feature-split.md clause; flag in the surface's Visual Baselines row notes cell, or ## Layout / Canvas for a surface with no Visual Baselines row; no Source manifest / Out of Scope); write qa_reports/expected-red_e623-design-auditor-leftovers.txt (S1–S3 command scenarios, no new test file) | depends_on: none
- [ ] T-E623-02 [P0] sr-engineer: S1 — replace the upstream-owner sentence in the Visual Widgets paragraph of docs/design-format.md with "spec-workshop's design file is the upstream owner because the design source carries the component names."; no other sentence changes | depends_on: T-E623-01
- [ ] T-E623-03 [P0] sr-engineer: S2+S3 — rewrite the geometric-density item of .claude/skills/agc-design-extract/SKILL.md so tail -n +6 is byte-identical to the T-E623-01 fixture (never edit the fixture); then S4: npm test green | depends_on: T-E623-01
