import * as fs from "fs";
import * as path from "path";

export interface LaneFileEntry {
  readonly key: string;
  readonly filename: string;
  readonly required: boolean;
  readonly noFlatCounterpart?: true;
}

export const LANE_FILES = [
  { key: "handoff", filename: "handoff.md", required: true },
  { key: "telemetry", filename: "telemetry.jsonl", required: false },
  { key: "metrics", filename: "metrics.jsonl", required: false },
  { key: "usage", filename: "usage.jsonl", required: false },
  { key: "dispatch", filename: "dispatch.jsonl", required: false },
  { key: "pendingTickets", filename: "pending-tickets.md", required: false },
  { key: "tasks", filename: "tasks.md", required: false, noFlatCounterpart: true },
  { key: "baseSha", filename: "base-sha", required: false },
  { key: "knowledgeSeed", filename: "knowledge-seed.json", required: false, noFlatCounterpart: true },
] as const satisfies ReadonlyArray<LaneFileEntry>;

export type LaneFileKey = (typeof LANE_FILES)[number]["key"];

export interface LanePaths {
  handoffPath: string;
  telemetryPath: string;
  metricsPath: string;
  usagePath: string;
  dispatchLogPath: string;
  pendingTicketsPath: string;
  tasksPath: string;
  baseShaPath: string;
  knowledgeSeedPath: string;
}

const LANE_PATH_FIELD: Record<LaneFileKey, keyof LanePaths> = {
  handoff: "handoffPath",
  telemetry: "telemetryPath",
  metrics: "metricsPath",
  usage: "usagePath",
  dispatch: "dispatchLogPath",
  pendingTickets: "pendingTicketsPath",
  tasks: "tasksPath",
  baseSha: "baseShaPath",
  knowledgeSeed: "knowledgeSeedPath",
};

export function laneFile(key: LaneFileKey): LaneFileEntry {
  const entry = LANE_FILES.find((f) => f.key === key);
  if (!entry) throw new Error(`lane-paths: unknown lane file key "${String(key)}"`);
  return entry;
}

export const HANDOFF_LOCK_FILENAME = ".handoff.lock";

export const LEGACY_LANE = "_legacy";

export const PRIMARY_LANE = "_primary";

const TICKET_ID_RE = /^([a-z]+\d[a-z0-9]*|[a-z]+-\d+)(?:-|$)/i;

export function resolveLaneName(activeFeature: string | undefined): string {
  if (typeof activeFeature !== "string") return LEGACY_LANE;
  const m = TICKET_ID_RE.exec(activeFeature.trim());
  return m ? m[1].toLowerCase() : LEGACY_LANE;
}

const SAFE_LANE_RE = /^[A-Za-z0-9_][A-Za-z0-9_-]*$/;

export function isSafeLaneName(lane: unknown): lane is string {
  return typeof lane === "string" && SAFE_LANE_RE.test(lane);
}

function assertSafeLaneName(lane: unknown, who: string): asserts lane is string {
  if (!isSafeLaneName(lane)) {
    throw new Error(
      `${who}: invalid lane name ${JSON.stringify(lane)} — must be a single path ` +
        `segment matching ${SAFE_LANE_RE}`,
    );
  }
}

export function resolveLaneDir(workspacePath: string, lane: string): string {
  assertSafeLaneName(lane, "lane-paths");
  return path.join(workspacePath, ".current", lane);
}

