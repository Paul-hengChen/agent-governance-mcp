import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import { computeFeatureRollup } from "./feature-rollup.js";
import type { LaneInfo, LaneListProvider, LaneListResult } from "./feature-rollup.js";
import { laneRegistryList } from "./lane-registry.js";
import { parseHandoff } from "./handoff-parse.js";
import type { HandoffState } from "./handoff-types.js";
import { HOP_CAP_EXPORTED, REVIEW_ROUND_CAP_EXPORTED } from "./transitions.js";
import {
  decodeEvidenceId,
  isPassStanding,
  judgeReportStanding,
  parseCoversIds,
  resolveJudgeReport,
  REPORT_SIGNERS,
} from "./evidence-file.js";
import { LEGACY_LANE, PRIMARY_LANE, isSafeLaneName, laneFile, resolveLaneName } from "./lane-paths.js";

export interface LaneCommits {
  list: string[] | null;
  count: number | null;
  error?: string;
}

export interface LaneGitStatus {
  clean: boolean | null;
  changedFiles: number | null;
  error?: string;
}

export interface LaneEvidenceCheck {
  claimedIds: string[];
  evidenceIds: string[];
  claimedCount: number;
  evidenceCount: number;
  claimedWithoutEvidence: string[];
  evidenceWithoutClaim: string[];
  mismatch: boolean;
  ticketToken: string | null;
  excludedVoided: string[];
  scope: string;
}

export interface LaneStatusRow {
  workspacePath: string;
  lane: string;
  laneId: string | null;
  branch: string | null;
  readable: boolean;
  reason?: string;
  activeFeature: string | null;
  status: string | null;
  lastAgent: string | null;
  lastUpdated: string | null;
  hopCount: number | null;
  reviewRound: number | null;
  completedTasks: string[];
  commits: LaneCommits;
  gitStatus: LaneGitStatus;
  evidence: LaneEvidenceCheck | null;
  cutPrereview?: CutPrereviewCheck;
}

export type CutPrereviewState = "sent" | "missing" | "no-mailbox" | "n/a" | "not-checked";

export interface CutPrereviewCheck {
  state: CutPrereviewState;
  text: string;
  specFile: string | null;
  mailboxFile: string | null;
  mailboxFileExists: boolean;
  seq?: string;
  re?: string;
  reason?: string;
}

export interface LaneStatusReport {
  repoRoot: string;
  baseRef: string;
  source: LaneListResult["source"];
  lanes: LaneStatusRow[];
  degraded: boolean;
  degradedReason?: string;
  listDegraded: boolean;
  listDegradedReason?: string;
}

export interface ComputeLaneStatusOptions {
  repoRoot?: string;
  baseRef?: string;
  laneListProvider?: LaneListProvider;
  handoffReader?: (workspacePath: string) => HandoffState | null;
  gitTimeoutMs?: number;
  mailboxRoot?: string;
}

export interface CapCheck {
  metric: "hop" | "review_round";
  capName: "HOP_CAP_EXPORTED" | "REVIEW_ROUND_CAP_EXPORTED";
  cap: number;
  value: number;
  over: boolean;
  atCap: boolean;
}

export interface RollupTotals {
  tickets: number;
  hop: number;
  reviewRounds: number;
}

export interface SameFeatureRollup {
  mode: "feature";
  featureId: string;
  matchingLanes: LaneStatusRow[];
  allLanes: LaneStatusRow[];
  totals: RollupTotals;
  capChecks: CapCheck[];
  evidenceMismatches: LaneStatusRow[];
  degraded: boolean;
  degradedReason?: string;
}

export interface CrossLaneRollup {
  mode: "cross";
  lanes: LaneStatusRow[];
  missing: string[];
  distinctFeatures: string[];
  perLaneCaps: { lane: string; activeFeature: string | null; checks: CapCheck[] }[];
  combined: RollupTotals;
  evidenceMismatches: LaneStatusRow[];
  degraded: boolean;
  degradedReason?: string;
}

export const TOKEN_NOT_DERIVABLE_NOTE = "ticket token not derivable — comparing completed_tasks only";

export function featureTicketToken(activeFeature: string | null): string | null {
  const lane = resolveLaneName(activeFeature ?? undefined);
  return lane === LEGACY_LANE ? null : lane;
}

const ID_PARTS_RE = /^(\D*)(\d+)/;

function evidenceTicketToken(activeFeature: string | null, lead: string | null): string | null {
  if (lead === null || activeFeature === null) return lead;
  const rest = activeFeature.trim().toLowerCase().slice(lead.length + 1);
  const second = resolveLaneName(rest);
  if (second === LEGACY_LANE) return lead;
  const a = ID_PARTS_RE.exec(lead);
  const b = ID_PARTS_RE.exec(second);
  if (!a || !b || a[1] !== b[1]) return lead;
  return Number(b[2]) > Number(a[2]) ? second : lead;
}

const FEAT_BRANCH_PREFIX = "feat/";
const REVIEW_FILE_RE = /^review_(.+)\.md$/;
const VOIDED_ROW_RE = /^- \[-\] (\S+)(?=\s|$)/;

function laneIdFromBranch(branch: string | null): string | null {
  if (!branch || !branch.startsWith(FEAT_BRANCH_PREFIX)) return null;
  return featureTicketToken(branch.slice(FEAT_BRANCH_PREFIX.length));
}

function errMessage(err: unknown): string {
  if (err && typeof err === "object" && "stderr" in err) {
    const stderr = (err as { stderr?: unknown }).stderr;
    const text = typeof stderr === "string" ? stderr : Buffer.isBuffer(stderr) ? stderr.toString("utf-8") : "";
    if (text.trim()) return text.trim().split(/\r?\n/)[0];
  }
  return err instanceof Error ? err.message : String(err);
}

function runGit(args: string[], cwd: string, timeoutMs: number): string {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: timeoutMs,
  });
}

function numOrNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export function idCarriesTicketToken(id: string, token: string): boolean {
  if (!token) return false;
  return id.toLowerCase().split(/[^a-z0-9]+/).includes(token.toLowerCase());
}

function isSafeArchiveSegment(s: string): boolean {
  return s !== "" && s !== "." && s !== ".." && !/[\\/\0]/.test(s);
}

