import { execFileSync } from "child_process";
import * as crypto from "crypto";
import * as fs from "fs";
import * as path from "path";
import { isLockPayloadStale } from "../guards/file-lock.js";
import { CURRENT_VERSIONS, runMigrations } from "../schema/versions.js";
import { findLegacyTasksFile, resolveTaskPaths } from "./config.js";
import { PRIMARY_LANE, resolveCurrentLanePaths, resolveLaneName } from "./lane-paths.js";

const INDEX_MIN_VERSION = 2;
const SYNC_LOCK_MAX_WAIT_MS = 3_000;
const SYNC_LOCK_RETRY_MS = 50;

const TASKS_INDEX_NOTICE =
  "<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->";
function featMarker(lane: string, run: number, of: number, sections: number): string {
  return `<!-- tasks_moved: lane=${lane} run=${run} of=${of} sections=${sections} -> .current/${lane}/tasks.md (E125a) -->`;
}
function ignoredLaneAdvisory(lanePath: string, legacyPath: string): string {
  return `tasks ledger: ${lanePath} is git-ignored in this workspace — lane-local migration skipped; ${legacyPath} remains the tw_* ledger (E125a option A)`;
}

export const SECTION_HEADING_RE = /^##\s+(.+)/;
function headingLane(line: string): string | null {
  const m = SECTION_HEADING_RE.exec(line);
  return m ? resolveLaneName(m[1].trim()) : null;
}

const RECEIPT_FILENAME = "tasks-index-receipt.json";
function receiptPath(workspacePath: string): string {
  return path.join(workspacePath, ".current", RECEIPT_FILENAME);
}

const SENTINEL_LINE_RE = /^<!--\s*schema_version:\s*(\d+)\s*-->[ \t]*\r?\n/;

function currentSentinel(): string {
  return `<!-- schema_version: ${CURRENT_VERSIONS.tasks} -->\n`;
}

interface SplitFile {
  version: number;
  header: string;
  body: string;
}

function splitSentinel(raw: string): SplitFile {
  const m = SENTINEL_LINE_RE.exec(raw);
  if (!m) return { version: 0, header: "", body: raw };
  return { version: Number(m[1]), header: m[0], body: raw.slice(m[0].length) };
}

export class TasksLedgerAbsentError extends Error {
  readonly code = "TASKS_LEDGER_ABSENT";
  constructor(lane: string, lanePath: string, legacyPath: string, reason: string) {
    super(
      `TASKS_LEDGER_ABSENT: lane ${lane} has no task ledger at ${lanePath}, but ${legacyPath} shows one ` +
        `must exist (${reason}) — restore ${lanePath} (e.g. from git); ` +
        `refusing to report an empty task list`,
    );
    this.name = "TasksLedgerAbsentError";
  }
}

export class TasksMigrationBusyError extends Error {
  readonly code = "TASKS_MIGRATION_BUSY";
  constructor(lockPath: string) {
    super(
      `tasks lane migration busy: could not acquire ${lockPath} within ${SYNC_LOCK_MAX_WAIT_MS}ms ` +
        `(a concurrent first access is migrating) — retry the call`,
    );
    this.name = "TasksMigrationBusyError";
  }
}

const sleepCell = new Int32Array(new SharedArrayBuffer(4));
function sleepSync(ms: number): void {
  Atomics.wait(sleepCell, 0, 0, ms);
}

function withSyncLock<T>(lockPath: string, fn: () => T): T {
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  const start = Date.now();
  for (;;) {
    try {
      const fd = fs.openSync(lockPath, "wx");
      try {
        fs.writeSync(fd, JSON.stringify({ pid: process.pid, acquiredAt: Date.now() }));
      } finally {
        fs.closeSync(fd);
      }
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      if (lockHolderPid(lockPath) === process.pid) throw new TasksMigrationBusyError(lockPath);
      if (Date.now() - start > SYNC_LOCK_MAX_WAIT_MS) throw new TasksMigrationBusyError(lockPath);
      if (isLockPayloadStale(lockPath)) {
        try {
          fs.unlinkSync(lockPath);
          continue;
        } catch {
        }
      }
      sleepSync(SYNC_LOCK_RETRY_MS);
    }
  }
  try {
    return fn();
  } finally {
    try {
      fs.unlinkSync(lockPath);
    } catch {
    }
  }
}

