import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST_DIR = path.join(PROJECT_ROOT, "dist");
const DIST_INDEX = path.join(DIST_DIR, "index.js");
const WAIT_MS = 30_000;
const STACK_LINE = /^\s+at /m;
const PARSE_FAILURE = "Failed to parse handoff.md frontmatter:";

function makeWorkspace(t) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e731-"));
  t.after(() => fs.rmSync(ws, { recursive: true, force: true }));
  return ws;
}

function makeBrokenWorkspace(t) {
  const ws = makeWorkspace(t);
  const lane = path.join(ws, ".current", "_primary");
  fs.mkdirSync(lane, { recursive: true });
  fs.writeFileSync(
    path.join(lane, "handoff.md"),
    ["---", "active_feature: x", "  status: [unclosed", "---", "# Task Handoff State", ""].join("\n"),
  );
  return ws;
}

function callTools(t, cwd, calls) {
  const env = { ...process.env };
  delete env.CLAUDE_PROJECT_DIR;
  const child = spawn(process.execPath, [DIST_INDEX], { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
  t.after(() => child.kill("SIGKILL"));

  const messages = [
    {
      jsonrpc: "2.0",
      id: 0,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "e731-test", version: "0" },
      },
    },
    { jsonrpc: "2.0", method: "notifications/initialized" },
    ...calls.map((params, i) => ({ jsonrpc: "2.0", id: i + 1, method: "tools/call", params })),
  ];

  return new Promise((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    const answers = new Map();
    const limit = setTimeout(() => {
      reject(new Error(`the server did not answer and end within ${WAIT_MS} ms\nstdout: ${stdout}\nstderr: ${stderr}`));
      child.kill("SIGKILL");
    }, WAIT_MS);

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      for (const line of stdout.split("\n").slice(0, -1)) {
        try {
          const message = JSON.parse(line);
          if (message?.id !== undefined) answers.set(message.id, message);
        } catch {
          continue;
        }
      }
      if (calls.every((_, i) => answers.has(i + 1))) child.stdin.end();
    });
    child.on("error", reject);
    child.on("close", () => {
      clearTimeout(limit);
      resolve({ results: calls.map((_, i) => answers.get(i + 1)?.result), stdout, stderr });
    });

    for (const message of messages) child.stdin.write(`${JSON.stringify(message)}\n`);
  });
}

function errorText(result) {
  assert.equal(result?.isError, true, `not an error answer: ${JSON.stringify(result)}`);
  assert.equal(result.content.length, 1);
  assert.equal(result.content[0].type, "text");
  return result.content[0].text;
}

test("E731 S1: a refused call is answered with the refusal alone", async (t) => {
  const ws = makeWorkspace(t);
  const { results } = await callTools(t, ws, [
    {
      name: "tw_update_state",
      arguments: { workspace_path: ws, active_feature: "x", status: "In_Progress", agent_id: "pm" },
    },
  ]);

  const text = errorText(results[0]);
  assert.ok(text.startsWith("⛔ BLOCKED: You must call tw_get_state("), text);
  assert.ok(text.endsWith("not guessing."), text);
  assert.doesNotMatch(text, STACK_LINE);
  assert.ok(!text.includes(DIST_DIR), text);
});

test("E731 S2: a message of several lines arrives whole", async (t) => {
  const ws = makeBrokenWorkspace(t);
  const { results } = await callTools(t, ws, [{ name: "tw_get_state", arguments: { workspace_path: ws } }]);

  const text = errorText(results[0]);
  assert.ok(text.startsWith(PARSE_FAILURE), text);
  assert.ok(text.split("\n").includes(" 2 |   status: [unclosed"), text);
  assert.ok(text.endsWith("^"), text);
  assert.doesNotMatch(text, STACK_LINE);
});

test("E731 S3: the stack is on the standard error of the server, with the name of the tool", async (t) => {
  const ws = makeBrokenWorkspace(t);
  const { results, stdout, stderr } = await callTools(t, ws, [
    { name: "tw_get_state", arguments: { workspace_path: ws } },
  ]);

  errorText(results[0]);
  assert.ok(stderr.includes("tw_get_state"), stderr);
  assert.ok(stderr.includes(PARSE_FAILURE), stderr);
  assert.match(stderr, STACK_LINE);

  assert.ok(stdout.endsWith("\n"), stdout);
  for (const line of stdout.slice(0, -1).split("\n")) {
    assert.equal(JSON.parse(line).jsonrpc, "2.0", line);
  }
});

test("E731 S5: rejected arguments and an unknown tool are answered as before", async (t) => {
  const ws = makeWorkspace(t);
  const { results } = await callTools(t, ws, [
    { name: "tw_get_state", arguments: {} },
    { name: "tw_no_such_tool", arguments: {} },
  ]);

  const rejected = errorText(results[0]);
  assert.ok(rejected.startsWith("❌ Invalid arguments for tw_get_state: workspace_path: "), rejected);
  assert.equal(rejected.split("\n").length, 1, rejected);
  assert.equal(errorText(results[1]), "❌ Tool not found: tw_no_such_tool");
});
