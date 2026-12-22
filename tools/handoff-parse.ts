import * as fs from "fs";
import * as path from "path";
import * as yaml from "js-yaml";
import { markStateRead, refreshSnapshotFor } from "../guards/session.js";
import { CURRENT_VERSIONS, runMigrations } from "../schema/versions.js";
import { loadExemptions } from "./exemptions.js";
import { getConfigError } from "./config.js";
import { MODEL_TIERS } from "./skill-frontmatter.js";
import { getLaneRegistrySummary } from "./lane-registry.js";
import { notifyStaleDispatch } from "./stale-notify.js";
import type { StaleDispatchAdvisory } from "./stale-notify.js";
import type { AgentName } from "./transitions.js";
import "../schema/migrations-handoff.js";
import type {
  HandoffState,
  ExternalRef,
  ExternalRefState,
  ResumeOfTarget,
  ReviewVerdict,
  DispatchMode,
  DispatchMechanism,
  PendingNotesTruncated,
} from "./handoff-types.js";
import { READ_VIEW_MARKER_PREFIX } from "./handoff-types.js";
import { writeHandoffState } from "./handoff-write.js";
import { resolveCurrentLanePaths, resolveCurrentLane, resolveLaneLockPath } from "./lane-paths.js";
import { hasFlatLaneFiles, migrateFlatToLaneLocked } from "./lane-migrate.js";

const COMPLETED_TASKS_RETURN_LIMIT = 50;

const PENDING_NOTES_CHAR_LIMIT = 3000;

export function formatElidedMarker(n: number): string {
  return `${READ_VIEW_MARKER_PREFIX} ${n} note(s) omitted here — full text is on disk; see pending_notes_truncated. Do not write this line back.`;
}

export function selectPendingNotesView(
  notes: readonly string[],
  limit: number,
): { notes: string[]; truncated: PendingNotesTruncated | null } {
  const total = notes.reduce((sum, n) => sum + n.length, 0);
  if (total <= limit) return { notes: [...notes], truncated: null };
  let budget = limit;
  const keptHead = notes.length > 0 && notes[0].length <= budget;
  if (keptHead) budget -= notes[0].length;
  const start = keptHead ? 1 : 0;
  const tail: string[] = [];
  for (let j = notes.length - 1; j >= start; j--) {
    if (notes[j].length > budget) break;
    tail.unshift(notes[j]);
    budget -= notes[j].length;
  }
  const omitted = notes.length - start - tail.length;
  return {
    notes: [...(keptHead ? [notes[0]] : []), formatElidedMarker(omitted), ...tail],
    truncated: { total_chars: total, limit, omitted_notes: omitted },
  };
}

const STALE_DISPATCH_THRESHOLD_MIN = 15;