function passEvidenceIdsIn(dir: string): Set<string> {
  const ids = new Set<string>();
  let entries: string[];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return ids;
  }
  for (const name of entries.sort()) {
    if (!name.toLowerCase().endsWith(".md")) continue;
    let content: string;
    try {
      content = fs.readFileSync(path.join(dir, name), "utf-8");
    } catch {
      continue;
    }
    if (!isPassStanding(judgeReportStanding(content), REPORT_SIGNERS)) continue;
    const m = REVIEW_FILE_RE.exec(name);
    if (m) ids.add(decodeEvidenceId(m[1]) ?? m[1]);
    for (const id of parseCoversIds(content)) ids.add(id);
  }
  return ids;
}

function voidedTaskIds(workspacePath: string, lane: string): Set<string> {
  const voided = new Set<string>();
  const tasksFile = laneFile("tasks").filename;
  const candidates = [path.join(workspacePath, tasksFile)];
  if (isSafeLaneName(lane)) candidates.unshift(path.join(workspacePath, ".current", lane, tasksFile));
  for (const file of candidates) {
    let content: string;
    try {
      content = fs.readFileSync(file, "utf-8");
    } catch {
      continue;
    }
    for (const line of content.split(/\r?\n/)) {
      const m = VOIDED_ROW_RE.exec(line.trim());
      if (m) voided.add(m[1]);
    }
  }
  return voided;
}

export function checkLaneEvidence(
  workspacePath: string,
  activeFeature: string | null,
  completedTasks: string[],
  lane?: string,
): LaneEvidenceCheck {
  const qaDir = resolveJudgeReport(workspacePath).dir;
  const claimed = [...new Set(completedTasks)];
  const claimedSet = new Set(claimed);
  const leadToken = featureTicketToken(activeFeature);
  const token = evidenceTicketToken(activeFeature, leadToken);
  const voided = voidedTaskIds(workspacePath, lane ?? leadToken ?? PRIMARY_LANE);
  const inScope = (id: string): boolean => claimedSet.has(id) || (token !== null && idCarriesTicketToken(id, token));

  const candidates = passEvidenceIdsIn(qaDir);
  let archiveNote: string;
  if (activeFeature && isSafeArchiveSegment(activeFeature)) {
    for (const id of passEvidenceIdsIn(path.join(qaDir, "archive", activeFeature))) candidates.add(id);
    archiveNote = `qa_reports/archive/${activeFeature}/`;
  } else {
    archiveNote = "no archive dir (feature id absent or not a safe path segment)";
  }

  const evidence = new Set<string>();
  const excludedVoided = new Set<string>();
  for (const id of candidates) {
    if (!inScope(id)) continue;
    if (voided.has(id)) excludedVoided.add(id);
    else evidence.add(id);
  }

  const evidenceIds = [...evidence].sort();
  const claimedWithoutEvidence = claimed.filter((id) => !evidence.has(id)).sort();
  const evidenceWithoutClaim = evidenceIds.filter((id) => !claimedSet.has(id));
  const filter = token !== null
    ? `PASS rounds, ids in completed_tasks or carrying ticket token "${token}", voided ids excluded`
    : "PASS rounds, ids in completed_tasks only (no ticket token), voided ids excluded";
  return {
    claimedIds: claimed,
    evidenceIds,
    claimedCount: claimed.length,
    evidenceCount: evidenceIds.length,
    claimedWithoutEvidence,
    evidenceWithoutClaim,
    mismatch: claimedWithoutEvidence.length > 0 || evidenceWithoutClaim.length > 0,
    ticketToken: token,
    excludedVoided: [...excludedVoided].sort(),
    scope: `qa_reports/ + ${archiveNote} (${filter})`,
  };
}

export const LANE_TO_INTEGRATOR_FILE = "to-integrator.md";
const MAILBOX_MSG_LINE_RE = /^--- msg(?:[ \t].*)?$/;
const MAILBOX_HEADER_RE = /^([a-z]+):\s?(.*)$/;
const CUT_RE_TOKEN_RE = /cut|預審/i;

export function parseMailboxHeaders(text: string): Record<string, string>[] {
  const out: Record<string, string>[] = [];
  if (!text) return out;
  let cur: Record<string, string> | null = null;
  for (const line of text.split(/\r?\n/)) {
    if (MAILBOX_MSG_LINE_RE.test(line)) {
      cur = Object.create(null) as Record<string, string>;
      out.push(cur);
      continue;
    }
    if (cur === null) continue;
    if (line === "---") {
      cur = null;
      continue;
    }
    const m = MAILBOX_HEADER_RE.exec(line);
    if (m && !Object.hasOwn(cur, m[1])) cur[m[1]] = m[2];
  }
  return out;
}

export function isCutPrereviewMessage(headers: Record<string, string>): boolean {
  return (headers.type ?? "").trim() === "proposal" && CUT_RE_TOKEN_RE.test(headers.re ?? "");
}

export interface CutPrereviewInput {
  workspacePath: string;
  lane: string;
  activeFeature: string | null;
  readable: boolean;
  mailboxRoot: string;
}

