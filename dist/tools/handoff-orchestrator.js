// Coded by @sr-engineer
// tw_update_state gate-policy orchestration. The handoff read/write path and
// its lock → freshness → atomic write contract live in tools/handoff.ts.
// The check order is frozen and additive: UPDATE_STATE_GATE_PIPELINE below is
// the order, and a test pins it. Insert new checks; never reorder or merge.
// Do not re-indent gate bodies: some tests pin their exact byte shape.
// Why: specs/e260a-tools-a-h-rationale.md, "tools/handoff-orchestrator.ts — check order".
import { enforcePreFlight } from "../guards/session.js";
import { getActiveStorage, FileHandoffStorage } from "./storage.js";
import { requireJudge, JUDGE_ROLE, validateTransition, computeNewRound, computeSrReturnCount, allowedSuccessors, HOP_CAP_EXPORTED, } from "./transitions.js";
import { hasVisualBaselinesInDesign, hasVisualEvidenceInFile, visualEvidencePath, hasUncheckedWidgets, hasDesignModeRequiringVisual, designDeclaresStructuralAssertions, validateVisualReports, checkVisualProvenance, checkBaselineManifest, checkPixelGateAttestation, checkSourceCredibility, unknownDesignModeNote, } from "../gates/visual.js";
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
// ==========================================
// tw_get_state tool handler. Lives next to its sibling handleUpdateState
// because both are MCP tool handlers for the same handoff.md surface (read
// vs. write); they are not part of the parse/write library code that
// tools/handoff.ts re-exports. registry.ts imports both from this module.
// ==========================================
// --- No guard: reading state IS the pre-flight check ---
export async function handleGetState(args) {
    const { workspace_path } = args;
    const result = getActiveStorage().readState(workspace_path);
    return { content: [{ type: "text", text: withDispatchPinsAdvisory(withoutDispatchMechanismTier(result)) }] };
}
// Read-side advisory for on-disk dispatch_pins outside the tier enum (E300).
// A pin written before the enum or by hand is reported, never rejected on
// read: the boundary rejects the NEXT tw_update_state that carries it. Adds a
// top-level dispatch_pins_advisory to the envelope only when at least one pin
// is out of enum; otherwise (no pins, all in enum, payload not a JSON object)
// returns the original text byte-identical. Advisory only — never throws.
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
        // Advisory only — an unparseable payload keeps its original text.
        return text;
    }
}
// Read-view omission of the previous hop's dispatch_mechanism_tier (E184).
// The next writer reads tw_get_state first, so a tier value there invites
// copying instead of self-reporting. The record itself is untouched: the
// handoff file, readHandoffState/parseHandoff and .current/<lane>/dispatch.jsonl
// still carry it. Drops only the TOP-LEVEL key; when it is absent, or the
// payload is not a JSON object, returns the original text byte-identical.
// Never throws.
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
// Feature-lease TTL: how long an unfinished feature keeps exclusive hold of
// the workspace before another feature may take over. A fixed constant, not
// a config knob (like STALE_DISPATCH_THRESHOLD_MIN in tools/handoff-parse.ts
// and HOP_CAP): expiring a stale lease is a safety self-heal, not policy.
// 30 min is deliberately longer than the 15-min dispatch-staleness
// threshold, because a whole feature legitimately has longer idle gaps than
// a single dispatch. Changing it needs a spec amendment. (E1)
const LEASE_TTL_MIN = 30;
// Thin telemetry wrapper: the one place every GATE_REGISTRY rejection is
// recorded, so the check-order body in handleUpdateStateCore stays free of
// telemetry code. emitGateTelemetry swallows its own errors, so a telemetry
// failure never changes or hides the returned ToolResult.
// enforcePreFlight's thrown session-guard exceptions propagate through
// unmodified — they are not a GateErrorCode. (D3)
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
// Undo for the qa_review evidence the QA_REVIEW_RECORD step appended on this
// write (file mode, or a storage offering recordReviewUndoable, i.e. SQLite),
// keyed by the write's gate context. A write that does not
// land (a later step rejects it, or the pipeline or the state write throws)
// runs it, so the evidence files never record a verdict the server refused. A
// WeakMap, because the readonly context type is owned by gates/pipeline.ts.
const evidenceUndoByCtx = new WeakMap();
// Runs and forgets the evidence undo registered for `ctx`, if any. Never
// throws (the undo itself never throws).
function undoRecordedEvidence(ctx) {
    const undo = evidenceUndoByCtx.get(ctx);
    evidenceUndoByCtx.delete(ctx);
    if (undo)
        undo();
}
// Runs the state write for `ctx`: on success the recorded evidence is kept
// (the undo is discarded); on a throw it is undone and the same error is
// rethrown.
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
// The judge-report fields of a write (E556). File mode carries every field;
// SQLite keeps today's notes, so it sees only qa_review and passed / total /
// command (spec D1, S17).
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
// The pin-4 judge-report rules (E556, spec D2) apply to a file-mode PASS by
// the judge on a feature pinned at evidence schema 4 or later, whatever its
// review_verdict and whether or not completed_tasks is empty.
function judgeFieldRulesApply(ctx) {
    const { parsed, storage, evidenceSchemaPin } = ctx;
    return (storage instanceof FileHandoffStorage &&
        evidenceSchemaPin !== undefined &&
        evidenceSchemaPin >= EVIDENCE_SCHEMA_JUDGE_FIELDS &&
        parsed.status === "PASS" &&
        parsed.agent_id === resolveJudgeReport(parsed.workspace_path).judge);
}
// The first clean-run rule a pin-4 PASS breaks (spec D3, Copy e556.err.verdict),
// or null. Runs only when exit_code and failed are both present.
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
// The four build-entry attestation checks arm on pm:In_Progress ->
// {architect, qa-engineer}:In_Progress (E435: qa-engineer writes the tests
// before sr-engineer builds). The pm -> code-reviewer resume edge stays exempt.
function isBuildEntry(prev, next) {
    return ((next.agent === "architect" || next.agent === "qa-engineer") &&
        next.status === "In_Progress" &&
        prev.agent === "pm" &&
        prev.status === "In_Progress");
}
// The tw_update_state gate pipeline: this array IS the frozen, additive check
// order. Add a gate by inserting a step at its position, never by editing a
// neighbour's body. One step per gate family; the PASS-path visual sub-gates
// share derived state (armCheck/visualGate) and stay one step. The qa_review
// auto-record, the only side effect mid-sequence, keeps its own step.
export const UPDATE_STATE_GATE_PIPELINE = [
    {
        name: "TRANSITION_VALIDATION",
        codes: TRANSITION_GATE_CODES,
        run: (ctx) => {
            const { parsed, prevTuple, nextTuple, prev_review_round, prev_visual_round, prev_hop_count, feature_changed } = ctx;
            const rejection = validateTransition({
                prev: prevTuple,
                next: nextTuple,
                prev_review_round,
                prev_visual_round,
                // v7 (c9-protocol-fields AC-4) — structured Amend-Resume field.
                // Replaces the former next_pending_notes token grep; legacy
                // `resume_of: <role>` pending_notes lines are inert (DR-2).
                // Only code-reviewer resumes: normalised at handler entry.
                next_resume_of: parsed.resume_of,
                // v9 — hop-cap inputs (d2-server-brake-accounting). Arms the
                // HOP_CAP_EXCEEDED override: fires when the feature's persisted
                // hop_count is at/over cap on a counted role transition that is not
                // the (pm, In_Progress) landing; feature_changed=true bypasses.
                prev_hop_count,
                feature_changed,
                // Always 0 under SQLite, which never persists the counter.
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
        codes: ["FEATURE_LEASE_HELD", "LEASE_OVERRIDE_AUDIT_MISSING"],
        run: (ctx) => {
            const { parsed, storage, prevState, prevTuple, nextTuple } = ctx;
            // Feature-lease gate: reject a write with a different active_feature while
            // the incumbent feature is unfinished (status != PASS; Blocked still holds,
            // except a batch stop: blocking_reason starting "stopped — ")
            // and fresh (last_updated within LEASE_TTL_MIN), so a workspace holds at
            // most one unfinished feature. Runs before the build-entry attestation
            // gates. pending_notes is passed only in file mode, on purpose.
            // Why: specs/e260a-tools-a-h-rationale.md, "tools/handoff-orchestrator.ts — FEATURE_LEASE".
            const leaseFields = prevState
                ? {
                    active_feature: prevState.active_feature,
                    status: prevState.status,
                    last_updated: prevState.last_updated,
                    last_agent: prevState.last_agent,
                    next_role: prevState.next_role,
                    // File mode only — undefined for SQLite/HTTP storage. (E13)
                    pending_notes: storage instanceof FileHandoffStorage
                        ? prevState.pending_notes
                        : undefined,
                    // Every storage mode: the batch-stop release reads it.
                    blocking_reason: prevState.blocking_reason,
                }
                : null;
            if (leaseFields && isFeatureLeaseHeld(leaseFields, parsed.active_feature, Date.now(), LEASE_TTL_MIN)) {
                // Human-attested lease override, file mode only (SQLite ignores
                // lease_override and falls through to the unchanged
                // FEATURE_LEASE_HELD reject). Read from the incoming tool args, so
                // it applies to this write only. The audit check lives inside this
                // lease-held branch on purpose: an override with nothing to bypass
                // does nothing, so an unaudited lease_override on an unheld lease is
                // never rejected.
                const leaseFileMode = storage instanceof FileHandoffStorage;
                const overrideClass = classifyLeaseOverride(parsed);
                if (leaseFileMode && overrideClass === "audited") {
                    // BYPASS — fall through to the remaining gates; the lease-held
                    // rejection is suppressed for THIS write only.
                }
                else if (leaseFileMode && overrideClass === "unaudited") {
                    // AC2 — an unaudited bypass is rejected loud with its own code,
                    // never silently accepted and never silently downgraded to the
                    // plain FEATURE_LEASE_HELD envelope.
                    const hint = gate("LEASE_OVERRIDE_AUDIT_MISSING").hintStatic;
                    const envelope = {
                        error: "LEASE_OVERRIDE_AUDIT_MISSING",
                        attempted_feature: parsed.active_feature,
                        incumbent: {
                            active_feature: leaseFields.active_feature,
                            status: leaseFields.status,
                            last_updated: leaseFields.last_updated,
                            lease_ttl_min: LEASE_TTL_MIN,
                        },
                        hint,
                    };
                    return {
                        content: [{
                                type: "text",
                                text: `⛔ LEASE_OVERRIDE_AUDIT_MISSING\n${JSON.stringify(envelope, null, 2)}`,
                            }],
                        isError: true,
                    };
                }
                else {
                    const hint = `Feature lease held by "${leaseFields.active_feature}" ` +
                        `(status=${leaseFields.status}, last_updated=${leaseFields.last_updated}, ` +
                        `TTL=${LEASE_TTL_MIN}min). ` +
                        gate("FEATURE_LEASE_HELD").hintStatic;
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
        name: "SCOPE_DECISION_REQUIRED",
        codes: ["SCOPE_DECISION_REQUIRED"],
        run: (ctx) => {
            const { parsed, prevState, prevTuple, nextTuple } = ctx;
            // Scope-decision gate: on the build-entry edge (pm:In_Progress →
            // {architect,qa-engineer}:In_Progress), reject when the design is armed
            // (mode != no-design) and no scope decision is recorded. Pinning prev=pm
            // keeps re-entry safe: architect→qa-engineer and the qa-engineer
            // self-loop are never gated. Kept out of transitions.ts, which stays pure.
            if (isBuildEntry(prevTuple, nextTuple)) {
                const arm = hasDesignModeRequiringVisual(parsed.workspace_path, parsed.active_feature);
                if (arm.required && !hasScopeDecision(parsed.workspace_path, prevState)) {
                    const hint = gate("SCOPE_DECISION_REQUIRED").hintStatic;
                    const envelope = {
                        error: "SCOPE_DECISION_REQUIRED",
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
                                text: `⛔ SCOPE_DECISION_REQUIRED\n${JSON.stringify(envelope, null, 2)}`,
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
            const { prevState, prevTuple, nextTuple } = ctx;
            // Cut-approval gate: same build-entry edge as the scope-decision gate, but
            // unconditional — a human approves the ticket cut before any build role
            // gets the handoff. Its own error code, not a merged envelope, so each
            // hint stays actionable. File mode only: cut_approved lives in the handoff
            // frontmatter, so under SQLite/HTTP the gate would always fire.
            if (getActiveStorage() instanceof FileHandoffStorage &&
                isBuildEntry(prevTuple, nextTuple)) {
                if (!hasCutApproval(prevState)) {
                    const hint = gate("CUT_APPROVAL_REQUIRED").hintStatic;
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
            // External-refs gate: third attestation gate on the build-entry edge.
            // Fires only when prevState.external_refs has an entry with state
            // "unresolved"; absent or empty means PM's resource audit found none.
            // Pinning prev=pm keeps a ledger from an earlier PM write from
            // re-blocking later hops. File mode only: the ledger lives in the
            // handoff frontmatter.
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
        name: "SOURCE_CREDIBILITY_UNVERIFIED",
        codes: ["SOURCE_CREDIBILITY_UNVERIFIED"],
        run: (ctx) => {
            const { parsed, prevTuple, nextTuple } = ctx;
            // Source-credibility gate: fourth attestation check on the build-entry
            // edge. It reads design/<feature>.md directly, so it works in every
            // storage mode (no FileHandoffStorage guard), and arms on the
            // fetch-based-mode list inside checkSourceCredibility. Pinning prev=pm
            // keeps re-entry safe. Independent of the PASS-time baseline-manifest
            // gates: different edge, different check.
            if (isBuildEntry(prevTuple, nextTuple)) {
                const cred = checkSourceCredibility(parsed.workspace_path, parsed.active_feature);
                if (!cred.ok) {
                    const rows = cred.offendingRows.join(", ");
                    const hint = `Source-credibility attestation missing or unverified for: ${rows}.` +
                        gate("SOURCE_CREDIBILITY_UNVERIFIED").hintStatic;
                    const envelope = {
                        error: "SOURCE_CREDIBILITY_UNVERIFIED",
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
                                text: `⛔ SOURCE_CREDIBILITY_UNVERIFIED\n${JSON.stringify(envelope, null, 2)}`,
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
            // Repro-first gate, bugfix mode only: on sr-engineer:In_Progress →
            // code-reviewer:In_Progress, block when dispatch_mode is "bugfix" and no
            // repro manifest (qa_reports/expected-red_<feature>.txt) exists. The
            // Blocked escape edge to pm is not checked, so escalation stays open.
            // A repro test is a declared-red test, so hasExpectedRedManifest() is
            // reused. File mode only: the manifest and dispatch_mode are file-only.
            // Hand-off (E432, E435): the same manifest is also required when
            // qa-engineer hands the tests to sr-engineer, unless
            // qa recorded qa_reports/no-new-test_<feature>.txt (ruling 10). Existence
            // only. Bug tickets share the manifest (ruling 4): the bugfix check
            // below still runs on sr -> code-reviewer and never asks who wrote it.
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
            // Review-verdict/status mismatch gate: fires only when a code-reviewer
            // write carries a review_verdict that disagrees with status. APPROVED
            // pairs with In_Progress, CHANGES_REQUESTED with FAIL; a FAIL write with
            // no verdict is legal. Plain-text envelope, outside the
            // TransitionRejection union. Reads only the incoming args, so it works
            // in every storage mode.
            if (parsed.agent_id === "code-reviewer" && parsed.review_verdict) {
                const mismatch = (parsed.review_verdict === "APPROVED" &&
                    parsed.status !== "In_Progress" &&
                    // A reviewer PASS is an approval too. (E431, E435)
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
            // Clean-run rule (E556, spec D3): a pin-4 file-mode PASS by the judge,
            // with or without review_verdict, needs a clean suite run or every
            // failure listed in expected_red_diff.red_off_manifest; a still-red
            // manifest test never passes, nor (bugfix) any red off the manifest.
            // Runs before the record step, so a refusal records nothing.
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
            // Authorship half: review_verdict belongs to the code-reviewer, so any
            // other identity carrying it is rejected; otherwise a forged APPROVED
            // could steer auto-routing. No edge exemption (E435: the APPROVED
            // handoff to qa-engineer is gone). Disjoint from the branch above (it
            // splits on agent_id). File mode only: SQLite never persists
            // review_verdict, so nothing downstream reads a forgery.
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
            // code-reviewer is the judge: any other identity carrying a non-empty
            // completed_tasks is rejected. Reads only the incoming args (every
            // storage mode). (E40, E435)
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
            // Record QA evidence first so the PASS gate below sees the row or file
            // just written. Fires only on a PASS/FAIL write by the judge
            // (code-reviewer, E432/E435) with
            // qa_review. The stamp targets review_task_ids if non-empty, else
            // completed_tasks; both empty is rejected with QA_REVIEW_TARGET_REQUIRED
            // before anything is recorded. Reads only the incoming args.
            // Why: specs/e260a-tools-a-h-rationale.md, "tools/handoff-orchestrator.ts — QA_REVIEW_RECORD".
            // File mode also records when the write carries a judge-report field
            // (qa_suite_result.exit_code / .failed, expected_red_diff, a non-empty
            // ac_execution_log) without qa_review; SQLite keeps the qa_review
            // trigger and today's notes. (E556, spec D1)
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
                // File mode records through the undoable variant (same bytes), and a
                // storage that offers recordReviewUndoable (SQLite) does the same, so
                // handleUpdateStateCore can revert the record if this write does not
                // land. Any other storage records as before, with no undo.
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
            // Completion-evidence gate: a write by the judge (code-reviewer) whose completed_tasks
            // adds ids not in the on-disk set needs per-id evidence in the judge report on disk
            // (hasEvidenceInFile: a per-id file or a covers: line), whatever the status. Ids
            // already on disk need none. Runs after the qa_review record, so a write's own review
            // counts. No exemptions and no prevState guard; other identities belong to the gate
            // above. File mode only.
            // Why: specs/e260a-tools-a-h-rationale.md, "tools/handoff-orchestrator.ts — QA_COMPLETION_EVIDENCE_MISSING".
            if (storage instanceof FileHandoffStorage &&
                parsed.agent_id === judge &&
                parsed.completed_tasks.length > 0) {
                const onDiskCompleted = new Set(prevState?.completed_tasks ?? []);
                const newIds = parsed.completed_tasks.filter((id) => !onDiskCompleted.has(id));
                if (newIds.length > 0) {
                    const ev = hasEvidenceInFile(parsed.workspace_path, newIds);
                    if (ev.missing.length > 0) {
                        // Name the exact expected evidence file per offending id (the
                        // path hasEvidenceInFile checked) plus the covers: fallback, so
                        // the writer knows which file clears the gate.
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
            // PASS-time open-task gate: a PASS is terminal, so every open row of the
            // feature's own lane ledger must be in the completed set (this write's
            // ids plus the on-disk ids of the same feature), ticked, or voided.
            // Post-PASS role rows are exempt, and so are sibling-ticket
            // `T-<ticket>-NN` rows (specs/e510-open-task-sibling.md). A ledger parse
            // error propagates. File mode only. Spec: specs/e247-qa-pass-unticked-gate.md.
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
            // Evidence gate for PASS path. File mode: every listed id needs a
            // report (direct or covers:) whose last server-recorded verdict is
            // PASS; runs after the qa_review auto-record, so this write's own
            // verdict counts. SQLite: a PASS reports row.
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
            // Pin 4 (E556): a file-mode PASS by the judge also needs
            // qa_suite_result with exit_code and failed. Runs after the record
            // step and the per-id check above; the record's undo removes this
            // write's section on a refusal.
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
        codes: ["VISUAL_BASELINES_REQUIRED", "VISUAL_EVIDENCE_MISSING", "VISUAL_WIDGETS_UNVERIFIED", "VISUAL_ASSERTIONS_REQUIRED", "VISUAL_REPORT_INCOMPLETE", "VISUAL_PROVENANCE_MISSING", "BASELINE_MANIFEST_MISSING", "BASELINE_PROVENANCE_INCOMPLETE", "PIXEL_GATE_ATTESTATION_MISSING"],
        run: (ctx) => {
            const { parsed, evidenceSchemaPin, evidenceSchemaLabel } = ctx;
            if (parsed.status === "PASS" && parsed.completed_tasks.length > 0) {
                // v3.16.0 — Visual gate self-arming (visual-fidelity-gate-hardening, AC-1).
                // Arming moved off "## Visual Baselines present" onto "design mode != no-design".
                // STEP 1 (arm-check) fires BEFORE the evidence-file lookup; the two paths are
                // mutually exclusive (D2): an armed-but-baseline-less workspace gets the single
                // actionable VISUAL_BASELINES_REQUIRED error, never the confusing evidence-missing
                // error for a section that doesn't exist. STEP 2 (the v3.14.0 gate below) is
                // unchanged and reached only when ## Visual Baselines IS present.
                const armCheck = hasDesignModeRequiringVisual(parsed.workspace_path, parsed.active_feature);
                const visualGate = hasVisualBaselinesInDesign(parsed.workspace_path, parsed.active_feature);
                // STEP 1 — armed (mode != no-design) but no baselines section → block (NEW path).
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
                // STEP 2 — v3.14.0 Visual evidence gate (Constitution §3.1), UNCHANGED.
                // Reached only when `## Visual Baselines` is present; non-UI workspaces
                // (no design file, or mode = no-design) fall straight through here.
                if (visualGate.present) {
                    const visEv = hasVisualEvidenceInFile(parsed.workspace_path, parsed.completed_tasks);
                    if (visEv.missing.length > 0) {
                        // Name the exact expected file path per missing id and the
                        // evidence-schema version the check ran under (an existence
                        // check: the version is context, not a match input).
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
                    // Widget-shape verification: any unchecked `[ ]` row under
                    // `## Widget Shape Verification` rejects PASS, listing every
                    // offending widget in one round-trip. Reports without that section
                    // pass: older reports never had it, so absence is no claim.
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
                    // Visual report schema validation. Existence and widget shape are
                    // not enough: a report without canonical-state or structural claims
                    // can pass a bad UI. When the gate is armed, the design must declare
                    // `## Visual Structural Assertions`; a missing section is its own
                    // hard error, VISUAL_ASSERTIONS_REQUIRED, never a silent fallback.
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
                        // The report validator runs under the feature's pinned evidence
                        // schema: pin 1 replays the exact-anchored heading match; pin >=2
                        // or no pin uses a normalized "contains" match. (E23)
                        const schema = validateVisualReports(parsed.workspace_path, parsed.completed_tasks, evidenceSchemaPin);
                        if (!schema.ok) {
                            // Each failing task names the exact missing section heading(s)
                            // or failed row(s), the report file path checked, and (below)
                            // the evidence-schema version the check ran under. (E23)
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
                        // Baseline provenance gate: in each per-surface sub-section under
                        // `## Region Diff`, a diffed (not carry-forward) surface needs a
                        // baseline: fingerprint or a diff-metric: value. Dormant for
                        // reports with no baseline: line. A "B1 tool unavailable — LLM
                        // fallback" note satisfies the metric requirement.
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
                        // Baseline manifest gate: the design-auditor must have frozen the
                        // baseline node-id selection in the design file's `## Source`
                        // manifest. Dormant when `## Source` is absent. A single audited
                        // row is exempt; two or more must record filter conditions and
                        // exclusion reasons under `## Baseline Selection Provenance`.
                        const manifest = checkBaselineManifest(parsed.workspace_path, parsed.active_feature);
                        if (!manifest.ok) {
                            const text = manifest.code === "BASELINE_MANIFEST_MISSING"
                                ? gate("BASELINE_MANIFEST_MISSING").hintStatic
                                : gate("BASELINE_PROVENANCE_INCOMPLETE").hintStatic;
                            return { content: [{ type: "text", text }], isError: true };
                        }
                        // Pixel-gate attestation: reviewer-visual must attest
                        // `pixel_gate_complete: true` per surface, so a skipped diff cannot
                        // ride structural assertions to PASS. Dormant for reports with no
                        // baseline: line; carry-forward surfaces are exempt; the B1
                        // LLM-fallback path still needs the attestation.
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
            // Pin 4 (E556): a file-mode PASS by the judge carries expected_red_diff
            // whenever the manifest exists, with manifest_entries equal to its
            // entry count; with no manifest the field may be omitted, be
            // "skipped-no-manifest", or count 0. A hand-written section does not
            // stand in for the field.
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
                // Expected-red diff gate: dormant unless the manifest
                // qa_reports/expected-red_<feature>.txt exists (qa-engineer writes
                // it with the scenario tests). When armed, at least one judge
                // report for the PASS'd ids (or a covers: file) must have an
                // `## Expected-Red Diff` section with the judge's suite-vs-manifest
                // disposition. Section existence only; the server runs no tests.
                // File mode only: the manifest is a qa_reports/ file.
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
            // Pin 4 (E556): when the spec arms the check (a proof: line or a
            // ticket citation), a file-mode PASS by the judge carries a non-empty
            // ac_execution_log; the per-scenario check below then reads the
            // section the record step wrote from it.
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
                // AC-Execution-Log gate. Sibling of EXPECTED_RED_DIFF_MISSING: arms
                // when the spec has at least one `proof:` acceptance criterion, and
                // clears on a `## AC Execution Log` H2 in a PASS'd review file (or a
                // covers: file). Trusts existence only. File mode only. (E3)
                if (storage instanceof FileHandoffStorage) {
                    const arm = hasProofAnnotatedAC(parsed.workspace_path, parsed.active_feature);
                    if (arm.armed) {
                        // The disposition heading match runs under the feature's pinned
                        // evidence schema: under pin >=2 or no pin, a heading such as
                        // `## Phase 3.5 — AC Execution Log` also clears; pin 1 keeps the
                        // exact anchor.
                        const disposition = hasAcExecutionLogDisposition(parsed.workspace_path, parsed.completed_tasks, evidenceSchemaPin);
                        if (!disposition.present) {
                            // Name the expected heading, every review file path inspected,
                            // and the evidence-schema version the check ran under. (E23)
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
                    // Ticket path, additive: runs only when the proof: check above did
                    // not reject. A spec citing a ticket file needs a passing record
                    // entry for every scenario verified by a test or a command; with no
                    // citation the result is not armed and nothing changes.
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
            // Code-reviewer evidence gate on the judge's PASS write (file mode
            // only), whatever the previous state: every id in review scope needs
            // review_reports/review_<id>.md or a covers: file. Scope is
            // review_task_ids if non-empty, else completed_tasks, as for qa_review.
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
// Full agent/status enumeration used by effectiveAllowedSuccessors below.
// Advisory only: never touches the gate pipeline above, never rejects, no
// GATE_REGISTRY entry. (E38)
const ALL_AGENT_NAMES = [
    "pm",
    "researcher",
    "design-auditor",
    "architect",
    "sr-engineer",
    "code-reviewer",
    "qa-engineer",
    "release-engineer",
];
const ALL_STATUS_NAMES = ["In_Progress", "PASS", "FAIL", "Blocked"];
// The states allowed to follow `prev`, found by calling validateTransition for
// every (agent, status) pair, so the three edges outside the static ALLOWED
// table are honoured: the resume_of edge (assumed set unless
// `assumeResumeOf: false`), the round/hop-cap collapse to pm:In_Progress, and
// the self-loop fast path. Both feature_changed branches are unioned unless
// `featureChanged` pins one. Pure: 64 in-memory calls, no I/O.
// Why: specs/e260a-tools-a-h-rationale.md, "tools/handoff-orchestrator.ts — effectiveAllowedSuccessors".
function effectiveAllowedSuccessors(prev, counters, options = {}) {
    const { assumeResumeOf = true, featureChanged } = options;
    // `featureChanged` lets a caller pin the union to one branch instead of
    // trying both. Used to compute the same-feature-only subset
    // (featureChanged: false) so entries reachable only through the hop-cap
    // union can be told apart from unconditional ones. Default (undefined)
    // tries both branches. (E38)
    const featureChangedBranches = featureChanged === undefined ? [false, true] : [featureChanged];
    const out = [];
    for (const agent of ALL_AGENT_NAMES) {
        for (const status of ALL_STATUS_NAMES) {
            const accepted = featureChangedBranches.some((feature_changed) => validateTransition({
                prev,
                next: { agent, status },
                prev_review_round: counters.review_round,
                prev_visual_round: counters.visual_round,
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
// --- GUARDED: must call tw_get_state first ---
async function handleUpdateStateCore(parsed) {
    enforcePreFlight(parsed.workspace_path, "tw_update_state");
    // zod already defaults completed_tasks to []; a direct caller that
    // skips zod may omit it. Normalise once so every gate reads a list
    // and omission and [] stay one input class. (E150)
    parsed = { ...parsed, completed_tasks: parsed.completed_tasks ?? [] };
    // Only code-reviewer resumes; zod rejects any other resume_of, but a
    // direct caller may pass one. Normalise once so every consumer reads
    // a stale or empty value exactly as an absent one.
    if (parsed.resume_of !== "code-reviewer") {
        parsed = { ...parsed, resume_of: undefined };
    }
    // Defense-in-depth: zod refine already enforces this on PASS, but a
    // client that bypasses zod still hits this guard. (E431, E435)
    if (parsed.status === "PASS") {
        const gate = requireJudge(parsed.agent_id, "tw_update_state(status=PASS)");
        if (!gate.ok) {
            return { content: [{ type: "text", text: gate.message ?? "blocked" }], isError: true };
        }
    }
    const storage = getActiveStorage();
    const prevState = storage.parse(parsed.workspace_path);
    const prev_review_round = prevState?.review_round ?? 0;
    const prev_visual_round = prevState?.visual_round ?? 0;
    // v9 (d2-server-brake-accounting) — hop-cap inputs, derived HERE so
    // transitions.ts stays pure / fs-free (it never reads active_feature
    // itself, only the boolean computed from prevState + the incoming
    // write). No prevState (fresh workspace) counts as a feature change:
    // the counter starts from a 0 base either way.
    const prev_hop_count = prevState?.hop_count ?? 0;
    // Cumulative-total inputs, derived the same way as prev_hop_count:
    // transitions.ts stays pure and fs-free, so the orchestrator reads the
    // persisted totals and passes them in. File-mode-only fields:
    // SqliteHandoffStorage.parse never sets them, so `?? 0` gives SQLite
    // mode a harmless 0 base. (E8, handoff schema v12)
    const prev_review_rounds_total = prevState?.review_rounds_total ?? 0;
    const prev_visual_rounds_total = prevState?.visual_rounds_total ?? 0;
    const feature_changed = prevState
        ? prevState.active_feature !== parsed.active_feature
        : true;
    // Evidence-schema pin. Same-feature writes run the evidence gates under
    // the feature's persisted pin; a feature started before pins existed
    // has none and falls back to the v2 normalized-contains rules. A
    // feature-change write IS the stamping write, so its checks run under
    // EVIDENCE_SCHEMA_CURRENT, the exact value stamped below. Never
    // client-supplied — resolved only from prevState + feature_changed
    // (tw_update_state has no zod arg for it). (E23)
    const evidenceSchemaPin = feature_changed
        ? EVIDENCE_SCHEMA_CURRENT
        : prevState?.evidence_schema;
    // D3 — the version string the rejection envelopes cite. An absent pin
    // is named as such (not silently rendered as v2) so the reader knows
    // the feature predates pinning and got the default.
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
    // Everything above this line builds the context: prev-state
    // derivation, round/hop inputs, feature_changed, and the
    // evidence-schema pin are resolved ONCE here, never inside a gate
    // step. The pipeline then runs the frozen check order as data, and
    // the first rejection's envelope is returned unchanged. (E35)
    const ctx = {
        parsed,
        storage,
        prevState,
        prevTuple,
        nextTuple,
        prev_review_round,
        prev_visual_round,
        prev_hop_count,
        feature_changed,
        evidenceSchemaPin,
        evidenceSchemaLabel,
    };
    // A rejection or a throw means this write does not land, so any
    // evidence QA_REVIEW_RECORD appended is undone first; the rejection
    // envelope and the thrown error pass through unchanged.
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
    const { review_round: new_review_round, visual_round: new_visual_round, 
    // v9 — server-computed hop counter (DR-9: +1 on role transitions
    // only; DR-6: reset only on feature change, pm landing does NOT
    // reset). Persisted via storage.writeState below.
    hop_count: new_hop_count, 
    // Cumulative per-feature totals. They tick in step with the
    // per-cycle FAIL branches inside computeNewRound and reset ONLY on a
    // feature change (the same rule as hop_count). Persisted via
    // storage.writeState below (file-mode frontmatter only). (E8, v12)
    review_rounds_total: new_review_rounds_total, visual_rounds_total: new_visual_rounds_total, } = computeNewRound(prev_review_round, prev_visual_round, nextTuple, prevTuple, parsed.pending_notes, prev_hop_count, feature_changed, prev_review_rounds_total, prev_visual_rounds_total);
    // E431 — the sr -> qa return counter, every feature (written in file
    // mode only, and only when > 0).
    const new_sr_return_count = computeSrReturnCount(prevState?.sr_return_count ?? 0, prevTuple, nextTuple, feature_changed);
    const pending = [...parsed.pending_notes];
    // v3.15.0 — symmetric cap-cross predicate fix.
    // v3.14.0 used `=== 4 && === 3` which would skip the sentinel when
    // prev_round arrived at the handler at a value already past 3
    // (migration / hand-edit). v3.14.1 fixed visual_round; v3.15.0 brings
    // review_round in line. Predicate: `new >= 4 && prev < 4`
    // fires exactly once per cap-cross from any prior value.
    if (new_review_round >= 4 && prev_review_round < 4) {
        pending.unshift("⛔ Review Round 4: forced rollback to pm — no further code-review allowed until PM resets.");
    }
    // v3.14.0 — visual_round Round 6 lock (5 visual FAILs accumulated).
    // Symmetric to the review_round Round 4 lock.
    // v3.14.1 — fire on every cap-cross, not only the exact 5→6 step.
    // Earlier v3.14.0 used `=== 6 && === 5`, which skipped the sentinel
    // when the prior counter was already at cap due to migration or
    // hand-edit. `>=6 && <6` is the correct cap-cross predicate.
    if (new_visual_round >= 6 && prev_visual_round < 6) {
        pending.unshift("⛔ Visual Round 6: forced rollback to pm — no further pixel iteration allowed until PM rebudgets scope or threshold.");
    }
    // Hop-cap-cross sentinel, same `new >= cap && prev < cap` predicate as
    // the round sentinels above. This write is still accepted (the counter
    // only reached cap); the next counted role transition trips
    // HOP_CAP_EXCEEDED, which admits only the pm:In_Progress landing, and
    // that landing does not reset hop_count — only a feature change does.
    if (new_hop_count >= HOP_CAP_EXPORTED && prev_hop_count < HOP_CAP_EXPORTED) {
        pending.unshift(`⛔ Hop cap reached (hop_count=${new_hop_count}/${HOP_CAP_EXPORTED}): ` +
            "next role transition will be rejected (HOP_CAP_EXCEEDED) — only (pm, In_Progress) may land. " +
            "Halt autonomous dispatch and surface to human; only an active_feature change resets the counter.");
    }
    // v3.15.0 — call site uses the new options-object overload of
    // storage.writeState. Each field is named, eliminating the
    // 11-positional risk that motivated the refactor. The positional
    // overload remains @deprecated for backwards-compat callers.
    // E150 ledger lifetime, file mode only. Policy lives here (who may
    // shrink, by what key); resolution against the on-disk ledger runs in
    // writeHandoffState inside the lock. Only the judge's (code-reviewer's)
    // FAIL write with non-empty review_task_ids removes ids; every other
    // file-mode write keeps the same-feature ledger and adds its incoming
    // ids (which only the judge can carry past the unchanged gates). SQLite never
    // gets the directive and stores completed_tasks as given.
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
        visualRound: new_visual_round,
        // v9 — server-computed hop counter; persisted in BOTH storage modes
        // (file frontmatter + sqlite hop_count column, DR-2) unlike the
        // file-mode-only attestation fields below.
        hopCount: new_hop_count,
        // Cumulative totals, computed by computeNewRound alongside
        // hop_count and persisted in file-mode frontmatter only:
        // SqliteHandoffStorage.writeState ignores both, because their
        // only consumer, the release-close metrics emit, runs only under
        // FileHandoffStorage.
        reviewRoundsTotal: new_review_rounds_total,
        visualRoundsTotal: new_visual_rounds_total,
        scopeDecision: parsed.scope_decision,
        scopeDecisionWhy: parsed.scope_decision_why,
        cutApproved: parsed.cut_approved,
        externalRefs: parsed.external_refs,
        // v7 — protocol fields (c9-protocol-fields). Transient, write-scoped
        // (AC-3): persisted only when set on this write. File-mode only
        // (DR-5): SqliteHandoffStorage.writeState ignores all three.
        nextRole: parsed.next_role,
        resumeOf: parsed.resume_of,
        reviewVerdict: parsed.review_verdict,
        // v8 — dispatch_pins (c14-dispatch-pins). Pass-through only:
        // advisory bookkeeping like next_role (AC-5) — NOT cross-checked
        // against ALLOWED_TRANSITIONS, no gate, no GateErrorCode. REPLACE
        // wholesale when provided; the feature-scoped carry-forward for
        // omitting writes lives in writeHandoffState. File-mode only:
        // SqliteHandoffStorage.writeState ignores it.
        dispatchPins: parsed.dispatch_pins,
        // dispatch_mode, passed straight through: a feature-scoped scalar
        // like dispatchPins (carry-forward for writes that omit it lives in
        // writeHandoffState). File mode only: SqliteHandoffStorage.writeState
        // ignores it. (E2, v11)
        dispatchMode: parsed.dispatch_mode,
        // evidence_schema, stamped by the server: set on the first accepted
        // write of a new active_feature (including a fresh workspace) and
        // omitted on same-feature writes, so writeHandoffState's carry keeps
        // the existing pin exactly, even no pin for older features. Never
        // client-supplied. File mode only: SqliteHandoffStorage ignores it.
        evidenceSchema: feature_changed ? EVIDENCE_SCHEMA_CURRENT : undefined,
        // cut_approved_source, passed straight through: a feature-scoped
        // scalar using the same carry-forward as dispatch_mode (carry-forward
        // for writes that omit it lives in writeHandoffState). Set by the
        // client (parsed.cut_approved_source comes straight from the zod
        // arg), unlike the server-stamped evidenceSchema above. No gate reads
        // it. File mode only: SqliteHandoffStorage.writeState ignores it.
        cutApprovedSource: parsed.cut_approved_source,
        // dispatch_mechanism / dispatch_mechanism_tier, passed straight
        // through and self-reported by the writer. They apply to this hop
        // only, like nextRole/reviewVerdict: writeHandoffState emits them
        // only when set on THIS write and never carries them forward. For
        // the record only — no gate reads either. File mode only:
        // SqliteHandoffStorage.writeState ignores both. (E99, v15)
        dispatchMechanism: parsed.dispatch_mechanism,
        dispatchMechanismTier: parsed.dispatch_mechanism_tier,
        // sr_return_count (E431, v16): server-computed and written only
        // when > 0. File mode only: SqliteHandoffStorage.writeState ignores it.
        srReturnCount: new_sr_return_count,
    }));
    // Append one line per hop to the dispatch-mechanism sidecar so the
    // record survives later state rewrites. Runs only after the state write
    // succeeded and only when this write carried dispatch_mechanism.
    // appendDispatchRecord never throws, so the ToolResult is unchanged
    // either way; it writes only its own sidecar.
    if (parsed.dispatch_mechanism) {
        appendDispatchRecord(parsed.workspace_path, {
            feature: parsed.active_feature,
            agent_id: parsed.agent_id,
            dispatch_mechanism: parsed.dispatch_mechanism,
            dispatch_mechanism_tier: parsed.dispatch_mechanism_tier,
        });
    }
    // GC hook: when the judge flips a feature to PASS, drop the workspace's RAG
    // chunks so the next feature starts clean. Await any concurrent lazy
    // reindex first so DELETE cannot race with INSERT.
    // Best-effort: a failure here MUST NOT undo the successful state write.
    if (parsed.status === "PASS" &&
        parsed.agent_id === JUDGE_ROLE &&
        "deletePrdChunks" in storage &&
        typeof storage.deletePrdChunks === "function") {
        try {
            await awaitAllInflightFor(parsed.workspace_path);
            storage.deletePrdChunks(parsed.workspace_path);
        }
        catch {
            // swallow — state write is the source of truth; cleanup is opportunistic
        }
    }
    // Release-close metrics emit, on the terminal-marker signature that
    // gates/feature-lease.ts also trusts: the release-engineer's closing
    // self-loop routing back to pm. File mode only (the marker keys on
    // next_role). Totals come from prevState: on that self-loop
    // computeNewRound carries them over unchanged. emitFeatureMetrics never
    // throws, so the ToolResult is the same with or without this hook.
    if (storage instanceof FileHandoffStorage &&
        parsed.agent_id === "release-engineer" &&
        parsed.status === "In_Progress" &&
        parsed.next_role === "pm") {
        emitFeatureMetrics({
            workspacePath: parsed.workspace_path,
            feature: parsed.active_feature,
            reviewRoundsTotal: prevState?.review_rounds_total ?? 0,
            visualRoundsTotal: prevState?.visual_rounds_total ?? 0,
            hops: prevState?.hop_count ?? 0,
        });
    }
    // Shrink warning for the wholesale-replaced fields dispatch_pins and
    // external_refs: on a same-feature write that supplied one and dropped
    // a prior entry, add an advisory `warnings` array naming the dropped
    // entries. Compares entry identity (pin key, ref string), not counts; a
    // changed value under a surviving key is not a drop. Warn-only: any
    // failure here leaves the original envelope untouched.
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
    // next_role lookahead: next_role is advisory and not checked against
    // ALLOWED_TRANSITIONS, so a legal write can name a role the next hop is
    // certain to reject. Warn when parsed.next_role names an agent outside
    // the effective allowed successors of nextTuple under the post-write
    // round/hop counters. Advisory only: decorates the envelope after the
    // write and never rejects.
    const nextRoleWarnings = [];
    if (parsed.next_role) {
        const counters = {
            review_round: new_review_round,
            visual_round: new_visual_round,
            hop_count: new_hop_count,
            sr_return_count: new_sr_return_count,
        };
        const effective = effectiveAllowedSuccessors(nextTuple, counters);
        const isLegalSuccessor = effective.some((e) => e.agent === parsed.next_role);
        if (!isLegalSuccessor) {
            // The remedy list prints `agent:status` pairs and excludes only the
            // exact pair just written, not every same-agent state: some states
            // (qa-engineer:In_Progress, pm:Blocked) have only same-agent
            // successors. Edges legal only with resume_of are marked, not
            // offered as unconditional advice.
            const strict = effectiveAllowedSuccessors(nextTuple, counters, { assumeResumeOf: false });
            const strictKeys = new Set(strict.map((e) => `${e.agent}:${e.status}`));
            // At hop cap, `effective` also holds edges legal only because a
            // feature change bypasses the hop-cap override. Recomputing with
            // featureChanged pinned to false isolates the same-feature subset;
            // below the cap the two sets match, so nothing is annotated there.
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
            // Advisory only — an unparseable success payload keeps its original text.
        }
    }
    return { content: [{ type: "text", text: responseText }] };
}
//# sourceMappingURL=handoff-orchestrator.js.map