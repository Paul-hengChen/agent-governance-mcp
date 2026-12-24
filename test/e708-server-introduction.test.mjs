import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as net from "node:net";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TEXT_FILE = "server-introduction.md";
const PLACEHOLDER = "<agc install>";
const NOT_SENT = "agc introduction not sent: ";
const WAIT_MS = 30_000;
const INITIALIZE = {
  protocolVersion: "2024-11-05",
  capabilities: {},
  clientInfo: { name: "e708-test", version: "0" },
};
const START_AFTER_DELETING_THE_WORKING_DIRECTORY = `
  const fs = require("node:fs");
  const { spawn } = require("node:child_process");
  fs.rmdirSync(process.cwd());
  const server = spawn(process.execPath, process.argv.slice(1), { stdio: "inherit" });
  process.on("SIGTERM", () => server.kill());
  server.on("exit", (code) => process.exit(code ?? 0));
`;

const made = [];
const running = new Set();
after(() => {
  for (const child of running) child.kill();
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
});

function directory() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e708-")));
  made.push(dir);
  return dir;
}

function workspace(ownText) {
  const ws = directory();
  fs.mkdirSync(path.join(ws, ".current"));
  if (ownText !== undefined) fs.writeFileSync(path.join(ws, ".current", TEXT_FILE), ownText);
  return ws;
}

function start(args, { cwd, projectDir }) {
  const env = { ...process.env };
  for (const name of ["CLAUDE_PROJECT_DIR", "TW_AUTH_TOKEN", "TW_ALLOWED_ORIGINS"]) delete env[name];
  if (projectDir !== undefined) env.CLAUDE_PROJECT_DIR = projectDir;
  const child = spawn(process.execPath, args, { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
  running.add(child);
  const server = { child, stderr: "" };
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk) => { server.stderr += chunk; });
  child.stdin.on("error", () => {});
  server.closed = new Promise((resolve) => child.on("close", resolve)).then((code) => {
    running.delete(child);
    return code;
  });
  return server;
}

async function within(promise, what, server) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} in ${WAIT_MS} ms; stderr: ${server.stderr}`)), WAIT_MS);
  });
  try {
    return await Promise.race([promise, late]);
  } finally {
    clearTimeout(timer);
  }
}

async function connect({ cwd, projectDir, install = ROOT, deleteCwd = false }) {
  const entry = path.join(install, "dist", "index.js");
  const args = deleteCwd ? ["-e", START_AFTER_DELETING_THE_WORKING_DIRECTORY, entry] : [entry];
  const server = start(args, { cwd, projectDir });
  const waiting = new Map();
  let buffered = "";
  server.child.stdout.setEncoding("utf8");
  server.child.stdout.on("data", (chunk) => {
    buffered += chunk;
    const lines = buffered.split("\n");
    buffered = lines.pop();
    for (const line of lines.filter((l) => l.trim())) {
      const message = JSON.parse(line);
      waiting.get(message.id)?.(message);
    }
  });
  const send = (message) => server.child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
  const stopped = server.closed.then((code) => {
    throw new Error(`the server stopped with code ${code}; stderr: ${server.stderr}`);
  });
  stopped.catch(() => {});
  let lastId = 0;
  const request = async (method, params) => {
    const id = ++lastId;
    const answer = new Promise((resolve) => waiting.set(id, resolve));
    send({ id, method, params });
    const message = await within(Promise.race([answer, stopped]), `no answer to ${method}`, server);
    assert.ok(message.result, `${method} must succeed, got: ${JSON.stringify(message.error)}`);
    return message.result;
  };
  try {
    const greeting = await request("initialize", INITIALIZE);
    send({ method: "notifications/initialized" });
    const tools = (await request("tools/list", {})).tools.map((t) => t.name);
    const prompts = (await request("prompts/list", {})).prompts.map((p) => p.name);
    server.child.kill();
    await within(server.closed, "the server did not stop", server);
    return { greeting, tools, prompts, stderr: server.stderr };
  } finally {
    server.child.kill();
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function connectOverHttp({ cwd, projectDir }) {
  const port = await freePort();
  const entry = path.join(ROOT, "dist", "index.js");
  const server = start([entry, "--port", String(port), "--db", path.join(directory(), "agc.db")], { cwd, projectDir });
  try {
    const deadline = Date.now() + WAIT_MS;
    while (!server.stderr.includes("is online")) {
      assert.equal(server.child.exitCode, null, `the server must start; stderr: ${server.stderr}`);
      assert.ok(Date.now() < deadline, `the server must be online in ${WAIT_MS} ms; stderr: ${server.stderr}`);
      await sleep(25);
    }
    const response = await fetch(`http://localhost:${port}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: INITIALIZE }),
      signal: AbortSignal.timeout(WAIT_MS),
    });
    const body = await response.text();
    assert.equal(response.status, 200, `initialize must succeed, got: ${body}`);
    const data = body.split("\n").find((line) => line.startsWith("data: {"));
    return JSON.parse(data ? data.slice("data: ".length) : body).result;
  } finally {
    server.child.kill();
    await within(server.closed, "the server did not stop", server);
  }
}

