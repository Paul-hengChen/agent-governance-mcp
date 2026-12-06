<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E515-01 [P0] qa-engineer: write test/e515-handover.test.mjs — S1, S4, S5 over the e466 stand-ins; harness gains exports only; record expected-red list | depends_on: none
- [x] T-E515-02 [P0] qa-engineer: write test/e515-successor.test.mjs (S2, S3) and test/e515-state-fields.test.mjs (S6, S7); additive check in test/e466-window-state.test.mjs only if needed | depends_on: T-E515-01
- [x] T-E515-03 [P1] qa-engineer: re-baseline multi-wave wave-done drivers to S1 — test/e466-wave-done, e466-rotation, e476-origin-main-reads, e485-skip-done-waves, e488-wave-done-target | depends_on: T-E515-01
- [x] T-E515-04 [P1] qa-engineer: re-baseline test/e488-read-location and test/e490-wave-done-host to S1; in test/e505-wave-done-prs change only the assertWaveDone assertions that conflict with S1 (human ruling) | depends_on: T-E515-01
- [x] T-E515-05 [P1] qa-engineer: write test/e515-sop.test.mjs (S8, placement per spec decision 6); adjust test/e466-prompt all-facts-met pin; keep test/e493-launcher-precheck and test/e474-question-relay green under the E511 trial insert/append | depends_on: T-E515-01
- [x] T-E515-06 [P0] sr-engineer: implement S1–S7 in tools/conductor.ts (spec decisions 1–5) and rebuild dist/tools/conductor.* | depends_on: T-E515-01, T-E515-02, T-E515-03, T-E515-04
- [x] T-E515-07 [P1] sr-engineer: S8 edits to content/skill-conductor.md per spec decision 6 (Loop steps 4–5, Where it reads, The integrator gone, Limits untouched) | depends_on: T-E515-05
