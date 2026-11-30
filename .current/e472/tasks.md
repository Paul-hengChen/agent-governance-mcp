<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E472-01 [P0] qa-engineer: write S1, S2 (docs/tickets/E472.md) as tests on the composed integrator prompt in test/e472-*.test.mjs — byte-pin spec Copy sop.s6-step3.new once, sop.s6-step3.old gone, skill-integrator.md stays 269 lines, no bare ticket id in the new line; list them in qa_reports/expected-red_e472-integrator-merge.txt | depends_on: none
- [x] T-E472-02 [P0] sr-engineer: S1 — replace content/skill-integrator.md Stage 6 step 3 in place (same single line, 269 lines kept) with spec Copy sop.s6-step3.new minus its clean-status sentence: auto-merge only under waveDoneAt merged; under pr-open no gh pr merge --auto, the human merges, wave-done once the PR is open | depends_on: T-E472-01
- [x] T-E472-03 [P0] sr-engineer: S2 — insert the clean-status sentence into Stage 6 step 3 (wait until the PR's checks have started, run the same gh pr merge --auto --merge once more, refused again -> stop and tell the human, no other merge command) so the line equals sop.s6-step3.new byte-exact; full suite green, nothing outside allowed files | depends_on: T-E472-02
