import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

function spawnAndAwait(messages, targetId, waitMs = 20000) {
  return new Promise((resolve) => {
    const dist = path.join(PROJECT_ROOT, "dist", "index.js");
    const p = spawn("node", [dist], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let settled = false;

    const finish = (msg) => {
      if (settled) return;
      settled = true;
      clearTimeout(ceiling);
      p.kill();
      resolve(msg ?? null);
    };

    p.stdout.on("data", (d) => {
      stdout += d.toString();
      for (const line of stdout.split("\n")) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg && msg.id === targetId) { finish(msg); return; }
        } catch {
        }
      }
    });
    p.stderr.on("data", () => {});
    p.on("close", () => finish(null));

    for (const msg of messages) p.stdin.write(JSON.stringify(msg) + "\n");

    const ceiling = setTimeout(() => finish(null), waitMs);
  });
}

test("AC1: content/skill-coordinator-lite.md exists with required sections + hard rules", () => {
  const skillPath = path.join(PROJECT_ROOT, "content", "skill-coordinator-lite.md");
  assert.ok(fs.existsSync(skillPath), "skill file must exist");
  const body = fs.readFileSync(skillPath, "utf-8");

  assert.match(body, /^#\s+Skill:\s+coordinator-lite/m, "title section");
  assert.match(body, /##\s+Persona/, "Persona section");

  assert.match(body, /##\s+SOP/, "SOP section");

  assert.match(body, /tw_detect_drift/, "must mention drift check policy");
  assert.match(body, /tw_switch_role/, "must mention no role switching");
  assert.ok(
    /no chain|direct execution|no routing|execute directly/i.test(body),
    "must mention direct-execute orientation",
  );
  assert.match(body, /tw_get_state/, "must mention pre-flight tw_get_state");
});

test("AC2: prompts/coordinator-lite.ts exports buildCoordinatorLitePrompt", async () => {
  const tsPath = path.join(PROJECT_ROOT, "prompts", "coordinator-lite.ts");
  assert.ok(fs.existsSync(tsPath), "source file must exist");
  const distPath = path.join(PROJECT_ROOT, "dist", "prompts", "coordinator-lite.js");
  assert.ok(fs.existsSync(distPath), "compiled file must exist");

  const mod = await import(distPath);
  assert.equal(typeof mod.buildCoordinatorLitePrompt, "function", "named export must be a function");

  const result = mod.buildCoordinatorLitePrompt(PROJECT_ROOT);
  assert.ok(result && typeof result === "object", "returns PromptResult");
  assert.equal(typeof result.description, "string", "description is string");
  assert.ok(Array.isArray(result.messages) && result.messages.length === 1, "1 message");
  const text = result.messages[0].content.text;
  assert.match(text, /Skill:\s+coordinator-lite/, "loaded lite skill");
  assert.match(text, /^# Constitution$/m, "loaded constitution");
});

test("AC3: ListPromptsRequestSchema response includes 'teamwork-lite'", async () => {
  const promptList = await spawnAndAwait(
    [
      { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "qa-test", version: "0" } } },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "prompts/list" },
    ],
    2,
  );

  assert.ok(promptList, "received prompts/list response");
  const names = promptList.result.prompts.map((x) => x.name);
  assert.ok(names.includes("teamwork-lite"), `teamwork-lite missing from ${names.join(",")}`);
  assert.ok(names.includes("teamwork"), "teamwork (full) still registered");
});

test("AC4: 'teamwork-lite' is in RAG_SKIP_ROLES (no PRD chunk injection)", async () => {
  const built = fs.readFileSync(path.join(PROJECT_ROOT, "dist", "prompts", "build.js"), "utf-8");
  assert.match(
    built,
    /RAG_SKIP_ROLES[\s\S]{0,200}["']teamwork-lite["']/,
    "compiled build.js must include 'teamwork-lite' in RAG_SKIP_ROLES",
  );
});

test("AC3b: GetPromptRequestSchema dispatches 'teamwork-lite' correctly", async (t) => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "teamwork-lite-ac3b-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  t.after(() => fs.rmSync(ws, { recursive: true, force: true }));
  const getRes = await spawnAndAwait(
    [
      { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "qa-test", version: "0" } } },
      { jsonrpc: "2.0", method: "notifications/initialized" },
      { jsonrpc: "2.0", id: 2, method: "prompts/get", params: { name: "teamwork-lite", arguments: { workspace_path: ws } } },
    ],
    2,
  );

  assert.ok(getRes, "received prompts/get response");
  assert.ok(getRes.result, `expected result, got: ${JSON.stringify(getRes).slice(0, 200)}`);
  const text = getRes.result.messages[0].content.text;
  assert.match(text, /Skill:\s+coordinator-lite/, "dispatched to lite skill");
  assert.match(text, /^# Constitution$/m, "constitution still loaded (single source of truth)");
});

test("Boundary: unknown workspace_path still returns prompt (graceful, no crash)", async () => {
  const mod = await import(path.join(PROJECT_ROOT, "dist", "prompts", "coordinator-lite.js"));
  const result = mod.buildCoordinatorLitePrompt("/nonexistent/path/xyzzy");
  assert.ok(result && result.messages && result.messages.length === 1, "still returns a result");
  const text = result.messages[0].content.text;
  assert.match(text, /Skill:\s+coordinator-lite/, "skill still loaded");
});
