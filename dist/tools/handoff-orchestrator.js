import { enforcePreFlight } from "../guards/session.js";
import { getActiveStorage, FileHandoffStorage } from "./storage.js";
import { requireJudge, JUDGE_ROLE, validateTransition, computeNewRound, computeSrReturnCount, allowedSuccessors, HOP_CAP_EXPORTED, } from "./transitions.js";
import { hasVisualBaselinesInDesign, hasVisualEvidenceInFile, visualEvidencePath, hasUncheckedWidgets, hasDesignModeRequiringVisual, designDeclaresStructuralAssertions, validateVisualReports, checkVisualProvenance, checkPixelGateAttestation, unknownDesignModeNote, } from "../gates/visual.js";
import { hasScopeDecision } from "../gates/scope-decision.js";
import { isFeatureLeaseHeld } from "../gates/feature-lease.js";
import { countExpectedRedManifestEntries, hasExpectedRedManifest, hasExpectedRedDisposition, hasNoNewTestRecord, } from "../gates/expected-red.js";
import { resolveJudgeReport } from "./evidence-file.js";
import { acExecutionLogArmed, hasProofAnnotatedAC, hasAcExecutionLogDisposition, evaluateTicketAcceptance, renderTicketAcceptanceRejection, } from "../gates/ac-execution.js";
import { hasCutApproval } from "../gates/cut-approval.js";
import { EVIDENCE_SCHEMA_CURRENT, EVIDENCE_SCHEMA_JUDGE_FIELDS } from "../gates/evidence-schema.js";
import { classifyLeaseOverride } from "../gates/lease-override.js";
import { composeJudgeReportNotes, hasEvidenceInFile, hasJudgeReportField, hasPassEvidenceInFile, qaEvidencePath, recordReviewInFileUndoable, } from "../gates/qa-review.js";
import { hasUnresolvedRefs, listUnresolvedRefs } from "../gates/external-refs.js";
import { featureLaneLedger, listOpenFeatureTasks } from "../gates/open-tasks.js";
import { gate, TRANSITION_GATE_CODES } from "../gates/registry.js";
import { awaitAllInflightFor } from "./rag-coalesce.js";
import { emitGateTelemetry, extractGateCodeFromText } from "./telemetry.js";
import { emitFeatureMetrics } from "./metrics.js";
import { appendDispatchRecord } from "./dispatch-log.js";
import { DISPATCH_PIN_TIER_VALUES } from "./handoff-parse.js";
import { runUpdateStatePipeline, } from "../gates/pipeline.js";
export async function handleGetState(args) {
    const { workspace_path } = args;
    const result = getActiveStorage().readState(workspace_path);
    return { content: [{ type: "text", text: withDispatchPinsAdvisory(withoutDispatchMechanismTier(result)) }] };
}
function withDispatchPinsAdvisory(text) {
    try {
        const envelope = JSON.parse(text);
        if (!envelope || typeof envelope !== "object" || Array.isArray(envelope))
            return text;
        const pins = envelope.dispatch_pins;
        if (!pins || typeof pins !== "object" || Array.isArray(pins))
            return text;
        const allowed = DISPATCH_PIN_TIER_VALUES;
        const offending = {};
        for (const [role, value] of Object.entries(pins)) {
            if (typeof value === "string" && !allowed.includes(value))
                offending[role] = value;
        }
        if (Object.keys(offending).length === 0)
            return text;
        envelope.dispatch_pins_advisory = {
            pins: offending,
            allowed: [...DISPATCH_PIN_TIER_VALUES],
            hint: "These on-disk dispatch_pins values are outside the model-tier enum; the next " +
                "tw_update_state carrying them is rejected with DISPATCH_PIN_TIER_REJECTED — rewrite " +
                `dispatch_pins with one of ${DISPATCH_PIN_TIER_VALUES.join(", ")}.`,
        };
        return JSON.stringify(envelope);
    }
    catch {
        return text;
    }
}
function withoutDispatchMechanismTier(text) {
    try {
        const envelope = JSON.parse(text);
        if (!envelope || typeof envelope !== "object" || Array.isArray(envelope))
            return text;
        if (!Object.prototype.hasOwnProperty.call(envelope, "dispatch_mechanism_tier"))
            return text;
        delete envelope.dispatch_mechanism_tier;
        return JSON.stringify(envelope);
    }
    catch {
        return text;
    }
}
const LEASE_TTL_MIN = 30;
export async function handleUpdateState(parsed) {
    const result = await handleUpdateStateCore(parsed);
    if (result.isError) {
        const first = result.content[0];
        const text = first && first.type === "text" ? first.text : "";
        const errorCode = extractGateCodeFromText(text);
        if (errorCode) {
            emitGateTelemetry(parsed.workspace_path, errorCode, parsed.agent_id, parsed.active_feature);
        }
    }
    return result;
}
const evidenceUndoByCtx = new WeakMap();
function undoRecordedEvidence(ctx) {
    const undo = evidenceUndoByCtx.get(ctx);
    evidenceUndoByCtx.delete(ctx);
    if (undo)
        undo();
}
async function writeStateKeepingEvidence(ctx, write) {
    try {
        const written = await write();
        evidenceUndoByCtx.delete(ctx);
        return written;
    }
    catch (err) {
        undoRecordedEvidence(ctx);
        throw err;
    }
}
function judgeReportFields(parsed, fileMode) {
    const suite = parsed.qa_suite_result;
    if (!fileMode) {
        return {
            qaReview: parsed.qa_review,
            suite: suite === undefined
                ? undefined
                : { passed: suite.passed, total: suite.total, ...(suite.command !== undefined ? { command: suite.command } : {}) },
        };
    }
    return {
        qaReview: parsed.qa_review,
        suite,
        expectedRedDiff: parsed.expected_red_diff,
        acExecutionLog: parsed.ac_execution_log,
    };
}
function judgeFieldRulesApply(ctx) {
    const { parsed, storage, evidenceSchemaPin } = ctx;
    return (storage instanceof FileHandoffStorage &&
        evidenceSchemaPin !== undefined &&
        evidenceSchemaPin >= EVIDENCE_SCHEMA_JUDGE_FIELDS &&
        parsed.status === "PASS" &&
        parsed.agent_id === resolveJudgeReport(parsed.workspace_path).judge);
}
function uncleanRunReason(ctx) {
    const { parsed, prevState } = ctx;
    const suite = parsed.qa_suite_result;
    if (suite?.exit_code === undefined || suite.failed === undefined)
        return null;
    const diff = parsed.expected_red_diff;
    const stillRed = diff !== undefined && diff !== "skipped-no-manifest" ? diff.still_red.length : 0;
    const offManifest = diff !== undefined && diff !== "skipped-no-manifest" ? diff.red_off_manifest.length : 0;
    const bugfix = (parsed.dispatch_mode ?? prevState?.dispatch_mode) === "bugfix";
    if (stillRed > 0)
        return `expected_red_diff.still_red lists ${stillRed}`;
    if (bugfix && offManifest > 0) {
        return `dispatch_mode bugfix and expected_red_diff.red_off_manifest lists ${offManifest}`;
    }
    const clean = suite.exit_code === 0 && suite.failed === 0;
    const listed = suite.failed >= 1 && suite.failed === offManifest;
    if (clean || listed)
        return null;
    return `exit_code=${suite.exit_code}, failed=${suite.failed} but expected_red_diff.red_off_manifest lists ${offManifest}`;
}
function isBuildEntry(prev, next) {
    return ((next.agent === "architect" || next.agent === "qa-engineer") &&
        next.status === "In_Progress" &&
        prev.agent === "pm" &&
        prev.status === "In_Progress");
}
export const UPDATE_STATE_GATE_PIPELINE = [
    {
        name: "TRANSITION_VALIDATION",
        codes: TRANSITION_GATE_CODES,
        run: (ctx) => {
            const { parsed, prevTuple, nextTuple, prev_review_round, prev_hop_count, feature_changed } = ctx;
            const rejection = validateTransition({
                prev: prevTuple,
                next: nextTuple,
                prev_review_round,
                next_resume_of: parsed.resume_of,
                prev_hop_count,
                feature_changed,
                prev_sr_return_count: ctx.prevState?.sr_return_count ?? 0,
            });
            if (rejection) {
                return {
                    content: [{ type: "text", text: `⛔ ${rejection.error}\n${JSON.stringify(rejection, null, 2)}` }],
                    isError: true,
                };
            }
            return null;
        },
    },
    {
        name: "FEATURE_LEASE",
        codes: ["FEATURE_LEASE_HELD"],
        run: (ctx) => {
            const { parsed, storage, prevState, prevTuple, nextTuple } = ctx;
            const leaseFields = prevState
                ? {
                    active_feature: prevState.active_feature,
                    status: prevState.status,
                    last_updated: prevState.last_updated,
                    blocking_reason: prevState.blocking_reason,
                }
                : null;
            if (leaseFields && isFeatureLeaseHeld(leaseFields, parsed.active_feature, Date.now(), LEASE_TTL_MIN)) {
                const leaseFileMode = storage instanceof FileHandoffStorage;
                const overrideClass = classifyLeaseOverride(parsed);
                if (!leaseFileMode || overrideClass !== "audited") {
                    const hint = `Feature lease held by "${leaseFields.active_feature}" ` +
                        `(status=${leaseFields.status}, last_updated=${leaseFields.last_updated}, ` +
                        `TTL=${LEASE_TTL_MIN}min). ` +
                        gate("FEATURE_LEASE_HELD").hintStatic +
                        (leaseFileMode && overrideClass === "unaudited"
                            ? " lease_override: true was ignored: it needs its human-attested audit line, " +
                                "a \"lease-override: <reason>\" note as pending_notes[0]."
                            : "");
                    const envelope = {
                        error: "FEATURE_LEASE_HELD",
                        attempted: {
                            prev_agent: prevTuple.agent,
                            prev_status: prevTuple.status,
                            new_agent: nextTuple.agent,
                            new_status: nextTuple.status,
                        },
                        incumbent: {
                            active_feature: leaseFields.active_feature,
                            status: leaseFields.status,
                            last_updated: leaseFields.last_updated,
                            lease_ttl_min: LEASE_TTL_MIN,
                        },
                        attempted_feature: parsed.active_feature,
                        hint,
                    };
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ FEATURE_LEASE_HELD\n${JSON.stringify(envelope, null, 2)}`,
                            }],
                        isError: true,
                    };
                }
            }
            return null;
        },
    },
    {
        name: "CUT_APPROVAL_REQUIRED",
        codes: ["CUT_APPROVAL_REQUIRED"],
        run: (ctx) => {
            const { parsed, prevState, prevTuple, nextTuple } = ctx;
            if (getActiveStorage() instanceof FileHandoffStorage &&
                isBuildEntry(prevTuple, nextTuple)) {
                const cutMissing = !hasCutApproval(prevState);
                const scopeMissing = hasDesignModeRequiringVisual(parsed.workspace_path, parsed.active_feature).required &&
                    !hasScopeDecision(parsed.workspace_path, prevState);
                if (cutMissing || scopeMissing) {
                    const scopeClause = "Scope decision missing (design/<feature>.md declares mode != no-design): " +
                        "pm sets scope_decision: single-feature (with scope_decision_why) on its pm:In_Progress write; if the work is " +
                        "more than one feature, pm stops and the coordinator, not pm, records the split in .current/feature-split.md.";
                    const hint = cutMissing
                        ? gate("CUT_APPROVAL_REQUIRED").hintStatic + (scopeMissing ? " " + scopeClause : "")
                        : scopeClause;
                    const envelope = {
                        error: "CUT_APPROVAL_REQUIRED",
                        attempted: {
                            prev_agent: prevTuple.agent,
                            prev_status: prevTuple.status,
                            new_agent: nextTuple.agent,
                            new_status: nextTuple.status,
                        },
                        allowed: allowedSuccessors("pm:In_Progress").map((c) => ({
                            new_agent: c.agent,
                            new_status: c.status,
                        })),
                        hint,
                    };
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ CUT_APPROVAL_REQUIRED\n${JSON.stringify(envelope, null, 2)}`,
                            }],
                        isError: true,
                    };
                }
            }
            return null;
        },
    },
    {
        name: "EXTERNAL_REFS_UNRESOLVED",
        codes: ["EXTERNAL_REFS_UNRESOLVED"],
        run: (ctx) => {
            const { prevState, prevTuple, nextTuple } = ctx;
            if (getActiveStorage() instanceof FileHandoffStorage &&
                isBuildEntry(prevTuple, nextTuple)) {
                if (hasUnresolvedRefs(prevState)) {
                    const refs = listUnresolvedRefs(prevState).join(", ");
                    const hint = `External reference(s) unresolved: ${refs}.` +
                        gate("EXTERNAL_REFS_UNRESOLVED").hintStatic;
                    const envelope = {
                        error: "EXTERNAL_REFS_UNRESOLVED",
                        attempted: {
                            prev_agent: prevTuple.agent,
                            prev_status: prevTuple.status,
                            new_agent: nextTuple.agent,
                            new_status: nextTuple.status,
                        },
                        allowed: allowedSuccessors("pm:In_Progress").map((c) => ({
                            new_agent: c.agent,
                            new_status: c.status,
                        })),
                        hint,
                    };
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ EXTERNAL_REFS_UNRESOLVED\n${JSON.stringify(envelope, null, 2)}`,
                            }],
                        isError: true,
                    };
                }
            }
            return null;
        },
    },
    {
        name: "REPRO_MANIFEST_MISSING",
        codes: ["REPRO_MANIFEST_MISSING"],
        run: (ctx) => {
            const { parsed, storage, prevState, prevTuple, nextTuple } = ctx;
            const bugfixHandOff = prevState?.dispatch_mode === "bugfix" &&
                prevTuple.agent === "sr-engineer" &&
                prevTuple.status === "In_Progress" &&
                nextTuple.agent === "code-reviewer" &&
                nextTuple.status === "In_Progress";
            const testsHandOff = prevTuple.agent === "qa-engineer" &&
                (prevTuple.status === "In_Progress" || prevTuple.status === "Blocked") &&
                nextTuple.agent === "sr-engineer" &&
                nextTuple.status === "In_Progress";
            const noNewTest = testsHandOff
                ? hasNoNewTestRecord(parsed.workspace_path, parsed.active_feature)
                : null;
            if (storage instanceof FileHandoffStorage &&
                (bugfixHandOff || (noNewTest !== null && !noNewTest.present))) {
                const manifest = hasExpectedRedManifest(parsed.workspace_path, parsed.active_feature);
                if (!manifest.present) {
                    if (noNewTest !== null) {
                        return {
                            content: [{
                                    type: "text",
                                    text: `⛔ REPRO_MANIFEST_MISSING: ${parsed.active_feature}. ` +
                                        `Hand-off qa-engineer → sr-engineer needs the red-test manifest ` +
                                        `at ${manifest.manifestPath}, or the no-new-test record at ` +
                                        `${noNewTest.recordPath} when the ticket needs no new test. ` +
                                        `Write one of them, then hand off again.`,
                                }],
                            isError: true,
                        };
                    }
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ REPRO_MANIFEST_MISSING: ${parsed.active_feature}. ` +
                                    `Expected repro manifest at ${manifest.manifestPath}. ` +
                                    gate("REPRO_MANIFEST_MISSING").hintStatic,
                            }],
                        isError: true,
                    };
                }
            }
            return null;
        },
    },
    {
        name: "REVIEW_VERDICT_STATUS_MISMATCH",
        codes: ["REVIEW_VERDICT_STATUS_MISMATCH", "NON_REVIEWER_VERDICT_REJECTED"],
        run: (ctx) => {
            const { parsed } = ctx;
            if (parsed.agent_id === "code-reviewer" && parsed.review_verdict) {
                const mismatch = (parsed.review_verdict === "APPROVED" &&
                    parsed.status !== "In_Progress" &&
                    parsed.status !== "PASS") ||
                    (parsed.review_verdict === "CHANGES_REQUESTED" && parsed.status !== "FAIL");
                if (mismatch) {
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ REVIEW_VERDICT_STATUS_MISMATCH: review_verdict=${parsed.review_verdict} ` +
                                    `with status=${parsed.status}. ` +
                                    gate("REVIEW_VERDICT_STATUS_MISMATCH").hintStatic,
                            }],
                        isError: true,
                    };
                }
            }
            if (judgeFieldRulesApply(ctx)) {
                const reason = uncleanRunReason(ctx);
                if (reason !== null) {
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ REVIEW_VERDICT_STATUS_MISMATCH: PASS with an unclean suite run — ${reason}. ` +
                                    gate("REVIEW_VERDICT_STATUS_MISMATCH").hintStatic,
                            }],
                        isError: true,
                    };
                }
            }
            if (ctx.storage instanceof FileHandoffStorage &&
                parsed.review_verdict &&
                parsed.agent_id &&
                parsed.agent_id !== "code-reviewer") {
                return {
                    content: [{
                            type: "text",
                            text: `⛔ NON_REVIEWER_VERDICT_REJECTED: review_verdict=${parsed.review_verdict} ` +
                                `on an agent_id=${parsed.agent_id} write. ` +
                                gate("NON_REVIEWER_VERDICT_REJECTED").hintStatic,
                        }],
                    isError: true,
                };
            }
            return null;
        },
    },
    {
        name: "NON_JUDGE_COMPLETED_TASKS_REJECTED",
        codes: ["NON_JUDGE_COMPLETED_TASKS_REJECTED"],
        run: (ctx) => {
            const { parsed } = ctx;
            if (parsed.agent_id &&
                parsed.agent_id !== JUDGE_ROLE &&
                parsed.completed_tasks.length > 0) {
                return {
                    content: [{
                            type: "text",
                            text: `⛔ NON_JUDGE_COMPLETED_TASKS_REJECTED: completed_tasks=` +
                                `[${parsed.completed_tasks.join(", ")}] on an agent_id=${parsed.agent_id} write. ` +
                                gate("NON_JUDGE_COMPLETED_TASKS_REJECTED").hintStatic,
                        }],
                    isError: true,
                };
            }
            return null;
        },
    },
    {
        name: "QA_REVIEW_RECORD",
        codes: ["QA_REVIEW_TARGET_REQUIRED"],
        run: async (ctx) => {
            const { parsed, storage } = ctx;
            const judge = resolveJudgeReport(parsed.workspace_path).judge;
            const fields = judgeReportFields(parsed, storage instanceof FileHandoffStorage);
            if ((parsed.qa_review || hasJudgeReportField(fields)) &&
                parsed.agent_id === judge &&
                (parsed.status === "PASS" || parsed.status === "FAIL")) {
                const ids = parsed.review_task_ids && parsed.review_task_ids.length > 0
                    ? parsed.review_task_ids
                    : parsed.completed_tasks;
                if (ids.length === 0) {
                    return {
                        content: [{
                                type: "text",
                                text: (parsed.qa_review
                                    ? `⛔ QA_REVIEW_TARGET_REQUIRED: qa_review on a ${parsed.status} write with `
                                    : `⛔ QA_REVIEW_TARGET_REQUIRED: judge-report fields on a ${parsed.status} write with `) +
                                    `review_task_ids and completed_tasks both empty. ` +
                                    gate("QA_REVIEW_TARGET_REQUIRED").hintStatic,
                            }],
                        isError: true,
                    };
                }
                const notes = composeJudgeReportNotes(fields);
                if (storage instanceof FileHandoffStorage) {
                    evidenceUndoByCtx.set(ctx, await recordReviewInFileUndoable(parsed.workspace_path, ids, parsed.status, judge, notes));
                }
                else if (storage.recordReviewUndoable) {
                    evidenceUndoByCtx.set(ctx, await storage.recordReviewUndoable(parsed.workspace_path, ids, parsed.status, judge, notes));
                }
                else {
                    await storage.recordReview(parsed.workspace_path, ids, parsed.status, judge, notes);
                }
            }
            return null;
        },
    },
    {
        name: "QA_COMPLETION_EVIDENCE_MISSING",
        codes: ["QA_COMPLETION_EVIDENCE_MISSING"],
        run: (ctx) => {
            const { parsed, storage, prevState } = ctx;
            const { judge, dir: judgeReportDir } = resolveJudgeReport(parsed.workspace_path);
            if (storage instanceof FileHandoffStorage &&
                parsed.agent_id === judge &&
                parsed.completed_tasks.length > 0) {
                const onDiskCompleted = new Set(prevState?.completed_tasks ?? []);
                const newIds = parsed.completed_tasks.filter((id) => !onDiskCompleted.has(id));
                if (newIds.length > 0) {
                    const ev = hasEvidenceInFile(parsed.workspace_path, newIds);
                    if (ev.missing.length > 0) {
                        const expectedPaths = ev.missing
                            .map((id) => qaEvidencePath(parsed.workspace_path, id))
                            .join(", ");
                        return {
                            content: [{
                                    type: "text",
                                    text: `⛔ QA_COMPLETION_EVIDENCE_MISSING: ${ev.missing.join(", ")}. ` +
                                        `Expected evidence file(s): ${expectedPaths} ` +
                                        `(or an existing report in ${judgeReportDir} covering the id via a covers: line). ` +
                                        gate("QA_COMPLETION_EVIDENCE_MISSING").hintStatic,
                                }],
                            isError: true,
                        };
                    }
                }
            }
            return null;
        },
    },
    {
        name: "PASS_TASKS_INCOMPLETE",
        codes: ["PASS_TASKS_INCOMPLETE"],
        run: (ctx) => {
            const { parsed, storage, prevState, feature_changed } = ctx;
            if (storage instanceof FileHandoffStorage && parsed.status === "PASS") {
                const ledger = featureLaneLedger(parsed.workspace_path, parsed.active_feature);
                const tasks = ledger.armed ? storage.listTasks(parsed.workspace_path) : null;
                if (tasks) {
                    const completedIds = new Set(parsed.completed_tasks);
                    if (!feature_changed) {
                        for (const id of prevState?.completed_tasks ?? [])
                            completedIds.add(id);
                    }
                    const open = listOpenFeatureTasks(tasks, completedIds, parsed.active_feature);
                    if (open.length > 0) {
                        return {
                            content: [{
                                    type: "text",
                                    text: `⛔ PASS_TASKS_INCOMPLETE: ${open.join(", ")}. ` +
                                        `Lane ledger ${ledger.ledgerPath} has open task(s) not in completed_tasks. ` +
                                        gate("PASS_TASKS_INCOMPLETE").hintStatic,
                                }],
                            isError: true,
                        };
                    }
                }
            }
            return null;
        },
    },
    {
        name: "PASS_MISSING_EVIDENCE",
        codes: ["MISSING_EVIDENCE"],
        run: async (ctx) => {
            const { parsed, storage } = ctx;
            if (parsed.status === "PASS" && parsed.completed_tasks.length > 0) {
                const fileMode = storage instanceof FileHandoffStorage;
                const ev = fileMode
                    ? hasPassEvidenceInFile(parsed.workspace_path, parsed.completed_tasks)
                    : await storage.hasEvidence(parsed.workspace_path, parsed.completed_tasks);
                if (ev.missing.length > 0) {
                    const detail = fileMode
                        ? `The last server-recorded verdict for each listed id is not PASS (checked: ${ev.missing.map((id) => qaEvidencePath(parsed.workspace_path, id)).join(", ")}, plus any report whose covers: line names the id). `
                        : "";
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ MISSING_EVIDENCE: ${ev.missing.join(", ")}. ${detail}${gate("MISSING_EVIDENCE").hintStatic}`,
                            }],
                        isError: true,
                    };
                }
            }
            if (judgeFieldRulesApply(ctx)) {
                const suite = parsed.qa_suite_result;
                const missing = suite === undefined
                    ? ["qa_suite_result"]
                    : [
                        ...(suite.exit_code === undefined ? ["qa_suite_result.exit_code"] : []),
                        ...(suite.failed === undefined ? ["qa_suite_result.failed"] : []),
                    ];
                if (missing.length > 0) {
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ MISSING_EVIDENCE: missing ${missing.join(", ")} on a code-reviewer PASS ` +
                                    `(evidence schema v${ctx.evidenceSchemaPin}). ` +
                                    gate("MISSING_EVIDENCE").hintStatic,
                            }],
                        isError: true,
                    };
                }
            }
            return null;
        },
    },
    {
        name: "PASS_VISUAL_SUBGATES",
        codes: ["VISUAL_BASELINES_REQUIRED", "VISUAL_EVIDENCE_MISSING", "VISUAL_WIDGETS_UNVERIFIED", "VISUAL_ASSERTIONS_REQUIRED", "VISUAL_REPORT_INCOMPLETE", "VISUAL_PROVENANCE_MISSING", "PIXEL_GATE_ATTESTATION_MISSING"],
        run: (ctx) => {
            const { parsed, evidenceSchemaPin, evidenceSchemaLabel } = ctx;
            if (parsed.status === "PASS" && parsed.completed_tasks.length > 0) {
                const armCheck = hasDesignModeRequiringVisual(parsed.workspace_path, parsed.active_feature);
                const visualGate = hasVisualBaselinesInDesign(parsed.workspace_path, parsed.active_feature);
                if (armCheck.required && !visualGate.present) {
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ VISUAL_BASELINES_REQUIRED: design/<feature>.md declares mode != no-design ` +
                                    `(mode=${armCheck.mode}, at ${armCheck.designPath}) but ## Visual Baselines is absent. ` +
                                    unknownDesignModeNote(armCheck.mode) +
                                    gate("VISUAL_BASELINES_REQUIRED").hintStatic,
                            }],
                        isError: true,
                    };
                }
                if (visualGate.present) {
                    const visEv = hasVisualEvidenceInFile(parsed.workspace_path, parsed.completed_tasks);
                    if (visEv.missing.length > 0) {
                        const expectedPaths = visEv.missing
                            .map((id) => visualEvidencePath(parsed.workspace_path, id))
                            .join(", ");
                        return {
                            content: [{
                                    type: "text",
                                    text: `⛔ VISUAL_EVIDENCE_MISSING: ${visEv.missing.join(", ")}. ` +
                                        `design/<feature>.md declares ## Visual Baselines (at ${visualGate.designPath}) ` +
                                        `but qa_reports/visual_<task-id>.md is absent for the listed task(s). ` +
                                        `Expected file(s): ${expectedPaths}. ` +
                                        `Evidence schema: ${evidenceSchemaLabel}. ` +
                                        gate("VISUAL_EVIDENCE_MISSING").hintStatic,
                                }],
                            isError: true,
                        };
                    }
                    const widgetsCheck = hasUncheckedWidgets(parsed.workspace_path, parsed.completed_tasks);
                    if (!widgetsCheck.ok) {
                        const listing = Object.entries(widgetsCheck.uncheckedByTaskId)
                            .map(([taskId, widgets]) => `${taskId}: [${widgets.join(", ")}]`)
                            .join("; ");
                        return {
                            content: [{
                                    type: "text",
                                    text: `⛔ VISUAL_WIDGETS_UNVERIFIED: ${listing}. ` +
                                        gate("VISUAL_WIDGETS_UNVERIFIED").hintStatic,
                                }],
                            isError: true,
                        };
                    }
                    if (armCheck.required) {
                        if (!designDeclaresStructuralAssertions(parsed.workspace_path, parsed.active_feature)) {
                            return {
                                content: [{
                                        type: "text",
                                        text: `⛔ VISUAL_ASSERTIONS_REQUIRED: design/<feature>.md declares mode != no-design ` +
                                            `(mode=${armCheck.mode}, at ${armCheck.designPath}) but ## Visual Structural ` +
                                            `Assertions is absent. ` +
                                            unknownDesignModeNote(armCheck.mode) +
                                            gate("VISUAL_ASSERTIONS_REQUIRED").hintStatic,
                                    }],
                                isError: true,
                            };
                        }
                        const schema = validateVisualReports(parsed.workspace_path, parsed.completed_tasks, evidenceSchemaPin);
                        if (!schema.ok) {
                            const listing = Object.entries(schema.byTaskId)
                                .map(([taskId, v]) => {
                                const reasons = [];
                                if (v.missingSections.length)
                                    reasons.push(`missing section(s): ${v.missingSections.map((s) => `## ${s}`).join(", ")}`);
                                if (v.failedCanonicalStates.length)
                                    reasons.push(`canonical-state fail: ${v.failedCanonicalStates.join("/")}`);
                                if (v.failedStructuralAssertions.length)
                                    reasons.push(`structural fail: ${v.failedStructuralAssertions.join("/")}`);
                                if (v.failedRegionDiffs.length)
                                    reasons.push(`region-diff fail: ${v.failedRegionDiffs.join("/")}`);
                                if (v.unlistedAcceptedDiffs.length)
                                    reasons.push(`accepted but not in ## Allowed Differences: ${v.unlistedAcceptedDiffs.join("/")}`);
                                if (!v.verdictPass)
                                    reasons.push("verdict != PASS");
                                return `${taskId} (at ${visualEvidencePath(parsed.workspace_path, taskId)}) {${reasons.join("; ")}}`;
                            })
                                .join(" | ");
                            return {
                                content: [{
                                        type: "text",
                                        text: `⛔ VISUAL_REPORT_INCOMPLETE: ${listing}. ` +
                                            `Evidence schema: ${evidenceSchemaLabel}. ` +
                                            gate("VISUAL_REPORT_INCOMPLETE").hintStatic,
                                    }],
                                isError: true,
                            };
                        }
                        const prov = checkVisualProvenance(parsed.workspace_path, parsed.completed_tasks);
                        if (!prov.ok) {
                            const listing = Object.entries(prov.offendingByTaskId)
                                .map(([taskId, offenses]) => `${taskId} {${offenses.join("; ")}}`)
                                .join(" | ");
                            return {
                                content: [{
                                        type: "text",
                                        text: `⛔ VISUAL_PROVENANCE_MISSING: ${listing}. ` +
                                            gate("VISUAL_PROVENANCE_MISSING").hintStatic,
                                    }],
                                isError: true,
                            };
                        }
                        const attestation = checkPixelGateAttestation(parsed.workspace_path, parsed.completed_tasks);
                        if (!attestation.ok) {
                            const listing = Object.entries(attestation.offendingByTaskId)
                                .map(([taskId, offenses]) => {
                                const surfaces = offenses
                                    .map((o) => o.replace(/^missing-attestation:/, ""))
                                    .join(", ");
                                return `${taskId} {${surfaces}}`;
                            })
                                .join(" | ");
                            return {
                                content: [{
                                        type: "text",
                                        text: `⛔ PIXEL_GATE_ATTESTATION_MISSING: ${listing}. ` +
                                            gate("PIXEL_GATE_ATTESTATION_MISSING").hintStatic,
                                    }],
                                isError: true,
                            };
                        }
                    }
                }
            }
            return null;
        },
    },
    {
        name: "PASS_EXPECTED_RED_DIFF",
        codes: ["EXPECTED_RED_DIFF_MISSING"],
        run: (ctx) => {
            const { parsed, storage, evidenceSchemaPin } = ctx;
            if (judgeFieldRulesApply(ctx)) {
                const manifest = countExpectedRedManifestEntries(parsed.workspace_path, parsed.active_feature);
                const diff = parsed.expected_red_diff;
                let text = null;
                if (manifest.present && (diff === undefined || diff === "skipped-no-manifest")) {
                    text =
                        `⛔ EXPECTED_RED_DIFF_MISSING: expected-red manifest exists (at ${manifest.manifestPath}, ` +
                            `${manifest.entries} entries) but expected_red_diff is ` +
                            `${diff === undefined ? "missing" : '"skipped-no-manifest"'}. `;
                }
                else if (diff !== undefined && diff !== "skipped-no-manifest" && diff.manifest_entries !== manifest.entries) {
                    text =
                        `⛔ EXPECTED_RED_DIFF_MISSING: expected_red_diff.manifest_entries is ${diff.manifest_entries} ` +
                            `but the manifest at ${manifest.manifestPath} has ${manifest.entries} entries. `;
                }
                if (text !== null) {
                    return {
                        content: [{ type: "text", text: text + gate("EXPECTED_RED_DIFF_MISSING").hintStatic }],
                        isError: true,
                    };
                }
            }
            if (parsed.status === "PASS" && parsed.completed_tasks.length > 0) {
                if (storage instanceof FileHandoffStorage) {
                    const manifest = hasExpectedRedManifest(parsed.workspace_path, parsed.active_feature);
                    if (manifest.present) {
                        const disposition = hasExpectedRedDisposition(parsed.workspace_path, parsed.completed_tasks, evidenceSchemaPin);
                        if (!disposition.present) {
                            return {
                                content: [{
                                        type: "text",
                                        text: `⛔ EXPECTED_RED_DIFF_MISSING: ${parsed.completed_tasks.join(", ")}. ` +
                                            `Expected-red manifest exists (at ${manifest.manifestPath}) but no ` +
                                            `## Expected-Red Diff section was found for the listed task(s). ` +
                                            gate("EXPECTED_RED_DIFF_MISSING").hintStatic,
                                    }],
                                isError: true,
                            };
                        }
                    }
                }
            }
            return null;
        },
    },
    {
        name: "PASS_AC_EXECUTION_LOG",
        codes: ["AC_EXECUTION_LOG_MISSING"],
        run: (ctx) => {
            const { parsed, storage, evidenceSchemaPin, evidenceSchemaLabel } = ctx;
            if (judgeFieldRulesApply(ctx) && (parsed.ac_execution_log ?? []).length === 0) {
                const arm = acExecutionLogArmed(parsed.workspace_path, parsed.active_feature);
                if (arm.armed) {
                    return {
                        content: [{ type: "text",
                                text: `⛔ AC_EXECUTION_LOG_MISSING: ac_execution_log is missing on a PASS while spec ${arm.specPath} ` +
                                    `arms the AC Execution Log check (evidence schema v${evidenceSchemaPin}). ` +
                                    gate("AC_EXECUTION_LOG_MISSING").hintStatic, }],
                        isError: true,
                    };
                }
            }
            if (parsed.status === "PASS" && parsed.completed_tasks.length > 0) {
                if (storage instanceof FileHandoffStorage) {
                    const arm = hasProofAnnotatedAC(parsed.workspace_path, parsed.active_feature);
                    if (arm.armed) {
                        const disposition = hasAcExecutionLogDisposition(parsed.workspace_path, parsed.completed_tasks, evidenceSchemaPin);
                        if (!disposition.present) {
                            const inspected = disposition.checkedPaths.length > 0
                                ? disposition.checkedPaths.join(", ")
                                : "(none — no review file resolved for the listed task(s))";
                            return {
                                content: [{ type: "text",
                                        text: `⛔ AC_EXECUTION_LOG_MISSING: ${parsed.completed_tasks.join(", ")}. ` +
                                            `Spec ${arm.specPath} declares ≥1 proof:-annotated AC but no ` +
                                            `## AC Execution Log section was found for the listed task(s). ` +
                                            `Expected heading: "## AC Execution Log". ` +
                                            `Inspected: ${inspected}. ` +
                                            `Evidence schema: ${evidenceSchemaLabel}. ` +
                                            gate("AC_EXECUTION_LOG_MISSING").hintStatic, }],
                                isError: true,
                            };
                        }
                    }
                    const ticket = evaluateTicketAcceptance(parsed.workspace_path, parsed.active_feature, parsed.completed_tasks, evidenceSchemaPin);
                    if (ticket.armed && ticket.rejected) {
                        return {
                            content: [{ type: "text",
                                    text: `⛔ AC_EXECUTION_LOG_MISSING: ${parsed.completed_tasks.join(", ")}. ` +
                                        renderTicketAcceptanceRejection(ticket, evidenceSchemaLabel), }],
                            isError: true,
                        };
                    }
                }
            }
            return null;
        },
    },
    {
        name: "MISSING_REVIEW_EVIDENCE",
        codes: ["MISSING_REVIEW_EVIDENCE"],
        run: async (ctx) => {
            const { parsed, storage } = ctx;
            const reviewScopeIds = parsed.review_task_ids && parsed.review_task_ids.length > 0
                ? parsed.review_task_ids
                : parsed.completed_tasks;
            if (storage instanceof FileHandoffStorage &&
                parsed.agent_id === resolveJudgeReport(parsed.workspace_path).judge &&
                parsed.status === "PASS" &&
                reviewScopeIds.length > 0) {
                const ev = await storage.hasCodeReviewEvidence(parsed.workspace_path, reviewScopeIds);
                if (ev.missing.length > 0) {
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ MISSING_REVIEW_EVIDENCE: ${ev.missing.join(", ")}. ` +
                                    gate("MISSING_REVIEW_EVIDENCE").hintStatic,
                            }],
                        isError: true,
                    };
                }
            }
            return null;
        },
    },
];
const ALL_AGENT_NAMES = [
    "pm",
    "architect",
    "sr-engineer",
    "code-reviewer",
    "qa-engineer",
];
const ALL_STATUS_NAMES = ["In_Progress", "PASS", "FAIL", "Blocked"];
function effectiveAllowedSuccessors(prev, counters, options = {}) {
    const { assumeResumeOf = true, featureChanged } = options;
    const featureChangedBranches = featureChanged === undefined ? [false, true] : [featureChanged];
    const out = [];
    for (const agent of ALL_AGENT_NAMES) {
        for (const status of ALL_STATUS_NAMES) {
            const accepted = featureChangedBranches.some((feature_changed) => validateTransition({
                prev,
                next: { agent, status },
                prev_review_round: counters.review_round,
                prev_hop_count: counters.hop_count,
                feature_changed,
                next_resume_of: assumeResumeOf && agent === "code-reviewer" ? agent : undefined,
                prev_sr_return_count: counters.sr_return_count ?? 0,
            }) === null);
            if (accepted)
                out.push({ agent, status });
        }
    }
    return out;
}
async function handleUpdateStateCore(parsed) {
    enforcePreFlight(parsed.workspace_path, "tw_update_state");
    parsed = { ...parsed, completed_tasks: parsed.completed_tasks ?? [] };
    if (parsed.resume_of !== "code-reviewer") {
        parsed = { ...parsed, resume_of: undefined };
    }
    if (parsed.status === "PASS") {
        const gate = requireJudge(parsed.agent_id, "tw_update_state(status=PASS)");
        if (!gate.ok) {
            return { content: [{ type: "text", text: gate.message ?? "blocked" }], isError: true };
        }
    }
    const storage = getActiveStorage();
    const prevState = storage.parse(parsed.workspace_path);
    const prev_review_round = prevState?.review_round ?? 0;
    const prev_hop_count = prevState?.hop_count ?? 0;
    const prev_review_rounds_total = prevState?.review_rounds_total ?? 0;
    const feature_changed = prevState
        ? prevState.active_feature !== parsed.active_feature
        : true;
    const evidenceSchemaPin = feature_changed
        ? EVIDENCE_SCHEMA_CURRENT
        : prevState?.evidence_schema;
    const evidenceSchemaLabel = evidenceSchemaPin !== undefined
        ? `v${evidenceSchemaPin}`
        : "absent pin (v2 normalized-contains default)";
    const prevTuple = {
        agent: prevState?.last_agent ?? null,
        status: prevState?.status ?? null,
    };
    const nextTuple = {
        agent: parsed.agent_id ?? null,
        status: parsed.status,
    };
    const ctx = {
        parsed,
        storage,
        prevState,
        prevTuple,
        nextTuple,
        prev_review_round,
        prev_hop_count,
        feature_changed,
        evidenceSchemaPin,
        evidenceSchemaLabel,
    };
    let pipelineRejection;
    try {
        pipelineRejection = await runUpdateStatePipeline(UPDATE_STATE_GATE_PIPELINE, ctx);
    }
    catch (err) {
        undoRecordedEvidence(ctx);
        throw err;
    }
    if (pipelineRejection) {
        undoRecordedEvidence(ctx);
        return pipelineRejection;
    }
    const { review_round: new_review_round, hop_count: new_hop_count, review_rounds_total: new_review_rounds_total, } = computeNewRound(prev_review_round, 0, nextTuple, prevTuple, parsed.pending_notes, prev_hop_count, feature_changed, prev_review_rounds_total);
    const new_sr_return_count = computeSrReturnCount(prevState?.sr_return_count ?? 0, prevTuple, nextTuple, feature_changed);
    const pending = [...parsed.pending_notes];
    if (new_review_round >= 4 && prev_review_round < 4) {
        pending.unshift("⛔ Review Round 4: forced rollback to pm — no further code-review allowed until PM resets.");
    }
    if (new_hop_count >= HOP_CAP_EXPORTED && prev_hop_count < HOP_CAP_EXPORTED) {
        pending.unshift(`⛔ Hop cap reached (hop_count=${new_hop_count}/${HOP_CAP_EXPORTED}): ` +
            "next role transition will be rejected (HOP_CAP_EXCEEDED) — only (pm, In_Progress) may land. " +
            "Halt autonomous dispatch and surface to human; only an active_feature change resets the counter.");
    }
    const ledgerRemove = parsed.agent_id === JUDGE_ROLE &&
        parsed.status === "FAIL" &&
        parsed.review_task_ids !== undefined &&
        parsed.review_task_ids.length > 0
        ? parsed.review_task_ids
        : [];
    const result = await writeStateKeepingEvidence(ctx, () => storage.writeState({
        workspacePath: parsed.workspace_path,
        activeFeature: parsed.active_feature,
        status: parsed.status,
        completedTasks: parsed.completed_tasks,
        ...(storage instanceof FileHandoffStorage && {
            completedTasksCarry: { remove: ledgerRemove },
        }),
        pendingNotes: pending,
        blockingReason: parsed.blocking_reason,
        lastAgent: parsed.agent_id,
        prdPath: parsed.prd_path,
        reviewRound: new_review_round,
        hopCount: new_hop_count,
        reviewRoundsTotal: new_review_rounds_total,
        scopeDecision: parsed.scope_decision,
        scopeDecisionWhy: parsed.scope_decision_why,
        cutApproved: parsed.cut_approved,
        externalRefs: parsed.external_refs,
        nextRole: parsed.next_role,
        resumeOf: parsed.resume_of,
        reviewVerdict: parsed.review_verdict,
        dispatchPins: parsed.dispatch_pins,
        dispatchMode: parsed.dispatch_mode,
        evidenceSchema: feature_changed ? EVIDENCE_SCHEMA_CURRENT : undefined,
        cutApprovedSource: parsed.cut_approved_source,
        dispatchMechanism: parsed.dispatch_mechanism,
        dispatchMechanismTier: parsed.dispatch_mechanism_tier,
        srReturnCount: new_sr_return_count,
    }));
    if (parsed.dispatch_mechanism) {
        appendDispatchRecord(parsed.workspace_path, {
            feature: parsed.active_feature,
            agent_id: parsed.agent_id,
            dispatch_mechanism: parsed.dispatch_mechanism,
            dispatch_mechanism_tier: parsed.dispatch_mechanism_tier,
        });
    }
    if (parsed.status === "PASS" &&
        parsed.agent_id === JUDGE_ROLE &&
        "deletePrdChunks" in storage &&
        typeof storage.deletePrdChunks === "function") {
        try {
            await awaitAllInflightFor(parsed.workspace_path);
            storage.deletePrdChunks(parsed.workspace_path);
        }
        catch {
        }
    }
    if (storage instanceof FileHandoffStorage &&
        parsed.agent_id === JUDGE_ROLE &&
        parsed.status === "PASS") {
        emitFeatureMetrics({
            workspacePath: parsed.workspace_path,
            feature: parsed.active_feature,
            reviewRoundsTotal: prevState?.review_rounds_total ?? 0,
            hops: prevState?.hop_count ?? 0,
        });
    }
    const shrinkWarnings = [];
    if (prevState && !feature_changed) {
        if (parsed.dispatch_pins) {
            const prevPinKeys = Object.keys(prevState.dispatch_pins ?? {});
            const nextPinKeys = new Set(Object.keys(parsed.dispatch_pins));
            const dropped = prevPinKeys.filter((k) => !nextPinKeys.has(k));
            if (dropped.length > 0) {
                shrinkWarnings.push(`dispatch_pins REPLACES wholesale, not merges: this write kept ` +
                    `${prevPinKeys.length - dropped.length} of ${prevPinKeys.length} prior entries — dropped: ` +
                    `${dropped.join(", ")}. If unintended, read the previous state and ` +
                    `re-write the FULL map including every still-wanted pin.`);
            }
        }
        if (parsed.external_refs) {
            const prevRefs = prevState.external_refs ?? [];
            const nextRefSet = new Set(parsed.external_refs.map((r) => r.ref));
            const dropped = prevRefs.filter((r) => !nextRefSet.has(r.ref)).map((r) => r.ref);
            if (dropped.length > 0) {
                shrinkWarnings.push(`external_refs REPLACES wholesale, not merges: this write kept ` +
                    `${prevRefs.length - dropped.length} of ${prevRefs.length} prior entries — dropped: ` +
                    `${dropped.join(", ")}. If unintended, read the previous state and ` +
                    `re-write the FULL ledger including every still-wanted entry.`);
            }
        }
    }
    const nextRoleWarnings = [];
    if (parsed.next_role) {
        const counters = {
            review_round: new_review_round,
            hop_count: new_hop_count,
            sr_return_count: new_sr_return_count,
        };
        const effective = effectiveAllowedSuccessors(nextTuple, counters);
        const isLegalSuccessor = effective.some((e) => e.agent === parsed.next_role);
        if (!isLegalSuccessor) {
            const strict = effectiveAllowedSuccessors(nextTuple, counters, { assumeResumeOf: false });
            const strictKeys = new Set(strict.map((e) => `${e.agent}:${e.status}`));
            const sameFeatureOnly = effectiveAllowedSuccessors(nextTuple, counters, { featureChanged: false });
            const sameFeatureKeys = new Set(sameFeatureOnly.map((e) => `${e.agent}:${e.status}`));
            const allowedPairs = effective
                .filter((e) => !(e.agent === nextTuple.agent && e.status === nextTuple.status))
                .map((e) => {
                const pairKey = `${e.agent}:${e.status}`;
                const clauses = [];
                if (!strictKeys.has(pairKey)) {
                    clauses.push(`only legal with resume_of="${e.agent}"`);
                }
                if (!sameFeatureKeys.has(pairKey)) {
                    clauses.push("only legal if the next write opens a new feature");
                }
                return clauses.length > 0 ? `${pairKey} (${clauses.join("; ")})` : pairKey;
            });
            nextRoleWarnings.push(`next_role="${parsed.next_role}" does not match any allowed successor of the state ` +
                `just written (${nextTuple.agent}:${nextTuple.status}). Actual allowed next ` +
                `(agent:status) pair(s): ${allowedPairs.length > 0
                    ? allowedPairs.join(", ")
                    : "(none — no successor is currently reachable from this state)"}. ` +
                `next_role is advisory-only and this write was NOT rejected, but a next hop that follows ` +
                `next_role as given will be rejected — re-route to one of the allowed pair(s) ` +
                `above, or omit next_role and let the acting role decide.`);
        }
    }
    let responseText = result;
    if (shrinkWarnings.length > 0 || nextRoleWarnings.length > 0) {
        try {
            const envelope = JSON.parse(result);
            envelope.warnings = [
                ...(Array.isArray(envelope.warnings) ? envelope.warnings : []),
                ...shrinkWarnings,
                ...nextRoleWarnings,
            ];
            responseText = JSON.stringify(envelope);
        }
        catch {
        }
    }
    return { content: [{ type: "text", text: responseText }] };
}
//# sourceMappingURL=handoff-orchestrator.js.map