<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E511F-01 [P0] qa-engineer: rewrite e285 AC-E285-5 (watermark bullet inside ## Output, drop ends-with), e286 AC5 (drop last-section, keep exactly-once, rename title), e290 AC-E290-2 (eight headings in order, gaps allowed, rename title); record no-new-test / no-expected-red note (spec: specs/e511f-last-line-pins.md) | depends_on: none
- [ ] T-E511F-02 [P1] sr-engineer: confirm nothing to build (test-only); run S1 and S3 on the committed tree | depends_on: T-E511F-01
- [ ] T-E511F-03 [P1] code-reviewer: judge S1-S3; write ## Reverse check per S2 in review_reports/review_T-E511F-*.md | depends_on: T-E511F-02
