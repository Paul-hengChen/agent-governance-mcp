# Agent map

A map of the agc server for agents that discuss a change. The generated blocks come from the compiled registries: never edit them by hand, run `npm run agent-map` after a registry change. `npm run check:agent-map` checks the blocks, the citations and the rulings index.

## Tools

Every `TOOL_REGISTRY` entry, in registry order.

<!-- agent-map:generated:tools -->
- tw_get_state
- tw_update_state
- tw_get_next_task
- tw_complete_task
- tw_add_task
- tw_rollback_task
- tw_void_task
- tw_detect_drift
- tw_sync
- tw_switch_role
- tw_index_prd
- tw_clear_prd_chunks
- tw_gate_stats
<!-- /agent-map:generated -->

## Prompts

Every `PROMPT_REGISTRY` entry: prompt id, skill file, and whether `tw_switch_role` can load that skill file.

<!-- agent-map:generated:prompts -->
- sr-engineer — skill-sr-engineer.md — tw_switch_role: yes
- pm — skill-pm.md — tw_switch_role: yes
- qa-engineer — skill-qa-engineer.md — tw_switch_role: yes
- teamwork — skill-coordinator.md — tw_switch_role: yes
- teamwork-lite — skill-coordinator-lite.md — tw_switch_role: no
- architect — skill-architect.md — tw_switch_role: yes
- code-reviewer — skill-code-reviewer.md — tw_switch_role: yes
- integrator — skill-integrator.md — tw_switch_role: no
- spec-workshop — skill-spec-workshop.md — tw_switch_role: yes
- conductor — skill-conductor.md — tw_switch_role: no
- ticket-reviewer — skill-ticket-reviewer.md — tw_switch_role: yes
<!-- /agent-map:generated -->

## Gates

Every `GATE_REGISTRY` entry: error code, producer, arm condition.

<!-- agent-map:generated:gates -->
- AGENT_ID_REQUIRED — validateTransition — always (validateTransition step 1)
- TRANSITION_REJECTED — validateTransition — always (validateTransition step 4)
- REVIEW_ROUND_EXCEEDED — validateTransition — always (validateTransition step 2)
- HOP_CAP_EXCEEDED — validateTransition — opt-in (counter present)
- SR_RETURN_CAP_EXCEEDED — validateTransition — opt-in (counter present)
- CUT_APPROVAL_REQUIRED — orchestrator — unconditional; FileHandoffStorage only; the scope-decision part only when the design file is armed (mode != no-design)
- EXTERNAL_REFS_UNRESOLVED — orchestrator — unconditional; FileHandoffStorage only; fires iff >=1 external_refs entry state==unresolved
- FEATURE_LEASE_HELD — orchestrator — isFeatureLeaseHeld(prevState, incoming active_feature, now, LEASE_TTL_MIN)
- MISSING_EVIDENCE — orchestrator — hasPassEvidenceInFile(completed_tasks).missing non-empty (file mode) / hasEvidence(completed_tasks).missing non-empty (SQLite)
- QA_COMPLETION_EVIDENCE_MISSING — orchestrator — agent_id === resolveJudgeReport().judge && newly-added completed ids non-empty && hasEvidenceInFile(newIds).missing non-empty; FileHandoffStorage only
- MISSING_REVIEW_EVIDENCE — orchestrator — agent_id === resolveJudgeReport().judge && status === PASS && hasCodeReviewEvidence(reviewScopeIds).missing non-empty; FileHandoffStorage only
- EXPECTED_RED_DIFF_MISSING — orchestrator — hasExpectedRedManifest().present (file-mode only)
- REPRO_MANIFEST_MISSING — orchestrator — prevState.dispatch_mode === bugfix on the sr -> code-reviewer edge, or the qa -> sr edge without a no-new-test record (hasNoNewTestRecord); FileHandoffStorage only
- VISUAL_BASELINES_REQUIRED — orchestrator — armCheck.required && !visualGate.present
- VISUAL_EVIDENCE_MISSING — orchestrator — visualGate.present
- VISUAL_WIDGETS_UNVERIFIED — orchestrator — hasUncheckedWidgets
- VISUAL_ASSERTIONS_REQUIRED — orchestrator — armCheck.required && !designDeclaresStructuralAssertions
- VISUAL_REPORT_INCOMPLETE — orchestrator — validateVisualReports.ok === false
- VISUAL_PROVENANCE_MISSING — orchestrator — checkVisualProvenance (opt-in)
- PIXEL_GATE_ATTESTATION_MISSING — orchestrator — checkPixelGateAttestation (opt-in)
- REVIEW_VERDICT_STATUS_MISMATCH — orchestrator — agent_id=code-reviewer && review_verdict present
- NON_JUDGE_COMPLETED_TASKS_REJECTED — orchestrator — agent_id present && agent_id !== "code-reviewer" && completed_tasks.length > 0
- NON_REVIEWER_VERDICT_REJECTED — orchestrator — FileHandoffStorage && review_verdict present && agent_id present && agent_id !== "code-reviewer"; no prevTuple/nextTuple edge exemption (E435)
- QA_REVIEW_TARGET_REQUIRED — orchestrator — qa_review present && agent_id=code-reviewer && status in {PASS, FAIL}
- AC_EXECUTION_LOG_MISSING — orchestrator — hasProofAnnotatedAC().armed (file-mode only)
- PASS_TASKS_INCOMPLETE — orchestrator — status=PASS && featureLaneLedger().armed && listOpenFeatureTasks() non-empty; FileHandoffStorage only
- DISPATCH_PIN_TIER_REJECTED — tool-boundary — zod z.enum on each dispatch_pins value (tools/registry.ts UpdateStateArgs); runs before UPDATE_STATE_GATE_PIPELINE
<!-- /agent-map:generated -->

## Update-state pipeline

The steps of `UPDATE_STATE_GATE_PIPELINE`, in order, each with its error codes.

<!-- agent-map:generated:pipeline -->
- TRANSITION_VALIDATION — AGENT_ID_REQUIRED, TRANSITION_REJECTED, REVIEW_ROUND_EXCEEDED, HOP_CAP_EXCEEDED, SR_RETURN_CAP_EXCEEDED
- FEATURE_LEASE — FEATURE_LEASE_HELD
- CUT_APPROVAL_REQUIRED — CUT_APPROVAL_REQUIRED
- EXTERNAL_REFS_UNRESOLVED — EXTERNAL_REFS_UNRESOLVED
- REPRO_MANIFEST_MISSING — REPRO_MANIFEST_MISSING
- REVIEW_VERDICT_STATUS_MISMATCH — REVIEW_VERDICT_STATUS_MISMATCH, NON_REVIEWER_VERDICT_REJECTED
- NON_JUDGE_COMPLETED_TASKS_REJECTED — NON_JUDGE_COMPLETED_TASKS_REJECTED
- QA_REVIEW_RECORD — QA_REVIEW_TARGET_REQUIRED
- QA_COMPLETION_EVIDENCE_MISSING — QA_COMPLETION_EVIDENCE_MISSING
- PASS_TASKS_INCOMPLETE — PASS_TASKS_INCOMPLETE
- PASS_MISSING_EVIDENCE — MISSING_EVIDENCE
- PASS_VISUAL_SUBGATES — VISUAL_BASELINES_REQUIRED, VISUAL_EVIDENCE_MISSING, VISUAL_WIDGETS_UNVERIFIED, VISUAL_ASSERTIONS_REQUIRED, VISUAL_REPORT_INCOMPLETE, VISUAL_PROVENANCE_MISSING, PIXEL_GATE_ATTESTATION_MISSING
- PASS_EXPECTED_RED_DIFF — EXPECTED_RED_DIFF_MISSING
- PASS_AC_EXECUTION_LOG — AC_EXECUTION_LOG_MISSING
- MISSING_REVIEW_EVIDENCE — MISSING_REVIEW_EVIDENCE
<!-- /agent-map:generated -->

