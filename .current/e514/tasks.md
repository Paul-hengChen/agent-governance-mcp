<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E514-01 [P0] qa-engineer: write E514 S1-S3 as tests in test/e514-*.test.mjs (expected-red), regenerate the eleven compose goldens (<AGC_INSTALL_ROOT> placeholder, skill-coordinator-monolith untouched) and re-measure the four context-budget caps (title == assertion == measured, bump history) | depends_on: none
- [ ] T-E514-02 [P0] sr-engineer: add the **Computed-path rm** top-level bullet (verbatim from E514 S1) to section 6 of content/const-15-core-tail.md after **Tool-internal ops**, before **Information hygiene**; S4 via node scripts/check-scenario-tests.mjs --run | depends_on: T-E514-01