function lockHolderPid(lockPath: string): number | null {
  try {
    const pid = (JSON.parse(fs.readFileSync(lockPath, "utf-8")) as { pid?: unknown }).pid;
    return typeof pid === "number" ? pid : null;
  } catch {
    return null;
  }
}

function atomicWriteRaw(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, "utf-8");
  fs.renameSync(tmp, filePath);
}

function sha256(text: string): string {
  return crypto.createHash("sha256").update(text, "utf-8").digest("hex");
}

const CLOSED_LANES_HEADING_RE = /^##\s+Closed Lanes\s*$/;
const SECTION_OR_TITLE_RE = /^#{1,2}\s/;

function isBlank(line: string): boolean {
  return line.trim() === "";
}

function splitLines(body: string): { lines: string[]; trailingNewline: boolean } {
  if (body === "") return { lines: [], trailingNewline: false };
  const trailingNewline = body.endsWith("\n");
  return { lines: (trailingNewline ? body.slice(0, -1) : body).split("\n"), trailingNewline };
}

function joinLines(lines: string[], trailingNewline: boolean): string {
  return lines.length === 0 ? "" : lines.join("\n") + (trailingNewline ? "\n" : "");
}

function joinCanonical(lines: string[]): string {
  return joinLines(lines, true);
}

function trimTrailingBlank(lines: string[]): string[] {
  let end = lines.length;
  while (end > 0 && isBlank(lines[end - 1])) end--;
  return lines.slice(0, end);
}

function peelClosedLanes(lines: string[]): { rest: string[]; closedLanes: string[] } {
  const rest: string[] = [];
  const closedLanes: string[] = [];
  for (let i = 0; i < lines.length; ) {
    if (!CLOSED_LANES_HEADING_RE.test(lines[i])) {
      rest.push(lines[i++]);
      continue;
    }
    let blankRun = 0;
    while (blankRun < rest.length && isBlank(rest[rest.length - 1 - blankRun])) blankRun++;
    closedLanes.push(...rest.splice(rest.length - blankRun, blankRun), lines[i++]);
    while (i < lines.length && !SECTION_OR_TITLE_RE.test(lines[i])) closedLanes.push(lines[i++]);
  }
  return { rest, closedLanes };
}

function normalizeIndexBody(body: string): string {
  const lines = splitLines(body).lines.filter((line) => !MARKER_LANE_RE.test(line));
  return joinCanonical(trimTrailingBlank(peelClosedLanes(lines).rest));
}

export function primaryIndexReceiptSha(body: string): string {
  return sha256(normalizeIndexBody(body));
}

interface Block {
  lines: string[];
  lane: string | null;
}

function splitBlocks(body: string): { blocks: Block[]; trailingNewline: boolean } {
  const trailingNewline = body.endsWith("\n");
  const lines = (trailingNewline ? body.slice(0, -1) : body).split("\n");
  const blocks: Block[] = [{ lines: [], lane: null }];
  for (const line of lines) {
    const lane = headingLane(line);
    if (lane !== null) {
      blocks.push({ lines: [line], lane });
    } else {
      blocks[blocks.length - 1].lines.push(line);
    }
  }
  if (blocks[0].lines.length === 0) blocks.shift();
  return { blocks, trailingNewline };
}