## Prompt composition

Constitution fragments per flag combination, then coordinator fragments per host profile (`other` is every host but claude-code).

<!-- agent-map:generated:composition -->
- constitution chain=false design=false: const-01-core-head.md, const-03-core-surgical.md, const-05-core-standards.md, const-15-core-tail.md
- constitution chain=false design=true: const-01-core-head.md, const-02-design-mvp.md, const-03-core-surgical.md, const-04-design-surgical.md, const-05-core-standards.md, const-15-core-tail.md
- constitution chain=true design=false: const-01-core-head.md, const-03-core-surgical.md, const-05-core-standards.md, const-06-chain-31-head.md, const-08-chain-31-mid.md, const-10-chain-31-tail.md, const-12-chain-r10-s4.md, const-14-chain-end.md, const-15-core-tail.md
- constitution chain=true design=true: const-01-core-head.md, const-02-design-mvp.md, const-03-core-surgical.md, const-04-design-surgical.md, const-05-core-standards.md, const-06-chain-31-head.md, const-07-design-chain-gates.md, const-08-chain-31-mid.md, const-09-design-chain-vround.md, const-10-chain-31-tail.md, const-11-design-chain-32.md, const-12-chain-r10-s4.md, const-13-design-chain-s4.md, const-14-chain-end.md, const-15-core-tail.md
- skill-coordinator.md host=claude-code: coord-01-core-head.md, coord-02-host-dispatch.md, coord-03-core-fallback.md, coord-04-host-watermark.md, coord-05-core-visual-drift.md, coord-06-host-token.md, coord-07-core-sop.md
- skill-coordinator.md host=other: coord-01-core-head.md, coord-03-core-fallback.md, coord-05-core-visual-drift.md, coord-07-core-sop.md
<!-- /agent-map:generated -->

## Artifact genealogy

One entry per artifact: **writer**; **sections → readers**, each reader with its source; **checked by** (gate or script); **deleted**; **instance** to open (`git show <sha>:<path>` for a history instance); **mode** where file and SQLite storage differ. Gate codes are in the generated Gates block.

- **Discussion record** `docs/discussions/<date>-<topic>.md`. Writer: spec-workshop only (`content/skill-spec-workshop.md:31`). Sections: current state; `## Rulings` (`| # | date | question | ruling | replaces |`); wave table; ticket-review line; approval table (`content/skill-spec-workshop.md:31-36`). Readers: ticket-reviewer, every fact and ruling (`content/skill-ticket-reviewer.md:12`, `content/skill-ticket-reviewer.md:18-19`); integrator, the wave table at fan-out (`content/skill-integrator.md:79`); this map's Rulings index. Checked by: `fanout.mjs waves` on the wave table (`tools/fanout-waves.ts:83`); `npm run check:agent-map` on each cited ruling id (`scripts/check-agent-map.mjs:110,129`). Deleted: never. Instance: `docs/discussions/2026-12-10-agent-architecture-map.md`.
- **Ticket file** `docs/tickets/<id>.md` (directory = `ticketDir`, `tools/config.ts:384`). Writer: spec-workshop only (`content/skill-spec-workshop.md:32`); for an agent ruling the integrator copies in the file that the spec-workshop subagent wrote (`docs/unattended-mode.md`); its `status` also by a lane role at a stop and by the integrator for `stopped — waiting on <id>` and, once `<id>` is resolved, back to `not started` (`docs/lane-protocol.md:67,70`). Sections (`docs/ticket-format.md:8-10`): field block, `status` values `docs/ticket-format.md:49`, `docs/ticket-format.md:276-278` → lane launcher (`tools/lane-launch.ts:435-437`), batch summary (`scripts/batch-summary.mjs:8-9`); `## Context` → ticket-reviewer (`content/skill-ticket-reviewer.md:12`); `## Scenarios` + `## Added during build` → architect (`content/skill-architect.md:29`), qa-engineer (`content/skill-qa-engineer.md:28`), sr-engineer (`content/skill-sr-engineer.md:17`), code-reviewer (`content/skill-code-reviewer.md:11`); `## Open question` → integrator and human at a stop (`docs/lane-protocol.md:67`). Checked by: `check-tickets.mjs` (`tools/ticket-file.ts`); the PASS ticket-acceptance check through the spec's `Ticket:` line (`gates/ac-execution.ts:186,244`). Deleted: never. Instance: `docs/tickets/E560.md`.
- **Wave table and fan-out manifest**. Wave table `| wave | ticket | depends on |` in the record, writer spec-workshop (`content/skill-spec-workshop.md:36`). Manifest `specs/fanout-<feature>.md`, writer integrator Stage 1, human approval Stage 2 (`content/skill-integrator.md:79`, `content/skill-integrator.md:81-83`). Manifest sections: `base:` / `target:` header; `## Lanes` (lane, 票, branch, worktree, 擁有, 禁止, 範圍切線, 相依, 波次, approval); `## Decisions`. Readers: `fanout.mjs validate` / `render` (`tools/fanout-manifest.ts:728-730`); lane launcher, 波次 + 相依 + a `人類` Decisions row (`tools/lane-launch.ts:389-398`); conductor (`tools/conductor.ts:267`); a lane's `check --cut` (`tools/fanout-manifest.ts:2403`); manifest-tier cut approval (`content/const-08-chain-31-mid.md:3`). Checked by: `fanout.mjs waves` compares the two (`tools/fanout-waves.ts:207-225`). Deleted: by the integrator at Stage 1 of the next fan-out, in the commit that writes the new manifest, once its status line reads `狀態：已結案` (`content/skill-integrator.md:79`; closed test `isManifestClosed`, `tools/fanout-manifest.ts:1013-1020`); a manifest whose status line names a next wave is kept; with `"knowledge": "local"` it is deleted from the primary checkout's `specs/`. Closed by its status line at Stage 6 (`content/skill-integrator.md:193`). Instance: `git show beb8be3a:specs/fanout-agent-architecture-map.md`.
- **Feature spec** `specs/<feature>.md`. Writer: pm (`content/skill-pm.md:10`). Sections, the Spec Schema (`content/skill-pm.md:13-29`), and their readers:
  - Problem Statement, User Stories, Out of Scope: no longer in the core Spec Schema; a spec carries them only when the pm role guide adds them; read with the whole spec by architect (`content/skill-architect.md:29`), sr-engineer (`content/skill-sr-engineer.md:17`), code-reviewer (`content/skill-code-reviewer.md:11`).
  - Acceptance Criteria: the only section that a ticket reduces to a `Ticket:` line plus scenario ids (`content/skill-pm.md:15`); otherwise ACs with `proof:` lines. Read by the AC Execution Log gate (`gates/ac-execution.ts:42,186`), code-reviewer AC Completeness (`content/skill-code-reviewer.md:21`), qa-engineer when no ticket exists (`content/skill-qa-engineer.md:28`).
  - Copy / Strings, Visual Tokens: code-reviewer's copy and token audits (`content/skill-code-reviewer.md:74-75`).
  - Visual Widgets, Visual Structural Assertions: copied from the design doc; sr-engineer and the gates read `design/<feature>.md` instead (`content/skill-sr-engineer.md:14`, `gates/visual.ts:279-284`).
  - Dependencies / Prerequisites: no section-specific reader; read with the whole spec.
  - Cut: the lane's `check --cut` (`tools/fanout-manifest.ts:2232`).
  - pm's own sections outside the schema: Gate Summary (`content/skill-pm.md:53`), a PM probe, and in some specs a Mechanism block (`git show 8b5ab4ed:specs/e552-resume-ruled-ticket.md`, lines 26, 91).
  Checked by: AC_EXECUTION_LOG_MISSING arm; `check --cut`. Mode: in SQLite mode `tw_index_prd` chunks it by heading (`tools/rag.ts:48`). Deleted: a spec the lane added (a file directly under `specs/` that a non-merge commit on the lane branch added after the recorded fork point, never `specs/fanout-*.md`; `bin/agc-init.mjs:2078-2080`, `bin/agc-init.mjs:2725-2749`) is removed with `git rm` at `agc feature finish --shipped`, in the commit on `--base` (`bin/agc-init.mjs:3634-3642`), and at `--abandoned`, in one commit on the kept branch (`bin/agc-init.mjs:3701-3702`, `bin/agc-init.mjs:2364-2382`); with `"knowledge": "local"` it is not copied back (`bin/agc-init.mjs:2107,2112`). Instance: `git show 6dc9abe9:specs/e560-agent-map-content.md`.
