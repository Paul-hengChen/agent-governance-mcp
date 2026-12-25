export type GateErrorCode =
  | "AGENT_ID_REQUIRED"
  | "TRANSITION_REJECTED"
  | "REVIEW_ROUND_EXCEEDED"
  | "HOP_CAP_EXCEEDED"
  | "SR_RETURN_CAP_EXCEEDED"
  | "CUT_APPROVAL_REQUIRED"
  | "EXTERNAL_REFS_UNRESOLVED"
  | "FEATURE_LEASE_HELD"
  | "MISSING_EVIDENCE"
  | "QA_COMPLETION_EVIDENCE_MISSING"
  | "MISSING_REVIEW_EVIDENCE"
  | "EXPECTED_RED_DIFF_MISSING"
  | "REPRO_MANIFEST_MISSING"
  | "VISUAL_BASELINES_REQUIRED"
  | "VISUAL_EVIDENCE_MISSING"
  | "VISUAL_WIDGETS_UNVERIFIED"
  | "VISUAL_ASSERTIONS_REQUIRED"
  | "VISUAL_REPORT_INCOMPLETE"
  | "VISUAL_PROVENANCE_MISSING"
  | "PIXEL_GATE_ATTESTATION_MISSING"
  | "REVIEW_VERDICT_STATUS_MISMATCH"
  | "NON_JUDGE_COMPLETED_TASKS_REJECTED"
  | "NON_REVIEWER_VERDICT_REJECTED"
  | "QA_REVIEW_TARGET_REQUIRED"
  | "AC_EXECUTION_LOG_MISSING"
  | "PASS_TASKS_INCOMPLETE"
  | "DISPATCH_PIN_TIER_REJECTED";

export type GateProducer = "validateTransition" | "orchestrator" | "tool-boundary";
export type GateEnvelope = "transition-json" | "orchestrator-json" | "plain-text";

export interface GateDefinition {
  readonly errorCode: GateErrorCode;
  readonly producer: GateProducer;
  readonly envelope: GateEnvelope;
  readonly triggerEdge: string;
  readonly armCondition: string;
  readonly clearingArtifact: string;
  readonly hintStatic: string;
  readonly documentedInProse: boolean;
}

