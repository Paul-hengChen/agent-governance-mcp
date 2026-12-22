import * as fs from "fs";
import * as path from "path";
import { findTasksFile } from "../tools/config.js";
import { resolveCurrentLanePaths } from "../tools/lane-paths.js";

type FileKind = "handoff" | "tasks";

interface SessionSnapshot {
  hasReadState: boolean;
  lastReadAt: string;
  handoffMtimeMs: number | null;
  tasksPath: string | null;
  tasksMtimeMs: number | null;
  extra: Map<string, string | null>;
}

const activeSessions = new Map<string, SessionSnapshot>();

function statMtime(p: string): number | null {
  try {
    return fs.statSync(p).mtimeMs;
  } catch {
    return null;
  }
}

export function markStateRead(workspacePath: string): void {
  const workspaceExists = (() => {
    try {
      return fs.statSync(workspacePath).isDirectory();
    } catch {
      return false;
    }
  })();
  const handoffPath = workspaceExists
    ? resolveCurrentLanePaths(path.resolve(workspacePath)).handoffPath
    : null;
  const tasksPath = workspaceExists ? findTasksFile(workspacePath) : null;
  const prev = activeSessions.get(workspacePath);
  activeSessions.set(workspacePath, {
    hasReadState: true,
    lastReadAt: new Date().toISOString(),
    handoffMtimeMs: handoffPath ? statMtime(handoffPath) : null,
    tasksPath,
    tasksMtimeMs: tasksPath ? statMtime(tasksPath) : null,
    extra: prev?.extra ?? new Map(),
  });
}

export function snapshotExtra(
  workspacePath: string,
  key: string,
  value: string | null
): void {
  const session = activeSessions.get(workspacePath);
  if (!session) return;
  session.extra.set(key, value);
}

export function verifyExtra(
  workspacePath: string,
  key: string,
  currentValue: string | null
): void {
  const session = activeSessions.get(workspacePath);
  if (!session) return;
  if (!session.extra.has(key)) return;
  const snapshot = session.extra.get(key) ?? null;
  if (snapshot !== currentValue) {
    throw new Error(
      `⛔ STATE DRIFT: ${key} changed since you called tw_get_state ` +
        `(snapshot=${snapshot}, current=${currentValue}). Call tw_get_state again, then retry.`
    );
  }
}

export function hasReadState(workspacePath: string): boolean {
  return activeSessions.get(workspacePath)?.hasReadState ?? false;
}

export function enforcePreFlight(workspacePath: string, toolName: string): void {
  if (!hasReadState(workspacePath)) {
    throw new Error(
      `⛔ BLOCKED: You must call tw_get_state("${workspacePath}") before calling ${toolName}. ` +
        `This ensures you are working with current project state, not guessing.`
    );
  }
}

export function verifyFreshness(
  workspacePath: string,
  filePath: string,
  kind: FileKind
): void {
  const session = activeSessions.get(workspacePath);
  if (!session) return;
  const currentMtime = statMtime(filePath);
  const snapshotMtime =
    kind === "handoff" ? session.handoffMtimeMs : session.tasksMtimeMs;
  if (currentMtime !== snapshotMtime) {
    throw new Error(
      `⛔ STATE DRIFT: ${kind} file (${filePath}) was modified since you called ` +
        `tw_get_state (snapshot mtime=${snapshotMtime}, current mtime=${currentMtime}). ` +
        `Call tw_get_state again to refresh, then retry.`
    );
  }
}

export function refreshSnapshotFor(
  workspacePath: string,
  filePath: string,
  kind: FileKind
): void {
  const session = activeSessions.get(workspacePath);
  if (!session) return;
  const mtime = statMtime(filePath);
  if (kind === "handoff") {
    session.handoffMtimeMs = mtime;
  } else {
    session.tasksMtimeMs = mtime;
    session.tasksPath = filePath;
  }
  session.lastReadAt = new Date().toISOString();
}

export function resetSession(workspacePath: string): void {
  activeSessions.delete(workspacePath);
}

export function cleanupStaleSessions(maxAgeMs: number): void {
  const now = Date.now();
  for (const [key, session] of activeSessions.entries()) {
    if (now - new Date(session.lastReadAt).getTime() > maxAgeMs) {
      activeSessions.delete(key);
    }
  }
}