function isDirectory(p: string): boolean {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function isRegularFile(p: string): boolean {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

export function checkCutPrereview(input: CutPrereviewInput): CutPrereviewCheck {
  const notChecked = (reason: string): CutPrereviewCheck => ({
    state: "not-checked",
    text: "not-checked",
    specFile: null,
    mailboxFile: null,
    mailboxFileExists: false,
    reason,
  });
  const feature = input.activeFeature;
  if (!input.readable) return notChecked("lane handoff unreadable");
  if (feature === null || feature.trim() === "") return notChecked("no active_feature");
  if (!isSafeArchiveSegment(feature)) return notChecked("active_feature is not a safe path segment");
  if (!isSafeArchiveSegment(input.lane)) return notChecked("lane name is not a safe path segment");

  const root = path.resolve(input.mailboxRoot);
  const laneDir = path.join(root, input.lane);
  const mailboxFile = path.join(laneDir, LANE_TO_INTEGRATOR_FILE);
  const specFile = `specs/${feature}.md`;
  const base = { specFile, mailboxFile };

  if (!isRegularFile(path.join(input.workspacePath, "specs", `${feature}.md`))) {
    return { state: "n/a", text: "n/a", ...base, mailboxFileExists: isRegularFile(mailboxFile) };
  }
  if (!isDirectory(laneDir)) {
    return { state: "no-mailbox", text: `no-mailbox — ${laneDir}/ does not exist`, ...base, mailboxFileExists: false };
  }
  let text: string;
  try {
    text = fs.readFileSync(mailboxFile, "utf-8");
  } catch (err) {
    if (err && typeof err === "object" && (err as NodeJS.ErrnoException).code === "ENOENT") {
      return {
        state: "missing",
        text: `missing — ${specFile} exists but ${mailboxFile} has no cut proposal`,
        ...base,
        mailboxFileExists: false,
      };
    }
    return { ...notChecked(`cannot read ${mailboxFile}: ${errMessage(err).split(/\r?\n/)[0]}`), ...base };
  }
  const hit = parseMailboxHeaders(text).find(isCutPrereviewMessage);
  if (!hit) {
    return {
      state: "missing",
      text: `missing — ${specFile} exists but ${mailboxFile} has no cut proposal`,
      ...base,
      mailboxFileExists: true,
    };
  }
  const seq = (hit.seq ?? "").trim() || "?";
  return {
    state: "sent",
    text: `sent (to-integrator#${seq})`,
    ...base,
    mailboxFileExists: true,
    seq,
    re: (hit.re ?? "").trim(),
  };
}

export function computeLaneStatus(opts: ComputeLaneStatusOptions = {}): LaneStatusReport {
  const repoRoot = path.resolve(opts.repoRoot ?? process.cwd());
  const baseRef = opts.baseRef ?? "main";
  const provider = opts.laneListProvider ?? laneRegistryList;
  const readHandoff = opts.handoffReader ?? parseHandoff;
  const timeoutMs = opts.gitTimeoutMs ?? 15_000;

  let list: LaneListResult;
  try {
    list = provider(repoRoot);
  } catch (err) {
    list = {
      source: "local-fallback",
      lanes: [],
      degraded: true,
      degradedReason: `lane list provider threw: ${errMessage(err)}`,
    };
  }

  let anyUnreadable = false;
  const lanes: LaneStatusRow[] = list.lanes.map((info: LaneInfo): LaneStatusRow => {
    const row: LaneStatusRow = {
      workspacePath: info.workspacePath,
      lane: path.basename(info.workspacePath),
      laneId: laneIdFromBranch(info.branch),
      branch: info.branch,
      readable: info.readable,
      ...(info.readable
        ? {}
        : { reason: (info.error ?? "handoff could not be read (no reason given)").split(/\r?\n/)[0] }),
      activeFeature: info.activeFeature,
      status: info.status,
      lastAgent: info.lastAgent,
      lastUpdated: info.lastUpdated,
      hopCount: info.hopCount,
      reviewRound: null,
      completedTasks: Array.isArray(info.completedTasks) ? [...info.completedTasks] : [],
      commits: { list: null, count: null },
      gitStatus: { clean: null, changedFiles: null },
      evidence: null,
    };

    if (row.readable) {
      try {
        const state = readHandoff(info.workspacePath);
        if (!state) {
          row.readable = false;
          row.reason = "handoff disappeared between lane listing and round read";
        } else if (typeof state.active_feature !== "string" || state.active_feature.trim() === "") {
          row.readable = false;
          row.reason = "handoff has no active_feature (missing or unparseable frontmatter)";
          row.activeFeature = null;
          row.status = null;
          row.lastAgent = null;
          row.hopCount = null;
          row.completedTasks = [];
        } else {
          row.reviewRound = numOrNull(state.review_round);
          if (row.hopCount === null) row.hopCount = numOrNull(state.hop_count);
          if (!Array.isArray(info.completedTasks) && Array.isArray(state.completed_tasks)) {
            row.completedTasks = [...state.completed_tasks];
          }
        }
      } catch (err) {
        row.readable = false;
        row.reason = `handoff unparseable: ${errMessage(err).split(/\r?\n/)[0]}`;
      }
    }
    if (!row.readable) anyUnreadable = true;

    if (row.branch === null) {
      row.commits = { list: null, count: null, error: "detached HEAD or unknown branch — no commit range" };
    } else {
      try {
        const out = runGit(["log", "--oneline", `${baseRef}..${row.branch}`, "--"], repoRoot, timeoutMs);
        const commitList = out.split(/\r?\n/).filter((l) => l.trim() !== "");
        row.commits = { list: commitList, count: commitList.length };
      } catch (err) {
        row.commits = { list: null, count: null, error: `git log failed: ${errMessage(err)}` };
      }
    }

    try {
      const out = runGit(["status", "--porcelain"], info.workspacePath, timeoutMs);
      const changed = out.split(/\r?\n/).filter((l) => l.trim() !== "").length;
      row.gitStatus = { clean: changed === 0, changedFiles: changed };
    } catch (err) {
      row.gitStatus = { clean: null, changedFiles: null, error: `git status failed: ${errMessage(err)}` };
    }

    if (row.readable) {
      row.evidence = checkLaneEvidence(
        info.workspacePath,
        row.activeFeature,
        row.completedTasks,
        row.laneId ?? PRIMARY_LANE,
      );
    }

    if (opts.mailboxRoot !== undefined) {
      row.cutPrereview = checkCutPrereview({
        workspacePath: info.workspacePath,
        lane: row.lane,
        activeFeature: row.activeFeature,
        readable: row.readable,
        mailboxRoot: opts.mailboxRoot,
      });
    }
    return row;
  });

  const degraded = list.degraded || anyUnreadable;
  const degradedReason = list.degraded
    ? list.degradedReason ?? "lane list degraded (no reason given)"
    : anyUnreadable
      ? "one or more lane handoffs are missing or unparseable (see per-lane reason)"
      : undefined;

  return {
    repoRoot,
    baseRef,
    source: list.source,
    lanes,
    degraded,
    ...(degradedReason !== undefined && { degradedReason }),
    listDegraded: list.degraded,
    ...(list.degraded && { listDegradedReason: list.degradedReason ?? "lane list degraded (no reason given)" }),
  };
}

function capCheck(metric: CapCheck["metric"], value: number): CapCheck {
  const [capName, cap] =
    metric === "hop"
      ? (["HOP_CAP_EXPORTED", HOP_CAP_EXPORTED] as const)
      : (["REVIEW_ROUND_CAP_EXPORTED", REVIEW_ROUND_CAP_EXPORTED] as const);
  return { metric, capName, cap, value, over: value > cap, atCap: value === cap };
}

function sumTotals(rows: LaneStatusRow[]): RollupTotals {
  const add = (pick: (r: LaneStatusRow) => number | null) => rows.reduce((s, r) => s + (pick(r) ?? 0), 0);
  return {
    tickets: rows.reduce((s, r) => s + r.completedTasks.length, 0),
    hop: add((r) => r.hopCount),
    reviewRounds: add((r) => r.reviewRound),
  };
}

function rowsToLaneInfo(rows: LaneStatusRow[]): LaneInfo[] {
  return rows.map((r) => ({
    workspacePath: r.workspacePath,
    branch: r.branch,
    activeFeature: r.activeFeature,
    status: r.status,
    hopCount: r.hopCount,
    lastAgent: r.lastAgent,
    lastUpdated: r.lastUpdated,
    readable: r.readable,
    ...(r.reason !== undefined && { error: r.reason }),
    completedTasks: r.completedTasks,
  }));
}

export function rollupSameFeature(report: LaneStatusReport, featureId: string): SameFeatureRollup {
  const laneInfos = rowsToLaneInfo(report.lanes);
  const base = computeFeatureRollup(featureId, {
    repoRoot: report.repoRoot,
    laneListProvider: () => ({
      source: report.source,
      lanes: laneInfos,
      degraded: report.degraded,
      ...(report.degradedReason !== undefined && { degradedReason: report.degradedReason }),
    }),
  });
  const matchingLanes = report.lanes.filter((r) => r.activeFeature === featureId);
  const rounds = sumTotals(matchingLanes);
  const totals: RollupTotals = {
    tickets: base.totals.ticketCount,
    hop: base.totals.hopCount,
    reviewRounds: rounds.reviewRounds,
  };
  const capChecks = [
    capCheck("hop", totals.hop),
    capCheck("review_round", totals.reviewRounds),
  ];
  const evidenceMismatches = matchingLanes.filter((r) => r.evidence?.mismatch === true);
  return {
    mode: "feature",
    featureId,
    matchingLanes,
    allLanes: report.lanes,
    totals,
    capChecks,
    evidenceMismatches,
    degraded: base.degraded,
    ...(base.degradedReason !== undefined && { degradedReason: base.degradedReason }),
  };
}

export function laneMatchesName(row: LaneStatusRow, name: string): boolean {
  const n = name.trim().toLowerCase();
  if (!n) return false;
  return (
    row.lane.toLowerCase() === n ||
    (row.laneId !== null && row.laneId === n) ||
    (row.branch !== null && row.branch.toLowerCase() === n)
  );
}

export function rollupAcrossLanes(
  report: LaneStatusReport,
  selection: { all: true } | { lanes: string[] },
): CrossLaneRollup {
  let lanes: LaneStatusRow[];
  const missing: string[] = [];
  if ("all" in selection) {
    lanes = [...report.lanes];
  } else {
    lanes = [];
    for (const name of selection.lanes) {
      const hit = report.lanes.find((r) => laneMatchesName(r, name));
      if (!hit) missing.push(name);
      else if (!lanes.includes(hit)) lanes.push(hit);
    }
  }
  const distinctFeatures = [...new Set(lanes.map((r) => r.activeFeature ?? "(none)"))];
  const perLaneCaps = lanes.map((r) => ({
    lane: r.lane,
    activeFeature: r.activeFeature,
    checks: [
      capCheck("hop", r.hopCount ?? 0),
      capCheck("review_round", r.reviewRound ?? 0),
    ],
  }));
  const unreadable = lanes.filter((r) => !r.readable);
  const reasons: string[] = [];
  if (report.listDegraded) reasons.push(report.listDegradedReason ?? "lane list degraded");
  if (missing.length > 0) reasons.push(`lane(s) not found: ${missing.join(", ")}`);
  if (unreadable.length > 0) {
    reasons.push(`${unreadable.length} selected lane(s) unreadable: ${unreadable.map((r) => r.lane).join(", ")}`);
  }
  if (lanes.length === 0) reasons.push("no lanes selected");
  const degraded = reasons.length > 0;
  return {
    mode: "cross",
    lanes,
    missing,
    distinctFeatures,
    perLaneCaps,
    combined: sumTotals(lanes),
    evidenceMismatches: lanes.filter((r) => r.evidence?.mismatch === true),
    degraded,
    ...(degraded && { degradedReason: reasons.join("; ") || "roll-up degraded (unspecified reason)" }),
  };
}

function show(v: string | number | null | undefined): string {
  return v === null || v === undefined || v === "" ? "-" : String(v);
}

function gitStatusCell(g: LaneGitStatus): string {
  if (g.clean === null) return "unknown";
  return g.clean ? "clean" : `dirty (${g.changedFiles} file${g.changedFiles === 1 ? "" : "s"})`;
}

function tokenNoteLine(r: LaneStatusRow): string | null {
  return r.evidence && r.evidence.ticketToken === null ? `[${r.lane}] ${TOKEN_NOT_DERIVABLE_NOTE}` : null;
}

function evidenceLine(r: LaneStatusRow): string | null {
  const e = r.evidence;
  if (!e || !e.mismatch) return null;
  const parts = [
    `EVIDENCE MISMATCH [${r.lane}]: handoff completed_tasks = ${e.claimedCount}, evidence-backed ids on disk = ${e.evidenceCount}`,
  ];
  if (e.evidenceWithoutClaim.length > 0) parts.push(`evidence not claimed: ${e.evidenceWithoutClaim.join(", ")}`);
  if (e.claimedWithoutEvidence.length > 0) parts.push(`claimed without evidence: ${e.claimedWithoutEvidence.join(", ")}`);
  return parts.join(" — ");
}

function capLine(c: CapCheck, subject: string): string | null {
  if (c.over) {
    return `OVER CAP: ${subject} ${c.metric} ${c.value} exceeds ${c.capName} = ${c.cap} (over by ${c.value - c.cap})`;
  }
  if (c.atCap) return `AT CAP: ${subject} ${c.metric} ${c.value} equals ${c.capName} = ${c.cap}`;
  return null;
}

export function renderLaneStatus(report: LaneStatusReport): string {
  const out: string[] = [];
  if (report.degraded) {
    out.push(`LANE STATUS DEGRADED — ${report.degradedReason ?? "unspecified reason"}`);
    out.push("");
  }
  out.push(`Lane status — ${report.lanes.length} lane(s), source: ${report.source}, base: ${report.baseRef}`);
  out.push("");
  if (report.lanes.length === 0) {
    out.push("(no lanes found)");
    return out.join("\n");
  }
  out.push("lane | branch | active_feature | status | last_agent | hop | commits | worktree");
  out.push("--- | --- | --- | --- | --- | --- | --- | ---");
  for (const r of report.lanes) {
    out.push(
      [
        r.lane,
        show(r.branch),
        r.readable ? show(r.activeFeature) : "(unreadable)",
        show(r.status),
        show(r.lastAgent),
        show(r.hopCount),
        show(r.commits.count),
        gitStatusCell(r.gitStatus),
      ].join(" | "),
    );
  }
  for (const r of report.lanes) {
    const notes: string[] = [];
    if (!r.readable) notes.push(`  handoff unreadable: ${r.reason}`);
    if (r.commits.error) notes.push(`  commits: ${r.commits.error}`);
    else if (r.commits.list && r.commits.list.length > 0) {
      for (const c of r.commits.list) notes.push(`  ${c}`);
    }
    if (r.gitStatus.error) notes.push(`  status: ${r.gitStatus.error}`);
    if (r.evidence && r.evidence.ticketToken === null) notes.push(`  ${TOKEN_NOT_DERIVABLE_NOTE}`);
    const ev = evidenceLine(r);
    if (ev) notes.push(`  ${ev}`);
    if (r.cutPrereview) notes.push(`  cut pre-review: ${r.cutPrereview.text}`);
    if (notes.length > 0) {
      out.push("");
      out.push(`[${r.lane}] ${r.workspacePath}`);
      out.push(...notes);
    }
  }
  return out.join("\n");
}

export function renderSameFeatureRollup(r: SameFeatureRollup): string {
  const out: string[] = [];
  const readable = r.allLanes.filter((l) => l.readable).length;
  if (r.degraded) {
    out.push(
      `ROLL-UP INCOMPLETE — ${readable} of ${r.allLanes.length} lane(s) readable; totals below are NOT a verified feature total.`,
    );
    out.push(`Reason: ${r.degradedReason ?? "unspecified"}`);
    out.push("");
  }
  out.push(`Feature roll-up: ${r.featureId} — ${r.matchingLanes.length} of ${r.allLanes.length} lane(s) match`);
  out.push("");
  out.push("lane | active_feature | status | tickets | hop | review_round | evidence | matches");
  out.push("--- | --- | --- | --- | --- | --- | --- | ---");
  for (const l of r.allLanes) {
    out.push(
      [
        l.lane,
        l.readable ? show(l.activeFeature) : "(unreadable)",
        show(l.status),
        l.completedTasks.length,
        show(l.hopCount),
        show(l.reviewRound),
        l.evidence ? `${l.evidence.evidenceCount}` : "-",
        l.activeFeature === r.featureId,
      ].join(" | "),
    );
  }
  out.push("");
  const t = r.totals;
  out.push(
    `Totals (matching lanes only) — tickets: ${t.tickets}, hop: ${t.hop} (cap ${HOP_CAP_EXPORTED}), review_round: ${t.reviewRounds} (cap ${REVIEW_ROUND_CAP_EXPORTED})`,
  );
  for (const l of r.matchingLanes) {
    const note = tokenNoteLine(l);
    if (note) out.push(note);
    const ev = evidenceLine(l);
    if (ev) out.push(ev);
  }
  const capLines = r.capChecks.map((c) => capLine(c, "feature total")).filter((x): x is string => x !== null);
  out.push(...capLines);
  if (r.degraded) {
    out.push("VERDICT: undetermined — resolve the issue above (see Reason) and re-run.");
  } else if (r.capChecks.some((c) => c.over)) {
    out.push(
      "VERDICT: OVER CAP — surface to the human before declaring the feature closed. Reporting only: per-lane caps remain authoritative for each lane (E109).",
    );
  } else if (r.evidenceMismatches.length > 0) {
    out.push("VERDICT: within cap, but handoff completed_tasks disagrees with on-disk evidence — reconcile before closing.");
  } else {
    out.push("VERDICT: within cap; completed_tasks agrees with on-disk evidence for every matching lane.");
  }
  return out.join("\n");
}

export const CROSS_FEATURE_BANNER = [
  "CROSS-FEATURE ROLL-UP — the lanes below carry their own (possibly different) active_feature values; the sum spans features.",
  "Caps are evaluated PER LANE — never a shared cap across differing features.",
  "The combined total is informational only; it is not compared against any cap.",
] as const;

export function renderCrossLaneRollup(r: CrossLaneRollup): string {
  const out: string[] = [];
  if (r.degraded) {
    out.push(`ROLL-UP INCOMPLETE — ${r.degradedReason ?? "unspecified reason"}`);
    out.push("");
  }
  out.push(...CROSS_FEATURE_BANNER);
  out.push(`Features spanned (${r.distinctFeatures.length}): ${r.distinctFeatures.join(", ")}`);
  out.push("");
  out.push("lane | active_feature | status | tickets | hop | review_round | evidence");
  out.push("--- | --- | --- | --- | --- | --- | ---");
  for (const l of r.lanes) {
    out.push(
      [
        l.lane,
        l.readable ? show(l.activeFeature) : "(unreadable)",
        show(l.status),
        l.completedTasks.length,
        show(l.hopCount),
        show(l.reviewRound),
        l.evidence ? `${l.evidence.evidenceCount}` : "-",
      ].join(" | "),
    );
  }
  for (const name of r.missing) out.push(`${name} | (lane not found) | - | - | - | - | -`);
  out.push("");
  const c = r.combined;
  out.push(
    `Combined total (informational only, not capped) — tickets: ${c.tickets}, hop: ${c.hop}, review_round: ${c.reviewRounds}`,
  );
  const perLane: string[] = [];
  for (const p of r.perLaneCaps) {
    for (const check of p.checks) {
      const line = capLine(check, `lane ${p.lane} (${p.activeFeature ?? "no feature"})`);
      if (line) perLane.push(line);
    }
  }
  out.push(...perLane);
  for (const l of r.lanes) {
    const note = tokenNoteLine(l);
    if (note) out.push(note);
  }
  for (const l of r.evidenceMismatches) {
    const ev = evidenceLine(l);
    if (ev) out.push(ev);
  }
  if (perLane.length === 0 && r.evidenceMismatches.length === 0 && !r.degraded) {
    out.push("Per-lane caps: every lane within its own caps; evidence agrees with completed_tasks.");
  }
  return out.join("\n");
}

export const LANE_STATUS_USAGE = [
  "Usage: node scripts/lane-status.mjs [options]",
  "  (no mode)                 list every lane: handoff state + git log/status",
  "  --rollup <feature-id>     same-feature roll-up vs caps + evidence cross-check",
  "  --lanes <a,b,...>         cross-feature roll-up over the named lanes",
  "  --all                     cross-feature roll-up over every lane",
  "  --base <ref>              commit-range base (default: main)",
  "  --repo <path>             repo/worktree to derive lanes from (default: cwd)",
  "  --json                    emit the computed object as JSON",
  "  --watch                   print a lane only when it becomes Blocked, when its state can no longer be",
  "                            read or, with --mailbox-root, when it left the pm step with no cut in its",
  "                            mailbox; at the deadline list every lane with the minutes since its last",
  "                            state write",
  "                            (with --lanes: watch only the named lanes; exit 3 = re-arm)",
  "  --interval <s>            --watch poll interval in seconds (default: 30)",
  "  --deadline <min>          --watch deadline in minutes (default: 29)",
  "  --baseline <lane>=<fp>,...  --watch: state fingerprints printed by the previous watch's re-arm command",
  "  --mailbox-root <dir>      lane listing / --watch: report each lane's cut pre-review state",
  "                            (a spec/<active_feature>.md with no cut proposal in <dir>/<lane>/to-integrator.md)",
].join("\n");

export interface LaneStatusArgs {
  mode: "status" | "rollup" | "cross" | "watch";
  featureId?: string;
  lanes?: string[];
  all?: boolean;
  baseRef?: string;
  repoRoot?: string;
  json: boolean;
  watch?: boolean;
  intervalSeconds?: number;
  deadlineMinutes?: number;
  baseline?: string;
  mailboxRoot?: string;
}

function positiveInt(value: string, flag: string, unit: string): number {
  if (!/^\d+$/.test(value) || Number(value) <= 0 || !Number.isSafeInteger(Number(value))) {
    throw new Error(`${flag} requires a positive integer (${unit})`);
  }
  return Number(value);
}

export function parseLaneStatusArgs(argv: string[]): LaneStatusArgs {
  const args: LaneStatusArgs = { mode: "status", json: false };
  const takeValue = (i: number, flag: string): string => {
    const v = argv[i + 1];
    if (v === undefined || v.startsWith("--")) throw new Error(`${flag} requires a value`);
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case "--rollup":
        args.featureId = takeValue(i, a);
        i++;
        break;
      case "--lanes":
        args.lanes = takeValue(i, a)
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s !== "");
        if (args.lanes.length === 0) throw new Error("--lanes requires at least one lane name");
        i++;
        break;
      case "--all":
        args.all = true;
        break;
      case "--base":
        args.baseRef = takeValue(i, a);
        i++;
        break;
      case "--repo":
        args.repoRoot = takeValue(i, a);
        i++;
        break;
      case "--json":
        args.json = true;
        break;
      case "--watch":
        args.watch = true;
        break;
      case "--interval":
        args.intervalSeconds = positiveInt(takeValue(i, a), a, "seconds");
        i++;
        break;
      case "--deadline":
        args.deadlineMinutes = positiveInt(takeValue(i, a), a, "minutes");
        i++;
        break;
      case "--baseline":
        args.baseline = takeValue(i, a);
        i++;
        break;
      case "--mailbox-root":
        args.mailboxRoot = takeValue(i, a);
        i++;
        break;
      default:
        throw new Error(`unknown argument: ${a}`);
    }
  }
  if (args.watch) {
    if (args.featureId !== undefined || args.all === true || args.json) {
      throw new Error("--watch cannot be combined with --rollup, --all or --json");
    }
    if (args.baseRef !== undefined) throw new Error("--base has no effect under --watch (a watch tick runs no git log)");
    args.mode = "watch";
    return args;
  }
  if (args.intervalSeconds !== undefined || args.deadlineMinutes !== undefined || args.baseline !== undefined) {
    throw new Error("--interval, --deadline and --baseline require --watch");
  }
  const modes = [args.featureId !== undefined, args.lanes !== undefined, args.all === true].filter(Boolean).length;
  if (modes > 1) throw new Error("--rollup, --lanes and --all are mutually exclusive");
  if (args.baseRef !== undefined && (args.baseRef.startsWith("-") || /\s/.test(args.baseRef))) {
    throw new Error("--base must be a plain ref name");
  }
  args.mode = args.featureId !== undefined ? "rollup" : args.lanes !== undefined || args.all ? "cross" : "status";
  if (args.mailboxRoot !== undefined && args.mode !== "status") {
    throw new Error("--mailbox-root applies only to the lane listing (no mode) and --watch");
  }
  return args;
}

