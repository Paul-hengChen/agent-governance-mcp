<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E516-01 [P0] qa-engineer: write S1-S5 of docs/tickets/E516.md as new tests in test/e516-*.test.mjs (anchor-based; no line number, whole-file/golden hash, cap value or full-golden pin) and list them in qa_reports/expected-red_e516-spec-workshop-git-grant.txt | depends_on: none
- [-] T-E516-02 [P0] qa-engineer: re-pin the ticket's readers (e178a :257, e492 S4 :186-192, e428 :143-144 and the :173 hash over the new-line-34 base, e445 :63, e462 :185), regenerate the 11 compose goldens with the AGC_INSTALL_ROOT stand-in, set the five context-budget caps to the re-measured size with zero headroom; add them to the expected-red manifest (spec test-impact plan 1-6) | depends_on: T-E516-01 (voided: Over the task_size budget (17 files); split into T-E516-02a and T-E516-02b per the integrator's cut pre-review)
- [x] T-E516-03 [P0] sr-engineer: content/const-15-core-tail.md line 15, replace the clause '; every other role stays on the base list.' with const.sw-namespace from the ticket's Copy / Strings (S1, S2, S5 constitution caps) | depends_on: T-E516-02a, T-E516-02b
- [x] T-E516-04 [P0] sr-engineer: content/skill-spec-workshop.md line 34, replace the last Outputs bullet with sop.sw-outputs-last from the ticket's Copy / Strings, byte for byte (S3, S4, S5 AC21 cap) | depends_on: T-E516-02a, T-E516-02b
- [x] T-E516-02a [P0] qa-engineer: re-pin the five reader tests (e178a :257, e492 S4 :186-192, e428 :143-144 and the :173 hash over the new-line-34 base, e445 :63, e462 :185); add them to the expected-red manifest | depends_on: T-E516-01
- [x] T-E516-02b [P0] qa-engineer: regenerate the 11 compose goldens with the AGC_INSTALL_ROOT stand-in and set the five context-budget caps to the re-measured size with zero headroom; add them to the expected-red manifest | depends_on: T-E516-01