export const GATE_REGISTRY: readonly GateDefinition[] = [
  {
    errorCode: "AGENT_ID_REQUIRED",
    producer: "validateTransition",
    envelope: "transition-json",
    triggerEdge: "next.agent null/unknown on any state write",
    armCondition: "always (validateTransition step 1)",
    clearingArtifact: "a valid agent_id",
    hintStatic: "All state writes must declare agent_id.",
    documentedInProse: true,
  },
  {
    errorCode: "TRANSITION_REJECTED",
    producer: "validateTransition",
    envelope: "transition-json",
    triggerEdge: "no edge prev->next in ALLOWED_TRANSITIONS; unknown status",
    armCondition: "always (the matrix, the last check of validateTransition)",
    clearingArtifact: "a legal edge in ALLOWED_TRANSITIONS",
    hintStatic: " in ALLOWED_TRANSITIONS; pick a next state from the allowed list in this rejection.",
    documentedInProse: true,
  },
  {
    errorCode: "REVIEW_ROUND_EXCEEDED",
    producer: "validateTransition",
    envelope: "transition-json",
    triggerEdge: "prev_review_round >= 4 and next != (pm,In_Progress)",
    armCondition: "always (validateTransition step 2)",
    clearingArtifact: "(pm, In_Progress) reset",
    hintStatic: " exceeds cap. Only (pm, In_Progress) allowed to reset.",
    documentedInProse: true,
  },
  {
    errorCode: "HOP_CAP_EXCEEDED",
    producer: "validateTransition",
    envelope: "transition-json",
    triggerEdge:
      "prev_hop_count >= 14 on a role transition (next.agent != prev.agent); the (pm,In_Progress) landing is accepted unconditionally (E295, E41); feature_changed bypasses",
    armCondition: "opt-in (counter present)",
    clearingArtifact:
      "(pm, In_Progress) landing (does NOT reset hop_count) or active_feature change (resets to 0)",
    hintStatic:
      " reaches hop cap (14). Only the (pm, In_Progress) landing is allowed; " +
      "hop_count resets only on active_feature change — human must re-scope or override.",
    documentedInProse: true,
  },
  {
    errorCode: "SR_RETURN_CAP_EXCEEDED",
    producer: "validateTransition",
    envelope: "transition-json",
    triggerEdge:
      "prev_sr_return_count >= 2 on sr-engineer:In_Progress -> qa-engineer:In_Progress (file mode; SQLite never persists the counter); feature_changed bypasses",
    armCondition: "opt-in (counter present)",
    clearingArtifact: "(pm, In_Progress) reset (sr_return_count -> 0) or active_feature change",
    hintStatic:
      " — sr-engineer has returned this feature to qa-engineer the maximum 2 times. " +
      "Route to pm (pm:In_Progress) for a human ruling on the scenario.",
    documentedInProse: true,
  },
  {
    errorCode: "CUT_APPROVAL_REQUIRED",
    producer: "orchestrator",
    envelope: "orchestrator-json",
    triggerEdge: "pm:In_Progress -> {architect,qa-engineer}:In_Progress (file-mode only)",
    armCondition:
      "unconditional; FileHandoffStorage only; the scope-decision part only when the design file is armed (mode != no-design)",
    clearingArtifact:
      "cut_approved: true on prev state; with an armed design file, also .current/feature-split.md OR scope_decision: single-feature",
    hintStatic:
      "Cut approval missing. PM must present the ticket cut inline in chat and " +
      "obtain human approval before routing to build. Set cut_approved: true on " +
      "the pm:In_Progress write after approval (pm SOP, Cut-Approval Gate).",
    documentedInProse: true,
  },
  {
    errorCode: "EXTERNAL_REFS_UNRESOLVED",
    producer: "orchestrator",
    envelope: "orchestrator-json",
    triggerEdge: "pm:In_Progress -> {architect,qa-engineer}:In_Progress (file-mode only)",
    armCondition: "unconditional; FileHandoffStorage only; fires iff >=1 external_refs entry state==unresolved",
    clearingArtifact: "every external_refs entry fetched/indexed/user-confirmed-ignorable, or field absent/empty",
    hintStatic:
      " Each entry in external_refs must be fetched, indexed, or user-confirmed-ignorable " +
      "before routing to build (pm SOP, Resource Audit Gate).",
    documentedInProse: true,
  },
  {
    errorCode: "FEATURE_LEASE_HELD",
    producer: "orchestrator",
    envelope: "orchestrator-json",
    triggerEdge:
      "any write whose active_feature differs from the prev state's (feature_changed) while the incumbent feature is non-terminal (status != PASS; Blocked counts as held, except a batch stop: a Blocked handoff whose blocking_reason starts with \"stopped — \" holds no lease) and fresh (last_updated within LEASE_TTL_MIN = 30 min)",
    armCondition: "isFeatureLeaseHeld(prevState, incoming active_feature, now, LEASE_TTL_MIN)",
    clearingArtifact:
      "incumbent feature reaches terminal PASS, or its lease goes stale (last_updated older than LEASE_TTL_MIN), or the incumbent's handoff is a batch stop (status Blocked, blocking_reason starting \"stopped — \"), or the new feature runs in a separate git worktree (distinct workspace_path)",
    hintStatic:
      "A second feature cannot take the workspace slot while the incumbent feature's lease is live " +
      "(per-workspace mutual exclusion: at most one non-terminal feature per workspace_path). " +
      "Wait for the incumbent to reach PASS or for its lease to expire, or run the new feature " +
      "in a separate git worktree (distinct workspace_path).",
    documentedInProse: true,
  },
  {
    errorCode: "MISSING_EVIDENCE",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "status=PASS with completed_tasks, or any code-reviewer PASS at evidence schema v4 (file mode)",
    armCondition:
      "hasPassEvidenceInFile(completed_tasks).missing non-empty (file mode) / hasEvidence(completed_tasks).missing non-empty (SQLite), or a code-reviewer PASS at evidence schema v4 (file mode) whose qa_suite_result lacks exit_code or failed",
    clearingArtifact:
      "qa_review on the PASS write, or qa_reports/review_<id>.md (or a covers: report) ending with a server-recorded PASS verdict / a PASS reports row (SQLite)",
    hintStatic:
      "Pass qa_review on this PASS write with the id in review_task_ids (or leave review_task_ids out: completed_tasks then names the ids), or make the id's " +
      "qa_reports/review_<id>.md (or the report whose covers: line names it) end " +
      "with a server-recorded PASS verdict (file mode) / insert a PASS reports " +
      "row (SQLite) before PASS. Under evidence schema v4 a code-reviewer PASS " +
      "also needs qa_suite_result with exit_code and failed.",
    documentedInProse: true,
  },
  {
    errorCode: "QA_COMPLETION_EVIDENCE_MISSING",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge:
      "any write by code-reviewer (the judge) whose completed_tasks adds ids not in the on-disk completed set — no edge/status/verdict exemption (file-mode only)",
    armCondition:
      "agent_id === resolveJudgeReport().judge && newly-added completed ids non-empty && hasEvidenceInFile(newIds).missing non-empty; FileHandoffStorage only",
    clearingArtifact:
      "qa_reports/review_<id>.md (or a covers: file) on disk for every newly-added id — including via the qa_review auto-record on this same write",
    hintStatic:
      "code-reviewer is the judge: write its report for each newly added id " +
      "first (qa_review with review_task_ids on a PASS/FAIL write, or " +
      "qa_reports/review_<id>.md or a covers: file), or drop the unevidenced " +
      "ids from completed_tasks. No exemption for any edge, status, or " +
      "review_verdict.",
    documentedInProse: true,
  },
  {
    errorCode: "MISSING_REVIEW_EVIDENCE",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge:
      "status=PASS write by code-reviewer (the judge), whatever the previous state, with review scope (review_task_ids if non-empty, else completed_tasks); file-mode only",
    armCondition:
      "agent_id === resolveJudgeReport().judge && status === PASS && hasCodeReviewEvidence(reviewScopeIds).missing non-empty; FileHandoffStorage only",
    clearingArtifact: "review_reports/review_<id>.md (or a covers: file) for every id in review scope",
    hintStatic:
      "Code-reviewer evidence missing: write review_reports/review_<task-id>.md " +
      "for each reviewed id (in the file name a lower-case letter is written as _ and its capital: T-01a is review_T-01_A.md), or one .md report in review_reports/, under any name, whose covers: line names them, " +
      "before the code-reviewer PASS write.",
    documentedInProse: true,
  },
  {
    errorCode: "EXPECTED_RED_DIFF_MISSING",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "status=PASS with completed_tasks, manifest present, ## Expected-Red Diff absent; or any code-reviewer PASS at evidence schema v4 whose expected_red_diff does not match the manifest",
    armCondition: "hasExpectedRedManifest().present, or at evidence schema v4 expected_red_diff.manifest_entries above 0 with no manifest (file-mode only)",
    clearingArtifact: "## Expected-Red Diff H2 in qa_reports/review_<id>.md (covers: files count)",
    hintStatic:
      "qa_reports/expected-red_<feature>.txt is declared: pass expected_red_diff on the PASS " +
      "with manifest_entries equal to its entry count (non-blank lines not starting with #) " +
      "and every still-red or off-manifest red test listed; the server writes the " +
      "## Expected-Red Diff section. With no manifest, omit the field or pass " +
      "\"skipped-no-manifest\". Features pinned below evidence schema v4 may instead record " +
      "a ## Expected-Red Diff section in a qa_reports/review_<id>.md for the PASS'd ids " +
      "(covers: files count).",
    documentedInProse: true,
  },
  {
    errorCode: "REPRO_MANIFEST_MISSING",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge:
      "sr-engineer:In_Progress -> code-reviewer:In_Progress (bugfix), or qa-engineer:In_Progress|Blocked -> sr-engineer:In_Progress (file-mode only)",
    armCondition:
      "prevState.dispatch_mode === bugfix on the sr -> code-reviewer edge, or the qa -> sr edge without a no-new-test record (hasNoNewTestRecord); FileHandoffStorage only",
    clearingArtifact:
      "qa_reports/expected-red_<feature>.txt present (hasExpectedRedManifest); on the qa -> sr edge, qa_reports/no-new-test_<feature>.txt present also clears (hasNoNewTestRecord)",
    hintStatic:
      "Bugfix-mode fix cannot hand off to code-reviewer until " +
      "qa_reports/expected-red_<feature>.txt records the failing reproduction " +
      "test(s) proven red before the fix (skill-sr-engineer). If repro is " +
      "infeasible, escalate status=Blocked to pm instead.",
    documentedInProse: true,
  },
  {
    errorCode: "VISUAL_BASELINES_REQUIRED",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "PASS, armed, ## Visual Baselines absent",
    armCondition: "armCheck.required && !visualGate.present",
    clearingArtifact: "add ## Visual Baselines to design",
    hintStatic:
      "Add the Visual Baselines section to the design file (format: agc's `docs/design-format.md`; spec-workshop writes it) before retrying PASS.",
    documentedInProse: true,
  },
  {
    errorCode: "VISUAL_EVIDENCE_MISSING",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "PASS, baselines present, visual_<id>.md absent",
    armCondition: "visualGate.present",
    clearingArtifact: "write qa_reports/visual_<id>.md",
    hintStatic: "Run the visual verdict (skill-reviewer-visual) and write the visual report before PASS (in the file name a lower-case letter is written as _ and its capital: T-01a is visual_T-01_A.md).",
    documentedInProse: true,
  },
  {
    errorCode: "VISUAL_WIDGETS_UNVERIFIED",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "PASS, unchecked ## Widget Shape Verification rows",
    armCondition: "hasUncheckedWidgets",
    clearingArtifact: "mark rows [x]",
    hintStatic:
      "Unchecked widget row(s) in qa_reports/visual_<id>.md. " +
      "Edit the visual report to mark each verified widget as [x] before retrying PASS.",
    documentedInProse: true,
  },
  {
    errorCode: "VISUAL_ASSERTIONS_REQUIRED",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "PASS, armed, ## Visual Structural Assertions absent from design",
    armCondition: "armCheck.required && !designDeclaresStructuralAssertions",
    clearingArtifact: "add design section",
    hintStatic:
      "spec-workshop MUST write it in the design file " +
      "(format: agc's `docs/design-format.md`) and PM copy it into the spec; reviewer-visual marks each row pass/fail. " +
      "Add the section before retrying PASS.",
    documentedInProse: true,
  },
  {
    errorCode: "VISUAL_REPORT_INCOMPLETE",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "PASS, armed, report fails schema/rows/verdict",
    armCondition: "validateVisualReports.ok === false",
    clearingArtifact: "clear failing rows",
    hintStatic:
      "qa_reports/visual_<id>.md must contain Widget Shape Verification, Canonical State Verification, " +
      "Structural Assertions, Region Diff (per-surface pass/accepted), Allowed " +
      "Differences, and a Verdict that normalizes to exactly PASS — every row " +
      "cleared (skill-reviewer-visual §PASS sub-verdict; headings may carry " +
      "prefixes/suffixes but must contain the canonical names, evidence " +
      "schema v2). From evidence schema v3, every surface whose Region Diff " +
      "result is accepted must also be named in the Allowed Differences " +
      "section. Resolve the failed/unverified " +
      "rows — do NOT pre-accept them (visual verdict is reviewer-visual-owned, " +
      "Constitution §3.2).",
    documentedInProse: true,
  },
  {
    errorCode: "VISUAL_PROVENANCE_MISSING",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "PASS, armed, diffed surface lacks baseline:/diff-metric:",
    armCondition: "checkVisualProvenance (opt-in)",
    clearingArtifact: "add provenance lines",
    hintStatic:
      "Each diffed surface in " +
      "qa_reports/visual_<id>.md must carry a baseline: fingerprint and a " +
      "diff-metric: value in its prose sub-section under ## Region Diff. " +
      "Carry-forward surfaces (annotated \"pass (carried forward — git diff " +
      "confirms source untouched)\") are exempt; \"B1 tool unavailable — LLM " +
      "fallback\" satisfies the diff-metric requirement.",
    documentedInProse: true,
  },
  {
    errorCode: "PIXEL_GATE_ATTESTATION_MISSING",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "PASS, armed, non-carry-forward surface lacks pixel_gate_complete:true",
    armCondition: "checkPixelGateAttestation (opt-in)",
    clearingArtifact: "attest pixel_gate_complete: true per surface",
    hintStatic:
      "Each non-carry-forward " +
      "surface in qa_reports/visual_<id>.md must carry '- pixel_gate_complete: true' " +
      "in its ### <surface id> prose sub-section under ## Region Diff. Carry-forward " +
      "surfaces are exempt.",
    documentedInProse: true,
  },
  {
    errorCode: "REVIEW_VERDICT_STATUS_MISMATCH",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "code-reviewer write with review_verdict disagreeing with status, or a code-reviewer PASS that breaks the suite-run or still_red rule (evidence schema v4, file mode)",
    armCondition: "agent_id=code-reviewer && review_verdict present, or a code-reviewer PASS at evidence schema v4 (file mode)",
    clearingArtifact: "APPROVED↔{PASS, In_Progress} or CHANGES_REQUESTED↔FAIL",
    hintStatic:
      "A code-reviewer APPROVED verdict requires status=PASS or In_Progress; " +
      "CHANGES_REQUESTED requires status=FAIL. Align review_verdict with status, " +
      "or omit review_verdict. Under evidence schema v4 a PASS also needs " +
      "expected_red_diff.still_red empty and a clean run (qa_suite_result exit_code 0 " +
      "and failed 0) or failed ≥ 1 equal to the number of rows in expected_red_diff.red_off_manifest; " +
      "with dispatch_mode bugfix, no red_off_manifest rows.",
    documentedInProse: true,
  },
  {
    errorCode: "NON_JUDGE_COMPLETED_TASKS_REJECTED",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "any write whose agent_id is present and is NOT code-reviewer, carrying non-empty completed_tasks",
    armCondition: "agent_id present && agent_id !== \"code-reviewer\" && completed_tasks.length > 0",
    clearingArtifact: "omit completed_tasks (or pass []) on any write not stamped agent_id=code-reviewer; only the judge may grow the ledger",
    hintStatic:
      "completed_tasks on a write not stamped agent_id=code-reviewer is ledger " +
      "pollution: only code-reviewer, the chain's judge, may grow completed_tasks " +
      "(or complete tasks through tw_complete_task), backed by the " +
      "QA_COMPLETION_EVIDENCE_MISSING evidence gate. Omit completed_tasks (or " +
      "pass []) on this write.",
    documentedInProse: true,
  },
  {
    errorCode: "NON_REVIEWER_VERDICT_REJECTED",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge:
      "any file-mode write whose agent_id is present and is NOT code-reviewer, carrying review_verdict",
    armCondition:
      "FileHandoffStorage && review_verdict present && agent_id present && agent_id !== \"code-reviewer\"; no prevTuple/nextTuple edge exemption (E435)",
    clearingArtifact:
      "omit review_verdict on any write not stamped agent_id=code-reviewer",
    hintStatic:
      "review_verdict is the code-reviewer's verdict field: only an " +
      "agent_id=code-reviewer write may carry it. Omit review_verdict on this " +
      "write.",
    documentedInProse: true,
  },
  {
    errorCode: "QA_REVIEW_TARGET_REQUIRED",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge:
      "PASS/FAIL write by code-reviewer (the judge) carrying qa_review, or in file mode another judge-report field, with review_task_ids and completed_tasks both empty",
    armCondition:
      "(qa_review present, or in file mode qa_suite_result.exit_code or failed, expected_red_diff or ac_execution_log entries) && agent_id=code-reviewer && status in {PASS, FAIL}",
    clearingArtifact:
      "review_task_ids=[<task-id>, ...] naming the reviewed task(s) on the write (or completed_tasks on PASS)",
    hintStatic:
      "A write with qa_review (in file mode also one with qa_suite_result.exit_code or failed, expected_red_diff or ac_execution_log entries) must name the reviewed task(s) via review_task_ids " +
      "(or completed_tasks on PASS) — it can no longer fall back to \"every " +
      "open task.\" Set review_task_ids=[<task-id>, ...] on the " +
      "tw_update_state call.",
    documentedInProse: true,
  },
  {
    errorCode: "AC_EXECUTION_LOG_MISSING",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "status=PASS with completed_tasks, spec has >=1 proof: AC, ## AC Execution Log absent; or spec cites a ticket file and the log lacks a passing entry for a scenario verified by a test or a command",
    armCondition: "hasProofAnnotatedAC().armed, or the spec cites a ticket file (file-mode only)",
    clearingArtifact: "## AC Execution Log H2 in qa_reports/review_<id>.md (covers: files count)",
    hintStatic:
      "Pass ac_execution_log on the PASS: one entry { scenario_id, ran, outcome, result } " +
      "per proof:-annotated AC in specs/<feature>.md or per ticket scenario; the server " +
      "writes each as a line under ## AC Execution Log in the judge report. Features " +
      "pinned below evidence schema v4 may instead record that section in a " +
      "qa_reports/review_<id>.md for one of the PASS'd ids (covers: files count; the " +
      "heading may carry a prefix/suffix but must contain the canonical name, evidence " +
      "schema v2). The server checks presence and per-scenario results only — the " +
      "proofs' truthfulness stays with the judge.",
    documentedInProse: true,
  },
  {
    errorCode: "PASS_TASKS_INCOMPLETE",
    producer: "orchestrator",
    envelope: "plain-text",
    triggerEdge: "code-reviewer:In_Progress -> code-reviewer:PASS (every status=PASS write; file-mode only)",
    armCondition:
      "status=PASS && featureLaneLedger().armed && listOpenFeatureTasks() non-empty; FileHandoffStorage only",
    clearingArtifact:
      "every listed id in completed_tasks (this write or on disk for the same feature), ticked, or voided via tw_void_task",
    hintStatic:
      "A code-reviewer PASS must account for every open task in the feature's lane " +
      "ledger: add each listed id to completed_tasks with its QA evidence (a covers: " +
      "line counts), or void a dropped task with tw_void_task, then retry the PASS.",
    documentedInProse: true,
  },
  {
    errorCode: "DISPATCH_PIN_TIER_REJECTED",
    producer: "tool-boundary",
    envelope: "plain-text",
    triggerEdge:
      "any tw_update_state write whose dispatch_pins carries a value outside the four tier names (any agent, any status; rejected before the pipeline, file and SQLite mode alike)",
    armCondition:
      "zod z.enum on each dispatch_pins value (tools/registry.ts UpdateStateArgs); runs before UPDATE_STATE_GATE_PIPELINE",
    clearingArtifact: "dispatch_pins.<role> set to one of opus, sonnet, haiku, fable",
    hintStatic: "is not a model tier; allowed: opus, sonnet, haiku, fable",
    documentedInProse: true,
  },
];

const REGISTRY_BY_CODE: Record<GateErrorCode, GateDefinition> = (() => {
  const map = {} as Record<GateErrorCode, GateDefinition>;
  for (const def of GATE_REGISTRY) {
    map[def.errorCode] = def;
  }
  return map;
})();

export function gate(code: GateErrorCode): GateDefinition {
  const def = REGISTRY_BY_CODE[code];
  if (!def) {
    throw new Error(`gate(): unknown gate error code "${code}" — not in GATE_REGISTRY`);
  }
  return def;
}

export const TRANSITION_GATE_CODES: readonly GateErrorCode[] = [
  "AGENT_ID_REQUIRED",
  "TRANSITION_REJECTED",
  "REVIEW_ROUND_EXCEEDED",
  "HOP_CAP_EXCEEDED",
  "SR_RETURN_CAP_EXCEEDED",
];

export const ALL_GATE_CODES: readonly GateErrorCode[] = GATE_REGISTRY.map((g) => g.errorCode);