export function runLaneStatusCli(
  argv: string[],
  opts: Omit<ComputeLaneStatusOptions, "repoRoot" | "baseRef"> = {},
): { output: string; exitCode: number; stream: "stdout" | "stderr" } {
  let args: LaneStatusArgs;
  try {
    args = parseLaneStatusArgs(argv);
  } catch (err) {
    return { output: `lane-status: ${errMessage(err)}\n${LANE_STATUS_USAGE}`, exitCode: 64, stream: "stderr" };
  }
  if (args.mode === "watch") {
    return {
      output: `lane-status: --watch is served by runLaneWatch (node scripts/lane-status.mjs --watch)\n${LANE_STATUS_USAGE}`,
      exitCode: WATCH_EXIT_USAGE,
      stream: "stderr",
    };
  }
  const report = computeLaneStatus({
    ...opts,
    repoRoot: args.repoRoot,
    baseRef: args.baseRef,
    ...(args.mailboxRoot !== undefined && { mailboxRoot: args.mailboxRoot }),
  });
  if (args.mode === "rollup") {
    const r = rollupSameFeature(report, args.featureId as string);
    return { output: args.json ? JSON.stringify(r, null, 2) : renderSameFeatureRollup(r), exitCode: 0, stream: "stdout" };
  }
  if (args.mode === "cross") {
    const r = rollupAcrossLanes(report, args.all ? { all: true } : { lanes: args.lanes as string[] });
    return { output: args.json ? JSON.stringify(r, null, 2) : renderCrossLaneRollup(r), exitCode: 0, stream: "stdout" };
  }
  return { output: args.json ? JSON.stringify(report, null, 2) : renderLaneStatus(report), exitCode: 0, stream: "stdout" };
}

