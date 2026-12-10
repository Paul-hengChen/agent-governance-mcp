<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E559-01 [P0] qa-engineer: tests for E559 S1–S4 in test/e559-*.test.mjs (S4 vs cut-base text, only tr.opening and tr.check7 changed); re-pin test/e481-ticket-reviewer.test.mjs SOP_COPY, S4.why, S4.checks (seven), rename S4 title/messages six→seven and update docs/tickets/E481.md:91 verification line in the same commit; write qa_reports/expected-red_e559-premise-check.txt | depends_on: none
- [ ] T-E559-02 [P0] sr-engineer: E559 S1, S2 — content/skill-ticket-reviewer.md opening line to tr.opening ("check seven things:") and add tr.check7 as item 7 after check 6, exactly per specs/e559-premise-check.md Copy / Strings | depends_on: T-E559-01
- [ ] T-E559-03 [P1] sr-engineer: E559 S3, S4 — confirm the edit is generic (no code-span "/", no E-number, no banned token) and the rest of content/skill-ticket-reviewer.md is byte-identical to the cut base; run e481, e497, e559 suites and the full suite green | depends_on: T-E559-02
