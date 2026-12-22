import * as fs from "fs";
import * as path from "path";
import { gate, type GateErrorCode } from "../gates/registry.js";
import { resolveCurrentLanePaths } from "./lane-paths.js";

export interface TelemetryEvent {
  ts: string;
  gate: string;
  error_code: string;
  agent_id: string | null;
  feature: string | null;
}

function telemetryPath(workspacePath: string): string {
  return resolveCurrentLanePaths(workspacePath).telemetryPath;
}

const GATE_TEXT_RE = /^⛔\s+([A-Z_]+)/;
export function extractGateCodeFromText(text: string): string | null {
  const m = GATE_TEXT_RE.exec(text.trim());
  return m ? m[1] : null;
}

export function emitGateTelemetry(
  workspacePath: string,
  errorCode: string,
  agentId: string | null | undefined,
  feature: string | null | undefined,
): void {
  try {
    const file = telemetryPath(workspacePath);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    let producer = "unknown";
    try {
      producer = gate(errorCode as GateErrorCode).producer;
    } catch {
    }
    const event: TelemetryEvent = {
      ts: new Date().toISOString(),
      gate: producer,
      error_code: errorCode,
      agent_id: agentId ?? null,
      feature: feature ?? null,
    };
    fs.appendFileSync(file, JSON.stringify(event) + "\n", "utf-8");
  } catch {
  }
}