function migratePrimaryForward(workspacePath: string, legacyPath: string, laneTasksPath: string, body: string): void {
  const split = splitLines(body);
  const { rest, closedLanes } = peelClosedLanes(split.lines);
  const ledgerBody = closedLanes.length === 0 ? body : joinCanonical(trimTrailingBlank(rest));
  atomicWriteRaw(laneTasksPath, currentSentinel() + ledgerBody);
  atomicWriteRaw(receiptPath(workspacePath), `${JSON.stringify({ bodySha256: primaryIndexReceiptSha(body) })}\n`);
  atomicWriteRaw(legacyPath, `${currentSentinel()}${TASKS_INDEX_NOTICE}\n${body}`);
}

function migrateFeatForward(legacyPath: string, laneTasksPath: string, lane: string, legacy: SplitFile): boolean {
  const { blocks, trailingNewline } = splitBlocks(legacy.body);
  const total = blocks.filter((b, i) => b.lane === lane && (i === 0 || blocks[i - 1].lane !== lane)).length;
  if (total === 0) return false;
  const kept: string[] = [];
  const moved: string[] = [];
  let run = 0;
  for (let i = 0; i < blocks.length; ) {
    if (blocks[i].lane !== lane) {
      kept.push(...blocks[i].lines);
      i++;
      continue;
    }
    let count = 0;
    for (; i < blocks.length && blocks[i].lane === lane; i++, count++) moved.push(...blocks[i].lines);
    kept.push(featMarker(lane, ++run, total, count));
  }
  atomicWriteRaw(laneTasksPath, `${currentSentinel()}${moved.join("\n")}\n`);
  atomicWriteRaw(legacyPath, legacy.header + kept.join("\n") + (trailingNewline ? "\n" : ""));
  return true;
}

const ignoredCache = new Map<string, boolean>();

export function isLanePathIgnored(workspacePath: string, lanePath: string): boolean {
  const key = `${workspacePath}\0${lanePath}`;
  let ignored = ignoredCache.get(key);
  if (ignored === undefined) {
    try {
      execFileSync("git", ["check-ignore", "-q", "--", path.relative(workspacePath, lanePath)], {
        cwd: workspacePath,
        stdio: "ignore",
        timeout: 5_000,
      });
      ignored = true;
    } catch {
      ignored = false;
    }
    ignoredCache.set(key, ignored);
  }
  return ignored;
}

function isLinkedWorktree(workspacePath: string): boolean {
  try {
    return fs.statSync(path.join(workspacePath, ".git")).isFile();
  } catch {
    return false;
  }
}

function isGitTracked(workspacePath: string, file: string): boolean {
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", "--", path.relative(workspacePath, file)], {
      cwd: workspacePath,
      stdio: "ignore",
      timeout: 5_000,
    });
    return true;
  } catch {
    return false;
  }
}

function findUntrackedLegacyTasksFile(workspacePath: string): string | null {
  const currentDir = path.join(workspacePath, ".current");
  return (
    resolveTaskPaths(workspacePath).find((p) => {
      const rel = path.relative(currentDir, p);
      const segs = rel.split(path.sep);
      const nestedInCurrent = !path.isAbsolute(rel) && segs[0] !== ".." && segs.length > 1;
      return !nestedInCurrent && fs.existsSync(p) && !isGitTracked(workspacePath, p);
    }) ?? null
  );
}

export function resolveTasksLedgerPath(workspacePath: string, laneTasksPath: string): string {
  if (fs.existsSync(laneTasksPath) || !isLanePathIgnored(workspacePath, laneTasksPath)) return laneTasksPath;
  const lane = path.basename(path.dirname(laneTasksPath));
  const laneWorktree = lane !== PRIMARY_LANE && isLinkedWorktree(workspacePath);
  const legacyPath = laneWorktree ? findUntrackedLegacyTasksFile(workspacePath) : findLegacyTasksFile(workspacePath);
  if (legacyPath !== null) return legacyPath;
  if (laneWorktree) return laneTasksPath;
  return resolveTaskPaths(workspacePath)[0] ?? laneTasksPath;
}