export const WATCH_DEFAULT_DEADLINE_MINUTES = 29;
export const WATCH_DEFAULT_INTERVAL_SECONDS = 30;
export const WATCH_EXIT_ERROR = 1;
export const WATCH_EXIT_EXPIRED = 3;
export const WATCH_EXIT_USAGE = 64;
export const WATCH_FINGERPRINT_LENGTH = 12;
export const WATCH_STATE_KEYS = ["feature", "status", "last_agent", "next_role", "hop", "review_round"] as const;
export const WATCH_PREREVIEW_KEY = "cut_prereview";
export const WATCH_GONE_STATE = "gone";

const FINGERPRINT_RE = new RegExp(`^[0-9a-f]{${WATCH_FINGERPRINT_LENGTH}}$`);

export interface LaneWatchState {
  lane: string;
  workspacePath: string;
  readable: boolean;
  reason?: string;
  fields: [string, string][];
  blocked?: boolean;
  cutUnsent?: boolean;
  lastUpdated?: string;
}

export interface LaneWatchIo {
  out: (line: string) => void;
  err: (line: string) => void;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
}

export interface LaneWatchOptions {
  laneListProvider?: LaneListProvider;
  handoffReader?: (workspacePath: string) => HandoffState | null;
  io?: Partial<LaneWatchIo>;
}