export function isInsideWorkspace(workspacePath: string, candidateAbs: string): boolean {
  const rel = path.relative(workspacePath, candidateAbs);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

export function relativizePrdPath(workspacePath: string, prdPath: string): string | undefined {
  const abs = path.resolve(workspacePath, prdPath);
  if (!isInsideWorkspace(workspacePath, abs)) return undefined;
  return path.relative(workspacePath, abs).split(path.sep).join("/");
}

export function resolveStoredPrdPath(workspacePath: string, stored: string): string | undefined {
  const abs = path.resolve(workspacePath, stored);
  if (!isInsideWorkspace(workspacePath, abs)) return undefined;
  return path.isAbsolute(stored) ? stored : abs;
}

function getHandoffPath(workspacePath: string): string {
  return resolveCurrentLanePaths(path.resolve(workspacePath)).handoffPath;
}

export function getFlatHandoffPath(workspacePath: string): string {
  const abs = path.resolve(workspacePath);
  return path.join(abs, ".current", path.basename(getHandoffPath(abs)));
}

function lastUpdatedOf(filePath: string): string {
  try {
    const m = fs.readFileSync(filePath, "utf-8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
    const fm = m ? yaml.load(m[1]) : null;
    const v = fm && typeof fm === "object" ? (fm as Record<string, unknown>).last_updated : undefined;
    const s = v instanceof Date ? v.toISOString() : typeof v === "string" ? v : "";
    if (s && !Number.isNaN(Date.parse(s))) return s;
  } catch {
  }
  return "unparseable/missing";
}

export function assertNoHandoffLayoutConflict(workspacePath: string): void {
  const lanePath = getHandoffPath(workspacePath);
  const flatPath = getFlatHandoffPath(workspacePath);
  if (!fs.existsSync(lanePath) || !fs.existsSync(flatPath) || !fs.existsSync(lanePath)) return;
  throw new Error(
    `HANDOFF_LAYOUT_CONFLICT: two handoff.md files exist for this workspace: ` +
      `flat ${flatPath} (last_updated: ${lastUpdatedOf(flatPath)}) and ` +
      `lane ${lanePath} (last_updated: ${lastUpdatedOf(lanePath)}). Nothing was moved or modified. ` +
      `Repair: (1) stop and restart every running MCP server for this workspace ` +
      `(a pre-flip server keeps writing the flat path); (2) decide which file to keep ` +
      `(typically the newer last_updated; the server does not decide for you); ` +
      `(3) delete the other file or move it out of .current/; (4) retry the tw_* call.`,
  );
}

function migrateOwnWorkspaceIfFlat(workspacePath: string): void {
  const abs = path.resolve(workspacePath);
  assertNoHandoffLayoutConflict(abs);
  if (!hasFlatLaneFiles(abs)) return;
  const lane = resolveCurrentLane(abs);
  const lockPath = resolveLaneLockPath(abs, lane);
  const laneDir = path.dirname(lockPath);
  const createdLaneDir = !fs.existsSync(laneDir);
  fs.mkdirSync(laneDir, { recursive: true });
  let fd: number;
  try {
    fd = fs.openSync(lockPath, "wx");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "EEXIST") return;
    throw err;
  }
  try {
    try {
      fs.writeSync(fd, JSON.stringify({ pid: process.pid, acquiredAt: Date.now() }));
      migrateFlatToLaneLocked(abs, { lane, allowMissingRequired: true });
    } finally {
      fs.closeSync(fd);
      fs.rmSync(lockPath, { force: true });
    }
  } catch (err) {
    if (createdLaneDir) {
      try {
        fs.rmdirSync(laneDir);
      } catch {
      }
    }
    throw err;
  }
}

function extractSectionContent(body: string, headingPattern: RegExp): string {
  const match = body.match(headingPattern);
  if (!match || match.index === undefined) return "";
  const start = match.index + match[0].length;
  const rest = body.slice(start);
  const nextSection = rest.search(/\n##\s/);
  return nextSection === -1 ? rest : rest.slice(0, nextSection);
}

interface HandoffReadResult {
  state: HandoffState;
  migrationApplied: boolean;
}

const EXTERNAL_REF_STATES: readonly string[] = [
  "fetched",
  "indexed",
  "user-confirmed-ignorable",
  "unresolved",
];

function parseExternalRefs(raw: unknown): ExternalRef[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const refs: ExternalRef[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
    const { ref, state } = entry as { ref?: unknown; state?: unknown };
    if (typeof ref !== "string" || ref === "") continue;
    if (typeof state !== "string" || !EXTERNAL_REF_STATES.includes(state)) continue;
    refs.push({ ref, state: state as ExternalRefState });
  }
  return refs.length > 0 ? refs : undefined;
}

const NEXT_ROLE_VALUES: readonly string[] = [
  "pm",
  "architect",
  "sr-engineer",
  "code-reviewer",
  "qa-engineer",
];
const RESUME_OF_VALUES: readonly string[] = ["code-reviewer"];
const REVIEW_VERDICT_VALUES: readonly string[] = ["APPROVED", "CHANGES_REQUESTED"];
const DISPATCH_MODE_VALUES: readonly string[] = ["feature", "bugfix"];
const DISPATCH_MECHANISM_VALUES: readonly string[] = ["task", "switch_role", "inline"];
const DISPATCH_MECHANISM_TIER_MAX = 40;

function parseDispatchMechanismTier(raw: unknown): string | undefined {
  if (typeof raw !== "string" || raw === "" || raw.length > DISPATCH_MECHANISM_TIER_MAX) {
    return undefined;
  }
  return raw;
}

function parseEnumField<T extends string>(
  raw: unknown,
  allowed: readonly string[],
): T | undefined {
  return typeof raw === "string" && allowed.includes(raw) ? (raw as T) : undefined;
}

const DISPATCH_PIN_VALUE_MAX = 100;

export const DISPATCH_PIN_TIER_VALUES = MODEL_TIERS;

function parseDispatchPins(raw: unknown): Partial<Record<AgentName, string>> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const pins: Partial<Record<AgentName, string>> = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw)) {
    if (!NEXT_ROLE_VALUES.includes(key)) continue;
    if (typeof value !== "string" || value === "" || value.length > DISPATCH_PIN_VALUE_MAX) continue;
    pins[key as AgentName] = value;
    count++;
  }
  return count > 0 ? pins : undefined;
}