- **Architecture spec** `specs/<feature>-architecture.md` (optional hop). Writer: architect; sections in its Artifact Schema (`content/skill-architect.md:9-24`), among them the Baseline Reachability Matrix; Sequence Diagram and Decision Records are carried only when the architect role guide adds them. Readers: qa-engineer (`content/skill-architect.md:34`), sr-engineer (`content/skill-sr-engineer.md:17`), code-reviewer's Architecture line (`content/skill-code-reviewer.md:24`). Checked by: no gate. Deleted: as the feature spec when the lane added it (`bin/agc-init.mjs:2078-2080`). Instance: `git show 8f308947:specs/e443b-lane-launcher-architecture.md`.
- **Task ledger** `.current/<lane>/tasks.md`, plus root `tasks.md` as history index. Writers: `tw_add_task` by pm (`content/skill-pm.md:11`); `tw_complete_task`, judge only (`tools/tasks.ts:56-58`); `tw_rollback_task`, `tw_void_task`, `tw_sync`; root `## Closed Lanes` by `agc feature finish` (`bin/agc-init.mjs:1163-1164`). Sections: per-feature checkbox rows. Readers: `tw_get_next_task`; `tw_detect_drift` (`tools/drift.ts`); PASS_TASKS_INCOMPLETE (`gates/open-tasks.ts:14,27`); code-reviewer, task ids (`content/skill-code-reviewer.md:14`). Deleted: moved to `.current/history/<YYYY-MM>/<lane>/` at finish (`bin/agc-init.mjs:1161-1162`). Mode: SQLite `tasks` table (`tools/storage-sqlite.ts:69`). Instance: `.current/history/2026-12/e559/tasks.md`.
- **Handoff** `.current/<lane>/handoff.md`. Writer: `tw_update_state` only, through the pipeline (`tools/handoff-orchestrator.ts:207`); integrator, spec-workshop, conductor and ticket-reviewer never write it. Main fields (`tools/handoff-types.ts:30-57`) and readers: `status` / `last_agent` / `next_role` → transition check (`tools/transitions.ts:84`) and coordinator routing (`content/coord-03-core-fallback.md:25`); `review_round` / `hop_count` / `sr_return_count` → caps (`tools/transitions.ts:209-211`); `scope_decision` / `cut_approved` / `external_refs` → build-entry gates; `external_refs` also → architect's external-reference check (`content/skill-architect.md:31`); `dispatch_pins` → the dispatched role's tier (`content/coord-02-host-dispatch.md:8`); `completed_tasks` / `evidence_schema` → PASS evidence gates; `pending_notes` → the next role. Also read by `tw_get_state`, lane status (`tools/lane-status.ts`) and the lane registry (`tools/lane-registry.ts`). Deleted: moved to history at finish (`bin/agc-init.mjs:1161-1162`). Mode: SQLite `handoff_state` row (`tools/storage-sqlite.ts:51`); several fields are file-mode only (field docs in `tools/registry.ts`). Instance: `.current/history/2026-12/e559/handoff.md`.
- **`qa_reports/*`**. Writers: qa-engineer, `tests_<feature>.md`, `expected-red_<feature>.txt` (`content/skill-qa-engineer.md:44-46`), `no-new-test_<feature>.txt` (`content/skill-qa-engineer.md:47`); sr-engineer appends its reproduction test on a bug ticket with a no-new-test record (`content/skill-sr-engineer.md:16`); the server writes the judge report `review_<id>.md` from code-reviewer's PASS / FAIL fields (`gates/qa-review.ts:24,288`, `content/skill-code-reviewer.md:16`). Sections and readers: tests report (Scenario → Test Map, Open Interface Details, Red Reasons, Visual Checks) → sr-engineer (`content/skill-sr-engineer.md:17`), code-reviewer (`content/skill-code-reviewer.md:11`); expected-red lines → REPRO_MANIFEST_MISSING and EXPECTED_RED_DIFF_MISSING (`gates/expected-red.ts:35,63`); judge report (round heading, `suite-result:` line, `## Expected-Red Diff`, `## AC Execution Log`) → MISSING_EVIDENCE and QA_COMPLETION_EVIDENCE_MISSING (`gates/qa-review.ts:171,194`), drift evidence lookup (`tools/evidence-lookup.ts`), batch summary (`scripts/batch-summary.mjs:7`). Deleted: the tracked files named with the ticket id, plus those the lane's own non-merge commits added after the recorded fork point (name match only with no fork point record), with `git rm` at `agc feature finish --shipped` on `--base` (`bin/agc-init.mjs:2678-2693`, `bin/agc-init.mjs:2695-2719`, `bin/agc-init.mjs:3636-3642`) and at `--abandoned` in one commit on the kept branch, where git-ignored ones go with the worktree (`bin/agc-init.mjs:3732-3734`, `bin/agc-init.mjs:2364-2382`). Mode: SQLite `reports` table (`tools/storage-sqlite.ts:84`). Instances: `2a532143:qa_reports/tests_e559-premise-check.md`, `2a532143:qa_reports/expected-red_e559-premise-check.txt`, `2a532143:qa_reports/review_T-E559-01.md`.
- **`review_reports/*`** `review_<task-id>.md`. Writer: code-reviewer, append-only rounds (`content/skill-code-reviewer.md:13-15`). Sections: `## Round N — <verdict> — by code-reviewer`, then Summary, AC Completeness, Correctness, Quality, Architecture, Security, Performance, Verdict, one line each since E557 (`content/skill-code-reviewer.md:18-29`). Readers: MISSING_REVIEW_EVIDENCE (`gates/code-review.ts:34`); sr-engineer in a review round (`content/skill-sr-engineer.md:38`). Deleted: as `qa_reports/*`. Mode: SQLite `code_review_reports` table (`tools/storage-sqlite.ts:97`). Instance: `2a532143:review_reports/review_T-E559-01.md`.
- **`design/<feature>.md`**. Writer: spec-workshop with the human, named by the ticket's `design` field (`content/skill-spec-workshop.md:33`, `docs/design-format.md:5-13`), with the exported baseline images in `design/<name>/` and the exported assets in `design/<name>/assets/` (`content/skill-spec-workshop.md:34`). Sections: Mode, Layout / Canvas, Copy / Strings, Visual Tokens, Visual Widgets, Visual Baselines, Visual Structural Assertions, Asset manifest (`docs/design-format.md:19-91`). Readers: ticket-reviewer, against the design source (`content/skill-ticket-reviewer.md:12,19`); pm copies tables into the spec (`content/skill-pm.md:41`); sr-engineer pre-flight (`content/skill-sr-engineer.md:12-15`); qa-engineer reading step (`content/skill-qa-engineer.md:28`) and visual checks (`content/skill-qa-engineer.md:35`). Checked by: Mode arms the visual gates (`gates/visual.ts:43`); assertions (`gates/visual.ts:279`); `agc feature start`, on the base, for every open ticket that names it (`bin/agc-init.mjs:1849-1888`). Deleted: never by default; `agc eject --purge-knowledge` offers it (`bin/agc-init.mjs:3779-3782`). Mode: file only. Instance: none in this repository's history (no design-armed feature); the reading code `gates/visual.ts:22`.
- **Sidecars `.current/<lane>/*.jsonl`** (`tools/lane-paths.ts:12-21`), JSON lines, no sections, file mode only, moved to history at finish:
  - `telemetry.jsonl`: one line per gate rejection, by `tw_update_state` (`tools/handoff-orchestrator.ts:122`, `tools/telemetry.ts:24`); read by `tw_gate_stats` (`tools/gate-stats.ts:220`).
  - `metrics.jsonl`: one line per finished feature at the judge's PASS write, field `version` (`tools/metrics.ts:5`, `tools/handoff-orchestrator.ts:1169`); read by `tw_gate_stats` (`tools/gate-stats.ts:290`), lane registry (`tools/lane-registry.ts:56`).
  - `usage.jsonl`: token usage from the opt-in SubagentStop hook (`bin/agent-governance-usage-hook.mjs:138`); read by the coordinator's token brake (`content/coord-06-host-token.md:7`) and cost retrospective (`content/coord-06-host-token.md:3`); `tools/usage-accounting.ts:39` is a library reader, not wired to a tool.
  - `dispatch.jsonl`: one line per `dispatch_mechanism` write (`tools/handoff-orchestrator.ts:1141`, `tools/dispatch-log.ts:25`); no code reader.
  Instance: `.current/history/2026-12/e559/dispatch.jsonl`.
