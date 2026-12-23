import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const DIST_INDEX = path.join(PROJECT_ROOT, "dist", "index.js");

function callServer(messages, waitMs = 20000) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [DIST_INDEX], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let settled = false;
    const expectedIds = new Set(messages.filter((m) => m.id != null).map((m) => m.id));
    const byId = new Map();

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(ceiling);
      p.kill();
      resolve(Array.from(byId.values()));
    };

    p.stdout.on("data", (d) => {
      stdout += d.toString();
      for (const line of stdout.split("\n")) {
        if (!line.trim()) continue;
        try {
          const parsed = JSON.parse(line);
          if (parsed && parsed.id != null) byId.set(parsed.id, parsed);
        } catch {
        }
      }
      if (expectedIds.size > 0 && [...expectedIds].every((id) => byId.has(id))) finish();
    });
    p.stderr.on("data", () => {});
    p.on("close", finish);

    for (const msg of messages) {
      p.stdin.write(JSON.stringify(msg) + "\n");
    }

    const ceiling = setTimeout(finish, waitMs);
  });
}

const INIT_MSGS = [
  {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "qa-test-hwag", version: "0" },
    },
  },
  { jsonrpc: "2.0", method: "notifications/initialized" },
];

function updateStateMsg(id, args) {
  return {
    jsonrpc: "2.0",
    id,
    method: "tools/call",
    params: { name: "tw_update_state", arguments: args },
  };
}

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "hwag-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(
    path.join(ws, ".current", "handoff.md"),
    [
      "---",
      'active_feature: "test-feature"',
      'status: "In_Progress"',
      `last_updated: "${new Date().toISOString()}"`,
      'last_agent: "pm"',
      "schema_version: 5",
      "qa_round: 0",
      "review_round: 0",
      "visual_round: 0",
      "scope_decision: single-feature",
      'scope_decision_why: "trivial test workspace"',
      "---",
      "# Task Handoff State",
      "",
      "## Completed",
      "",
      "## Pending",
      "- (none)",
    ].join("\n"),
  );
  return ws;
}

function findById(responses, id) {
  return responses.find((r) => r && r.id === id) ?? null;
}

const DIST_REGISTRY = path.join(PROJECT_ROOT, "dist", "tools", "registry.js");

test("dist/tools/registry.js contains verbatim ERR_WORKSPACE_CURRENT string", () => {
  const compiled = fs.readFileSync(DIST_REGISTRY, "utf-8");
  assert.ok(
    compiled.includes("workspace_path must be the workspace root, not the .current state directory"),
    "ERR_WORKSPACE_CURRENT must appear verbatim in compiled dist/tools/registry.js",
  );
});

test("dist/tools/registry.js contains verbatim ERR_ACTIVE_FEATURE_OBJECT string", () => {
  const compiled = fs.readFileSync(DIST_REGISTRY, "utf-8");
  assert.ok(
    compiled.includes("active_feature must be a plain string id, not a serialised object"),
    "ERR_ACTIVE_FEATURE_OBJECT must appear verbatim in compiled dist/tools/registry.js",
  );
});

test("AC-1 (t-ac1-valid-root-path-accepted): valid absolute workspace root + plain feature id is not rejected by Zod", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(11, {
      workspace_path: ws,
      active_feature: "my-feature",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 11);
  assert.ok(res, "must receive a response for id=11");
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    !text.startsWith("❌ Invalid arguments"),
    `valid call must not be rejected by Zod — got: ${text.slice(0, 200)}`,
  );
});

test("AC-1 (t-ac1-valid-feature-string-accepted): feature id containing dots/dashes is not rejected by Zod", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(21, {
      workspace_path: ws,
      active_feature: "handoff-write-arg-guard-v3.40.1",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 21);
  assert.ok(res, "must receive a response for id=21");
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    !text.startsWith("❌ Invalid arguments"),
    `feature id with hyphens/dots must not be rejected by Zod — got: ${text.slice(0, 200)}`,
  );
});

test("AC-2 (t-ac2-current-basename-rejected): workspace_path ending in .current is rejected", async () => {
  const ws = mkWorkspace();
  const currentPath = path.join(ws, ".current");

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(30, {
      workspace_path: currentPath,
      active_feature: "some-feature",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 30);
  assert.ok(res, "must receive a response for id=30");
  const isError = res?.result?.isError === true || res?.error != null;
  assert.ok(isError, "workspace_path ending in .current must produce an error response");
});

test("AC-2 (t-ac2-exact-error-message): rejected .current path carries verbatim ERR_WORKSPACE_CURRENT message", async () => {
  const ws = mkWorkspace();
  const currentPath = path.join(ws, ".current");

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(40, {
      workspace_path: currentPath,
      active_feature: "some-feature",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 40);
  assert.ok(res, "must receive a response for id=40");
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    text.includes("workspace_path must be the workspace root, not the .current state directory"),
    `error message must contain ERR_WORKSPACE_CURRENT verbatim — got: ${text.slice(0, 300)}`,
  );
});

test("AC-2 (t-ac2-non-current-basename-accepted): path whose basename is NOT .current is not rejected by the .current guard", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(51, {
      workspace_path: ws,
      active_feature: "feature-x",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 51);
  assert.ok(res, "must receive response for id=51");
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    !text.includes("workspace_path must be the workspace root"),
    `path whose basename is NOT .current must not trigger the guard — got: ${text.slice(0, 200)}`,
  );
});

