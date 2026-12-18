// Per-workspace config loader. Every .current/.config.json field is optional;
// an absent file means the generic markdown-checkbox defaults. Fields without
// a comment in WorkspaceConfig: taskPattern (regex source; groups: checkmark,
// task id, description), taskPaths (candidate task files, tried in order),
// driftBaselineIds (ids excluded from vibe-coding drift) and
// tokenBudgetPerFeature (opt-in token ceiling; non-positive values = absent).
// Why: specs/e260a-tools-a-h-rationale.md, "tools/config.ts — config file".

import * as fs from "fs";
import * as path from "path";
import { CURRENT_VERSIONS, runMigrations, type MigrationResult } from "../schema/versions.js";
// Side-effect import: registers the config v0→v1 migration on module load.
import "../schema/migrations-config.js";
import { resolveCurrentLanePaths } from "./lane-paths.js";

// Threshold shape for the Constitution §3.1 Cut-Approval Auto-Tier.
// Advisory only: the server parses and exposes it, but never enforces the
// tier — the coordinator/PM reads the config and applies it (the same
// attestation trust model as cut_approved itself). (E5)
export interface CutApprovalAutoTier {
  // Cut may touch at most this many files.
  maxFiles: number;
  // Least-urgent bound on ticket priority ("P<n>"): a ticket qualifies only
  // if its priority is this or lower-urgency (numerically >=). Default "P3"
  // means P2/P1/P0 tickets never auto-approve.
  maxPriority: string;
  // Whether a cut containing a schema change may auto-approve.
  allowSchemaChange: boolean;
  // Whether a design-armed cut (design source detected) may auto-approve.
  allowDesignArmed: boolean;
  // Manifest tier (Constitution §3.1): a fan-out lane cut contained in a
  // human-approved manifest row may auto-approve. Strict === true only.
  manifest: boolean;
}