function assertNoInstructions(greeting, label) {
  assert.equal(greeting?.serverInfo?.name, "agent-governance-mcp", `${label}: the server answers initialize`);
  assert.ok(
    !("instructions" in greeting),
    `${label}: no instructions, got: ${JSON.stringify(greeting.instructions)}`,
  );
}

function sentText(greeting, label) {
  assert.equal(typeof greeting.instructions, "string", `${label}: the answer to initialize carries instructions`);
  return greeting.instructions;
}

async function assertServesEverything({ tools, prompts }) {
  const healthy = await connect({ cwd: directory() });
  assert.ok(healthy.tools.length > 0 && healthy.prompts.length > 0, "a healthy server has tools and prompts");
  assert.deepEqual(tools, healthy.tools, "all tools are there");
  assert.deepEqual(prompts, healthy.prompts, "all prompts are there");
}

function reasonOnStderr(stderr) {
  const lines = stderr.split("\n").filter((line) => line.startsWith(NOT_SENT));
  assert.equal(lines.length, 1, `one line on stderr starts with "${NOT_SENT}", got: ${stderr}`);
  return lines[0].slice(NOT_SENT.length);
}

const quoted = (text) => [...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
const promptLike = (text) => quoted(text).filter((name) => /^[a-z]+(-[a-z]+)*$/.test(name));

test("S1 — A session of a workspace that uses agc gets the introduction", async () => {
  const ways = {
    "named by CLAUDE_PROJECT_DIR": { cwd: directory(), projectDir: workspace() },
    "the working directory": { cwd: workspace() },
  };
  for (const [way, where] of Object.entries(ways)) {
    const { greeting } = await connect(where);
    const sent = sentText(greeting, way);
    const shipped = fs.readFileSync(path.join(ROOT, "content", TEXT_FILE), "utf8");
    assert.ok(shipped.includes(PLACEHOLDER), "the shipped text names the install directory by its placeholder");
    assert.equal(sent.trim(), shipped.replaceAll(PLACEHOLDER, () => ROOT).trim(), `${way}: the shipped text, filled in`);
    assert.ok(!sent.includes(PLACEHOLDER), `${way}: no placeholder of the install directory is left`);
  }
});

test("S2 — A workspace that does not use agc gets nothing", async () => {
  const empty = directory();
  const withTasks = directory();
  fs.writeFileSync(path.join(withTasks, "tasks.md"), "# Tasks\n\n- [ ] a task of the project itself\n");
  for (const [label, dir] of Object.entries({ "an empty directory": empty, "its own tasks.md": withTasks })) {
    assertNoInstructions((await connect({ cwd: dir })).greeting, `${label}, as the working directory`);
    assertNoInstructions(
      (await connect({ cwd: workspace(), projectDir: dir })).greeting,
      `${label}, named by CLAUDE_PROJECT_DIR`,
    );
  }
});

test("S3 — Over HTTP nothing is sent", async () => {
  const ws = workspace();
  assertNoInstructions(await connectOverHttp({ cwd: ws, projectDir: ws }), "over HTTP");
});

test("S4 — Everything the introduction names exists", async () => {
  const { greeting, tools, prompts } = await connect({ cwd: workspace() });
  const sent = sentText(greeting, "a workspace that uses agc");

  const named = promptLike(sent);
  assert.ok(named.length > 0, "the introduction names prompts");
  for (const name of named) assert.ok(prompts.includes(name), `the introduction names a prompt that exists: ${name}`);
  for (const name of quoted(sent).filter((n) => n.startsWith("tw_"))) {
    assert.ok(tools.includes(name), `the introduction names a tool that exists: ${name}`);
  }

  const documents = quoted(sent).filter((name) => name.endsWith(".md"));
  assert.ok(documents.length > 0, "the introduction names documents");
  for (const file of documents) {
    assert.ok(file.startsWith(ROOT + path.sep), `the document is in agc's install directory: ${file}`);
    assert.ok(fs.statSync(file, { throwIfNoEntry: false })?.isFile(), `the document exists: ${file}`);
  }

  const repo = directory();
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: repo });
  const init = spawnSync(process.execPath, [path.join(ROOT, "bin", "agc-init.mjs"), "init"], {
    cwd: repo,
    encoding: "utf8",
  });
  assert.equal(init.status, 0, `agc init must succeed: ${init.stderr}`);
  const block = fs.readFileSync(path.join(repo, "CLAUDE.md"), "utf8");
  const section = block.split(/^## /m).find((part) => part.startsWith("Agent Governance")) ?? "";
  const stages = promptLike(section);
  assert.ok(stages.length > 0, "the block of agc init names a prompt for a stage");
  for (const name of stages) {
    assert.ok(prompts.includes(name), `the block names a prompt that exists: ${name}`);
    assert.ok(named.includes(name), `the introduction names the block's prompt too: ${name}`);
  }
});