- **`exemptions.json`** `.current/exemptions.json`, not a lane file (`tools/lane-paths.ts:11`). Writer: the human, the only exemption channel (`tools/exemptions.ts:28`, `content/const-05-core-standards.md:7`). Sections: per-gate exemption entries. Readers: `loadExemptions` (`tools/exemptions.ts:27-28`), shown by `tw_get_state` (`tools/handoff-parse.ts:390-398`); per-gate exemption metadata in `gates/registry.ts`. Deleted: never by agc. Mode: file. Instance: no tracked or history copy; the reading code `tools/exemptions.ts:27`.
- **`.config.json`** `.current/.config.json`. Writers: `agc init` (`bin/agc-init.mjs:23,399`), then the human; keys in `docs/config.md:21`. Reader: `loadConfig` (`tools/config.ts:363`), e.g. `ticketDir` (`tools/config.ts:384`), `waveDoneAt` (`tools/config.ts:388`), `architectureMap` → the map index in the spec-workshop, ticket-reviewer and pm prompts (`tools/config.ts:406`, `prompts/build.ts:132`), `cutApprovalAutoTier` → launcher (`tools/lane-launch.ts:395`), `tokenBudgetPerFeature` → token brake (`content/coord-06-host-token.md:7`). Deleted: never; copied into a lane at `feature start` when ignored (`docs/install.md:265`). Instance: `.current/.config.json`.

## Role responsibilities

Three role maps differ: `PROMPT_REGISTRY` (`tools/registry.ts:991`, the generated Prompts block), `tw_switch_role`'s `ROLE_SKILL_MAP` (`tools/role.ts:18-27`), and the `agent_id` roles of `ALLOWED_TRANSITIONS` (`tools/transitions.ts:84-165`). Prompt-only: teamwork-lite, integrator, conductor. `tw_switch_role` but no `agent_id`: coordinator (prompt id `teamwork`), ticket-reviewer, spec-workshop. Fields: what the role's `tw_update_state` writes. Gates: beyond TRANSITION_VALIDATION and FEATURE_LEASE, which check every write.

- **pm** — entry: first chain role (`tools/transitions.ts:85-88`) or re-entry after Blocked / FAIL. Reads: ticket, research, design (`content/skill-pm.md:41`). Produces: spec, ledger tasks (`content/skill-pm.md:10-11`). Fields: `active_feature`, `scope_decision`, `cut_approved` (not when Task-dispatched), `external_refs`, `dispatch_mode`, `next_role` (`content/skill-pm.md:47`). Gates on the build-entry edge: CUT_APPROVAL_REQUIRED (file only; also requires the scope decision when design-armed) and EXTERNAL_REFS_UNRESOLVED (file only). SOP: `content/skill-pm.md`.
- **architect** — entry: after pm, optional (`tools/transitions.ts:95-100`). Reads: spec, ticket scenarios (`content/skill-architect.md:29`), `external_refs` (`content/skill-architect.md:31`). Produces: architecture spec. Fields: `next_role=qa-engineer` (`content/skill-architect.md:34`). Gates: none beyond the two. SOP: `content/skill-architect.md`.
- **qa-engineer** — entry: after pm / architect. Reads: ticket scenarios (`content/skill-qa-engineer.md:28`). Produces: tests, tests report, expected-red (`content/skill-qa-engineer.md:44-46`) or no-new-test record (`content/skill-qa-engineer.md:47`). Fields: claim write, then `next_role=sr-engineer` (`content/skill-qa-engineer.md:26,50`). Gates: REPRO_MANIFEST_MISSING on sr-engineer's first write after the hand-off; SR_RETURN_CAP_EXCEEDED on claiming a return. SOP: `content/skill-qa-engineer.md`.
- **sr-engineer** — entry: after qa-engineer, or after code-reviewer FAIL. Reads: spec, architecture, ticket, tests report (`content/skill-sr-engineer.md:17`). Produces: implementation, on a bug ticket with a no-new-test record, the reproduction test's expected-red line (`content/skill-sr-engineer.md:16`). Fields: `next_role=code-reviewer`, `dispatch_mechanism`. Gates: REPRO_MANIFEST_MISSING (on its claim, step 1a; on a bug ticket, on code-reviewer's claim of its hand-off), NON_JUDGE_COMPLETED_TASKS_REJECTED, HOP_CAP_EXCEEDED. SOP: `content/skill-sr-engineer.md`.
- **code-reviewer** — entry: after sr-engineer. Reads: diff, ticket, spec, architecture, qa data (`content/skill-code-reviewer.md:11`). Produces: review report; judge report via fields (`content/skill-code-reviewer.md:13-16`). Fields: PASS / FAIL, `review_verdict`, `completed_tasks`, `review_task_ids`, `qa_review`, `qa_suite_result`, `expected_red_diff`, `ac_execution_log`; `tw_complete_task`. Gates: every PASS step of the pipeline; REVIEW_ROUND_EXCEEDED. SOP: `content/skill-code-reviewer.md`.
- **teamwork** (coordinator) — entry: the human invokes the prompt. Reads: `tw_get_state`, `tw_detect_drift`. Produces: dispatches. Fields: same-tuple amendment with `dispatch_pins` (`content/coord-02-host-dispatch.md:23-26`); `cut_approved` for a Task-dispatched pm (`content/coord-02-host-dispatch.md:9`); `lease_override`. Gates: CUT_APPROVAL_REQUIRED, FEATURE_LEASE_HELD (an override without its audit note), DISPATCH_PIN_TIER_REJECTED. SOP: `content/coord-*.md` composed by `prompts/skill-manifest.ts` (no `skill-coordinator.md` file).
- **teamwork-lite** — entry: the human invokes the prompt. Reads: `tw_get_state` if needed (`content/skill-coordinator-lite.md:17`). Produces: direct edits. Fields: none, writes are server-rejected (`content/skill-coordinator-lite.md:16`). Gates: none. SOP: `content/skill-coordinator-lite.md` via `prompts/coordinator-lite.ts`.
- **integrator** — entry: the human, or the conductor per wave (`content/skill-conductor.md:14`). Reads: record, tickets, manifest, lane reports (`content/skill-integrator.md:70-113`). Produces: manifest, lane dispatch, merges, bookkeeping, pull request, finish (`content/skill-integrator.md:70-193`). Fields: none (`content/skill-integrator.md:68`). Gates: no pipeline gate; `fanout.mjs validate`, `merge-invariants.mjs`, launcher refusals (`tools/lane-launch.ts:389-398`). SOP: `content/skill-integrator.md`.
- **spec-workshop** — entry: the human invokes the prompt; as a subagent only in unattended mode, for one agent ruling or to write the ticket a human's reply calls for (`content/skill-spec-workshop.md:48`, `docs/unattended-mode.md`). Reads: code, docs, named tracker items, the design source (`content/skill-spec-workshop.md:12-20`, `content/skill-spec-workshop.md:22`). Produces: record, tickets, wave table, the design file and the exported files (`content/skill-spec-workshop.md:29-38`). Fields: none (`content/skill-spec-workshop.md:46`). Gates: `check-tickets.mjs`, `fanout.mjs waves`, ticket-reviewer `close` (`content/skill-spec-workshop.md:22`). SOP: `content/skill-spec-workshop.md`.
- **conductor** — entry: the human invokes it for an approved manifest. Reads: `agc-conductor.json`, its mailbox (`content/skill-conductor.md:14-16`, `content/skill-conductor.md:47`), the launcher's record `agc-lane-launch.json` (`tools/conductor.ts:568-573`). Produces: one integrator window per wave, wave hand-over (`content/skill-conductor.md:14-31`); in unattended mode the list of rulings and waiting questions for the human, and the stored replies, which the integrator moves into the manifest with `take-answers` (`content/skill-conductor.md:43`, `tools/unattended.ts`). Fields: none (`content/skill-conductor.md:53`). Gates: `conductor.mjs wave-done` facts per `waveDoneAt` (`content/skill-conductor.md:16`). SOP: `content/skill-conductor.md`.
- **ticket-reviewer** — entry: spec-workshop dispatches it before approval (`content/skill-spec-workshop.md:22`); in unattended mode the integrator dispatches it for one agent ruling, at most five replies (`content/skill-ticket-reviewer.md:42`, `docs/unattended-mode.md`). Reads: source, design source, record, tickets, the design file, code only (`content/skill-ticket-reviewer.md:12`). Produces: a challenge list, `close` when none blocks (`content/skill-ticket-reviewer.md:16-38`). Fields: none, writes no file (`content/skill-ticket-reviewer.md:46`). Gates: the checkers it runs (`content/skill-ticket-reviewer.md:22`). SOP: `content/skill-ticket-reviewer.md`.

