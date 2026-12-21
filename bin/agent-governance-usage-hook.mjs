#!/usr/bin/env node
// SubagentStop hook (no matcher) for agent-governance-mcp — D2 durable
// token-usage accounting: reads the SubagentStop JSON payload from stdin, sums
// the finished subagent's transcript (agent_transcript_path) and appends one
// UsageRecord to .current/<lane>/usage.jsonl via dist/tools/usage-accounting.js.
// Records only on hook_event_name "SubagentStop" (E630 R29: PostToolUse writes
// nothing). Opt-in (AC-9): .current/ present and tokenBudgetPerFeature a
// positive finite number.
// Best-effort: any failure is swallowed; always exits 0, never alters the dispatch.
// Env overrides and the full opt-in rules: see specs/e260c-bin-scripts.md.

import * as fs from "fs";
import * as path from "path";
import { pathToFileURL } from "url";

const __dirname = path.dirname(new URL(import.meta.url).pathname);
const SERVER_ROOT =
  process.env.AGC_SERVER_ROOT ||
  process.env.TEAMWORK_SERVER_ROOT ||
  process.env.SDD_SERVER_ROOT ||
  path.resolve(__dirname, "..");

// The four canonical usage.* fields (mirrors tools/usage-accounting.ts).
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

// Missing/non-numeric fields default to 0; null when no field is above 0 (E628 S6).
function normalizeUsage(raw) {
  const usage = {};
  for (const key of USAGE_KEYS) {
    const value = raw && typeof raw === "object" ? raw[key] : undefined;
    usage[key] = typeof value === "number" && Number.isFinite(value) ? value : 0;
  }
  return USAGE_KEYS.some((key) => usage[key] > 0) ? usage : null;
}

// Sums the four fields of each transcript line's message.usage, once per
// message.id: one reply spans several lines that repeat the same id and usage
// (E630 R26). A line with a usage and no id counts once on its own. null (no
// line) when the transcript is absent, unreadable or yields no field above 0.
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

// active_feature from the handoff.md YAML frontmatter (read-only peek — the
// hook must not take the file lock or the full parser dependency).
// `handoffPath` comes from the lane-layout seam (see main), never a restated
// filename (E123 F1 L3).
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

  // Opt-in gate (AC-9): positive finite tokenBudgetPerFeature required.
  // Raw read + parse (not tools/config.js): loadConfig heals schema_version
  // on read (a write) — the wrong posture for a best-effort observer hook
  // that must never write config or exit non-zero. (loadConfig no longer
  // throws on malformed JSON, E31, but the heal-on-read objection stands.)
  let budget;
  try {
    const config = JSON.parse(fs.readFileSync(path.join(currentDir, ".config.json"), "utf-8"));
    budget = config && typeof config === "object" ? config.tokenBudgetPerFeature : undefined;
  } catch {
    return; // absent/unreadable/malformed config → brake disabled → no-op
  }
  if (typeof budget !== "number" || !Number.isFinite(budget) || budget <= 0) return;

  // Resolve the lane handoff path via the compiled lane-layout seam
  // (dist/tools/lane-paths.js, E123 F1 L3); path.resolve pins an ABSOLUTE
  // workspace (L-SCHEMA-NEW-9). Import failure (dist/ missing) → no record, exit 0.
  // Lane-then-flat fallback (E123c, J2-NEW-3), read-only (the readAndMigrate
  // AC13 posture) — an unmigrated workspace still holds only the flat
  // handoff.md, and must not record feature: null.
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
  const usage = extractUsage(payload.agent_transcript_path); // null: no usage found
  if (!usage) return; // no line, exit 0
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

// ALWAYS exit 0 — success and failure alike (hook contract).
main().then(
  () => process.exit(0),
  () => process.exit(0)
);
