import * as fs from "fs";
import * as path from "path";
import { enumerateLaneSidecarSources, resolveCurrentLanePaths } from "./lane-paths.js";

export interface UsageTotals {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens: number;
  cache_creation_input_tokens: number;
}

export interface UsageRecord {
  ts: string;
  feature: string | null;
  dispatch: string | null;
  usage: UsageTotals;
}

const USAGE_KEYS: readonly (keyof UsageTotals)[] = [
  "input_tokens",
  "output_tokens",
  "cache_read_input_tokens",
  "cache_creation_input_tokens",
];

export function usagePath(workspacePath: string): string {
  return path.join(workspacePath, ".current", "usage.jsonl");
}

export function appendUsageRecord(workspacePath: string, record: UsageRecord): void {
  try {
    const target = resolveCurrentLanePaths(workspacePath).usagePath;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.appendFileSync(target, JSON.stringify(record) + "\n", "utf-8");
  } catch {
  }
}

export function sumUsageForFeature(workspacePath: string, feature: string): number {
  let total = 0;
  for (const source of enumerateLaneSidecarSources(workspacePath, "usage").sources) {
    total += sumUsageInText(source.bytes.toString("utf-8"), feature);
  }
  return total;
}

function sumUsageInText(raw: string, feature: string): number {
  let total = 0;
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (!parsed || typeof parsed !== "object") continue;
    const rec = parsed as { feature?: unknown; usage?: unknown };
    if (rec.feature !== feature) continue;
    if (!rec.usage || typeof rec.usage !== "object") continue;
    const usage = rec.usage as Record<string, unknown>;
    for (const key of USAGE_KEYS) {
      const value = usage[key];
      if (typeof value === "number" && Number.isFinite(value)) total += value;
    }
  }
  return total;
}