## Rule enforcement

Three tiers. Server = a gate or guard rejects the call; prompt = only the composed text states it; CI and scripts = a check outside the server fails a run: the CI workflow (`.github/workflows/ci.yml`) and the npm lifecycle scripts (`package.json:21-26`), listed under the third tier below. Modes: lite (`teamwork-lite`, server-read-only, constitution composed with chain=false, see the Prompt composition block) gets no chain gate; "file only" = FileHandoffStorage (the generated Gates block names each); design-armed = a `design/<feature>.md` whose Mode needs visuals (`gates/visual.ts:43`).

- §3 Pre-flight read: server, ⛔ BLOCKED (`guards/session.ts:81-84`); file and SQLite.
- §3 freshness: server, ⛔ STATE DRIFT (`guards/session.ts:71,102`, `tools/storage-sqlite.ts:237`).
- §3 task-list edits through tools: prompt (`content/const-05-core-standards.md:17`); a hand edit is only surfaced later by `tw_detect_drift`.
- §3 builder ≠ judge: server for identity, PASS only by code-reviewer (`tools/registry.ts:318`), `tw_complete_task` judge only (`tools/tasks.ts:58`), NON_JUDGE_COMPLETED_TASKS_REJECTED, NON_REVIEWER_VERDICT_REJECTED (file only); prompt for the separate context (`content/const-05-core-standards.md:21`): Task dispatch is not verified.
- §3.1 chain routing and caps: server, TRANSITION_REJECTED and the three cap codes (`tools/transitions.ts:84-211`); chain modes, file and SQLite; counters opt-in.
- §3.1 scope decision, cut approval, external references: server on the build-entry edge (`content/const-08-chain-31-mid.md:1-3`); CUT_APPROVAL_REQUIRED requires the scope decision only when design-armed (`gates/registry.ts:107-108`), so a no-design feature needs no `scope_decision`; CUT_APPROVAL_REQUIRED and EXTERNAL_REFS_UNRESOLVED file only, every feature; that the human really approved is prompt-only (a flag is attested, not witnessed).
- §3.1 one feature per workspace: server, FEATURE_LEASE_HELD (`gates/feature-lease.ts:10`), 30-minute TTL (`tools/handoff-orchestrator.ts:114`); override audit file only (`content/const-08-chain-31-mid.md:6`). Besides PASS, a batch stop (`blocking_reason` starting `stopped — `) frees the lease (`content/coord-03-core-fallback.md:11`).
- Feature-close roll-up: prompt; the integrator's Stage 6 roll-up (`content/skill-integrator.md:191`). Join precondition: `tools/join-precondition.ts` checks `depends_on` lane branches are ancestors of HEAD, a build-entry self-check that fires no gate, used by the launcher (`tools/lane-launch.ts:12`).
- §3.1 PASS evidence: server; MISSING_EVIDENCE in both modes; QA_COMPLETION_EVIDENCE_MISSING, MISSING_REVIEW_EVIDENCE, EXPECTED_RED_DIFF_MISSING, AC_EXECUTION_LOG_MISSING, PASS_TASKS_INCOMPLETE file only.
- §2 test ownership: prompt (`content/const-05-core-standards.md:5`); the server only checks the red manifest edges, REPRO_MANIFEST_MISSING (file only).
- §2 build gate: prompt for the role's own run (`content/const-05-core-standards.md:6-7`); the server never runs a build. CI and scripts: CI builds and tests every push and pull request (`.github/workflows/ci.yml:3-7,30-34`); `pretest` builds before every `npm test` (`package.json:25`).
- §3.2 visual verdict: server, design-armed only, the VISUAL_* codes (`content/const-07-design-chain-gates.md:2-3`); who judges is prompt (`content/const-11-design-chain-32.md:4`).
- §5 hop cap: server, HOP_CAP_EXCEEDED; `fix_try` and `read` caps: prompt (`content/const-15-core-tail.md:3-6`).
- §1 watermark: prompt (`content/const-01-core-head.md:26`); `lib/watermark-check.ts` is used only by tests and the eval harness.
- §6 git operations, information hygiene: prompt (`content/const-15-core-tail.md:12,18`); `tw_*` tools never write git (`CLAUDE.md:214`); hygiene is an `agc check` advisory (`tools/hygiene-scan.ts`).
- §7 external-reference policy: server via EXTERNAL_REFS_UNRESOLVED (file only); the audit itself is prompt (`content/const-15-core-tail.md:46`).
- `dispatch_pins` tiers: server at the tool boundary, DISPATCH_PIN_TIER_REJECTED, both modes.

Third tier, CI and scripts:

- CI (`.github/workflows/ci.yml:3-46`): on push to `main`, `feat/**`, `integ/**`, `release/**` and on a pull request to `main`, Node 20 and 22: build, test, the ticket scenario-test check, the agent-map check, the comment check (`check:no-comments`).
- Ticket scenario tests: CI runs `scripts/check-scenario-tests.mjs` on the test results (`.github/workflows/ci.yml:36-38`); it fails when the named test of a ticket at `done` or at `stopped — awaiting manual verification` is missing, was skipped or did not pass (`scripts/check-scenario-tests.mjs:162`). No other check covers this.
- npm lifecycle (`package.json:21-26`): `prebuild` runs the version check (`package.json:13`); `postbuild` the transitions-sync check (`package.json:14`); `pretest` builds, runs `check:agent-map`, then `check:no-comments` (no source file and no test file has a comment); `test` runs `node --test` under `scripts/test-lock.mjs`, serialized across every worktree.
- `check:md-tables` and `check:tickets` (`package.json:15,17`) run in no npm script and no CI step; only a role whose SOP says so runs them, e.g. `check-tickets.mjs` by spec-workshop and ticket-reviewer (`content/skill-spec-workshop.md:22`, `content/skill-ticket-reviewer.md:22`).