// Conservative defaults, starting small on purpose. Applied per field when
// the arming key is present but a field is omitted or invalid. The tier
// itself is opt-in: these defaults never arm it. (E5)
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
  // Workspace host declaration (d6 host-capability compose axis), e.g.
  // "claude-code". Drives prompts/skill-manifest.ts hostCapabilitiesFor():
  // absent/empty/unrecognized ⇒ the lean no-capability profile
  // ({ taskTool: false }) — host-tagged skill fragments are excluded.
  host?: string;
  // §3.1 Cut-Approval Auto-Tier arming key. PRESENCE of the key in
  // .config.json (any JSON object, even {}) arms the tier; absence =
  // disabled — every cut halts for human approval. When returned here it is
  // fully normalized: omitted/invalid fields are already filled with
  // CUT_APPROVAL_AUTO_TIER_DEFAULTS. (E5)
  cutApprovalAutoTier?: CutApprovalAutoTier;
  // Stale-dispatch notify watch-file (opt-in). Workspace-relative (or
  // absolute) path the server writes the stale_dispatch advisory payload to
  // when the tw_get_state read-time threshold check fires — an external
  // watcher turns the mtime bump into a desktop notification / webhook.
  // Absent = fully disarmed (pull-only: the advisory appears only on
  // tw_get_state). Consumed by tools/stale-notify.ts; file-mode read path only.
  staleDispatchNotifyFile?: string;
  // Declared git posture for governance runtime artifacts (.current/,
  // tasks.md, qa_reports/, review_reports/), written by `agc init
  // --artifacts=local|repo`: "local" keeps them out of git via the shared
  // info/exclude, "repo" tracks them. Absent means undeclared — deliberately
  // NOT defaulted to "local" here, because `agc check` reports an undeclared
  // workspace and a synthesized default would hide that.
  artifacts?: WorkspaceArtifactsMode;
  // Declared git posture for knowledge files (specs/, design/, research/,
  // the ticket directory, docs/backlog.md), written by `agc init
  // --knowledge=local|repo`: "local" keeps them out of git too and has
  // `agc feature start` seed each lane with a snapshot; "repo" or absent is
  // the default (tracked). bin/agc-init.mjs reads the key raw, not here.
  knowledge?: WorkspaceKnowledgeMode;
  // Directories whose node_modules `agc feature start` links to the primary
  // checkout's (E291), normalized by parseNodeModulesLinks: "." is the repo
  // root. Present (possibly []) only when the key is an array; it replaces
  // the root-only default. bin/agc-init.mjs reads the key raw, not here.
  nodeModulesLinks?: string[];
  // Repo-level lane-protocol addendum that `fanout.mjs render` points each
  // lane at next to agc's generic lane rules: a path relative to the repo
  // root. Surfaced verbatim when it is a non-empty string; render, not this
  // loader, rejects absolute / "~" / ".." values and a missing file.
  laneProtocolAddendum?: string;
  // Sister repos the integrator reads (E292 D1), filtered by
  // parseSisterRepos: present only with at least one valid entry, in list
  // order, first name wins. Read by `fanout.mjs handoff --check` to resolve a
  // manifest's `## 外部依賴` rows and by the integrator SOP.
  sisterRepos?: SisterRepo[];
  // Directory holding ticket files, relative to the workspace root. Surfaced
  // verbatim only when usable (isUsableTicketDir); resolveTicketDir applies
  // DEFAULT_TICKET_DIR otherwise.
  ticketDir?: string;
  // Lane launcher parallel limit (scripts/lane-launch.mjs). Surfaced only when
  // a positive integer; no default here — the launcher applies its own (3).
  laneLaunchLimit?: number;
  // When a fan-out wave counts as done (lane launcher). Surfaced only when
  // exactly "merged" or "pr-open"; no default here — resolveWaveDoneAt
  // applies "merged" and reports an unusable value.
  waveDoneAt?: WaveDoneAt;
  // Pull-request host (tools/pr-host.ts). Surfaced only when exactly
  // "github", "azure-devops" or "none"; no default — an absent or unusable
  // value leaves the host to the origin remote.
  prHost?: PrHostSetting;
  // Whether the integrator arms auto-merge under waveDoneAt "merged".
  // Surfaced only when a JSON boolean; no default.
  prAutoMerge?: boolean;
  // Architecture map file, relative to the repository root. Surfaced verbatim
  // only when isValidArchitectureMapPath accepts it; an unusable value is a
  // per-key rejection (resolveArchitectureMap names it), never a config error.
  architectureMap?: string;
  // Role guides (E602): role name -> path of a SKILL.md relative to the
  // workspace root. Surfaced only when the value is an object whose values
  // are all strings; anything else reads as absent. Paths are checked where
  // they are read (prompts/role-guide.ts), not here.
  roleGuides?: Record<string, string>;
}

// One sisterRepos entry. `path` is relative to the repo root; `backlog` and
// `contracts` are relative to the sister repo's root. Strings are verbatim.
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

export type PrHostSetting = "github" | "azure-devops" | "none";
const isPrHostSetting = (v: unknown): v is PrHostSetting => v === "github" || v === "azure-devops" || v === "none";

// Result of parseNodeModulesLinks for an array value: the valid entries,
// normalized and deduplicated in list order, plus every rejected raw entry.
export interface NodeModulesLinksParse {
  links: string[];
  rejected: unknown[];
}

// Same character class as bin/agc-init.mjs GITIGNORE_UNSAFE_SEGMENT_RE: each
// location becomes a `/<loc>/node_modules` exclude rule.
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

/**
 * The one validation definition for the `nodeModulesLinks` key (E291 D2).
 * Returns null when `value` is not an array (null included). Otherwise
 * every entry is either kept (one trailing "/" stripped; first occurrence
 * wins on duplicates) or listed in `rejected`, both in list order. Never throws.
 */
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

// A string holding at least one non-whitespace character; the value itself is
// kept verbatim by callers.
function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

// Absolute in POSIX, Windows (rooted or UNC) or drive form, or "~"-relative.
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

/**
 * The one validation definition for the `sisterRepos` key (E292 D1).
 * Returns the valid entries in list order (an entry whose name was already
 * kept is dropped), or null when `value` is not an array or holds no valid
 * entry. Invalid entries are dropped silently. Never throws.
 */
