import * as fs from "fs";
import * as path from "path";
import { getConfigError, loadConfig } from "./config.js";

export interface StaleDispatchAdvisory {
  role: string;
  dispatched_at: string;
  elapsed_minutes: number;
  threshold_minutes: number;
  message: string;
}

export interface StaleNotifyOutcome {
  emitted: boolean;
  path?: string;
  skipped_duplicate?: boolean;
  error?: string;
}

export function notifyStaleDispatch(
  workspacePath: string,
  advisory: StaleDispatchAdvisory,
): StaleNotifyOutcome | null {
  const configError = getConfigError(workspacePath);
  if (configError) {
    return {
      emitted: false,
      error:
        `stale-notify: cannot read .current/.config.json — ` +
        `${configError} — notify emit skipped.`,
    };
  }
  const notifyRel = loadConfig(workspacePath).staleDispatchNotifyFile;
  if (!notifyRel) return null;

  const notifyPath = path.resolve(workspacePath, notifyRel);

  try {
    const prior = JSON.parse(fs.readFileSync(notifyPath, "utf-8")) as unknown;
    if (
      prior !== null &&
      typeof prior === "object" &&
      !Array.isArray(prior) &&
      (prior as Record<string, unknown>).dispatched_at === advisory.dispatched_at &&
      (prior as Record<string, unknown>).role === advisory.role
    ) {
      return { emitted: false, path: notifyPath, skipped_duplicate: true };
    }
  } catch {
  }

  try {
    fs.mkdirSync(path.dirname(notifyPath), { recursive: true });
    const payload = {
      ...advisory,
      workspace: workspacePath,
      emitted_at: new Date().toISOString(),
    };
    const tmpPath = `${notifyPath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
    fs.renameSync(tmpPath, notifyPath);
    return { emitted: true, path: notifyPath };
  } catch (err) {
    return {
      emitted: false,
      path: notifyPath,
      error:
        `stale-notify: failed to write ${notifyPath} — ` +
        `${(err as Error).message} — notify emit skipped.`,
    };
  }
}