class WatchUsageError extends Error {}

const defaultWatchIo: LaneWatchIo = {
  out: (l) => {
    process.stdout.write(`${l}\n`);
  },
  err: (l) => {
    process.stderr.write(`${l}\n`);
  },
  now: () => Date.now(),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
};

function firstLine(s: string): string {
  return s.split(/\r?\n/)[0].trim();
}

function watchValue(v: unknown): string {
  if (v === null || v === undefined) return "-";
  const s = String(v).trim();
  return s === "" ? "-" : s.replace(/\s+/g, "_");
}

export function formatWatchState(s: LaneWatchState | null): string {
  if (s === null) return WATCH_GONE_STATE;
  if (!s.readable) return `unreadable (${s.reason ?? "no reason given"})`;
  return s.fields.map(([k, v]) => `${k}=${v}`).join(" ");
}

export function watchFingerprint(stateLine: string): string {
  return createHash("sha256").update(stateLine, "utf8").digest("hex").slice(0, WATCH_FINGERPRINT_LENGTH);
}

function watchCasesBegun(prev: LaneWatchState | null, next: LaneWatchState): string[] {
  const begun: string[] = [];
  if (next.blocked && !prev?.blocked) begun.push("blocked");
  if (prev?.readable && !next.readable) begun.push("no longer readable");
  if (next.cutUnsent && !prev?.cutUnsent) begun.push("cut not in the mailbox");
  return begun;
}

