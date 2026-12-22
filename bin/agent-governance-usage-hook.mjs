#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const SERVER_ROOT =
  process.env.AGC_SERVER_ROOT ||
  process.env.TEAMWORK_SERVER_ROOT ||
  process.env.SDD_SERVER_ROOT ||
  path.resolve(__dirname, "..");

const USAGE_KEYS = [
  "input_tokens",
  "output_tokens",
  "cache_read_input_tokens",
  "cache_creation_input_tokens",
];

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf-8");
    process.stdin.on("data", (chunk) => (data += chunk));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", () => resolve(""));
  });
}

function normalizeUsage(raw) {
  const usage = {};
  for (const key of USAGE_KEYS) {
    const value = raw && typeof raw === "object" ? raw[key] : undefined;
    usage[key] = typeof value === "number" && Number.isFinite(value) ? value : 0;
  }
  return USAGE_KEYS.some((key) => usage[key] > 0) ? usage : null;
}

function extractUsage(transcriptPath) {
  if (typeof transcriptPath !== "string" || !transcriptPath) return null;
  let text;
  try {
    text = fs.readFileSync(transcriptPath, "utf-8");
  } catch {
    return null;
  }
  const totals = {};
  for (const key of USAGE_KEYS) totals[key] = 0;
  const seen = new Set();
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let entry;
    try {
      entry = JSON.parse(trimmed);
    } catch {
      continue;
    }
    const message = entry && typeof entry === "object" ? entry.message : undefined;
    if (!message || typeof message !== "object") continue;
    const usage = message.usage;
    if (!usage || typeof usage !== "object") continue;
    if (typeof message.id === "string" && message.id) {
      if (seen.has(message.id)) continue;
      seen.add(message.id);
    }
    for (const key of USAGE_KEYS) {
      const value = usage[key];
      if (typeof value === "number" && Number.isFinite(value)) totals[key] += value;
    }
  }
  return normalizeUsage(totals);
}

function readActiveFeature(handoffPath) {
  try {
    const raw = fs.readFileSync(handoffPath, "utf-8");
    const m = raw.match(/^active_feature:\s*"?([^"\r\n]*?)"?\s*$/m);
    return m && m[1] ? m[1] : null;
  } catch {
    return null;
  }
}

async function main() {
  const raw = await readStdin();
  if (!raw) return;
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }
  if (!payload || typeof payload !== "object") return;
  if (payload.hook_event_name !== "SubagentStop") return;

  const workspace =
    (typeof payload.cwd === "string" && payload.cwd) ||
    process.env.CLAUDE_PROJECT_DIR ||
    process.cwd();
  const currentDir = path.join(workspace, ".current");
  if (!fs.existsSync(currentDir)) return;

  let budget;
  try {
    const config = JSON.parse(fs.readFileSync(path.join(currentDir, ".config.json"), "utf-8"));
    budget = config && typeof config === "object" ? config.tokenBudgetPerFeature : undefined;
  } catch {
    return;
  }
  if (typeof budget !== "number" || !Number.isFinite(budget) || budget <= 0) return;

  let handoffPath;
  try {
    const lanePaths = await import(
      pathToFileURL(path.join(SERVER_ROOT, "dist", "tools", "lane-paths.js")).href
    );
    const abs = path.resolve(workspace);
    const laneHandoff = lanePaths.resolveCurrentLanePaths(abs).handoffPath;
    handoffPath = fs.existsSync(laneHandoff)
      ? laneHandoff
      : lanePaths.resolveFlatLanePaths(abs).handoffPath;
  } catch {
    return;
  }
  const usage = extractUsage(payload.agent_transcript_path);
  if (!usage) return;
  const record = {
    ts: new Date().toISOString(),
    feature: readActiveFeature(handoffPath),
    dispatch: typeof payload.agent_type === "string" ? payload.agent_type : null,
    usage,
  };

  const mod = await import(
    pathToFileURL(path.join(SERVER_ROOT, "dist", "tools", "usage-accounting.js")).href
  );
  mod.appendUsageRecord(workspace, record);
}

main().then(
  () => process.exit(0),
  () => process.exit(0)
);
