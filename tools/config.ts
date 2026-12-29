import * as fs from "fs";
import * as path from "path";
import { CURRENT_VERSIONS, runMigrations, type MigrationResult } from "../schema/versions.js";
import "../schema/migrations-config.js";
import { resolveCurrentLanePaths } from "./lane-paths.js";

export interface CutApprovalAutoTier {
  maxFiles: number;
  maxPriority: string;
  allowSchemaChange: boolean;
  allowDesignArmed: boolean;
  manifest: boolean;
}

export const CUT_APPROVAL_AUTO_TIER_DEFAULTS: Readonly<CutApprovalAutoTier> = {
  maxFiles: 2,
  maxPriority: "P3",
  allowSchemaChange: false,
  allowDesignArmed: false,
  manifest: false,
};

export interface WorkspaceConfig {
  taskPattern?: string;
  taskPaths?: string[];
  driftBaselineIds?: string[];
  tokenBudgetPerFeature?: number;
  host?: string;
  cutApprovalAutoTier?: CutApprovalAutoTier;
  staleDispatchNotifyFile?: string;
  artifacts?: WorkspaceArtifactsMode;
  knowledge?: WorkspaceKnowledgeMode;
  nodeModulesLinks?: string[];
  laneProtocolAddendum?: string;
  sisterRepos?: SisterRepo[];
  ticketDir?: string;
  laneLaunchLimit?: number;
  unattendedAfterMinutes?: number;
  waveDoneAt?: WaveDoneAt;
  launchOptions?: WindowLaunchOptions;
  prHost?: PrHostSetting;
  prAutoMerge?: boolean;
  conductorEvents?: boolean;
  conductorAnswers?: boolean;
  architectureMap?: string;
  roleGuides?: Record<string, string>;
}

export interface SisterRepo {
  name: string;
  path: string;
  owns: string;
  backlog?: string;
  contracts?: string[];
}

export type WorkspaceArtifactsMode = "local" | "repo";

export type WorkspaceKnowledgeMode = "local" | "repo";

export type WaveDoneAt = "merged" | "pr-open";
export const DEFAULT_WAVE_DONE_AT: WaveDoneAt = "merged";
const isWaveDoneAt = (v: unknown): v is WaveDoneAt => v === "merged" || v === "pr-open";

const LAUNCH_WINDOW_KINDS = ["lane", "integrator", "conductor"] as const;
const LAUNCH_WINDOW_FIELDS = ["model", "effort"] as const;
const LAUNCH_SETTINGS_KEYS = ["disableClaudeAiConnectors", "enableArtifact", "autoMemoryEnabled", "disableBundledSkills"] as const;
const NAMEABLE_SETTINGS_KEY = /^[A-Za-z0-9_-]{1,64}$/;
export type LaunchWindowKind = (typeof LAUNCH_WINDOW_KINDS)[number];
export type LaunchSettingsKey = (typeof LAUNCH_SETTINGS_KEYS)[number];
export type LaunchSettings = Partial<Record<LaunchSettingsKey, boolean>>;
const isLaunchSettingsKey = (key: string): key is LaunchSettingsKey => (LAUNCH_SETTINGS_KEYS as readonly string[]).includes(key);
export interface LaunchWindowOptions { model?: string; effort?: string; settings?: LaunchSettings }
export type WindowLaunchOptions = Partial<Record<LaunchWindowKind, LaunchWindowOptions>>;

export type PrHostSetting = "github" | "azure-devops" | "none";
const isPrHostSetting = (v: unknown): v is PrHostSetting => v === "github" || v === "azure-devops" || v === "none";

export interface NodeModulesLinksParse {
  links: string[];
  rejected: unknown[];
}

const NODE_MODULES_LINK_UNSAFE_RE = /[*?[\]\\\x00-\x1f\x7f]/;

function normalizeNodeModulesLink(entry: unknown): string | null {
  if (typeof entry !== "string" || entry.length === 0) return null;
  if (entry.startsWith("/") || /^[A-Za-z]:/.test(entry)) return null;
  const loc = entry.endsWith("/") ? entry.slice(0, -1) : entry;
  if (loc === ".") return loc;
  const ok = loc.split("/").every(
    (seg) => seg.length > 0 && seg !== "." && seg !== ".." && !NODE_MODULES_LINK_UNSAFE_RE.test(seg)
  );
  return ok ? loc : null;
}