export function parseSisterRepos(value: unknown): SisterRepo[] | null {
  if (!Array.isArray(value)) return null;
  const repos: SisterRepo[] = [];
  for (const entry of value) {
    const repo = normalizeSisterRepo(entry);
    if (repo !== null && !repos.some((r) => r.name === repo.name)) repos.push(repo);
  }
  return repos.length > 0 ? repos : null;
}

/** Ticket-file directory used when `ticketDir` is absent or unusable. */
export const DEFAULT_TICKET_DIR = "docs/tickets";

// Usable: a relative path with a non-whitespace character that does not start
// with "~" and normalizes neither to the workspace root (".") nor to a path
// whose first segment is "..".
function isUsableTicketDir(value: unknown): value is string {
  if (!isNonEmptyString(value) || isRejectedSisterPath(value)) return false;
  const normalized = path.posix.normalize(value.replace(/\\/g, "/")).replace(/\/$/, "");
  return normalized !== "." && normalized.split("/")[0] !== "..";
}

// Valid architectureMap: a string that is not absolute (POSIX, Windows or a
// drive letter), does not start with "~", and normalizes neither to "." nor
// to a first segment "..". Same rule as isValidAddendumPath in
// tools/fanout-manifest.ts, kept here because that module imports this one.
function isValidArchitectureMapPath(value: unknown): value is string {
  if (typeof value !== "string") return false;
  if (path.isAbsolute(value) || path.win32.isAbsolute(value) || /^[A-Za-z]:/.test(value)) return false;
  if (value.startsWith("~")) return false;
  const norm = path.posix.normalize(value.replaceAll("\\", "/")).replace(/\/+$/, "") || ".";
  return norm !== "." && norm.split("/")[0] !== "..";
}

// Methodology-agnostic defaults. Common task-list filenames in workspace root
// or under .current/. No project-management-tool-specific paths.
const DEFAULT_TASK_PATHS = [
  ".current/tasks.md",
  "tasks.md",
  "TODO.md",
];

// Generic markdown-checkbox regex: group 1 checkmark (" " or "x"), group 2
// task id (the token after the checkbox), group 3 description. Matches
// `- [ ] T01 build login flow` and `- [x] PROJ-42 fix race`.
export const DEFAULT_TASK_REGEX = /^- \[([ x])\] (\S+)\s+(.+)$/;

// The cache entry records the config file's mtime (null = no file) so
// loadConfig sees on-disk changes inside the long-lived server process, and
// the load error (null = clean or absent). loadConfig is on the mandatory
// tw_get_state pre-flight path, so a broken config must not throw there: it
// degrades to defaults and the error is shown as `config_error` on every
// tw_get_state envelope via getConfigError().
interface ConfigCacheEntry {
  config: WorkspaceConfig;
  mtimeMs: number | null;
  error: string | null;
  // Present only when the file sets waveDoneAt to an unusable value.
  waveDoneAtRejected?: { value: unknown };
  // Present only when the file sets architectureMap to a refused value.
  architectureMapRejected?: { value: unknown };
}

const configCache = new Map<string, ConfigCacheEntry>();