function formatExpiryState(s: LaneWatchState | null, nowMs: number): string {
  const line = formatWatchState(s);
  const writtenMs = Date.parse(s?.lastUpdated ?? "");
  if (Number.isNaN(writtenMs)) return line;
  return `${line} — last state write ${Math.max(0, Math.floor((nowMs - writtenMs) / 60_000))} min ago`;
}

export function readLaneWatchState(
  key: string,
  info: LaneInfo,
  readHandoff: (workspacePath: string) => HandoffState | null,
  mailboxRoot?: string,
): LaneWatchState {
  const base = { lane: key, workspacePath: info.workspacePath };
  if (!info.readable) {
    return { ...base, readable: false, reason: firstLine(info.error ?? "handoff could not be read (no reason given)"), fields: [] };
  }
  let state: HandoffState | null;
  try {
    state = readHandoff(info.workspacePath);
  } catch (err) {
    return { ...base, readable: false, reason: `handoff unparseable: ${firstLine(errMessage(err))}`, fields: [] };
  }
  if (!state) return { ...base, readable: false, reason: "handoff not found", fields: [] };
  if (typeof state.active_feature !== "string" || state.active_feature.trim() === "") {
    return { ...base, readable: false, reason: "handoff has no active_feature (missing or unparseable frontmatter)", fields: [] };
  }
  const values: Record<(typeof WATCH_STATE_KEYS)[number], unknown> = {
    feature: state.active_feature,
    status: state.status,
    last_agent: state.last_agent,
    next_role: state.next_role,
    hop: state.hop_count,
    review_round: state.review_round,
  };
  const fields = WATCH_STATE_KEYS.map((k): [string, string] => [k, watchValue(values[k])]);
  let cutUnsent = false;
  if (mailboxRoot !== undefined) {
    const check = checkCutPrereview({
      workspacePath: info.workspacePath,
      lane: path.basename(info.workspacePath),
      activeFeature: state.active_feature,
      readable: true,
      mailboxRoot,
    });
    fields.push([WATCH_PREREVIEW_KEY, watchValue(check.state === "sent" ? check.text : check.state)]);
    const leftPmStep = state.cut_approved === true || state.last_agent !== "pm";
    cutUnsent = leftPmStep && (check.state === "missing" || check.state === "no-mailbox");
  }
  return { ...base, readable: true, fields, blocked: state.status === "Blocked", cutUnsent, lastUpdated: state.last_updated };
}

export function parseWatchBaseline(
  value: string | undefined,
  keys: readonly string[],
  opts: { unknownIsGone?: boolean } = {},
): Map<string, string> {
  const result = new Map<string, string>();
  if (value === undefined) return result;
  for (const part of value.split(",")) {
    const p = part.trim();
    if (!p) continue;
    const eq = p.lastIndexOf("=");
    if (eq <= 0) throw new WatchUsageError(`bad --baseline entry "${p}" (expected <lane>=<fingerprint>,...)`);
    const k = p.slice(0, eq).trim();
    const fp = p.slice(eq + 1).trim();
    if (!FINGERPRINT_RE.test(fp)) {
      throw new WatchUsageError(`bad --baseline fingerprint for "${k}": "${fp}" (expected ${WATCH_FINGERPRINT_LENGTH} lowercase hex characters)`);
    }
    if (!opts.unknownIsGone && !keys.includes(k)) {
      throw new WatchUsageError(`--baseline key "${k}" names no watched lane (watching: ${keys.join(", ") || "none"})`);
    }
    if (result.has(k)) throw new WatchUsageError(`--baseline key "${k}" given twice`);
    result.set(k, fp);
  }
  if (result.size === 0) throw new WatchUsageError("empty --baseline");
  return result;
}

