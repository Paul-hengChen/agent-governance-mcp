<!-- schema_version: 2 -->
# Tasks

## Active

- [-] T-E514-01 [P0] qa-engineer: write E514 S1-S3 as tests in test/e514-*.test.mjs (expected-red), regenerate the eleven compose goldens (<AGC_INSTALL_ROOT> placeholder, skill-coordinator-monolith untouched) and re-measure the four context-budget caps (title == assertion == measured, bump history) | depends_on: none (voided: Over the task_size budget (13 files); split into T-E514-01a and T-E514-01b at integrator cut pre-review (to-lane#2))
- [x] T-E514-02 [P0] sr-engineer: add the **Computed-path rm** top-level bullet (verbatim from E514 S1) to section 6 of content/const-15-core-tail.md after **Tool-internal ops**, before **Information hygiene**; S4 via node scripts/check-scenario-tests.mjs --run | depends_on: T-E514-01a, T-E514-01b
- [x] T-E514-01a [P0] qa-engineer: write E514 S1-S3 as tests in test/e514-*.test.mjs (expected-red) and list them in qa_reports/expected-red_e514-no-shell-rm-rule.txt | depends_on: none
- [x] T-E514-01b [P0] qa-engineer: regenerate the eleven compose goldens (<AGC_INSTALL_ROOT> placeholder, skill-coordinator-monolith untouched) and re-measure the four context-budget caps (title == assertion == measured, bump history); add them to the expected-red list | depends_on: T-E514-01a
