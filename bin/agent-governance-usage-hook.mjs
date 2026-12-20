#!/usr/bin/env node
// PostToolUse hook (matcher: Agent|Task) for agent-governance-mcp — D2 durable
// token-usage accounting: reads the PostToolUse JSON payload from stdin and
// appends one UsageRecord to .current/<lane>/usage.jsonl via
// dist/tools/usage-accounting.js. Opt-in (AC-9): only for tool_name "Agent" or "Task",
// with .current/ present and tokenBudgetPerFeature a positive finite number.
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

// Primary source: tool_response.usage. Fallback: the newest agent-*.jsonl
// entry carrying a usage object (the same source B9 reads today). null (no
// line) when neither yields a field above 0 (E628 S6).
function extractUsage(payload, workspace) {
  const direct = payload.tool_response && payload.tool_response.usage;
  if (direct && typeof direct === "object") return normalizeUsage(direct);
  try {
    const newest = fs
      .readdirSync(workspace)
      .filter((f) => /^agent-.*\.jsonl$/.test(f))
      .map((f) => {
        const p = path.join(workspace, f);
        return { p, mtimeMs: fs.statSync(p).mtimeMs };
      })
      .sort((a, b) => b.mtimeMs - a.mtimeMs)[0];
    if (newest) {
      const lines = fs.readFileSync(newest.p, "utf-8").split("\n");
      for (let i = lines.length - 1; i >= 0; i--) {
        const trimmed = lines[i].trim();
        if (!trimmed) continue;
        try {
          const entry = JSON.parse(trimmed);
          if (entry && typeof entry === "object" && entry.usage && typeof entry.usage === "object") {
            return normalizeUsage(entry.usage);
          }
        } catch {
          // keep scanning older lines
        }
      }
    }
  } catch {
    // fall through to null (no line)
  }
  return null;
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
  if (payload.tool_name !== "Agent" && payload.tool_name !== "Task") return;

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
  const usage = extractUsage(payload, workspace); // null: no usage found (E628 S6)
  if (!usage) return; // no line, exit 0
  const record = {
    ts: new Date().toISOString(),
    feature: readActiveFeature(handoffPath),
    dispatch:
      payload.tool_input && typeof payload.tool_input.subagent_type === "string"
        ? payload.tool_input.subagent_type
        : null,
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