function shellQuote(s: string): string {
  if (/^[A-Za-z0-9_/.,:=@%+-]+$/.test(s)) return s;
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

export interface WatchRearmArgs {
  lanes?: string[];
  intervalSeconds: number;
  deadlineMinutes: number;
  mailboxRoot?: string;
  repoRoot?: string;
}

export function formatWatchRearmCommand(lastRead: [string, string][], a: WatchRearmArgs): string {
  const parts = ["node", "scripts/lane-status.mjs", "--watch"];
  if (a.lanes !== undefined) parts.push("--lanes", shellQuote(a.lanes.join(",")));
  if (a.intervalSeconds !== WATCH_DEFAULT_INTERVAL_SECONDS) parts.push("--interval", String(a.intervalSeconds));
  if (a.deadlineMinutes !== WATCH_DEFAULT_DEADLINE_MINUTES) parts.push("--deadline", String(a.deadlineMinutes));
  if (a.mailboxRoot !== undefined) parts.push("--mailbox-root", shellQuote(a.mailboxRoot));
  if (a.repoRoot !== undefined) parts.push("--repo", shellQuote(a.repoRoot));
  if (lastRead.length > 0) {
    parts.push("--baseline", shellQuote(lastRead.map(([k, line]) => `${k}=${watchFingerprint(line)}`).join(",")));
  }
  return parts.join(" ");
}

type WatchTick = { ok: true; lanes: Map<string, LaneWatchState> } | { ok: false; reason: string };

function readWatchTick(
  repoRoot: string,
  provider: LaneListProvider,
  readHandoff: (workspacePath: string) => HandoffState | null,
  mailboxRoot: string | undefined,
  dupReported: Set<string>,
  err: (line: string) => void,
): WatchTick {
  let list: LaneListResult;
  try {
    list = provider(repoRoot);
  } catch (e) {
    return { ok: false, reason: `lane list provider threw: ${firstLine(errMessage(e))}` };
  }
  if (list.degraded && list.lanes.length === 0) {
    return { ok: false, reason: firstLine(list.degradedReason ?? "lane list degraded (no reason given)") };
  }
  const lanes = new Map<string, LaneWatchState>();
  for (const info of list.lanes) {
    const key = path.basename(info.workspacePath);
    const existing = lanes.get(key);
    if (existing) {
      if (!dupReported.has(key)) {
        dupReported.add(key);
        err(`lane-status: duplicate lane key "${key}": ${existing.workspacePath} and ${info.workspacePath} — watching only the first`);
      }
      continue;
    }
    lanes.set(key, readLaneWatchState(key, info, readHandoff, mailboxRoot));
  }
  return { ok: true, lanes };
}

function findNamedLane(tick: Map<string, LaneWatchState>, name: string): LaneWatchState | null {
  const n = name.toLowerCase();
  for (const [k, s] of tick) if (k.toLowerCase() === n) return { ...s, lane: name };
  return null;
}

async function watchLoop(
  args: LaneStatusArgs,
  io: LaneWatchIo,
  provider: LaneListProvider,
  readHandoff: (workspacePath: string) => HandoffState | null,
): Promise<number> {
  const repoRoot = path.resolve(args.repoRoot ?? process.cwd());
  const intervalSeconds = args.intervalSeconds ?? WATCH_DEFAULT_INTERVAL_SECONDS;
  const deadlineMinutes = args.deadlineMinutes ?? WATCH_DEFAULT_DEADLINE_MINUTES;
  const named = args.lanes;
  const mailboxRoot = args.mailboxRoot !== undefined ? path.resolve(args.mailboxRoot) : undefined;
  const dupReported = new Set<string>();

  const first = readWatchTick(repoRoot, provider, readHandoff, mailboxRoot, dupReported, io.err);
  if (!first.ok) {
    io.err(`lane-status: cannot start watch — lane list unavailable: ${first.reason}`);
    return WATCH_EXIT_ERROR;
  }

  const keys = named ? [...new Set(named)] : [...first.lanes.keys()];
  const baselines = parseWatchBaseline(args.baseline, keys, { unknownIsGone: !named });
  const goneKeys = named ? [] : [...baselines.keys()].filter((k) => !keys.includes(k));
  const last = new Map<string, LaneWatchState | null>();

  io.out(`armed: watching ${keys.length} lane(s) — interval ${intervalSeconds}s, deadline ${deadlineMinutes} min`);
  for (const key of keys) {
    const s = named ? findNamedLane(first.lanes, key) : (first.lanes.get(key) ?? null);
    last.set(key, s);
    const line = formatWatchState(s);
    const fp = baselines.get(key);
    if (fp !== undefined && fp !== watchFingerprint(line)) {
      io.out(`[${key}] changed since last watch: ${line}`);
    } else if (s === null) {
      io.out(`[${key}] gone`);
    } else {
      io.out(`[${key}] baseline: ${line}`);
    }
  }
  for (const key of goneKeys) io.out(`[${key}] gone`);

  const deadlineAt = io.now() + deadlineMinutes * 60_000;
  const intervalMs = intervalSeconds * 1000;
  for (;;) {
    await io.sleep(Math.max(0, Math.min(intervalMs, deadlineAt - io.now())));
    const nowMs = io.now();
    if (nowMs >= deadlineAt) {
      for (const [key, s] of last) io.out(`[${key}] at expiry: ${formatExpiryState(s, nowMs)}`);
      io.out("expiring — re-arm");
      io.out(
        formatWatchRearmCommand(
          [...last].filter(([, s]) => named || s !== null).map(([k, s]): [string, string] => [k, formatWatchState(s)]),
          {
            ...(named && { lanes: keys }),
            intervalSeconds,
            deadlineMinutes,
            ...(mailboxRoot !== undefined && { mailboxRoot }),
            ...(args.repoRoot !== undefined && { repoRoot }),
          },
        ),
      );
      return WATCH_EXIT_EXPIRED;
    }

    const tick = readWatchTick(repoRoot, provider, readHandoff, mailboxRoot, dupReported, io.err);
    if (!tick.ok) {
      io.err(`lane-status: lane list unavailable this tick: ${tick.reason} (keeping last states)`);
      continue;
    }
    const order = named ? keys : [...new Set([...last.keys(), ...tick.lanes.keys()])];
    for (const key of order) {
      const prev = last.get(key) ?? null;
      const next = named ? findNamedLane(tick.lanes, key) : (tick.lanes.get(key) ?? null);
      last.set(key, next);
      if (next === null) continue;
      for (const label of watchCasesBegun(prev, next)) io.out(`[${key}] ${label}: ${formatWatchState(next)}`);
    }
  }
}

export async function runLaneWatch(argv: string[], opts: LaneWatchOptions = {}): Promise<number> {
  const io: LaneWatchIo = { ...defaultWatchIo, ...opts.io };
  let args: LaneStatusArgs;
  try {
    args = parseLaneStatusArgs(argv);
  } catch (err) {
    io.err(`lane-status: ${errMessage(err)}\n${LANE_STATUS_USAGE}`);
    return WATCH_EXIT_USAGE;
  }
  if (args.mode !== "watch") {
    io.err(`lane-status: runLaneWatch requires --watch\n${LANE_STATUS_USAGE}`);
    return WATCH_EXIT_USAGE;
  }
  try {
    return await watchLoop(args, io, opts.laneListProvider ?? laneRegistryList, opts.handoffReader ?? parseHandoff);
  } catch (err) {
    if (err instanceof WatchUsageError) {
      io.err(`lane-status: ${err.message}\n${LANE_STATUS_USAGE}`);
      return WATCH_EXIT_USAGE;
    }
    io.err(`lane-status: ${errMessage(err)}`);
    return WATCH_EXIT_ERROR;
  }
}