const CUT_APPROVED_SOURCE_PREFIX = "inherited:";
export function parseCutApprovedSource(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  if (!raw.startsWith(CUT_APPROVED_SOURCE_PREFIX)) return undefined;
  const parentFeature = raw.slice(CUT_APPROVED_SOURCE_PREFIX.length).trim();
  return parentFeature.length > 0 ? raw : undefined;
}

function readHandoffFileIfPresent(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, "utf-8");
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== "ENOENT" && code !== "ENOTDIR") throw err;
    return null;
  }
}

function readAndMigrate(workspacePath: string): HandoffReadResult | null {
  assertNoHandoffLayoutConflict(workspacePath);
  const lanePath = getHandoffPath(workspacePath);
  const flatPath = getFlatHandoffPath(workspacePath);
  const handoffPath = fs.existsSync(lanePath) ? lanePath : flatPath;
  let content = readHandoffFileIfPresent(handoffPath);
  if (content === null) {
    const otherPath = handoffPath === lanePath ? flatPath : lanePath;
    if (!fs.existsSync(otherPath)) return null;
    content = readHandoffFileIfPresent(otherPath);
    if (content === null) return null;
  }

  let rawFrontmatter: Record<string, unknown> = {};
  const yamlMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (yamlMatch) {
    try {
      const parsed = yaml.load(yamlMatch[1]);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        rawFrontmatter = parsed as Record<string, unknown>;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Failed to parse handoff.md frontmatter: ${message}`);
    }
  }

  const migration = runMigrations<Record<string, unknown>>("handoff", rawFrontmatter);
  const frontmatter = migration.payload;
  const migrationApplied = migration.applied.length > 0;

  const asString = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));

  const body = content.replace(/^---[\s\S]*?---\s*/, "");
  const completedSection = extractSectionContent(body, /^##[^\n]*(?:完成|Completed)[^\n]*\n/im);
  const pendingSection = extractSectionContent(body, /^##[^\n]*(?:待辦|Pending)[^\n]*\n/im);

  const completed_tasks = [...completedSection.matchAll(/- \[x\] (.+)/g)].map((m) => m[1].trim());
  const pending_notes = [...pendingSection.matchAll(/^- (?!\[)(.+)/gm)]
    .map((m) => m[1].trim())
    .filter((s) => s !== "(none)" && s !== "無" && s !== "");

  const blockingReason = asString(frontmatter.blocking_reason) || undefined;
  const lastAgent = asString(frontmatter.last_agent) || undefined;
  const rawPrdPath = asString(frontmatter.prd_path) || undefined;
  const prdPath = rawPrdPath ? resolveStoredPrdPath(workspacePath, rawPrdPath) : undefined;
  if (rawPrdPath && !prdPath) {
    console.error(
      "prd_path in handoff frontmatter resolves outside workspace_path — ignored (treated as absent)",
    );
  }
  const scopeDecision = asString(frontmatter.scope_decision) || undefined;
  const scopeDecisionWhy = asString(frontmatter.scope_decision_why) || undefined;
  const cutApproved = frontmatter.cut_approved === true ? true : undefined;
  const cutApprovedSource = parseCutApprovedSource(frontmatter.cut_approved_source);
  const externalRefs = parseExternalRefs(frontmatter.external_refs);
  const nextRole = parseEnumField<AgentName>(frontmatter.next_role, NEXT_ROLE_VALUES);
  const dispatchedAt = asString(frontmatter.dispatched_at) || undefined;
  const resumeOf = parseEnumField<ResumeOfTarget>(frontmatter.resume_of, RESUME_OF_VALUES);
  const reviewVerdict = parseEnumField<ReviewVerdict>(
    frontmatter.review_verdict,
    REVIEW_VERDICT_VALUES,
  );
  const dispatchPins = parseDispatchPins(frontmatter.dispatch_pins);
  const dispatchMode = parseEnumField<DispatchMode>(
    frontmatter.dispatch_mode,
    DISPATCH_MODE_VALUES,
  );
  const dispatchMechanism = parseEnumField<DispatchMechanism>(
    frontmatter.dispatch_mechanism,
    DISPATCH_MECHANISM_VALUES,
  );
  const dispatchMechanismTier = parseDispatchMechanismTier(frontmatter.dispatch_mechanism_tier);
  const srReturnCountRaw = Number(frontmatter.sr_return_count);
  const srReturnCount =
    Number.isFinite(srReturnCountRaw) && srReturnCountRaw >= 1
      ? Math.floor(srReturnCountRaw)
      : undefined;
  const evidenceSchemaRaw = Number(frontmatter.evidence_schema);
  const evidenceSchema =
    Number.isFinite(evidenceSchemaRaw) && evidenceSchemaRaw >= 1
      ? Math.floor(evidenceSchemaRaw)
      : undefined;
  const reviewRoundRaw = Number(frontmatter.review_round);
  const review_round =
    Number.isFinite(reviewRoundRaw) && reviewRoundRaw >= 0 ? Math.floor(reviewRoundRaw) : 0;
  const hopCountRaw = Number(frontmatter.hop_count);
  const hop_count =
    Number.isFinite(hopCountRaw) && hopCountRaw >= 0 ? Math.floor(hopCountRaw) : 0;
  const reviewRoundsTotalRaw = Number(frontmatter.review_rounds_total);
  const review_rounds_total =
    Number.isFinite(reviewRoundsTotalRaw) && reviewRoundsTotalRaw >= 0
      ? Math.floor(reviewRoundsTotalRaw)
      : 0;

  const state: HandoffState = {
    active_feature: asString(frontmatter.active_feature),
    status: asString(frontmatter.status),
    last_updated: asString(frontmatter.last_updated),
    ...(blockingReason && { blocking_reason: blockingReason }),
    ...(lastAgent && { last_agent: lastAgent }),
    ...(prdPath && { prd_path: prdPath }),
    ...(scopeDecision && { scope_decision: scopeDecision }),
    ...(scopeDecisionWhy && { scope_decision_why: scopeDecisionWhy }),
    ...(cutApproved && { cut_approved: cutApproved }),
    ...(externalRefs && { external_refs: externalRefs }),
    ...(nextRole && { next_role: nextRole }),
    ...(dispatchedAt && { dispatched_at: dispatchedAt }),
    ...(resumeOf && { resume_of: resumeOf }),
    ...(reviewVerdict && { review_verdict: reviewVerdict }),
    ...(dispatchPins && { dispatch_pins: dispatchPins }),
    ...(dispatchMode && { dispatch_mode: dispatchMode }),
    ...(evidenceSchema !== undefined && { evidence_schema: evidenceSchema }),
    ...(cutApprovedSource && { cut_approved_source: cutApprovedSource }),
    ...(dispatchMechanism && { dispatch_mechanism: dispatchMechanism }),
    ...(dispatchMechanismTier && { dispatch_mechanism_tier: dispatchMechanismTier }),
    ...(srReturnCount !== undefined && { sr_return_count: srReturnCount }),
    completed_tasks,
    pending_notes,
    review_round,
    hop_count,
    review_rounds_total,
  };

  if (
    migration.applied.includes(2) &&
    state.last_agent === "sr-engineer" &&
    state.status === "In_Progress"
  ) {
    process.stderr.write(
      "[code-reviewer migration] In-flight ticket detected at sr-engineer:In_Progress — " +
        "next transition to qa-engineer will be rejected. " +
        "Manually re-route to code-reviewer or roll back to pm.\n",
    );
  }

  return { state, migrationApplied };
}

export function parseHandoff(workspacePath: string): HandoffState | null {
  const result = readAndMigrate(workspacePath);
  return result ? result.state : null;
}

export function readHandoffState(workspacePath: string): string {
  migrateOwnWorkspaceIfFlat(workspacePath);
  markStateRead(workspacePath);
  const flatPath = getFlatHandoffPath(workspacePath);
  if (!fs.existsSync(getHandoffPath(workspacePath)) && fs.existsSync(flatPath)) {
    refreshSnapshotFor(workspacePath, flatPath, "handoff");
  }

  const exemptions = loadExemptions(workspacePath);

  const configError = getConfigError(workspacePath);

  const laneRegistry = getLaneRegistrySummary(workspacePath);

  const result = readAndMigrate(workspacePath);
  if (!result) {
    return JSON.stringify({
      exists: false,
      message: "No handoff state found. This is a fresh project — initialize by calling tw_update_state.",
      ...(configError && { config_error: configError }),
      ...(exemptions && { exemptions }),
      ...(laneRegistry && { lane_registry: laneRegistry }),
    });
  }
  const { state, migrationApplied } = result;

  if (migrationApplied) {
    void writeHandoffState({
      workspacePath,
      activeFeature: state.active_feature,
      status: state.status,
      completedTasks: state.completed_tasks,
      pendingNotes: state.pending_notes,
      blockingReason: state.blocking_reason,
      lastAgent: state.last_agent,
      prdPath: state.prd_path,
      reviewRound: state.review_round,
      hopCount: state.hop_count,
      srReturnCount: state.sr_return_count,
      reviewRoundsTotal: state.review_rounds_total,
      preserveLastUpdated: true,
    }).catch(() => {
    });
  }

  const truncated = state.completed_tasks.length > COMPLETED_TASKS_RETURN_LIMIT;

  const notesView = selectPendingNotesView(state.pending_notes, PENDING_NOTES_CHAR_LIMIT);

  const view = {
    ...state,
    completed_tasks: truncated
      ? state.completed_tasks.slice(-COMPLETED_TASKS_RETURN_LIMIT)
      : state.completed_tasks,
    pending_notes: notesView.notes,
    ...(truncated && {
      completed_tasks_truncated: {
        showing: COMPLETED_TASKS_RETURN_LIMIT,
        total: state.completed_tasks.length,
      },
    }),
    ...(notesView.truncated !== null && {
      pending_notes_truncated: notesView.truncated,
    }),
  };

  let staleDispatch: Record<string, unknown> | undefined;
  if (state.next_role && state.dispatched_at) {
    const stampedMs = Date.parse(state.dispatched_at);
    if (Number.isFinite(stampedMs)) {
      const elapsedMin = (Date.now() - stampedMs) / 60000;
      if (elapsedMin > STALE_DISPATCH_THRESHOLD_MIN) {
        const advisory: StaleDispatchAdvisory = {
          role: state.next_role,
          dispatched_at: state.dispatched_at,
          elapsed_minutes: Math.floor(elapsedMin),
          threshold_minutes: STALE_DISPATCH_THRESHOLD_MIN,
          message:
            `stale in-flight dispatch: ${state.next_role}, ` +
            `no state write for >${STALE_DISPATCH_THRESHOLD_MIN} min. ` +
            `Crash-Resume: ground-truth before re-dispatch — compare git status/diff ` +
            `against handoff claims, honor dispatch_pins, then resume the incumbent ` +
            `role (never blind re-dispatch); full protocol: skill-coordinator ` +
            `Crash-Resume Protocol.`,
        };
        const notify = notifyStaleDispatch(workspacePath, advisory);
        staleDispatch = { ...advisory, ...(notify && { notify }) };
      }
    }
  }

  return JSON.stringify({
    exists: true,
    ...view,
    ...(staleDispatch && { stale_dispatch: staleDispatch }),
    ...(exemptions && { exemptions }),
    ...(configError && { config_error: configError }),
    ...(laneRegistry && { lane_registry: laneRegistry }),
  });
}