export function parseNodeModulesLinks(value: unknown): NodeModulesLinksParse | null {
  if (!Array.isArray(value)) return null;
  const links: string[] = [];
  const rejected: unknown[] = [];
  for (const entry of value) {
    const loc = normalizeNodeModulesLink(entry);
    if (loc === null) rejected.push(entry);
    else if (!links.includes(loc)) links.push(loc);
  }
  return { links, rejected };
}

const SISTER_REPO_NAME_RE = /^[A-Za-z0-9_.-]+$/;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isRejectedSisterPath(p: string): boolean {
  return (
    path.posix.isAbsolute(p) ||
    path.win32.isAbsolute(p) ||
    /^[A-Za-z]:/.test(p) ||
    p.startsWith("~")
  );
}

function normalizeSisterRepo(entry: unknown): SisterRepo | null {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
  const { name, path: repoPath, owns, backlog, contracts } = entry as Record<string, unknown>;
  if (typeof name !== "string" || !SISTER_REPO_NAME_RE.test(name) || name === "." || name === "..") {
    return null;
  }
  if (!isNonEmptyString(repoPath) || isRejectedSisterPath(repoPath)) return null;
  if (!isNonEmptyString(owns)) return null;
  const repo: SisterRepo = { name, path: repoPath, owns };
  if (isNonEmptyString(backlog)) repo.backlog = backlog;
  if (Array.isArray(contracts)) {
    const kept = contracts.filter(isNonEmptyString);
    if (kept.length > 0) repo.contracts = kept;
  }
  return repo;
}

export function parseSisterRepos(value: unknown): SisterRepo[] | null {
  if (!Array.isArray(value)) return null;
  const repos: SisterRepo[] = [];
  for (const entry of value) {
    const repo = normalizeSisterRepo(entry);
    if (repo !== null && !repos.some((r) => r.name === repo.name)) repos.push(repo);
  }
  return repos.length > 0 ? repos : null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function parseLaunchOptions(value: unknown): { options?: WindowLaunchOptions; unusable: string[] } {
  if (!isPlainObject(value)) return { unusable: ["launchOptions"] };
  const options: WindowLaunchOptions = {};
  const unusable: string[] = [];
  for (const kind of LAUNCH_WINDOW_KINDS) {
    if (!Object.hasOwn(value, kind)) continue;
    const fields = value[kind];
    if (!isPlainObject(fields)) {
      unusable.push(`launchOptions.${kind}`);
      continue;
    }
    const usable: LaunchWindowOptions = {};
    for (const field of LAUNCH_WINDOW_FIELDS) {
      if (!Object.hasOwn(fields, field)) continue;
      const setting = fields[field];
      if (isNonEmptyString(setting)) usable[field] = setting;
      else unusable.push(`launchOptions.${kind}.${field}`);
    }
    if (Object.hasOwn(fields, "settings")) {
      const settings = fields.settings;
      if (!isPlainObject(settings)) unusable.push(`launchOptions.${kind}.settings`);
      else {
        const kept: LaunchSettings = {};
        const leftOut = new Set<string>();
        for (const [key, setting] of Object.entries(settings)) {
          if (isLaunchSettingsKey(key) && typeof setting === "boolean") kept[key] = setting;
          else leftOut.add(NAMEABLE_SETTINGS_KEY.test(key) ? `launchOptions.${kind}.settings.${key}` : `a key of launchOptions.${kind}.settings`);
        }
        unusable.push(...leftOut);
        usable.settings = kept;
      }
    }
    options[kind] = usable;
  }
  return { options, unusable };
}

export const DEFAULT_TICKET_DIR = "docs/tickets";

function isUsableTicketDir(value: unknown): value is string {
  if (!isNonEmptyString(value) || isRejectedSisterPath(value)) return false;
  const normalized = path.posix.normalize(value.replace(/\\/g, "/")).replace(/\/$/, "");
  return normalized !== "." && normalized.split("/")[0] !== "..";
}

function isValidArchitectureMapPath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (path.isAbsolute(value) || path.win32.isAbsolute(value) || /^[A-Za-z]:/.test(value)) return false;
  if (value.startsWith("~")) return false;
  const norm = path.posix.normalize(value.replaceAll("\\", "/")).replace(/\/+$/, "") || ".";
  return norm !== "." && norm.split("/")[0] !== "..";
}

const DEFAULT_TASK_PATHS = [
  ".current/tasks.md",
  "tasks.md",
  "TODO.md",
];

export const DEFAULT_TASK_REGEX = /^- \[([ x])\] (\S+)\s+(.+)$/;

