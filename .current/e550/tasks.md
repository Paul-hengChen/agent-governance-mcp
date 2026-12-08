<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E550-01 [P0] qa-engineer: E550 S1, S2, S5 — new test/e550-relaunch-after-sendback.test.mjs (relaunch after a reply, close refusal, other refusals, argv usage errors, pre-change state loads, old report does not re-finish a one-ticket lane); re-baseline test/e465-config.test.mjs S7 usage/header; write qa_reports/expected-red_e550-relaunch-after-sendback.txt (spec specs/e550-relaunch-after-sendback.md) | depends_on: none
- [ ] T-E550-02 [P0] qa-engineer: E550 S3 — new test/e550-rules-text.test.mjs (e550.sop once as its own 5a paragraph in content/skill-integrator.md; e550.lp as a frozen literal, never reading docs/lane-protocol.md); fill test names into the ticket's verification lines | depends_on: T-E550-01
- [ ] T-E550-03 [P0] sr-engineer: E550 S1, S2, S5 — tools/lane-launch.ts: --relaunch &lt;lane&gt; argv + LANE_LAUNCH_USAGE, relaunch step (checks 1-7, closeWindow, render with recorded base + e550.prompt, session with relaunch field), OUT lines/refusals, isRecord, one-ticket floor rule in probeFinished, resume carries relaunch; npm run build, commit dist/tools/lane-launch.* | depends_on: T-E550-01
- [ ] T-E550-04 [P1] sr-engineer: E550 S3, S4, S5 — insert e550.sop into content/skill-integrator.md 5a and e550.lp into docs/lane-protocol.md §3 批次 lane verbatim; scripts/lane-launch.mjs header (e550.header-usage, e550.header-relaunch); run S4's command and the full suite last | depends_on: T-E550-02, T-E550-03
