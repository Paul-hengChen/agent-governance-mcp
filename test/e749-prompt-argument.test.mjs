import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVER = path.join(ROOT, "dist", "index.js");
const { PROMPT_REGISTRY } = await import(pathToFileURL(path.join(ROOT, "dist", "tools", "registry.js")).href);

const ANSWER_LIMIT_MS = 60000;
const RECORD = "docs/discussions/r.md";
const SUSPECT = "resolution suspect";
const VIA_ARGUMENT = "resolved via workspace_path arg";
const VIA_VARIABLE = "resolved via CLAUDE_PROJECT_DIR env";
const VIA_START_FOLDER = "resolved via cwd fallback";
const TOO_LONG = "看".repeat(300);

const made = [];
const running = new Set();
after(() => {
  for (const child of running) child.kill("SIGKILL");
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
});

function mkDir() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e749-")));
  made.push(dir);
  return dir;
}

function mkWorkspace() {
  const ws = mkDir();
  fs.mkdirSync(path.join(ws, ".current"));
  fs.mkdirSync(path.join(ws, "docs", "discussions"), { recursive: true });
  fs.writeFileSync(path.join(ws, RECORD), "# A record\n");
  return ws;
}

function askServer({ cwd, projectDir, home }, requests) {
  const env = { ...process.env, HOME: home ?? mkDir() };
  delete env.CLAUDE_PROJECT_DIR;
  if (projectDir !== undefined) env.CLAUDE_PROJECT_DIR = projectDir;

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SERVER], { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
    running.add(child);
    const answers = new Map();
    let buffered = "";
    let stderr = "";
    let outcome = () => reject(new Error(`the server ended before it had answered every request; stderr:\n${stderr}`));
    const end = (next) => {
      outcome = next;
      clearTimeout(limit);
      child.kill("SIGKILL");
    };
    const limit = setTimeout(() => {
      end(() => reject(new Error(`no answer to every request within ${ANSWER_LIMIT_MS} ms; stderr:\n${stderr}`)));
    }, ANSWER_LIMIT_MS);

    child.on("error", reject);
    child.on("close", () => {
      clearTimeout(limit);
      running.delete(child);
      outcome();
    });
    child.stdin.on("error", () => {});
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      buffered += chunk;
      const lines = buffered.split("\n");
      buffered = lines.pop();
      for (const line of lines.filter((l) => l.trim())) {
        const message = JSON.parse(line);
        if (message.id !== undefined) answers.set(message.id, message);
      }
      if (requests.every((_, i) => answers.has(i + 1))) {
        end(() => resolve(requests.map((_, i) => answers.get(i + 1))));
      }
    });

    const send = (message) => child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
    send({
      id: 0,
      method: "initialize",
      params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "e749-test", version: "0" } },
    });
    send({ method: "notifications/initialized" });
    requests.forEach(({ prompt, argument }, i) => {
      const args = argument === undefined ? {} : { workspace_path: argument };
      send({ id: i + 1, method: "prompts/get", params: { name: prompt, arguments: args } });
    });
  });
}

async function servedTexts(server, requests) {
  const answers = await askServer(server, requests);
  return answers.map((answer, i) => {
    const label = `${requests[i].prompt} with ${JSON.stringify(requests[i].argument)}`;
    assert.ok(answer.result, `${label}: the prompt is served, not an error: ${JSON.stringify(answer.error)}`);
    return { label, argument: requests[i].argument, text: answer.result.messages[0].content.text };
  });
}

function stateBlock({ label, text }) {
  const at = text.lastIndexOf("Current Project State");
  assert.ok(at !== -1, `${label}: the served text ends with the project state`);
  return text.slice(at);
}

function assertNotTaken(served, ws, source) {
  const { label, argument, text } = served;
  assert.ok(!text.includes(SUSPECT), `${label}: must not hold "${SUSPECT}": ${stateBlock(served)}`);
  assert.ok(!text.includes(VIA_ARGUMENT), `${label}: must not hold "${VIA_ARGUMENT}"`);
  assert.ok(text.includes(source), `${label}: must hold "${source}"`);
  const block = stateBlock(served);
  assert.ok(block.includes(`No handoff.md found at ${path.join(ws, ".current")}${path.sep}`), `${label}: the workspace is ${ws}: ${block}`);
  assert.ok(!block.includes(argument), `${label}: the project state does not name the argument`);
}

function assertTakenAsSuspect(served, named) {
  const { label, text } = served;
  assert.ok(text.includes(SUSPECT), `${label}: must hold "${SUSPECT}"`);
  assert.ok(text.includes(VIA_ARGUMENT), `${label}: must hold "${VIA_ARGUMENT}"`);
  assert.ok(!text.includes(VIA_VARIABLE), `${label}: must not hold "${VIA_VARIABLE}"`);
  assert.ok(stateBlock(served).includes(`\n${named} is not an agent-governance-managed workspace`), `${label}: names ${named}: ${stateBlock(served)}`);
}