// Shared non-fatal load core. Returns the typed config view plus the loud
// load error, serving/refreshing the mtime cache. NEVER throws on a bad
// config file — every failure becomes
// { config: {}, error: <message naming the path + problem> }. (E31)
function loadConfigEntry(workspacePath: string): ConfigCacheEntry {
  const configPath = path.join(workspacePath, ".current", ".config.json");

  // Re-stat on every call (C18): a cache hit is only served when the on-disk
  // state (existence + mtimeMs) still matches what was recorded at cache
  // time. Existence flips and mtime bumps both fall through to a re-read.
  // Non-ENOENT stat errors (permission flap on .current/) are non-fatal but
  // deliberately UNCACHED — mtime cannot witness a chmod, so re-stat every
  // call until the flap clears.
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
    // Exists but unreadable: loud, defaults in effect. UNCACHED for the same
    // chmod-invisible-to-mtime reason as the stat branch above.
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
    // Content-derived failure: cache under the corrupt file's mtime (a fix
    // necessarily bumps it, invalidating the cached error).
    const entry: ConfigCacheEntry = {
      config: {},
      mtimeMs: currentMtime,
      error: `Failed to parse ${configPath}: ${(err as Error).message} — config IGNORED, defaults in effect.`,
    };
    configCache.set(workspacePath, entry);
    return entry;
  }

  // Lazy migrate-on-read. Bumps an absent or older schema_version up to
  // CURRENT_VERSIONS.config. A FUTURE on-disk version throws inside
  // runMigrations (refuse loudly) — that refusal is caught as a loud
  // config_error instead of propagating into the pre-flight read: a shape
  // this server does not understand is still refused, but the refusal does
  // not block tw_get_state. (E31)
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
    // Best-effort heal-on-read: persist the upgraded JSON. Failures here
    // (concurrent writer, permission flap) are non-fatal; the in-memory shape
    // returned below is already at CURRENT.
    try {
      atomicWriteConfig(configPath, migration.payload);
    } catch {
      /* swallowed — caller still receives migrated shape */
    }
  }

  // Strip schema_version from the typed view so downstream callers stay on
  // the existing WorkspaceConfig shape. Only known fields are surfaced;
  // unknown keys are dropped from the typed result but preserved on disk.
  const result: WorkspaceConfig = {};
  const taskPattern = migration.payload.taskPattern;
  if (typeof taskPattern === "string") result.taskPattern = taskPattern;
  const taskPaths = migration.payload.taskPaths;
  if (Array.isArray(taskPaths)) {
    const filtered = taskPaths.filter((p): p is string => typeof p === "string");
    if (filtered.length > 0) result.taskPaths = filtered;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // taskPattern/taskPaths: absence == empty, no transform required).
  const driftBaselineIds = migration.payload.driftBaselineIds;
  if (Array.isArray(driftBaselineIds)) {
    const filtered = driftBaselineIds.filter((p): p is string => typeof p === "string");
    if (filtered.length > 0) result.driftBaselineIds = filtered;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // driftBaselineIds). Non-fatal filter: only a positive finite number is
  // surfaced; strings, negatives, zero, NaN, Infinity are treated as absent
  // (brake disabled) rather than throwing.
  const tokenBudgetPerFeature = migration.payload.tokenBudgetPerFeature;
  if (
    typeof tokenBudgetPerFeature === "number" &&
    Number.isFinite(tokenBudgetPerFeature) &&
    tokenBudgetPerFeature > 0
  ) {
    result.tokenBudgetPerFeature = tokenBudgetPerFeature;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // driftBaselineIds/tokenBudgetPerFeature). Non-fatal filter: only a
  // non-empty string is surfaced; anything else is treated as absent, which
  // downstream maps to the lean { taskTool: false } capability profile.
  const host = migration.payload.host;
  if (typeof host === "string" && host.length > 0) {
    result.host = host;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // driftBaselineIds/tokenBudgetPerFeature). Opt-in arming key for the §3.1
  // cut-approval auto-tier: the key's PRESENCE as a JSON object (even {})
  // arms the tier; absence disables it. Non-fatal per-field filter: an
  // omitted or invalid field falls back to the conservative default; a
  // non-object value is treated as absent (tier disabled), not an error.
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
      // Strict === true: anything else (absent, truthy junk) stays false —
      // schema-change / design-armed cuts never auto-approve by accident.
      allowSchemaChange: tier.allowSchemaChange === true,
      allowDesignArmed: tier.allowDesignArmed === true,
      // Anything but `true` leaves only the threshold tier armed.
      manifest: tier.manifest === true,
    };
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // host/driftBaselineIds). Non-fatal filter: only a non-empty string is
  // surfaced; anything else is treated as absent (notify channel disarmed),
  // never an error.
  const staleDispatchNotifyFile = migration.payload.staleDispatchNotifyFile;
  if (typeof staleDispatchNotifyFile === "string" && staleDispatchNotifyFile.length > 0) {
    result.staleDispatchNotifyFile = staleDispatchNotifyFile;
  }
  // Introduced by config schema v2 (stamp-only migration, nothing seeded).
  // Narrow filter: only the two exact strings pass; any other value is
  // treated as undeclared rather than an error, matching how `agc check`
  // reads the same key.
  const artifacts = migration.payload.artifacts;
  if (artifacts === "local" || artifacts === "repo") {
    result.artifacts = artifacts;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // host/nodeModulesLinks). Same narrow filter as `artifacts`: any other
  // value reads as absent (the default), never an error.
  const knowledge = migration.payload.knowledge;
  if (knowledge === "local" || knowledge === "repo") {
    result.knowledge = knowledge;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // host/driftBaselineIds). Surfaced only for an array value; invalid
  // entries are dropped here, never an error (E291).
  const nodeModulesLinks = parseNodeModulesLinks(migration.payload.nodeModulesLinks);
  if (nodeModulesLinks !== null) {
    result.nodeModulesLinks = nodeModulesLinks.links;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // staleDispatchNotifyFile). Non-fatal filter: only a non-empty string is
  // surfaced, byte-verbatim; anything else is treated as absent (render keeps
  // its single generic pointer), never an error.
  const laneProtocolAddendum = migration.payload.laneProtocolAddendum;
  if (typeof laneProtocolAddendum === "string" && laneProtocolAddendum.length > 0) {
    result.laneProtocolAddendum = laneProtocolAddendum;
  }
  // Additive-optional field (no schema_version bump — same precedent as
  // laneProtocolAddendum/nodeModulesLinks). Non-fatal filter: invalid
  // entries are dropped, never an error (E292).
  const sisterRepos = parseSisterRepos(migration.payload.sisterRepos);
  if (sisterRepos !== null) {
    result.sisterRepos = sisterRepos;
  }
  // Additive-optional field (no schema_version bump). Non-fatal filter: an
  // unusable value is treated as absent, never an error.
  const ticketDir = migration.payload.ticketDir;
  if (isUsableTicketDir(ticketDir)) {
    result.ticketDir = ticketDir;
  }
  // Additive-optional field (no schema_version bump). Non-fatal filter: only
  // a positive integer is surfaced; anything else is treated as absent (the
  // launcher's default applies), never an error.
  const laneLaunchLimit = migration.payload.laneLaunchLimit;
  if (typeof laneLaunchLimit === "number" && Number.isInteger(laneLaunchLimit) && laneLaunchLimit > 0) {
    result.laneLaunchLimit = laneLaunchLimit;
  }
  // Additive-optional field (no schema_version bump). Non-fatal filter: any
  // other value is treated as absent, never an error.
  const prHost = migration.payload.prHost;
  if (isPrHostSetting(prHost)) {
    result.prHost = prHost;
  }
  const prAutoMerge = migration.payload.prAutoMerge;
  if (typeof prAutoMerge === "boolean") {
    result.prAutoMerge = prAutoMerge;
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
  let architectureMapRejected: { value: unknown } | undefined;
  if (Object.hasOwn(payload, "architectureMap")) {
    if (isValidArchitectureMapPath(payload.architectureMap)) result.architectureMap = payload.architectureMap;
    else architectureMapRejected = { value: payload.architectureMap };
  }
  // Cache under the pre-read mtime. If the migration heal-on-read above
  // rewrote the file, the recorded mtime is already stale — the NEXT call's
  // stat will mismatch and trigger one redundant (but correct) re-read,
  // which is preferable to racing a post-write re-stat against concurrent
  // writers/deleters.
  const entry: ConfigCacheEntry = { config: result, mtimeMs: currentMtime, error: null };
  if (waveDoneAtRejected !== undefined) entry.waveDoneAtRejected = waveDoneAtRejected;
  if (architectureMapRejected !== undefined) entry.architectureMapRejected = architectureMapRejected;
  configCache.set(workspacePath, entry);
  return entry;
}

// roleGuides filter: an object of strings, else null (absent). One non-string
// value drops the whole key, so a half-valid map never serves part of itself.
function parseRoleGuides(value: unknown): Record<string, string> | null {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return null;
  const out: Record<string, string> = {};
  for (const [role, rel] of Object.entries(value as Record<string, unknown>)) {
    if (typeof rel !== "string") return null;
    out[role] = rel;
  }
  return out;
}

/**
 * Typed workspace config view. Absent file OR any unusable config file
 * (unreadable, unparseable, non-object root, future schema_version) returns
 * the empty config — defaults in effect. NEVER throws: the failure is
 * reported via getConfigError(), not a pre-flight-blocking exception. (E31)
 */
export function loadConfig(workspacePath: string): WorkspaceConfig {
  return loadConfigEntry(workspacePath).config;
}

/**
 * Loud config-load error for the workspace, or null when the config loaded
 * clean or is simply absent. Non-null means loadConfig() is currently
 * serving defaults IN PLACE OF a config file that exists but cannot be used —
 * the message names the config path and the parse/read problem. Returned as
 * `config_error` on every tw_get_state envelope so the fallback is never
 * silent. Same mtime-cached core as loadConfig — no extra I/O on the happy path.
 */
export function getConfigError(workspacePath: string): string | null {
  return loadConfigEntry(workspacePath).error;
}

function atomicWriteConfig(configPath: string, payload: Record<string, unknown>): void {
  // Re-stamp at CURRENT regardless of what the input carried, so the file
  // converges even if an upstream migration forgot to set the field.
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

/** Absolute ticket-file directory: the configured `ticketDir` or the default. */
export function resolveTicketDir(workspacePath: string): string {
  return path.join(workspacePath, loadConfig(workspacePath).ticketDir ?? DEFAULT_TICKET_DIR);
}

/**
 * Effective `waveDoneAt`: the configured value, or "merged" when the key is
 * absent or unusable. `rejected` is present (the configured value verbatim)
 * only when the key is present but unusable, so the caller can name it.
 */
export function resolveWaveDoneAt(workspacePath: string): { waveDoneAt: WaveDoneAt; rejected?: unknown } {
  const entry = loadConfigEntry(workspacePath);
  const waveDoneAt = entry.config.waveDoneAt ?? DEFAULT_WAVE_DONE_AT;
  return entry.waveDoneAtRejected === undefined ? { waveDoneAt } : { waveDoneAt, rejected: entry.waveDoneAtRejected.value };
}

/** One `## ` section of the architecture map: 1-based first and last line. */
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

/**
 * The configured architecture map: absent (no key), refused (the value
 * verbatim), missing (the path names no regular file or the read throws), or
 * ok with one entry per line starting with "## ". A section ends on the line
 * before the next one or on the file's last line (a trailing newline adds no
 * line). Plain line scan: fenced code is not tracked. The path resolves
 * against the workspace path.
 */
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

/**
 * The current lane's ledger `.current/<lane>/tasks.md` when it exists, else
 * the legacy file (findLegacyTasksFile). Side-effect-free — no write, no
 * migration, ever: guards/session.ts's markStateRead snapshots this path at
 * tw_get_state time. It is NOT the ledger reader: tools/tasks-file.ts reads
 * only the lane path; this fallback serves the freshness snapshot and
 * index-only readers (tools/drift.ts's schema-skew check). (E125a)
 */
export function findTasksFile(workspacePath: string): string | null {
  const lanePath = resolveCurrentLanePaths(workspacePath).tasksPath;
  return fs.existsSync(lanePath) ? lanePath : findLegacyTasksFile(workspacePath);
}

/**
 * The legacy task file: the first resolveTaskPaths() candidate that exists
 * AND is not nested inside a `.current/<dir>/` (a lane-local ledger never
 * counts as legacy; flat `.current/tasks.md` does). Pure, read-only. Used by
 * tools/tasks-lane-migrate.ts (the forward/reverse migration) and, via
 * findTasksFile's fallback, by index-only readers. (E125a)
 */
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

/**
 * Returns the active task-line regex. Either:
 *   - config.taskPattern (caller-supplied), or
 *   - the generic markdown-checkbox default.
 *
 * Contract for any pattern (custom or default): group 1 is the checkmark,
 * group 2 is the task ID, group 3+ are joined as the description.
 */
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
