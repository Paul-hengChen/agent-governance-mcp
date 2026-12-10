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
- researcher — skill-researcher.md — tw_switch_role: yes
- pm — skill-pm.md — tw_switch_role: yes
- qa-engineer — skill-qa-engineer.md — tw_switch_role: yes
- teamwork — skill-coordinator.md — tw_switch_role: yes
- teamwork-lite — skill-coordinator-lite.md — tw_switch_role: no
- architect — skill-architect.md — tw_switch_role: yes
- design-auditor — skill-design-auditor.md — tw_switch_role: yes
- code-reviewer — skill-code-reviewer.md — tw_switch_role: yes
- doc-writer — skill-doc-writer.md — tw_switch_role: yes
- release-engineer — skill-release-engineer.md — tw_switch_role: yes
- integrator — skill-integrator.md — tw_switch_role: no
- spec-workshop — skill-spec-workshop.md — tw_switch_role: no
- conductor — skill-conductor.md — tw_switch_role: no
- ticket-reviewer — skill-ticket-reviewer.md — tw_switch_role: yes
<!-- /agent-map:generated -->

## Gates

Every `GATE_REGISTRY` entry: error code, producer, arm condition.

<!-- agent-map:generated:gates -->
- AGENT_ID_REQUIRED — validateTransition — always (validateTransition step 1)
- TRANSITION_REJECTED — validateTransition — always (validateTransition step 4)
- REVIEW_ROUND_EXCEEDED — validateTransition — always (validateTransition step 2)
- VISUAL_ROUND_EXCEEDED — validateTransition — opt-in (counter present)
- HOP_CAP_EXCEEDED — validateTransition — opt-in (counter present)
- SR_RETURN_CAP_EXCEEDED — validateTransition — opt-in (counter present)
- SCOPE_DECISION_REQUIRED — orchestrator — hasDesignModeRequiringVisual().required
- CUT_APPROVAL_REQUIRED — orchestrator — unconditional; FileHandoffStorage only
- EXTERNAL_REFS_UNRESOLVED — orchestrator — unconditional; FileHandoffStorage only; fires iff >=1 external_refs entry state==unresolved
- SOURCE_CREDIBILITY_UNVERIFIED — orchestrator — checkSourceCredibility (fetch-based modes figma/sketch/xd/penpot only)
- FEATURE_LEASE_HELD — orchestrator — isFeatureLeaseHeld(prevState, incoming active_feature, now, LEASE_TTL_MIN)
- LEASE_OVERRIDE_AUDIT_MISSING — orchestrator — classifyLeaseOverride === unaudited; FileHandoffStorage only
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
- BASELINE_MANIFEST_MISSING — orchestrator — checkBaselineManifest.code
- BASELINE_PROVENANCE_INCOMPLETE — orchestrator — checkBaselineManifest.code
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
- TRANSITION_VALIDATION — AGENT_ID_REQUIRED, TRANSITION_REJECTED, REVIEW_ROUND_EXCEEDED, VISUAL_ROUND_EXCEEDED, HOP_CAP_EXCEEDED, SR_RETURN_CAP_EXCEEDED
- FEATURE_LEASE — FEATURE_LEASE_HELD, LEASE_OVERRIDE_AUDIT_MISSING
- SCOPE_DECISION_REQUIRED — SCOPE_DECISION_REQUIRED
- CUT_APPROVAL_REQUIRED — CUT_APPROVAL_REQUIRED
- EXTERNAL_REFS_UNRESOLVED — EXTERNAL_REFS_UNRESOLVED
- SOURCE_CREDIBILITY_UNVERIFIED — SOURCE_CREDIBILITY_UNVERIFIED
- REPRO_MANIFEST_MISSING — REPRO_MANIFEST_MISSING
- REVIEW_VERDICT_STATUS_MISMATCH — REVIEW_VERDICT_STATUS_MISMATCH, NON_REVIEWER_VERDICT_REJECTED
- NON_JUDGE_COMPLETED_TASKS_REJECTED — NON_JUDGE_COMPLETED_TASKS_REJECTED
- QA_REVIEW_RECORD — QA_REVIEW_TARGET_REQUIRED
- QA_COMPLETION_EVIDENCE_MISSING — QA_COMPLETION_EVIDENCE_MISSING
- PASS_TASKS_INCOMPLETE — PASS_TASKS_INCOMPLETE
- PASS_MISSING_EVIDENCE — MISSING_EVIDENCE
- PASS_VISUAL_SUBGATES — VISUAL_BASELINES_REQUIRED, VISUAL_EVIDENCE_MISSING, VISUAL_WIDGETS_UNVERIFIED, VISUAL_ASSERTIONS_REQUIRED, VISUAL_REPORT_INCOMPLETE, VISUAL_PROVENANCE_MISSING, BASELINE_MANIFEST_MISSING, BASELINE_PROVENANCE_INCOMPLETE, PIXEL_GATE_ATTESTATION_MISSING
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

## Role responsibilities

## Rule enforcement

## Process state machines and invariants

## Rulings index