export function resolveHistoryBucket(now: Date = new Date()): string {
  const y = String(now.getUTCFullYear()).padStart(4, "0");
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function resolveHistoryLaneDir(workspacePath: string, bucket: string, lane: string): string {
  if (typeof bucket !== "string" || !HISTORY_BUCKET_RE.test(bucket)) {
    throw new Error(
      `lane-paths: invalid history bucket ${JSON.stringify(bucket)} — must match ${HISTORY_BUCKET_RE}`,
    );
  }
  assertSafeLaneName(lane, "lane-paths");
  return path.join(workspacePath, ".current", "history", bucket, lane);
}

export function hasHistoryLedger(workspacePath: string, lane: string, filename: string): boolean {
  if (!isSafeLaneName(lane)) return false;
  if (typeof filename !== "string" || filename === "" || filename !== path.basename(filename)) return false;
  if (filename === "." || filename === "..") return false;
  const historyDir = path.join(workspacePath, ".current", "history");
  for (const bucket of listDirNames(historyDir)) {
    if (!HISTORY_BUCKET_RE.test(bucket)) continue;
    try {
      if (fs.statSync(path.join(historyDir, bucket, lane, filename)).isFile()) return true;
    } catch {
      continue;
    }
  }
  return false;
}

export function resolveLanePaths(workspacePath: string, lane: string): LanePaths {
  const dir = resolveLaneDir(workspacePath, lane);
  const out: Partial<LanePaths> = {};
  for (const entry of LANE_FILES) {
    out[LANE_PATH_FIELD[entry.key]] = path.join(dir, entry.filename);
  }
  return out as LanePaths;
}

export function resolveLaneLockPath(workspacePath: string, lane: string): string {
  return path.join(resolveLaneDir(workspacePath, lane), HANDOFF_LOCK_FILENAME);
}

const HEAD_REF_RE = /^ref:\s*refs\/heads\/(\S+)$/;
const GITDIR_RE = /^gitdir:\s*(.+)$/;
const FEAT_PREFIX = "feat/";

function headFilePath(workspacePath: string): string | null {
  const dotGit = path.join(workspacePath, ".git");
  const st = fs.statSync(dotGit, { throwIfNoEntry: false });
  if (!st) return null;
  if (st.isDirectory()) return path.join(dotGit, "HEAD");
  if (!st.isFile()) return null;
  const m = GITDIR_RE.exec(fs.readFileSync(dotGit, "utf-8").trim());
  if (!m) return null;
  const gitdir = m[1].trim();
  if (gitdir === "") return null;
  return path.join(path.resolve(workspacePath, gitdir), "HEAD");
}

export function resolveCurrentLane(workspacePath: string): string {
  try {
    const headPath = headFilePath(workspacePath);
    if (headPath === null) return PRIMARY_LANE;
    const ref = HEAD_REF_RE.exec(fs.readFileSync(headPath, "utf-8").trim());
    if (!ref) return PRIMARY_LANE;
    const branch = ref[1];
    if (!branch.startsWith(FEAT_PREFIX)) return PRIMARY_LANE;
    const id = TICKET_ID_RE.exec(branch.slice(FEAT_PREFIX.length));
    return id ? id[1].toLowerCase() : PRIMARY_LANE;
  } catch {
    return PRIMARY_LANE;
  }
}

export function resolveCurrentLanePaths(workspacePath: string): LanePaths {
  return resolveLanePaths(workspacePath, resolveCurrentLane(workspacePath));
}

export function resolveFlatLanePaths(workspacePath: string): LanePaths {
  const dir = path.join(workspacePath, ".current");
  const out: Partial<LanePaths> = {};
  for (const entry of LANE_FILES) {
    out[LANE_PATH_FIELD[entry.key]] = path.join(dir, entry.filename);
  }
  return out as LanePaths;
}

export function isBytePrefix(candidate: Buffer, authority: Buffer): boolean {
  return (
    authority.length >= candidate.length &&
    authority.subarray(0, candidate.length).equals(candidate)
  );
}

export const NON_LANE_DIRS: ReadonlySet<string> = new Set(["archive", "history"]);

export const HISTORY_BUCKET_RE = /^\d{4}-\d{2}$/;

export type LaneSidecarSourceKind = "live" | "history" | "flat";

export interface LaneSidecarSource {
  path: string;
  kind: LaneSidecarSourceKind;
  lane: string | null;
  bytes: Buffer;
}

export interface SkippedLaneSidecarSource {
  path: string;
  kind: "history" | "flat";
  lane: string | null;
  authorityPath: string;
}

export interface LaneSidecarSources {
  sources: LaneSidecarSource[];
  skipped: SkippedLaneSidecarSource[];
}

function listDirNames(dir: string): string[] {
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

function readFileBytes(p: string): Buffer | null {
  try {
    if (!fs.statSync(p).isFile()) return null;
    return fs.readFileSync(p);
  } catch {
    return null;
  }
}

export function enumerateLaneSidecarSources(
  workspacePath: string,
  key: LaneFileKey,
): LaneSidecarSources {
  const filename = laneFile(key).filename;
  const currentDir = path.join(workspacePath, ".current");
  const historyDir = path.join(currentDir, "history");

  const live: LaneSidecarSource[] = [];
  for (const lane of listDirNames(currentDir)) {
    if (NON_LANE_DIRS.has(lane) || !isSafeLaneName(lane)) continue;
    const p = path.join(currentDir, lane, filename);
    const bytes = readFileBytes(p);
    if (bytes !== null) live.push({ path: p, kind: "live", lane, bytes });
  }
  const liveByLane = new Map(live.map((s) => [s.lane, s]));

  const skipped: SkippedLaneSidecarSource[] = [];
  const history: LaneSidecarSource[] = [];
  for (const bucket of listDirNames(historyDir)) {
    if (!HISTORY_BUCKET_RE.test(bucket)) continue;
    for (const lane of listDirNames(path.join(historyDir, bucket))) {
      if (!isSafeLaneName(lane)) continue;
      const p = path.join(historyDir, bucket, lane, filename);
      const bytes = readFileBytes(p);
      if (bytes === null) continue;
      const liveCopy = liveByLane.get(lane);
      if (bytes.length > 0 && liveCopy && isBytePrefix(bytes, liveCopy.bytes)) {
        skipped.push({ path: p, kind: "history", lane, authorityPath: liveCopy.path });
        continue;
      }
      history.push({ path: p, kind: "history", lane, bytes });
    }
  }

  const flat: LaneSidecarSource[] = [];
  const flatPath = path.join(currentDir, filename);
  const flatBytes = readFileBytes(flatPath);
  if (flatBytes !== null) {
    const authority =
      flatBytes.length > 0
        ? [...live, ...history].find((s) => isBytePrefix(flatBytes, s.bytes))
        : undefined;
    if (authority) {
      skipped.push({ path: flatPath, kind: "flat", lane: null, authorityPath: authority.path });
    } else {
      flat.push({ path: flatPath, kind: "flat", lane: null, bytes: flatBytes });
    }
  }

  return { sources: [...flat, ...history, ...live], skipped };
}