test("S1: the path of a file is not taken for the workspace path, by any prompt and however the path is written", async () => {
  const ws = mkWorkspace();
  const everyPrompt = PROMPT_REGISTRY.map((p) => ({ prompt: p.name, argument: RECORD }));
  assert.ok(everyPrompt.some((r) => r.prompt === "conductor"), "the registry holds the conductor prompt");

  const groups = [
    [{ cwd: ws, projectDir: ws }, [...everyPrompt, { prompt: "conductor", argument: `./${RECORD}` }]],
    [{ cwd: mkDir(), projectDir: ws }, [{ prompt: "conductor", argument: path.join(ws, RECORD) }]],
    [{ cwd: ws, projectDir: ws, home: ws }, [{ prompt: "conductor", argument: `~/${RECORD}` }]],
  ];
  for (const [server, requests] of groups) {
    for (const served of await servedTexts(server, requests)) assertNotTaken(served, ws, VIA_VARIABLE);
  }
});

test("S2: a path that names nothing and is not written from the root or the home directory is not taken for the workspace path", async () => {
  const ws = mkWorkspace();
  const texts = [
    "docs/discussions/absent.md",
    `續做盤點：${RECORD}（未切票`,
    `接手調節 ${RECORD}，有回覆待處理`,
    ".看一下",
    "~看一下",
    `${TOO_LONG}docs/x.md`,
  ];
  const requests = texts.map((argument) => ({ prompt: "teamwork", argument }));
  for (const served of await servedTexts({ cwd: ws, projectDir: ws }, requests)) assertNotTaken(served, ws, VIA_VARIABLE);

  const elsewhere = { cwd: mkDir(), projectDir: ws };
  const [directoryOfW] = await servedTexts(elsewhere, [{ prompt: "conductor", argument: "docs/discussions" }]);
  assertNotTaken(directoryOfW, ws, VIA_VARIABLE);
});

test("S3: without CLAUDE_PROJECT_DIR the path of a file leaves the folder the server was started in as the workspace", async () => {
  const ws = mkWorkspace();
  const [served] = await servedTexts({ cwd: ws }, [{ prompt: "conductor", argument: RECORD }]);
  assertNotTaken(served, ws, VIA_START_FOLDER);
});

test("S4: a directory is taken for the workspace path as before, a managed workspace or not", async () => {
  const ws = mkWorkspace();
  const other = mkWorkspace();
  const plain = mkDir();
  const [forOther, forPlain, forRelative] = await servedTexts({ cwd: ws, projectDir: ws }, [
    { prompt: "conductor", argument: other },
    { prompt: "conductor", argument: plain },
    { prompt: "conductor", argument: "docs/discussions" },
  ]);

  assert.ok(stateBlock(forOther).includes(`${other}${path.sep}`), `${forOther.label}: names a path inside the second workspace`);
  assert.ok(forOther.text.includes(VIA_ARGUMENT), `${forOther.label}: must hold "${VIA_ARGUMENT}"`);
  assert.ok(!forOther.text.includes(SUSPECT), `${forOther.label}: must not hold "${SUSPECT}"`);

  assertTakenAsSuspect(forPlain, plain);
  assertTakenAsSuspect(forRelative, path.join(ws, "docs", "discussions"));
});

test("S5: a path from the root or the home directory that names nothing is taken for the workspace path as before", async () => {
  const ws = mkWorkspace();
  const home = mkDir();
  const absent = path.join(mkDir(), "absent");
  const [fromRoot, fromHome] = await servedTexts({ cwd: ws, projectDir: ws, home }, [
    { prompt: "conductor", argument: absent },
    { prompt: "conductor", argument: "~/name-not-there" },
  ]);
  assertTakenAsSuspect(fromRoot, absent);
  assertTakenAsSuspect(fromHome, path.join(home, "name-not-there"));
});

test("S7: the served SOP of spec-workshop does not forbid the second message on the line of the prompt", async () => {
  const ws = mkWorkspace();
  const [{ text }] = await servedTexts({ cwd: ws, projectDir: ws }, [{ prompt: "spec-workshop" }]);
  const start = text.indexOf("\n## Start of the run\n");
  assert.ok(start !== -1, "the SOP has the section Start of the run");
  const section = text.slice(start, text.indexOf("\n\n---\n\n", start));
  assert.ok(section.includes("- **For a ticket of the short form**"), "the section is read to its last way to start");
  for (const gone of ["Never put the second message on the line of the prompt", "taken for the workspace path"]) {
    assert.ok(!section.includes(gone), `the section must not hold: ${gone}`);
  }
});

test("S12: a path from the root or the home directory that the file system refuses to look at is taken for the workspace path as before", async () => {
  const ws = mkWorkspace();
  const home = mkDir();
  const fromRoot = path.join(mkDir(), TOO_LONG);
  assert.throws(() => fs.lstatSync(fromRoot), { code: "ENAMETOOLONG" }, "the file system refuses to look at the name");
  const cases = [
    [fromRoot, fromRoot],
    [`~/${TOO_LONG}`, path.join(home, TOO_LONG)],
  ];
  const texts = await servedTexts({ cwd: ws, projectDir: ws, home }, cases.map(([argument]) => ({ prompt: "conductor", argument })));
  texts.forEach((served, i) => {
    const block = stateBlock(served);
    assert.ok(block.includes(`${cases[i][1]}${path.sep}`), `${served.label}: names a path inside the one that the argument names`);
    assert.ok(!served.text.includes(VIA_VARIABLE), `${served.label}: must not hold "${VIA_VARIABLE}"`);
    assert.ok(!block.includes(`${ws}${path.sep}`), `${served.label}: the project directory is not the workspace`);
  });
});
