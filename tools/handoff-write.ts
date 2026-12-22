import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import {
  verifyFreshness,
  refreshSnapshotFor,
} from "../guards/session.js";
import { withFileLock } from "../guards/file-lock.js";
import { CURRENT_VERSIONS } from "../schema/versions.js";
import type { AgentName } from "./transitions.js";
import type {
  HandoffState,
  ExternalRef,
  ResumeOfTarget,
  ReviewVerdict,
  DispatchMode,
  DispatchMechanism,
} from "./handoff-types.js";
import {
  parseHandoff,
  parseCutApprovedSource,
  assertNoHandoffLayoutConflict,
  relativizePrdPath,
} from "./handoff-parse.js";
import {
  resolveCurrentLanePaths,
  resolveCurrentLane,
  resolveLaneDir,
  resolveLaneLockPath,
} from "./lane-paths.js";
import { hasFlatLaneFiles, migrateFlatToLaneLocked } from "./lane-migrate.js";

function getHandoffPath(workspacePath: string): string {
  return resolveCurrentLanePaths(path.resolve(workspacePath)).handoffPath;
}

function ensureDir(handoffPath: string): void {
  const dir = path.dirname(handoffPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export interface WriteHandoffStateOptions {
  workspacePath: string;
  activeFeature: string;
  status: string;
  completedTasks?: string[];
  pendingNotes?: string[];
  blockingReason?: string;
  lastAgent?: string;
  prdPath?: string;
  reviewRound?: number;
  visualRound?: number;
  hopCount?: number;
  reviewRoundsTotal?: number;
  visualRoundsTotal?: number;
  scopeDecision?: string;
  scopeDecisionWhy?: string;
  cutApproved?: boolean;
  completedTasksCarry?: { remove: readonly string[] };
  externalRefs?: ExternalRef[];
  nextRole?: AgentName;
  resumeOf?: ResumeOfTarget;
  reviewVerdict?: ReviewVerdict;
  dispatchPins?: Partial<Record<AgentName, string>>;
  dispatchMode?: DispatchMode;
  evidenceSchema?: number;
  cutApprovedSource?: string;
  dispatchMechanism?: DispatchMechanism;
  dispatchMechanismTier?: string;
  srReturnCount?: number;
  preserveLastUpdated?: boolean;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function ledgerEntryMatchesId(entry: string, id: string): boolean {
  return new RegExp(`\\b${escapeRegExp(id)}\\b`).test(entry);
}

async function writeHandoffStateCore(opts: WriteHandoffStateOptions): Promise<string> {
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
  const _activeFeature: string = activeFeature;
  const _status: string = status;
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
      throw new Error(
        `writeHandoffState: the current lane changed from "${lane}" while waiting for its lock — retry the write`,
      );
    }
    verifyFreshness(workspacePath, handoffPath, "handoff");

    const now = new Date().toISOString();

    const pendingList = pendingNotes.length
      ? pendingNotes.map((t) => `- ${t}`).join("\n")
      : "- (none)";

    const frontmatterData: Record<
      string,
      string | number | boolean | ExternalRef[] | Partial<Record<AgentName, string>>
    > = {
      schema_version: CURRENT_VERSIONS.handoff,
      active_feature: _activeFeature,
      status: _status,
      last_updated: now,
    };
    if (blockingReason) frontmatterData.blocking_reason = blockingReason;
    if (lastAgent) frontmatterData.last_agent = lastAgent;
    let effectivePrdPath: string | undefined = prdPath;
    let effectiveScopeDecision: string | undefined = scopeDecision;
    let effectiveScopeDecisionWhy: string | undefined = scopeDecisionWhy;
    let effectiveCutApproved: boolean | undefined;
    const isPmInProgressWrite = lastAgent === "pm" && _status === "In_Progress";
    const cutApprovalNeedsExisting = cutApproved !== true;
    let effectiveExternalRefs: ExternalRef[] | undefined = externalRefs;
    const externalRefsNeedsExisting = externalRefs === undefined;
    let effectiveDispatchPins: Partial<Record<AgentName, string>> | undefined = dispatchPins;
    const dispatchPinsNeedsExisting = dispatchPins === undefined;
    let effectiveDispatchMode: DispatchMode | undefined = dispatchMode;
    const dispatchModeNeedsExisting = dispatchMode === undefined;
    let effectiveEvidenceSchema: number | undefined = evidenceSchema;
    const evidenceSchemaNeedsExisting = evidenceSchema === undefined;
    let effectiveCutApprovedSource: string | undefined = cutApprovedSource;
    const cutApprovedSourceNeedsExisting = cutApprovedSource === undefined;
    const archiveCheckNeedsExisting = true;
    let existing: HandoffState | null = null;
    if (
      effectivePrdPath === undefined ||
      effectiveScopeDecision === undefined ||
      effectiveScopeDecisionWhy === undefined ||
      cutApprovalNeedsExisting ||
      externalRefsNeedsExisting ||
      dispatchPinsNeedsExisting ||
      dispatchModeNeedsExisting ||
      evidenceSchemaNeedsExisting ||
      cutApprovedSourceNeedsExisting ||
      preserveLastUpdated === true ||
      archiveCheckNeedsExisting
    ) {
      existing = parseHandoff(workspacePath);
      if (effectivePrdPath === undefined) effectivePrdPath = existing?.prd_path;
      if (effectiveScopeDecision === undefined) effectiveScopeDecision = existing?.scope_decision;
      if (effectiveScopeDecisionWhy === undefined) effectiveScopeDecisionWhy = existing?.scope_decision_why;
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
    let effectiveCompletedTasks: string[] = completedTasks;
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
      effectiveCompletedTasks = merged.filter(
        (entry) => !remove.some((id) => ledgerEntryMatchesId(entry, id)),
      );
    }
    const completedList = effectiveCompletedTasks.length
      ? effectiveCompletedTasks.map((t) => `- [x] ${t}`).join("\n")
      : "- (none)";

    const featureChanged =
      existing !== null &&
      !!existing.active_feature &&
      existing.active_feature !== _activeFeature;
    if (featureChanged && fs.existsSync(handoffPath)) {
      const archiveDir = path.join(workspacePath, ".current", "archive");
      if (!fs.existsSync(archiveDir)) {
        fs.mkdirSync(archiveDir, { recursive: true });
      }
      const sanitizedOutgoingFeature = existing!.active_feature
        .replace(/[^A-Za-z0-9._-]/g, "-")
        .slice(0, 200);
      const archivePath = path.join(
        archiveDir,
        `${sanitizedOutgoingFeature}.${process.pid}.${Date.now()}.md`,
      );
      fs.copyFileSync(handoffPath, archivePath);
    }
    let effectiveLastUpdated = now;
    if (
      preserveLastUpdated === true &&
      existing &&
      existing.active_feature === _activeFeature &&
      existing.last_updated
    ) {
      effectiveLastUpdated = existing.last_updated;
    }
    frontmatterData.last_updated = effectiveLastUpdated;
    if (cutApproved === true) {
      effectiveCutApproved = true;
    } else if (isPmInProgressWrite) {
      const isPmAmendment =
        cutApproved !== false &&
        existing?.last_agent === "pm" &&
        existing.status === "In_Progress" &&
        existing.active_feature === _activeFeature;
      if (!isPmAmendment) effectiveCutApproved = undefined;
    }
    if (effectivePrdPath) {
      const storedPrdPath = relativizePrdPath(workspacePath, effectivePrdPath);
      if (storedPrdPath) {
        frontmatterData.prd_path = storedPrdPath;
      } else {
        console.error("prd_path resolves outside workspace_path — omitted from handoff write");
      }
    }
    if (effectiveScopeDecision) frontmatterData.scope_decision = effectiveScopeDecision;
    if (effectiveScopeDecisionWhy) frontmatterData.scope_decision_why = effectiveScopeDecisionWhy;
    if (effectiveCutApproved === true) frontmatterData.cut_approved = true;
    if (effectiveExternalRefs && effectiveExternalRefs.length > 0) {
      frontmatterData.external_refs = effectiveExternalRefs;
    }
    if (effectiveDispatchPins && Object.keys(effectiveDispatchPins).length > 0) {
      frontmatterData.dispatch_pins = effectiveDispatchPins;
    }
    if (effectiveDispatchMode) frontmatterData.dispatch_mode = effectiveDispatchMode;
    if (effectiveEvidenceSchema !== undefined) {
      frontmatterData.evidence_schema = effectiveEvidenceSchema;
    }
    if (effectiveCutApprovedSource) frontmatterData.cut_approved_source = effectiveCutApprovedSource;
    if (nextRole) frontmatterData.next_role = nextRole;
    if (nextRole) frontmatterData.dispatched_at = now;
    if (resumeOf) frontmatterData.resume_of = resumeOf;
    if (reviewVerdict) frontmatterData.review_verdict = reviewVerdict;
    if (dispatchMechanism) frontmatterData.dispatch_mechanism = dispatchMechanism;
    if (dispatchMechanismTier) frontmatterData.dispatch_mechanism_tier = dispatchMechanismTier;
    const normalisedReviewRound =
      Number.isFinite(reviewRound) && (reviewRound as number) >= 0
        ? Math.floor(reviewRound as number)
        : 0;
    frontmatterData.review_round = normalisedReviewRound;
    const normalisedHopCount =
      Number.isFinite(hopCount) && (hopCount as number) >= 0
        ? Math.floor(hopCount as number)
        : 0;
    frontmatterData.hop_count = normalisedHopCount;
    const normalisedReviewRoundsTotal =
      Number.isFinite(reviewRoundsTotal) && (reviewRoundsTotal as number) >= 0
        ? Math.floor(reviewRoundsTotal as number)
        : 0;
    frontmatterData.review_rounds_total = normalisedReviewRoundsTotal;
    const normalisedSrReturnCount =
      Number.isFinite(srReturnCount) && (srReturnCount as number) >= 0
        ? Math.floor(srReturnCount as number)
        : 0;
    if (normalisedSrReturnCount > 0) frontmatterData.sr_return_count = normalisedSrReturnCount;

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

export function writeHandoffState(opts: WriteHandoffStateOptions): Promise<string>;
export function writeHandoffState(
  workspacePath: string,
  activeFeature: string,
  status: string,
  completedTasks: string[],
  pendingNotes: string[],
  blockingReason?: string,
  lastAgent?: string,
  _qaRound?: number,
  prdPath?: string,
  reviewRound?: number,
  _visualRound?: number,
  hopCount?: number,
): Promise<string>;
export function writeHandoffState(
  workspacePathOrOpts: string | WriteHandoffStateOptions,
  activeFeature?: string,
  status?: string,
  completedTasks?: string[],
  pendingNotes?: string[],
  blockingReason?: string,
  lastAgent?: string,
  _qaRound?: number,
  prdPath?: string,
  reviewRound?: number,
  _visualRound?: number,
  hopCount?: number,
): Promise<string> {
  if (typeof workspacePathOrOpts === "object" && !Array.isArray(workspacePathOrOpts)) {
    return writeHandoffStateCore(workspacePathOrOpts);
  }
  return writeHandoffStateCore({
    workspacePath: workspacePathOrOpts as string,
    activeFeature: activeFeature as string,
    status: status as string,
    completedTasks: completedTasks ?? [],
    pendingNotes: pendingNotes ?? [],
    blockingReason,
    lastAgent,
    prdPath,
    reviewRound,
    hopCount,
  });
}
