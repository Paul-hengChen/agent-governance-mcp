import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import { verifyFreshness, refreshSnapshotFor, } from "../guards/session.js";
import { withFileLock } from "../guards/file-lock.js";
import { CURRENT_VERSIONS } from "../schema/versions.js";
import { parseHandoff, parseCutApprovedSource, assertNoHandoffLayoutConflict, relativizePrdPath, } from "./handoff-parse.js";
import { resolveCurrentLanePaths, resolveCurrentLane, resolveLaneDir, resolveLaneLockPath, } from "./lane-paths.js";
import { hasFlatLaneFiles, migrateFlatToLaneLocked } from "./lane-migrate.js";
function getHandoffPath(workspacePath) {
    return resolveCurrentLanePaths(path.resolve(workspacePath)).handoffPath;
}
function ensureDir(handoffPath) {
    const dir = path.dirname(handoffPath);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}
function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function ledgerEntryMatchesId(entry, id) {
    return new RegExp(`\\b${escapeRegExp(id)}\\b`).test(entry);
}
async function writeHandoffStateCore(opts) {
    const workspacePath = opts.workspacePath;
    const activeFeature = opts.activeFeature;
    const status = opts.status;
    const completedTasks = opts.completedTasks ?? [];
    const pendingNotes = opts.pendingNotes ?? [];
    const blockingReason = opts.blockingReason;
    const lastAgent = opts.lastAgent;
    const prdPath = opts.prdPath;
    const reviewRound = opts.reviewRound;
    const hopCount = opts.hopCount;
    const scopeDecision = opts.scopeDecision;
    const scopeDecisionWhy = opts.scopeDecisionWhy;
    const cutApproved = opts.cutApproved;
    const externalRefs = opts.externalRefs;
    const nextRole = opts.nextRole;
    const resumeOf = opts.resumeOf;
    const reviewVerdict = opts.reviewVerdict;
    const dispatchMechanism = opts.dispatchMechanism;
    const dispatchMechanismTier = opts.dispatchMechanismTier;
    const dispatchPins = opts.dispatchPins;
    const dispatchMode = opts.dispatchMode;
    const evidenceSchema = opts.evidenceSchema;
    const cutApprovedSource = parseCutApprovedSource(opts.cutApprovedSource);
    const reviewRoundsTotal = opts.reviewRoundsTotal;
    const preserveLastUpdated = opts.preserveLastUpdated;
    const srReturnCount = opts.srReturnCount;
    const _activeFeature = activeFeature;
    const _status = status;
    const absWorkspace = path.resolve(workspacePath);
    const lane = resolveCurrentLane(absWorkspace);
    ensureDir(getHandoffPath(workspacePath));
    const lockPath = resolveLaneLockPath(absWorkspace, lane);
    return withFileLock(lockPath, () => {
        assertNoHandoffLayoutConflict(workspacePath);
        if (hasFlatLaneFiles(absWorkspace)) {
            migrateFlatToLaneLocked(absWorkspace, { lane, allowMissingRequired: true });
        }
        const handoffPath = getHandoffPath(workspacePath);
        if (path.dirname(handoffPath) !== resolveLaneDir(absWorkspace, lane)) {
            throw new Error(`writeHandoffState: the current lane changed from "${lane}" while waiting for its lock — retry the write`);
        }
        verifyFreshness(workspacePath, handoffPath, "handoff");
        const now = new Date().toISOString();
        const pendingList = pendingNotes.length
            ? pendingNotes.map((t) => `- ${t}`).join("\n")
            : "- (none)";
        const frontmatterData = {
            schema_version: CURRENT_VERSIONS.handoff,
            active_feature: _activeFeature,
            status: _status,
            last_updated: now,
        };
        if (blockingReason)
            frontmatterData.blocking_reason = blockingReason;
        if (lastAgent)
            frontmatterData.last_agent = lastAgent;
        let effectivePrdPath = prdPath;
        let effectiveScopeDecision = scopeDecision;
        let effectiveScopeDecisionWhy = scopeDecisionWhy;
        let effectiveCutApproved;
        const isPmInProgressWrite = lastAgent === "pm" && _status === "In_Progress";
        const cutApprovalNeedsExisting = cutApproved !== true;
        let effectiveExternalRefs = externalRefs;
        const externalRefsNeedsExisting = externalRefs === undefined;
        let effectiveDispatchPins = dispatchPins;
        const dispatchPinsNeedsExisting = dispatchPins === undefined;
        let effectiveDispatchMode = dispatchMode;
        const dispatchModeNeedsExisting = dispatchMode === undefined;
        let effectiveEvidenceSchema = evidenceSchema;
        const evidenceSchemaNeedsExisting = evidenceSchema === undefined;
        let effectiveCutApprovedSource = cutApprovedSource;
        const cutApprovedSourceNeedsExisting = cutApprovedSource === undefined;
        const archiveCheckNeedsExisting = true;
        let existing = null;
        if (effectivePrdPath === undefined ||
            effectiveScopeDecision === undefined ||
            effectiveScopeDecisionWhy === undefined ||
            cutApprovalNeedsExisting ||
            externalRefsNeedsExisting ||
            dispatchPinsNeedsExisting ||
            dispatchModeNeedsExisting ||
            evidenceSchemaNeedsExisting ||
            cutApprovedSourceNeedsExisting ||
            preserveLastUpdated === true ||
            archiveCheckNeedsExisting) {
            existing = parseHandoff(workspacePath);
            if (effectivePrdPath === undefined)
                effectivePrdPath = existing?.prd_path;
            if (effectiveScopeDecision === undefined)
                effectiveScopeDecision = existing?.scope_decision;
            if (effectiveScopeDecisionWhy === undefined)
                effectiveScopeDecisionWhy = existing?.scope_decision_why;
            if (cutApprovalNeedsExisting) {
                effectiveCutApproved =
                    existing?.active_feature === _activeFeature ? existing?.cut_approved : undefined;
            }
            if (externalRefsNeedsExisting) {
                effectiveExternalRefs =
                    existing?.active_feature === _activeFeature ? existing?.external_refs : undefined;
            }
            if (dispatchPinsNeedsExisting) {
                effectiveDispatchPins =
                    existing?.active_feature === _activeFeature ? existing?.dispatch_pins : undefined;
            }
            if (dispatchModeNeedsExisting) {
                effectiveDispatchMode =
                    existing?.active_feature === _activeFeature ? existing?.dispatch_mode : undefined;
            }
            if (evidenceSchemaNeedsExisting) {
                effectiveEvidenceSchema =
                    existing?.active_feature === _activeFeature ? existing?.evidence_schema : undefined;
            }
            if (cutApprovedSourceNeedsExisting) {
                effectiveCutApprovedSource =
                    existing?.active_feature === _activeFeature ? existing?.cut_approved_source : undefined;
            }
        }
        let effectiveCompletedTasks = completedTasks;
        if (opts.completedTasksCarry !== undefined) {
            const remove = opts.completedTasksCarry.remove;
            const base = existing?.active_feature === _activeFeature ? existing.completed_tasks : [];
            const seen = new Set(base.map((s) => s.trim()));
            const merged = [...base];
            for (const id of completedTasks) {
                const key = id.trim();
                if (!seen.has(key)) {
                    seen.add(key);
                    merged.push(id);
                }
            }
            effectiveCompletedTasks = merged.filter((entry) => !remove.some((id) => ledgerEntryMatchesId(entry, id)));
        }
        const completedList = effectiveCompletedTasks.length
            ? effectiveCompletedTasks.map((t) => `- [x] ${t}`).join("\n")
            : "- (none)";
        const featureChanged = existing !== null &&
            !!existing.active_feature &&
            existing.active_feature !== _activeFeature;
        if (featureChanged && fs.existsSync(handoffPath)) {
            const archiveDir = path.join(workspacePath, ".current", "archive");
            if (!fs.existsSync(archiveDir)) {
                fs.mkdirSync(archiveDir, { recursive: true });
            }
            const sanitizedOutgoingFeature = existing.active_feature
                .replace(/[^A-Za-z0-9._-]/g, "-")
                .slice(0, 200);
            const archivePath = path.join(archiveDir, `${sanitizedOutgoingFeature}.${process.pid}.${Date.now()}.md`);
            fs.copyFileSync(handoffPath, archivePath);
        }
        let effectiveLastUpdated = now;
        if (preserveLastUpdated === true &&
            existing &&
            existing.active_feature === _activeFeature &&
            existing.last_updated) {
            effectiveLastUpdated = existing.last_updated;
        }
        frontmatterData.last_updated = effectiveLastUpdated;
        if (cutApproved === true) {
            effectiveCutApproved = true;
        }
        else if (isPmInProgressWrite) {
            const isPmAmendment = cutApproved !== false &&
                existing?.last_agent === "pm" &&
                existing.status === "In_Progress" &&
                existing.active_feature === _activeFeature;
            if (!isPmAmendment)
                effectiveCutApproved = undefined;
        }
        if (effectivePrdPath) {
            const storedPrdPath = relativizePrdPath(workspacePath, effectivePrdPath);
            if (storedPrdPath) {
                frontmatterData.prd_path = storedPrdPath;
            }
            else {
                console.error("prd_path resolves outside workspace_path — omitted from handoff write");
            }
        }
        if (effectiveScopeDecision)
            frontmatterData.scope_decision = effectiveScopeDecision;
        if (effectiveScopeDecisionWhy)
            frontmatterData.scope_decision_why = effectiveScopeDecisionWhy;
        if (effectiveCutApproved === true)
            frontmatterData.cut_approved = true;
        if (effectiveExternalRefs && effectiveExternalRefs.length > 0) {
            frontmatterData.external_refs = effectiveExternalRefs;
        }
        if (effectiveDispatchPins && Object.keys(effectiveDispatchPins).length > 0) {
            frontmatterData.dispatch_pins = effectiveDispatchPins;
        }
        if (effectiveDispatchMode)
            frontmatterData.dispatch_mode = effectiveDispatchMode;
        if (effectiveEvidenceSchema !== undefined) {
            frontmatterData.evidence_schema = effectiveEvidenceSchema;
        }
        if (effectiveCutApprovedSource)
            frontmatterData.cut_approved_source = effectiveCutApprovedSource;
        if (nextRole)
            frontmatterData.next_role = nextRole;
        if (nextRole)
            frontmatterData.dispatched_at = now;
        if (resumeOf)
            frontmatterData.resume_of = resumeOf;
        if (reviewVerdict)
            frontmatterData.review_verdict = reviewVerdict;
        if (dispatchMechanism)
            frontmatterData.dispatch_mechanism = dispatchMechanism;
        if (dispatchMechanismTier)
            frontmatterData.dispatch_mechanism_tier = dispatchMechanismTier;
        const normalisedReviewRound = Number.isFinite(reviewRound) && reviewRound >= 0
            ? Math.floor(reviewRound)
            : 0;
        frontmatterData.review_round = normalisedReviewRound;
        const normalisedHopCount = Number.isFinite(hopCount) && hopCount >= 0
            ? Math.floor(hopCount)
            : 0;
        frontmatterData.hop_count = normalisedHopCount;
        const normalisedReviewRoundsTotal = Number.isFinite(reviewRoundsTotal) && reviewRoundsTotal >= 0
            ? Math.floor(reviewRoundsTotal)
            : 0;
        frontmatterData.review_rounds_total = normalisedReviewRoundsTotal;
        const normalisedSrReturnCount = Number.isFinite(srReturnCount) && srReturnCount >= 0
            ? Math.floor(srReturnCount)
            : 0;
        if (normalisedSrReturnCount > 0)
            frontmatterData.sr_return_count = normalisedSrReturnCount;
        const frontmatter = yaml
            .dump(frontmatterData, { lineWidth: -1, forceQuotes: true, quotingType: '"' })
            .trimEnd();
        const content = `---
${frontmatter}
---
# Handoff State

## Completed
${completedList}

## Pending & Handoff Notes
${pendingList}

---
> System Note: Auto-generated by agent-governance-mcp. Do NOT edit manually.
`;
        const tmpPath = `${handoffPath}.${process.pid}.${Date.now()}.tmp`;
        fs.writeFileSync(tmpPath, content, "utf-8");
        fs.renameSync(tmpPath, handoffPath);
        refreshSnapshotFor(workspacePath, handoffPath, "handoff");
        return JSON.stringify({ success: true, path: handoffPath, updated_at: effectiveLastUpdated });
    });
}
export function writeHandoffState(workspacePathOrOpts, activeFeature, status, completedTasks, pendingNotes, blockingReason, lastAgent, _qaRound, prdPath, reviewRound, _visualRound, hopCount) {
    if (typeof workspacePathOrOpts === "object" && !Array.isArray(workspacePathOrOpts)) {
        return writeHandoffStateCore(workspacePathOrOpts);
    }
    return writeHandoffStateCore({
        workspacePath: workspacePathOrOpts,
        activeFeature: activeFeature,
        status: status,
        completedTasks: completedTasks ?? [],
        pendingNotes: pendingNotes ?? [],
        blockingReason,
        lastAgent,
        prdPath,
        reviewRound,
        hopCount,
    });
}
//# sourceMappingURL=handoff-write.js.map