interface ConfigCacheEntry {
  config: WorkspaceConfig;
  mtimeMs: number | null;
  error: string | null;
  waveDoneAtRejected?: { value: unknown };
  launchOptionsUnusable?: string[];
  architectureMapRejected?: { value: unknown };
}

const configCache = new Map<string, ConfigCacheEntry>();

function loadConfigEntry(workspacePath: string): ConfigCacheEntry {
  const configPath = path.join(workspacePath, ".current", ".config.json");

  let currentMtime: number | null;
  try {
    currentMtime = fs.statSync(configPath).mtimeMs;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
      return {
        config: {},
        mtimeMs: null,
        error: `Failed to stat ${configPath}: ${(err as Error).message} — config IGNORED, defaults in effect.`,
      };
    }
    currentMtime = null;
  }
  const cached = configCache.get(workspacePath);
  if (cached !== undefined && cached.mtimeMs === currentMtime) {
    return cached;
  }

  if (currentMtime === null) {
    const entry: ConfigCacheEntry = { config: {}, mtimeMs: null, error: null };
    configCache.set(workspacePath, entry);
    return entry;
  }
  let raw: string;
  try {
    raw = fs.readFileSync(configPath, "utf-8");
  } catch (err) {
    return {
      config: {},
      mtimeMs: null,
      error: `Failed to read ${configPath}: ${(err as Error).message} — config IGNORED, defaults in effect.`,
    };
  }
  let parsed: Record<string, unknown>;
  try {
    const decoded = JSON.parse(raw);
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
      throw new Error("config must be a JSON object");
    }
    parsed = decoded as Record<string, unknown>;
  } catch (err) {
    const entry: ConfigCacheEntry = {
      config: {},
      mtimeMs: currentMtime,
      error: `Failed to parse ${configPath}: ${(err as Error).message} — config IGNORED, defaults in effect.`,
    };
    configCache.set(workspacePath, entry);
    return entry;
  }

  let migration: MigrationResult<Record<string, unknown>>;
  try {
    migration = runMigrations<Record<string, unknown>>("config", parsed);
  } catch (err) {
    const entry: ConfigCacheEntry = {
      config: {},
      mtimeMs: currentMtime,
      error: `Failed to load ${configPath}: ${(err as Error).message} — config IGNORED, defaults in effect.`,
    };
    configCache.set(workspacePath, entry);
    return entry;
  }
  if (migration.applied.length > 0) {
    try {
      atomicWriteConfig(configPath, migration.payload);
    } catch {
    }
  }

  const result: WorkspaceConfig = {};
  const taskPattern = migration.payload.taskPattern;
  if (typeof taskPattern === "string") result.taskPattern = taskPattern;
  const taskPaths = migration.payload.taskPaths;
  if (Array.isArray(taskPaths)) {
    const filtered = taskPaths.filter((p): p is string => typeof p === "string");
    if (filtered.length > 0) result.taskPaths = filtered;
  }
  const driftBaselineIds = migration.payload.driftBaselineIds;
  if (Array.isArray(driftBaselineIds)) {
    const filtered = driftBaselineIds.filter((p): p is string => typeof p === "string");
    if (filtered.length > 0) result.driftBaselineIds = filtered;
  }
  const tokenBudgetPerFeature = migration.payload.tokenBudgetPerFeature;
  if (
    typeof tokenBudgetPerFeature === "number" &&
    Number.isFinite(tokenBudgetPerFeature) &&
    tokenBudgetPerFeature > 0
  ) {
    result.tokenBudgetPerFeature = tokenBudgetPerFeature;
  }
  const host = migration.payload.host;
  if (typeof host === "string" && host.length > 0) {
    result.host = host;
  }
  const autoTier = migration.payload.cutApprovalAutoTier;
  if (autoTier && typeof autoTier === "object" && !Array.isArray(autoTier)) {
    const tier = autoTier as Record<string, unknown>;
    result.cutApprovalAutoTier = {
      maxFiles:
        typeof tier.maxFiles === "number" &&
        Number.isFinite(tier.maxFiles) &&
        tier.maxFiles > 0
          ? Math.floor(tier.maxFiles)
          : CUT_APPROVAL_AUTO_TIER_DEFAULTS.maxFiles,
      maxPriority:
        typeof tier.maxPriority === "string" && /^P\d+$/.test(tier.maxPriority)
          ? tier.maxPriority
          : CUT_APPROVAL_AUTO_TIER_DEFAULTS.maxPriority,
      allowSchemaChange: tier.allowSchemaChange === true,
      allowDesignArmed: tier.allowDesignArmed === true,
      manifest: tier.manifest === true,
    };
  }
  const staleDispatchNotifyFile = migration.payload.staleDispatchNotifyFile;
  if (typeof staleDispatchNotifyFile === "string" && staleDispatchNotifyFile.length > 0) {
    result.staleDispatchNotifyFile = staleDispatchNotifyFile;
  }
  const artifacts = migration.payload.artifacts;
  if (artifacts === "local" || artifacts === "repo") {
    result.artifacts = artifacts;
  }
  const knowledge = migration.payload.knowledge;
  if (knowledge === "local" || knowledge === "repo") {
    result.knowledge = knowledge;
  }
  const nodeModulesLinks = parseNodeModulesLinks(migration.payload.nodeModulesLinks);
  if (nodeModulesLinks !== null) {
    result.nodeModulesLinks = nodeModulesLinks.links;
  }
  const laneProtocolAddendum = migration.payload.laneProtocolAddendum;
  if (typeof laneProtocolAddendum === "string" && laneProtocolAddendum.length > 0) {
    result.laneProtocolAddendum = laneProtocolAddendum;
  }
  const sisterRepos = parseSisterRepos(migration.payload.sisterRepos);
  if (sisterRepos !== null) {
    result.sisterRepos = sisterRepos;
  }
  const ticketDir = migration.payload.ticketDir;
  if (isUsableTicketDir(ticketDir)) {
    result.ticketDir = ticketDir;
  }
  const laneLaunchLimit = migration.payload.laneLaunchLimit;
  if (typeof laneLaunchLimit === "number" && Number.isInteger(laneLaunchLimit) && laneLaunchLimit > 0) {
    result.laneLaunchLimit = laneLaunchLimit;
  }
  const unattendedAfterMinutes = migration.payload.unattendedAfterMinutes;
  if (typeof unattendedAfterMinutes === "number" && Number.isInteger(unattendedAfterMinutes) && unattendedAfterMinutes > 0) {
    result.unattendedAfterMinutes = unattendedAfterMinutes;
  }
  const prHost = migration.payload.prHost;
  if (isPrHostSetting(prHost)) {
    result.prHost = prHost;
  }
  const prAutoMerge = migration.payload.prAutoMerge;
  if (typeof prAutoMerge === "boolean") {
    result.prAutoMerge = prAutoMerge;
  }
  const conductorEvents = migration.payload.conductorEvents;
  if (typeof conductorEvents === "boolean") {
    result.conductorEvents = conductorEvents;
  }
  const conductorAnswers = migration.payload.conductorAnswers;
  if (typeof conductorAnswers === "boolean") {
    result.conductorAnswers = conductorAnswers;
  }
  const roleGuides = parseRoleGuides(migration.payload.roleGuides);
  if (roleGuides !== null) {
    result.roleGuides = roleGuides;
  }
  const payload = migration.payload;
  let waveDoneAtRejected: { value: unknown } | undefined;
  if (Object.hasOwn(payload, "waveDoneAt")) {
    if (isWaveDoneAt(payload.waveDoneAt)) result.waveDoneAt = payload.waveDoneAt;
    else waveDoneAtRejected = { value: payload.waveDoneAt };
  }
  let launchOptionsUnusable: string[] | undefined;
  if (Object.hasOwn(payload, "launchOptions")) {
    const { options, unusable } = parseLaunchOptions(payload.launchOptions);
    if (options !== undefined) result.launchOptions = options;
    launchOptionsUnusable = unusable;
  }
  let architectureMapRejected: { value: unknown } | undefined;
  if (Object.hasOwn(payload, "architectureMap")) {
    if (isValidArchitectureMapPath(payload.architectureMap)) result.architectureMap = payload.architectureMap;
    else architectureMapRejected = { value: payload.architectureMap };
  }
  const entry: ConfigCacheEntry = { config: result, mtimeMs: currentMtime, error: null };
  if (waveDoneAtRejected !== undefined) entry.waveDoneAtRejected = waveDoneAtRejected;
  if (launchOptionsUnusable !== undefined) entry.launchOptionsUnusable = launchOptionsUnusable;
  if (architectureMapRejected !== undefined) entry.architectureMapRejected = architectureMapRejected;
  configCache.set(workspacePath, entry);
  return entry;
}

