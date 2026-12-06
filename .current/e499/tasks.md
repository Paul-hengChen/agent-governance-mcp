<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E499-01a [P0] qa-engineer: write E499 S1–S6 as tests in test/e499-*.test.mjs and re-pin frozen copies to the new text (e425 AC1/AC2/AC6, e428 AC5/AC12 hash, e482 S1, e497 S2 per R5, e118 AC7 cap by exact bytes); list all in qa_reports/expected-red_e499-batch-rebaseline.txt (spec: specs/e499-batch-rebaseline.md) | depends_on: none
- [ ] T-E499-01b [P0] qa-engineer: regenerate six compose goldens (build-full-{nondesign,design}{,-fd}, hook-full, constitution-monolith; AGC_INSTALL_ROOT placeholder) and re-measure skill-pm + three AC8 context-budget caps exactly (title == assertion == measured, bump history); add to expected-red manifest | depends_on: T-E499-01a
- [ ] T-E499-02 [P0] sr-engineer: apply tf.rebaseline, lp.rebaseline, lp.override, int.rebaseline, pm.rebaseline, cr.rebaseline, const.cut verbatim from docs/tickets/E499.md at their anchors in docs/ticket-format.md, docs/lane-protocol.md, content/skill-integrator.md, content/skill-pm.md, content/skill-code-reviewer.md, content/const-08-chain-31-mid.md | depends_on: T-E499-01a, T-E499-01b