## Process state machines and invariants

**Chain routing** (`tools/transitions.ts:84-165`): (start) → pm → [architect] → qa-engineer → sr-engineer → code-reviewer → PASS. From `code-reviewer:PASS` the next role is pm (`tools/transitions.ts:138-140`); a handoff left at release-engineer before 6.0.0 leaves only to pm (`tools/transitions.ts:157-165`). Rejection paths: code-reviewer FAIL → sr-engineer (implementation), qa-engineer (test defect) or pm (spec); sr-engineer → qa-engineer return (cap 2) or Blocked → pm; any role Blocked → itself or pm. Caps (`tools/transitions.ts:209-211`): review rounds 4, hops 14 per feature (reset only on a new feature), sr returns 2 (reset on pm).

**Spec-workshop → ticket-reviewer → approval → fan-out**: spec-workshop asks in batches and records rulings (`content/skill-spec-workshop.md:21`) → with a design source, a subagent fetches it at ticket cut and exports the baseline images into `design/<name>/` and the assets into `design/<name>/assets/`; a source that cannot be fetched is exported by the human as images or a PDF; the human rules the baselines and spec-workshop writes `design/<name>.md` and the tickets' `design` field (`content/skill-spec-workshop.md:22`, `content/skill-spec-workshop.md:33-34`) → runs `check-tickets.mjs` and `fanout.mjs waves` → dispatches ticket-reviewer, naming the source, the design source, the discussion record, the ticket files, the design file and the manifest or trial manifest the wave-table checker ran on, round after round with no limit, until it replies `close` (`content/skill-spec-workshop.md:22`, `content/skill-ticket-reviewer.md:26-38`) → the human approves once; approval row; commit of the record, the ticket files, the design file with its exported files and the backlog lines, or of the record only under `"knowledge": "local"` (`content/skill-spec-workshop.md:37-38`) → conductor opens the wave's integrator (`content/skill-conductor.md:14`) → integrator Stage 1 manifest, Stage 2 human approval, Stage 3 dispatch (`content/skill-integrator.md:70-92`); the launcher refuses a manifest with no 波次, no `人類` row, the tier off, or a same-wave dependency (`tools/lane-launch.ts:389-398`).