test("S5 — The introduction stays short", async () => {
  const { greeting } = await connect({ cwd: workspace() });
  const sent = sentText(greeting, "a workspace that uses agc");
  assert.ok(sent.includes(ROOT), "the introduction names the install directory");
  const { length } = sent.replaceAll(ROOT, "x".repeat(200));
  assert.ok(length <= 2048, `at most 2,048 characters with an install directory of 200, got ${length}`);
});

test("S6 — A workspace can replace the text or switch it off", async () => {
  const own = "Our own words: 自己的說明, $& and `code`.\n\nMore in `<agc install>/README.md`.\n";
  const replaced = await connect({ cwd: workspace(own) });
  assert.equal(
    sentText(replaced.greeting, "a text of its own").trim(),
    own.replaceAll(PLACEHOLDER, () => ROOT).trim(),
    "the workspace's text is sent in place of the shipped one",
  );
  for (const [label, text] of Object.entries({ "an empty file": "", "a file with only white space": " \n\n" })) {
    assertNoInstructions((await connect({ cwd: workspace(text) })).greeting, label);
  }
});

test("S7 — A text that cannot be read does not stop the server", async () => {
  const ws = workspace();
  const unreadable = path.join(ws, ".current", TEXT_FILE);
  fs.mkdirSync(unreadable);
  const session = await connect({ cwd: ws });
  assertNoInstructions(session.greeting, "a directory in place of the file");
  await assertServesEverything(session);
  const reason = reasonOnStderr(session.stderr);
  assert.ok(reason.startsWith(unreadable), `the reason starts with the path of the file, got: ${reason}`);
  assert.match(reason.slice(unreadable.length), /EISDIR|directory/i, "the reason says why the file could not be read");
});

test("S9 — A workspace that cannot be looked up does not stop the server", async () => {
  const gone = path.join(directory(), "gone");
  fs.mkdirSync(gone);
  const session = await connect({ cwd: gone, deleteCwd: true });
  assert.ok(!fs.existsSync(gone), "the working directory was deleted");
  assertNoInstructions(session.greeting, "a deleted working directory");
  await assertServesEverything(session);
  assert.match(reasonOnStderr(session.stderr), /ENOENT/, "the reason says that the directory is gone");
});

test("S10 — An introduction missing from agc's install directory is not sent as an error text", async () => {
  const install = directory();
  for (const part of ["dist", "content", "package.json"]) {
    fs.cpSync(path.join(ROOT, part), path.join(install, part), { recursive: true });
  }
  fs.symlinkSync(fs.realpathSync(path.join(ROOT, "node_modules")), path.join(install, "node_modules"), "dir");
  const missing = path.join(install, "content", TEXT_FILE);
  fs.rmSync(missing, { force: true });
  const session = await connect({ cwd: workspace(), install });
  assertNoInstructions(session.greeting, "an install directory without the text");
  await assertServesEverything(session);
  const reason = reasonOnStderr(session.stderr);
  assert.ok(reason.startsWith(missing), `the reason starts with the path of the missing file, got: ${reason}`);
});