test("AC-3 (t-ac3-object-sentinel-rejected): active_feature=[object Object] is rejected", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(60, {
      workspace_path: ws,
      active_feature: "[object Object]",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 60);
  assert.ok(res, "must receive a response for id=60");
  const isError = res?.result?.isError === true || res?.error != null;
  assert.ok(isError, 'active_feature="[object Object]" must produce an error response');
});

test("AC-3 (t-ac3-exact-error-message): rejected sentinel carries verbatim ERR_ACTIVE_FEATURE_OBJECT message", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(70, {
      workspace_path: ws,
      active_feature: "[object Object]",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 70);
  assert.ok(res, "must receive a response for id=70");
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    text.includes("active_feature must be a plain string id, not a serialised object"),
    `error message must contain ERR_ACTIVE_FEATURE_OBJECT verbatim — got: ${text.slice(0, 300)}`,
  );
});

test("AC-3 (t-ac3-valid-feature-id-not-rejected): plain-string feature id is not rejected by the object-sentinel guard", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(81, {
      workspace_path: ws,
      active_feature: "[object-id]",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 81);
  assert.ok(res, "must receive a response for id=81");
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    !text.includes("active_feature must be a plain string id"),
    `bracketed string other than the exact sentinel must not be rejected — got: ${text.slice(0, 200)}`,
  );
});

test("AC-4 (t-ac4-no-nested-current-dir): .current/.current/ nested directory is never created", async () => {
  const ws = mkWorkspace();
  const currentPath = path.join(ws, ".current");
  const nestedCurrentDir = path.join(ws, ".current", ".current");

  assert.ok(!fs.existsSync(nestedCurrentDir), "precondition: .current/.current/ must not exist");

  await callServer([
    ...INIT_MSGS,
    updateStateMsg(90, {
      workspace_path: currentPath,
      active_feature: "some-feature",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  assert.ok(
    !fs.existsSync(nestedCurrentDir),
    "rejected .current workspace_path must NOT create .current/.current/ on disk",
  );
});

test("AC-4 (t-ac4-sentinel-not-persisted): [object Object] is never written to handoff.md", async () => {
  const ws = mkWorkspace();
  const handoffPath = path.join(ws, ".current", "handoff.md");

  const before = fs.readFileSync(handoffPath, "utf-8");
  assert.ok(!before.includes("[object Object]"), "precondition: sentinel must not be in handoff before the test");

  await callServer([
    ...INIT_MSGS,
    updateStateMsg(100, {
      workspace_path: ws,
      active_feature: "[object Object]",
      status: "In_Progress",
      agent_id: "sr-engineer",
    }),
  ]);

  const after = fs.existsSync(handoffPath) ? fs.readFileSync(handoffPath, "utf-8") : "";
  assert.ok(
    !after.includes("[object Object]"),
    'rejected call must not persist "[object Object]" sentinel to handoff.md',
  );
});

test("regression (t-reg-pass-requires-code-reviewer, E435): status=PASS without agent_id=code-reviewer is rejected at the zod boundary naming code-reviewer", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(110, {
      workspace_path: ws,
      active_feature: "some-feature",
      status: "PASS",
      agent_id: "sr-engineer",
    }),
  ]);

  const res = findById(responses, 110);
  assert.ok(res, "must receive a response for id=110");
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    text.includes('agent_id: status="PASS" requires agent_id="code-reviewer"'),
    `PASS by sr-engineer must be rejected naming code-reviewer — got: ${text.slice(0, 300)}`,
  );
  assert.ok(!text.includes('requires agent_id="qa-engineer"'), "the pre-E435 qa-engineer wording is gone");
});

test("regression (t-reg-prd-path-traversal): prd_path outside workspace_path is rejected", async () => {
  const ws = mkWorkspace();

  const responses = await callServer([
    ...INIT_MSGS,
    updateStateMsg(120, {
      workspace_path: ws,
      active_feature: "some-feature",
      status: "In_Progress",
      agent_id: "sr-engineer",
      prd_path: "/etc/passwd",
    }),
  ]);

  const res = findById(responses, 120);
  assert.ok(res, "must receive a response for id=120");
  const isError = res?.result?.isError === true || res?.error != null;
  const text = res?.result?.content?.[0]?.text ?? "";
  assert.ok(
    isError || text.includes("prd_path must be inside workspace_path"),
    `prd_path outside workspace must be rejected — got: ${text.slice(0, 300)}`,
  );
});
