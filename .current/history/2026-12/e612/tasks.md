<!-- schema_version: 2 -->
# Tasks

## Active

- [x] T-E612-01 [P1] qa-engineer: S1–S4 tests in `test/e612-delete-design-auditor.test.mjs` (S2 handoffs and S3 design file built in temp workspaces; `test/fixtures/e612/` only if needed); expected-red manifest `qa_reports/expected-red_e612-delete-design-auditor.txt` (est. 2 files) | depends_on: none
- [x] T-E612-02 [P1] qa-engineer: load-time failures — delete the three role/gate suites; e384 and e423 drop `checkSourceCredibility` and the deleted SOP; e423 prompt count 14 (est. 5 files) | depends_on: none
- [x] T-E612-03 [P1] qa-engineer: raw-text pins on the deleted SOP and edited lines (e391, e437, e438, e439, widget-shape-spec) (est. 5 files) | depends_on: none
- [x] T-E612-04 [P1] qa-engineer: raw-text pins (pixel-perfect-design-coverage, pixel-perfect-visual-compare, skill-evolution-v3.11, e453 incl. reviewer-visual code set and role lists, feature-scope-gate) (est. 5 files) | depends_on: none
- [x] T-E612-05 [P1] qa-engineer: e425, e428 coord-01 hash, e434 (hint, codes, templates 13→12, gates, steps, mapping rows), e413 pm row index, e499 pm line count (est. 5 files) | depends_on: none
- [x] T-E612-06 [P1] qa-engineer: compose goldens, build-full set and constitution monolith, captured in a scratch copy with changes 5–6 (est. 5 files) | depends_on: none
- [x] T-E612-07 [P1] qa-engineer: compose goldens, build-lite set and hook-lite, same capture (est. 5 files) | depends_on: none
- [x] T-E612-08 [P1] qa-engineer: hook-full and coordinator monolith goldens; compose-equivalence and skill-manifest (role lists, golden) (est. 4 files) | depends_on: T-E612-06, T-E612-07
- [x] T-E612-09 [P1] qa-engineer: caps — context-budget (pm, coord, constitution caps and the design vs non-design delta floor to the measured values), e516 caps, e562 index lines (est. 3 files) | depends_on: none
- [x] T-E612-10 [P1] qa-engineer: prompt 15→14, skill-file and template counts (e178a, e466-prompt, e481, skill-frontmatter, subagent-templates) (est. 5 files) | depends_on: none
- [x] T-E612-11 [P1] qa-engineer: gate count 30→27 (error-code-contract, e26, e308, e419, e424) (est. 5 files) | depends_on: none
- [x] T-E612-12 [P1] qa-engineer: gate and step counts, transitions and mapping rows (e431, e432, e433, e448, e462) (est. 5 files) | depends_on: none
- [x] T-E612-13 [P1] qa-engineer: pipeline 16→15 steps and role lists (e509, e591, e592, e35-pipeline-order, e478) (est. 5 files) | depends_on: none
- [x] T-E612-14 [P1] qa-engineer: role lists and enums (e469, render-structure, e392, dispatch-pins, e139) (est. 5 files) | depends_on: none
- [x] T-E612-15 [P1] qa-engineer: transitions and role lists (reviewer-completed-tasks-gate, qa-flow, e446, e38 lookahead, e151 `pm:In_Progress` edge count) (est. 5 files) | depends_on: none
- [x] T-E612-16 [P1] qa-engineer: e606 reviewer-visual code set (S7, title unchanged); e607 line count 88 and fixture (S6, title unchanged); eval harness map drops design-auditor (est. 4 files) | depends_on: none
- [x] T-E612-17 [P1] sr-engineer: changes 1–2 — delete the SOP, prompt and template; drop design-auditor from `tools/role.ts` and every `tools/registry.ts` enum and the prompt entry; no test file (est. 5 files) | depends_on: T-E612-01, T-E612-02, T-E612-10, T-E612-14
- [x] T-E612-18 [P1] sr-engineer: changes 2–3 — `NEXT_ROLE_VALUES`, `PIN_ROLES`, transitions (only the two exit keys to pm, `isAgent` rejects, comments) and the mirror table; no test file (est. 4 files) | depends_on: T-E612-01, T-E612-15
- [x] T-E612-19 [P1] sr-engineer: change 4 and `ALL_AGENT_NAMES` — three gates out of the registry, helpers out of `gates/visual.ts`, source-credibility step out of the pipeline (15 steps), two BASELINE codes out of `PASS_VISUAL_SUBGATES`, kept hints and comments reworded; no test file (est. 3 files) | depends_on: T-E612-01, T-E612-05, T-E612-11, T-E612-12, T-E612-13
- [x] T-E612-20 [P1] sr-engineer: change 5 — const-01 `pass_budget` row, const-07 Baseline manifest gate and the no-silent-pass text, const-12 chain, const-13 design chain, rationale actor sites (stories at :154/:247 kept); no test file (est. 5 files) | depends_on: T-E612-03, T-E612-06, T-E612-07, T-E612-08, T-E612-09
- [x] T-E612-21 [P1] sr-engineer: change 6 and the adapter line of change 7 — coord-01 `pass_budget` clause, coord-03 row, pm Source-Credibility Gate row, reviewer-visual three rows and two word swaps, adapter build-roles line; no test file (est. 5 files) | depends_on: T-E612-04, T-E612-05, T-E612-08, T-E612-09, T-E612-16
- [x] T-E612-22 [P1] sr-engineer: change 7 docs — CLAUDE.md (14 prompts, list, 15-step, build roles), CONTRIBUTING 15-step, README, architecture, install (+ upgrade section notice); no test file (est. 5 files) | depends_on: T-E612-17, T-E612-19
- [x] T-E612-23 [P1] sr-engineer: `npm run build`, commit `dist/` (deleted prompt output removed); no test file (est. 3 files) | depends_on: T-E612-17, T-E612-18, T-E612-19
- [x] T-E612-24 [P1] sr-engineer: `docs/config.md:572`, CHANGELOG `[Unreleased]` notice, `npm run agent-map` + hand citations (`check:agent-map` exit 0); full suite green (S5); no test file (est. 3 files) | depends_on: T-E612-20, T-E612-21, T-E612-22, T-E612-23