function parseRoleGuides(value: unknown): Record<string, string> | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const out: Record<string, string> = {};
  for (const [role, rel] of Object.entries(value as Record<string, unknown>)) {
    if (typeof rel !== "string") return null;
    out[role] = rel;
  }
  return out;
}

export function loadConfig(workspacePath: string): WorkspaceConfig {
  return loadConfigEntry(workspacePath).config;
}

export function getConfigError(workspacePath: string): string | null {
  return loadConfigEntry(workspacePath).error;
}

function atomicWriteConfig(configPath: string, payload: Record<string, unknown>): void {
  const stamped = { ...payload, schema_version: CURRENT_VERSIONS.config };
  const tmpPath = `${configPath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpPath, `${JSON.stringify(stamped, null, 2)}\n`, "utf-8");
  fs.renameSync(tmpPath, configPath);
}

export function resolveTaskPaths(workspacePath: string): string[] {
  const config = loadConfig(workspacePath);
  const rels = config.taskPaths?.length ? config.taskPaths : DEFAULT_TASK_PATHS;
  return rels.map((p) => path.join(workspacePath, p));
}

export function resolveTicketDir(workspacePath: string): string {
  return path.join(workspacePath, loadConfig(workspacePath).ticketDir ?? DEFAULT_TICKET_DIR);
}

export function resolveWaveDoneAt(workspacePath: string): { waveDoneAt: WaveDoneAt; rejected?: unknown } {
  const entry = loadConfigEntry(workspacePath);
  const waveDoneAt = entry.config.waveDoneAt ?? DEFAULT_WAVE_DONE_AT;
  return entry.waveDoneAtRejected === undefined ? { waveDoneAt } : { waveDoneAt, rejected: entry.waveDoneAtRejected.value };
}

export function resolveLaunchOptions(workspacePath: string): { launchOptions: WindowLaunchOptions; unusable: string[] } {
  const entry = loadConfigEntry(workspacePath);
  return { launchOptions: entry.config.launchOptions ?? {}, unusable: entry.launchOptionsUnusable ?? [] };
}

export interface ArchitectureMapSection {
  start: number;
  end: number;
  heading: string;
}

export type ArchitectureMapResolution =
  | { kind: "absent" }
  | { kind: "refused"; value: unknown }
  | { kind: "missing"; path: string }
  | { kind: "ok"; path: string; sections: ArchitectureMapSection[] };

export function resolveArchitectureMap(workspacePath: string): ArchitectureMapResolution {
  const entry = loadConfigEntry(workspacePath);
  if (entry.architectureMapRejected !== undefined) {
    return { kind: "refused", value: entry.architectureMapRejected.value };
  }
  const rel = entry.config.architectureMap;
  if (rel === undefined) return { kind: "absent" };
  let text: string;
  try {
    const abs = path.resolve(workspacePath, rel);
    if (!fs.statSync(abs).isFile()) return { kind: "missing", path: rel };
    text = fs.readFileSync(abs, "utf-8");
  } catch {
    return { kind: "missing", path: rel };
  }
  const lines = text.split("\n");
  if (text.endsWith("\n")) lines.pop();
  const sections: ArchitectureMapSection[] = [];
  lines.forEach((raw, i) => {
    const line = raw.endsWith("\r") ? raw.slice(0, -1) : raw;
    if (!line.startsWith("## ")) return;
    const prev = sections[sections.length - 1];
    if (prev !== undefined) prev.end = i;
    sections.push({ start: i + 1, end: lines.length, heading: line.slice(3) });
  });
  return { kind: "ok", path: rel, sections };
}

export function findTasksFile(workspacePath: string): string | null {
  const lanePath = resolveCurrentLanePaths(workspacePath).tasksPath;
  return fs.existsSync(lanePath) ? lanePath : findLegacyTasksFile(workspacePath);
}

export function findLegacyTasksFile(workspacePath: string): string | null {
  const currentDir = path.join(workspacePath, ".current");
  return (
    resolveTaskPaths(workspacePath).find((p) => {
      const rel = path.relative(currentDir, p);
      const segs = rel.split(path.sep);
      const nestedInCurrent = !path.isAbsolute(rel) && segs[0] !== ".." && segs.length > 1;
      return !nestedInCurrent && fs.existsSync(p);
    }) ?? null
  );
}

export function resolveTaskRegex(workspacePath: string): RegExp {
  const config = loadConfig(workspacePath);
  if (config.taskPattern) {
    try {
      return new RegExp(config.taskPattern);
    } catch (err) {
      throw new Error(
        `Invalid taskPattern in .current/.config.json: ${(err as Error).message}`
      );
    }
  }
  return DEFAULT_TASK_REGEX;
}