export function tasksLaneAdvisory(workspacePath: string): string | null {
  const laneTasksPath = resolveCurrentLanePaths(workspacePath).tasksPath;
  const ledger = resolveTasksLedgerPath(workspacePath, laneTasksPath);
  return ledger === laneTasksPath ? null : ignoredLaneAdvisory(laneTasksPath, ledger);
}

function newerServerMessage(version: number): string {
  try {
    runMigrations("tasks", { schema_version: version, body: "" });
  } catch (err) {
    return (err as Error).message;
  }
  return `tasks on-disk version ${version}`;
}

function mustMigrate(lane: string, laneTasksPath: string, legacyPath: string, version: number, body: () => string): boolean {
  const absent = (reason: string) => new TasksLedgerAbsentError(lane, laneTasksPath, legacyPath, reason);
  if (version > CURRENT_VERSIONS.tasks) throw absent(newerServerMessage(version));
  if (lane === PRIMARY_LANE) {
    if (version >= INDEX_MIN_VERSION) throw absent(`_primary index v${version}`);
    return true;
  }
  let ownSection = false;
  for (const line of body().split("\n")) {
    const m = MARKER_LANE_RE.exec(line);
    if (m && m[1] === lane) throw absent(`tasks_moved markers for lane ${lane}`);
    if (!ownSection && headingLane(line) === lane) ownSection = true;
  }
  return ownSection && version < INDEX_MIN_VERSION;
}

function readLegacyVersion(legacyPath: string): number | null {
  let fd: number | undefined;
  try {
    fd = fs.openSync(legacyPath, "r");
    const buf = Buffer.alloc(256);
    const n = fs.readSync(fd, buf, 0, buf.length, 0);
    return splitSentinel(buf.subarray(0, n).toString("utf-8")).version;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function preScanMustMigrate(lane: string, laneTasksPath: string, legacyPath: string): boolean {
  const version = readLegacyVersion(legacyPath);
  if (version === null) return false;
  return mustMigrate(lane, laneTasksPath, legacyPath, version, () => {
    try {
      return fs.readFileSync(legacyPath, "utf-8");
    } catch {
      return "";
    }
  });
}

export function ensureTasksMigratedLocked(workspacePath: string, laneTasksPath: string): boolean {
  const lane = path.basename(path.dirname(laneTasksPath));
  if (fs.existsSync(laneTasksPath)) return false;
  const legacyPath = findLegacyTasksFile(workspacePath);
  if (legacyPath === null || isLanePathIgnored(workspacePath, laneTasksPath)) return false;
  if (!preScanMustMigrate(lane, laneTasksPath, legacyPath)) return false;
  return withSyncLock(`${legacyPath}.lock`, () => {
    if (fs.existsSync(laneTasksPath) || !fs.existsSync(legacyPath)) return false;
    const legacy = splitSentinel(fs.readFileSync(legacyPath, "utf-8"));
    if (!mustMigrate(lane, laneTasksPath, legacyPath, legacy.version, () => legacy.body)) return false;
    if (lane !== PRIMARY_LANE) return migrateFeatForward(legacyPath, laneTasksPath, lane, legacy);
    migratePrimaryForward(workspacePath, legacyPath, laneTasksPath, legacy.body);
    return true;
  });
}

export function ensureTasksMigrated(workspacePath: string): boolean {
  const laneTasksPath = resolveCurrentLanePaths(workspacePath).tasksPath;
  if (fs.existsSync(laneTasksPath)) return false;
  const legacyPath = findLegacyTasksFile(workspacePath);
  if (legacyPath === null || isLanePathIgnored(workspacePath, laneTasksPath)) return false;
  const lane = path.basename(path.dirname(laneTasksPath));
  if (!preScanMustMigrate(lane, laneTasksPath, legacyPath)) return false;
  return withSyncLock(`${laneTasksPath}.lock`, () => ensureTasksMigratedLocked(workspacePath, laneTasksPath));
}

const MARKER_LANE_RE = /^<!-- tasks_moved: lane=([A-Za-z0-9_-]+) /;