**Design defect**: a lane role that finds the design file or an exported image itself wrong stops `Blocked` with no `next_role` (code-reviewer's design-defect route, `content/skill-code-reviewer.md:107,111`) → the human reopens spec-workshop, which amends the design file → the change reaches the lane by `agc feature reseed` under `"knowledge": "local"` (`docs/lane-protocol.md:47`) or the integrator's *Mid-wave base fix* (`docs/lane-protocol.md:170-177`) → the stopped role resumes from its own `Blocked` (`tools/transitions.ts:134-135`); spec-workshop tells the human which way applies (`content/skill-spec-workshop.md:35`).

**Lane lifecycle**: start, `agc feature start` (`docs/lane-protocol.md:15`); it first refuses, creating nothing, when an open ticket's design file is missing on the base, except with `"knowledge": "local"` (`bin/agc-init.mjs:1849-1888,1934`), the launcher starts lanes of the current wave whose dependencies are met (`tools/lane-launch.ts:874-888`) → build, one ticket per session (`docs/lane-protocol.md:65`) → `agc check` in the worktree, every pending-tickets problem it prints fixed and committed (`docs/lane-protocol.md:151`) → lane report (`docs/lane-protocol.md:155`) → merge on `integ/<feature>` (`content/skill-integrator.md:173-175`) → finish, `agc feature finish --shipped` (`bin/agc-init.mjs:1159-1174`); work dropped rather than shipped: `agc feature finish --abandoned`, which deletes the lane's tracked `qa_reports/` and `review_reports/` files named with the ticket id, plus those the lane's own commits added after the recorded fork point, and the specs the lane added, with `git rm` in one commit on the kept branch (`bin/agc-init.mjs:3703,3733`, `bin/agc-init.mjs:2364-2382`, `applyAbandonEvidence`), removes the worktree and keeps the branch (`bin/agc-init.mjs:1175-1182`). Stop: ticket `stopped — <reason>` plus `## Open question`; same-lane dependents `stopped — waiting on <id>` (`docs/lane-protocol.md:67`); device-or-person tickets stop at `awaiting manual verification` (`docs/lane-protocol.md:69`). Waiting: a stopped lane is not merged (in unattended mode one that only a person can still check is); every ticket in another lane that depends on it is marked `stopped — waiting on <id>` on the integration branch and not dispatched (`content/skill-integrator.md:176`); the launcher prints `waiting <lane> — depends on <dep>` and does not start it (`tools/lane-launch.ts:75,855`). Resume: a question stop with a `人類` ruling row or, with `unattendedAfterMinutes` set, a `代理` one, also when the ruling changes the ticket's cut, which then reaches the lane first (`docs/lane-protocol.md:68`, `content/skill-integrator.md:153`, `tools/lane-launch.ts:1095-1122`); a lane whose every stopped ticket awaits manual verification and has a `人類` row `驗收 <id>`, by `--relaunch`, its session setting them `done` and reporting (`docs/lane-protocol.md:69`, `content/skill-integrator.md:155`, `tools/lane-launch.ts:1144-1152`); after a batch lane's final report, a send-back (`type: reply` naming that report) followed by `--relaunch`, which gives the lane a new session in the same worktree (`content/skill-integrator.md:151`); any of these requests, made while another run of the same manifest holds the lock, is queued for that run (`tools/lane-launch.ts:1335-1352`, `content/skill-integrator.md:151`); usage-limit pauses wake by the launcher (`tools/lane-launch.ts:829-834`).

**Lane ↔ integrator mailbox** (`docs/lane-protocol.md:94-131`; integrator side `content/skill-integrator.md:94-111`): `<mailbox>/<lane>/to-integrator.md` written by the lane only, `to-lane.md` by the integrator only, message types question, proposal, reply, report, escalate, ack, close, reopen (`docs/lane-protocol.md:98-113`). The mailbox is data, never authority, and never carries an approval (`docs/lane-protocol.md:116`); at most 3 exchanges per topic, then `escalate` (`docs/lane-protocol.md:129`); no reply in 30 minutes → tell the human (`docs/lane-protocol.md:131`). Deleted at `agc feature finish` (`docs/lane-protocol.md:97`, `bin/agc-init.mjs:1193-1196`).

- Cut pre-review: a lane whose pm wrote a spec sends the cut to the integrator through the mailbox before any approval write; after `close`, `fanout.mjs check --cut` decides manifest-tier approval (`docs/lane-protocol.md:118`, `content/skill-integrator.md:100`). With an architect hop, pre-review twice: the cut, then the architect's Open Questions (`docs/lane-protocol.md:119`, `content/skill-integrator.md:102`). With `"knowledge": "local"` and a changed manifest, `agc feature reseed` first (`docs/lane-protocol.md:120`, `bin/agc-init.mjs:1206-1209`).
- Mid-wave base fix (`docs/lane-protocol.md:170-177`), a pause, acknowledge, resume handshake: the integrator sends a `proposal` on a `base-fix` topic; the lane ends its hop, commits, and acks with its HEAD sha; no writes until the integrator merges the target branch into the lane and sends `close` with the merge sha. The integrator's five conditions: `content/skill-integrator.md:113-123`.
- Non-lane sessions, e.g. a device check (`docs/lane-protocol.md:133-147`, `content/skill-integrator.md:125-131`): no branch, no handoff, no `agc feature finish`; the integrator creates its own mailbox `<mailbox>/<session>/`; it reports a `type: report` in the session-report format; the integrator deletes the mailbox.

Worked case, wave 1 A and B, wave 2 C depends on B, B stops: B's lane counts as finished by a batch stop (`tools/lane-launch.ts:516-523`); C's dependency is unmet because B's branch is not an ancestor of the start ref (`tools/lane-launch.ts:627-646`), so C is held (`tools/lane-launch.ts:656-671`): its lane is not launched while B waits, and it keeps no later wave waiting (`tools/lane-launch.ts:1311-1315`); the integrator marks C `stopped — waiting on B` (`content/skill-integrator.md:176`). C never runs alongside B.

**Unattended mode** (`docs/unattended-mode.md`): on only under a conductor, with `unattendedAfterMinutes` set, `prAutoMerge` `true` and `waveDoneAt` `merged`. The integrator asks the human and starts a timer (`content/skill-integrator.md:245`) → no answer in time: a spec-workshop subagent rules, a ticket-reviewer subagent reviews → on `close`, a `代理` row in the manifest's `## Decisions`, committed on `integ/<feature>` with the ticket files it changes → the lane gets them by *Mid-wave base fix* and resumes with `--resume-ruled … --source` (`tools/lane-launch.ts:1095-1122`). The human answers in the conductor's window (`content/skill-conductor.md:43`) or by a pull request; `conductor.mjs answer` stores the reply and the integrator's `take-answers` writes it as a `人類` row (`tools/unattended.ts`).

Invariants:

- A lane never depends on a lane of its own wave: `tools/fanout-manifest.ts:728-730`, `tools/lane-launch.ts:63`.
- Two dependent tickets may share one lane, listed in ticket order in its 票 cell, and that lane takes the later wave: `tools/fanout-waves.ts:207-225`, `content/skill-integrator.md:76` (the wave number itself is not code-checked).
- Owned sets of two lanes are disjoint; a shared generated artifact belongs to one lane per wave: `content/skill-integrator.md:76`, `docs/lane-protocol.md:36`.
- A later wave starts only when every lane of the current wave is finished or held; a held lane (never started, and its `approval` cell is `human` or it depends on an unmerged lane that is stopped or held) keeps no later wave waiting, and once released it runs before the next later wave: `tools/lane-launch.ts:85`, `tools/lane-launch.ts:656-671`, `tools/lane-launch.ts:1311-1315`, `tools/conductor.ts:692-731`.
- A dependency counts as met only once the dependency's work is in the start ref; a finish record alone is not enough, and work that is only on the integration branch does not count: `tools/lane-launch.ts:611-625`, `tools/lane-launch.ts:627-646`.
- A stopped lane is never merged and keeps its worktree, except, in unattended mode, a lane whose only open scenarios need a person: it is merged and its ticket stays `stopped — awaiting manual verification`: `content/skill-integrator.md:176`.
- Only code-reviewer writes PASS and completes tasks: `tools/registry.ts:318`, `tools/tasks.ts:58`.
- One active feature per workspace while its lease is held: `gates/feature-lease.ts:10`.
- `hop_count` resets only on a new `active_feature`: `tools/transitions.ts:381`.
- No tool writes git; integrator, spec-workshop, conductor and ticket-reviewer never write handoff state: `CLAUDE.md:214`, `content/skill-integrator.md:68`, `content/skill-spec-workshop.md:46`, `content/skill-conductor.md:53`, `content/skill-ticket-reviewer.md:46`.
- Governance context loads when an agc prompt is invoked (`teamwork`, `teamwork-lite` or a role prompt, `index.ts:99-104`, `prompts/build.ts:363`); the SessionStart hook is opt-in and not registered by default: `docs/install.md:380-382`, `CLAUDE.md:221-233`.

## Rulings index

A feature spec keeps being produced; only its Acceptance Criteria section is a ticket pointer plus scenario ids; the plan to stop producing it is paused — docs/discussions/2026-12-09-stop-producing-artifacts.md R99
Stopping `tasks.md` and `tw_sync` is paused; the ledger stays — docs/discussions/2026-12-09-stop-producing-artifacts.md R91
Reports `qa_reports/` and `review_reports/` are deleted at `agc feature finish --shipped` — docs/discussions/2026-12-08-delete-evidence-reports.md R4
The specs a lane added are deleted at `agc feature finish --shipped` and `--abandoned`; fan-out manifests and specs merged in from the target are excluded — docs/discussions/2026-12-11-delete-specs-at-finish.md R18
`--abandoned` deletes the lane's reports and specs on the kept branch instead of moving them to `abandoned/` — docs/discussions/2026-12-11-delete-specs-at-finish.md R11
`--relaunch` restarts a lane whose stopped tickets the human accepted (a `人類` row `驗收 <id>`); its session sets them `done`, commits and reports — docs/discussions/2026-12-12-wave1-observations.md R5
A `--relaunch` or `--resume-ruled` made while another launcher run of the same manifest holds the lock is queued for that run, not refused — docs/discussions/2026-12-12-wave1-observations.md R8
A closed fan-out manifest is deleted by the integrator at Stage 1 of the next fan-out — docs/discussions/2026-12-11-delete-specs-at-finish.md R14
Long rationale goes in a file under `docs/` or the commit message, not in a feature spec — docs/discussions/2026-12-11-delete-specs-at-finish.md R8
The SessionStart hook is optional and outside the install-path fix — docs/discussions/2026-11-30-e478-e479.md Q1
The SessionStart hook stays, not registered by default; README does not document it — docs/discussions/2026-12-07-readme-v5.1.0.md R10
A lane's 相依 names only lanes of earlier waves; tickets in one lane are ordered in its 票 cell — docs/discussions/2026-11-30-conductor-launcher-precheck.md R18
An insertion lane that blocks the wave's pull request takes the current wave number — docs/discussions/2026-12-01-insertion-lane-waves.md Q1
An insertion lane that does not block it goes to a later wave — docs/discussions/2026-12-01-insertion-lane-waves.md Q2
A stopped batch ticket resumes only on a `人類` Decisions row or, with `unattendedAfterMinutes` set, on a `代理` one (docs/discussions/2026-12-22-unattended-mode.md Q1) — docs/discussions/2026-12-08-resume-stopped-ticket.md Q2
Its same-lane `stopped — waiting on <id>` tickets resume with it — docs/discussions/2026-12-08-resume-stopped-ticket.md Q4
The agent map lives in `docs/agent-map.md`, not `docs/architecture.md` — docs/discussions/2026-12-10-agent-architecture-map.md R5
The Rulings index is hand-curated by topic; spec-workshop adds a line when a ruling changes the architecture — docs/discussions/2026-12-10-agent-architecture-map.md R6
The map is capped at 100 KB (102,400 bytes), a ceiling, not a target; it grows only by what the rulings require — docs/discussions/2026-12-11-agent-map-release-and-reading.md R1
The checker runs in `pretest` and CI, not `postbuild` — docs/discussions/2026-12-10-agent-architecture-map.md R12
The map goes to the lane of the wave that owns a generator source; that lane regenerates it — docs/discussions/2026-12-10-agent-architecture-map.md R14
Stack packs are removed; a role's guide is agc's core SOP plus the user's own role guide — docs/discussions/2026-12-16-stack-pack-portability.md R4
With no role guide set, only the core SOP is served; agc ships no role guide of its own — docs/discussions/2026-12-16-stack-pack-portability.md R20
A role guide is a standard `SKILL.md` named per role in the `roleGuides` config key; `.current/skill-<role>.md` is not read for such a role — docs/discussions/2026-12-16-stack-pack-portability.md R23
Under Claude Code, a role guide in `.claude/skills/<dir>/SKILL.md` is loaded by the host through the Skill tool, not pasted — docs/discussions/2026-12-16-stack-pack-portability.md R29
On conflict the core SOP wins over the role guide — docs/discussions/2026-12-16-stack-pack-portability.md R10
code-reviewer's visual sub-skill is all core and is read only from the agc install; `.current/skill-reviewer-visual.md` is not read — docs/discussions/2026-12-16-role-guide-code-reviewer.md R3
The pm cut table has no `design-link` column; `check --cut` accepts only the five-column header — docs/discussions/2026-12-16-role-guide-pm.md R8
architect does not own visual test infrastructure; qa-engineer builds the capture and diff checks, and architect keeps only the Baseline Reachability Matrix — docs/discussions/2026-12-16-role-guide-architect.md R6
design-auditor is deleted; spec-workshop writes `design/<name>.md` with the human and the ticket's `design` field names it — docs/discussions/2026-12-17-role-guide-design-auditor.md R2
The baseline-selection gates (source credibility, baseline manifest, provenance) are deleted; the visual verdict gates stay — docs/discussions/2026-12-17-role-guide-design-auditor.md R3
researcher is deleted; the coordinator does research work itself, and a role guide for research is the user's own skill — docs/discussions/2026-12-17-role-guide-researcher.md R1
No transition reaches or leaves researcher, and no exit is kept for a handoff left at researcher — docs/discussions/2026-12-17-role-guide-researcher.md R3
agc does not govern releases; release-engineer, its prompt, SOP, template and agent id are removed, and how to open pull requests and ship is the user's own — docs/discussions/2026-12-17-role-guide-release-engineer.md R7
A handoff left at release-engineer keeps one exit, to `pm:In_Progress`; no other transition reaches or leaves it — docs/discussions/2026-12-17-role-guide-release-engineer.md R10
The metrics record is written at the judge's PASS, with the field `version` — docs/discussions/2026-12-17-role-guide-release-engineer.md R9
Constitution §6 governs the git operations of agc roles; a human-defined skill run outside an agc role follows its own rules — docs/discussions/2026-12-17-role-guide-release-engineer.md R17
doc-writer is removed; doc edits belong in the ticket's allowed paths, and doc work after PASS is the user's own — docs/discussions/2026-12-17-role-guide-doc-writer.md R1
The PASS open-task check exempts no role's rows — docs/discussions/2026-12-17-role-guide-doc-writer.md R3
The coordinator routes design and architecture requests to pm, which decides whether architect runs — docs/discussions/2026-12-17-post-split-process-review.md R7
The coordinator executes research, investigation, comparison and feasibility requests directly — docs/discussions/2026-12-17-post-split-process-review.md R8
Work the coordinator executes directly, without the Complexity Scope Gate, ends with no `tw_update_state` — docs/discussions/2026-12-17-post-split-process-review.md R10
coordinator-lite escalates at two or more source files and stops to recommend `/teamwork` when the work needs a cut — docs/discussions/2026-12-17-post-split-process-review.md R13
The integrator has no Stage 0; scope drafts and cross-repo handoff notes go to spec-workshop — docs/discussions/2026-12-17-post-split-process-review.md R36
The integrator's merge review and golden regeneration are rows of the code-reviewer and qa-engineer cores; its brief names the row — docs/discussions/2026-12-17-post-split-process-review.md R37
sr-engineer claims the task with an `In_Progress` write before it changes any file — docs/discussions/2026-12-17-post-split-process-review.md R27
spec-workshop fetches a design source at ticket cut and exports the baseline images and assets; links are written to no file, and downstream roles read only the ticket, the design file and the exported images — docs/discussions/2026-12-17-post-split-process-review.md R43
Exported baseline images and assets live in `design/<name>/` and `design/<name>/assets/`; sr-engineer copies the assets it uses into the product — docs/discussions/2026-12-17-post-split-process-review.md R78
A design file a ticket's `design` field names counts as a fetched external reference; `design: ignored` marks a source the human ruled ignorable — docs/discussions/2026-12-17-post-split-process-review.md R48
A design defect found in review stops to the human through code-reviewer's design-defect route, to reopen spec-workshop — docs/discussions/2026-12-17-post-split-process-review.md R80
Visual tests skip with a printed reason when `design/<feature>.md` does not exist — docs/discussions/2026-12-17-post-split-process-review.md R76
`check-tickets` checks that a design file's baseline and asset files exist; `agc feature start` checks the design files of open tickets on the base — docs/discussions/2026-12-17-post-split-process-review.md R89
ticket-reviewer has no round limit: it reviews round after round until `close`, and spec-workshop asks for approval only after `close`, except on an agent ruling, where it gives at most five replies (docs/discussions/2026-12-22-unattended-mode.md Q1a) — docs/discussions/2026-12-17-post-split-process-review.md R100
From E630 (after 6.0.0), the usage hook writes `usage.jsonl` on `SubagentStop` from the subagent's transcript, once per `message.id`; on `PostToolUse` it writes nothing (R29) — docs/discussions/2026-12-20-doc-staleness-sweep.md R26
Under a conductor, with `unattendedAfterMinutes` set, a spec-workshop subagent rules on a question the human has not answered in time and a ticket-reviewer subagent reviews the ruling; it is recorded with the decider `代理`, and a human answer always wins (Q5; E694, E697–E700) — docs/discussions/2026-12-22-unattended-mode.md Q1
An agent never rules on, among others, a release, a check only a person can do, a lane whose `approval` cell is `human`, a new fan-out manifest, accepting or dropping a dependency with a HIGH or CRITICAL finding, or a cut the config keeps closed; the whole list is in `docs/unattended-mode.md` (Q21–Q23; E697, E700) — docs/discussions/2026-12-22-unattended-mode.md Q7
A stopped ticket or an unopened lane whose `approval` cell is `human` holds back only the lanes that depend on it, in every repository (E695) — docs/discussions/2026-12-22-unattended-mode.md Q13
With `unattendedAfterMinutes` set, a ticket that only a person can check is merged first and stays `stopped — awaiting manual verification`; agc's release script refuses a release while one exists (Q15; E696, E698, E700) — docs/discussions/2026-12-22-unattended-mode.md Q9
The human answers in the conductor's window; its script stores each reply and the integrator's session moves it into the manifest as a `人類` row (E699, E700) — docs/discussions/2026-12-22-unattended-mode.md Q12
Under a conductor the integrator asks the human in text, never with a menu, in every repository (E700) — docs/discussions/2026-12-22-unattended-mode.md Q16
When a role's own subagent is not registered, a new general-purpose subagent takes the role step, without the dispatching conversation; its model is the pin's, the installed template's or the shipped template's (E702) — docs/discussions/2026-12-23-review-independence-without-templates.md Q1
On a host that can open no subagent the chain stops at sr-engineer's hand-off, never `Blocked`, and a new session reviews; qa-engineer and sr-engineer may share one conversation there (Q3, Q4). A conversation that built a change never writes its review, also when the human orders it there: it gives only an opinion in chat (Q8; E702) — docs/discussions/2026-12-23-review-independence-without-templates.md Q2
Every window that the launcher or the conductor opens refuses a command that needs a Yes / No answer instead of waiting for it, with or without `unattendedAfterMinutes` (E701) — docs/discussions/2026-12-23-deny-permission-prompts.md Q25
Every role prompt sends the whole constitution, with no memory of what a process sent before, and `tw_switch_role` returns the constitution with the SOP (Q1, Q2; E703) — docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md Q1
spec-workshop and ticket-reviewer check that the chain's roles may and can carry out every ticket; after the approval spec-workshop runs `conductor.mjs precheck` and gives the human the start prompt (Q3, Q4; E704, E705) — docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md Q3
An approved ticket may name one merge that sr-engineer runs in its lane; what the merge brings in unchanged is not the role's own change (E706) — docs/discussions/2026-12-24-constitution-delivery-and-ticket-start.md Q5
