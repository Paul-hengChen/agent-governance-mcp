import * as fs from "fs";
import * as path from "path";
import type { DispatchMechanism } from "./handoff-types.js";
import { resolveCurrentLanePaths } from "./lane-paths.js";

export interface DispatchRecord {
  ts: string;
  feature: string | null;
  agent_id: string | null;
  dispatch_mechanism: DispatchMechanism;
  dispatch_mechanism_tier: string | null;
}

export interface DispatchRecordInput {
  feature: string | null | undefined;
  agent_id: string | null | undefined;
  dispatch_mechanism: DispatchMechanism;
  dispatch_mechanism_tier: string | null | undefined;
}

export function dispatchLogPath(workspacePath: string): string {
  return resolveCurrentLanePaths(path.resolve(workspacePath)).dispatchLogPath;
}

export function appendDispatchRecord(workspacePath: string, input: DispatchRecordInput): void {
  try {
    const logPath = dispatchLogPath(workspacePath);
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    const record: DispatchRecord = {
      ts: new Date().toISOString(),
      feature: input.feature ?? null,
      agent_id: input.agent_id ?? null,
      dispatch_mechanism: input.dispatch_mechanism,
      dispatch_mechanism_tier: input.dispatch_mechanism_tier ?? null,
    };
    fs.appendFileSync(logPath, JSON.stringify(record) + "\n", "utf-8");
  } catch {
  }
}
