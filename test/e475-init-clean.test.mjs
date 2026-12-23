import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");
const SERVER = path.join(PROJECT_ROOT, "dist", "index.js");

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const dir of TMP_DIRS) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
    }
  }
});

function git(cwd, args) {
  return execFileSync("git", args, { cwd, encoding: "utf-8" });
}

function mkGitRepo(prefix) {
  const repo = fs.realpathSync(mkTmp(prefix));
  git(repo, ["init", "-q", "-b", "main"]);
  git(repo, ["config", "user.email", "qa@example.com"]);
  git(repo, ["config", "user.name", "QA Sentinel"]);
  git(repo, ["config", "commit.gpgsign", "false"]);
  return repo;
}

function runInit(cwd, args) {
  const r = spawnSync(process.execPath, [AGC_INIT, "init", ...args], { cwd, encoding: "utf-8" });
  assert.equal(r.status, 0, `agc init ${args.join(" ")} exited ${r.status}\nstdout: ${r.stdout}\nstderr: ${r.stderr}`);
  return r;
}

function commitAll(repo, msg) {
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "--allow-empty", "-m", msg]);
}

function porcelain(repo) {
  return git(repo, ["status", "--porcelain", "--untracked-files=all"]);
}

async function callToolsInFreshServer(workspace, toolNames) {
  const child = spawn(process.execPath, [SERVER], {
    cwd: workspace,
    stdio: ["pipe", "pipe", "pipe"],
  });
  let stdoutBuf = "";
  let stderrBuf = "";
  const pending = new Map();
  child.stderr.on("data", (c) => {
    stderrBuf += c.toString("utf-8");
  });
  child.stdout.on("data", (c) => {
    stdoutBuf += c.toString("utf-8");
    let nl;
    while ((nl = stdoutBuf.indexOf("\n")) !== -1) {
      const line = stdoutBuf.slice(0, nl).trim();
      stdoutBuf = stdoutBuf.slice(nl + 1);
      if (!line) continue;
      let msg;
      try {
        msg = JSON.parse(line);
      } catch {
        continue;
      }
      if (msg.id !== undefined && pending.has(msg.id)) {
        pending.get(msg.id)(msg);
        pending.delete(msg.id);
      }
    }
  });
  let nextId = 1;
  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`timeout waiting for ${method}; stderr: ${stderrBuf}`));
      }, 20_000);
      pending.set(id, (msg) => {
        clearTimeout(timer);
        resolve(msg);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method, params }) + "\n");
    });

  try {
    const init = await request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "e475-init-clean", version: "0" },
    });
    assert.ok(init.result, `initialize failed: ${JSON.stringify(init)}`);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
    const results = [];
    for (const name of toolNames) {
      const res = await request("tools/call", { name, arguments: { workspace_path: workspace } });
      assert.ok(res.result, `${name} returned a JSON-RPC error: ${JSON.stringify(res.error)}`);
      assert.notEqual(res.result.isError, true, `${name} returned isError: ${JSON.stringify(res.result)}`);
      results.push(res.result);
    }
    return results;
  } finally {
    child.stdin.end();
    child.kill();
  }
}

function snapshotLedger(ws) {
  const snap = new Map();
  const tasks = path.join(ws, "tasks.md");
  if (fs.existsSync(tasks)) snap.set("tasks.md", fs.readFileSync(tasks));
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(abs);
      else if (ent.isFile()) snap.set(path.relative(ws, abs), fs.readFileSync(abs));
    }
  };
  walk(path.join(ws, ".current"));
  return snap;
}

function assertSnapshotsEqual(before, afterSnap, label) {
  assert.deepEqual(
    [...afterSnap.keys()].sort(),
    [...before.keys()].sort(),
    `${label}: re-init added or removed files under tasks.md/.current/`,
  );
  for (const [rel, bytes] of before) {
    assert.ok(bytes.equals(afterSnap.get(rel)), `${label}: re-init changed the bytes of ${rel}`);
  }
}

test("S1 — The first read leaves no change: after agc init + commit, the server's first reads leave git status --porcelain empty", async () => {
  for (const mode of ["repo", "local"]) {
    const repo = mkGitRepo(`e475-s1-${mode}-`);
    runInit(repo, [`--artifacts=${mode}`]);
    commitAll(repo, "agc init scaffold");
    assert.equal(porcelain(repo), "", `[${mode}] precondition: tree clean after committing the scaffold`);

    await callToolsInFreshServer(repo, ["tw_get_state"]);
    assert.equal(porcelain(repo), "", `[${mode}] tw_get_state alone dirtied the tree`);

    await callToolsInFreshServer(repo, ["tw_get_state", "tw_detect_drift", "tw_get_next_task"]);
    assert.equal(
      porcelain(repo),
      "",
      `[${mode}] first Pre-Flight reads (tw_get_state, tw_detect_drift, tw_get_next_task) dirtied a freshly initialised, committed repo`,
    );
  }
});

test("S2 — Init on an existing workspace changes nothing new: re-running agc init leaves tasks.md and every file under .current/ byte-identical", () => {
  for (const mode of ["repo", "local"]) {
    const repo = mkGitRepo(`e475-s2-${mode}-`);
    runInit(repo, [`--artifacts=${mode}`]);
    const before = snapshotLedger(repo);
    assert.ok(before.has("tasks.md"), `[${mode}] precondition: first init wrote tasks.md`);
    runInit(repo, [`--artifacts=${mode}`]);
    assertSnapshotsEqual(before, snapshotLedger(repo), `[${mode}] re-init`);
  }

  const repo = mkGitRepo("e475-s2-v1-");
  const v1Tasks =
    "# Tasks\n\n<!-- Append via tw_add_task. -->\n\n## Completed\n\n<!-- tw_complete_task will move items here -->\n";
  runInit(repo, ["--artifacts=repo"]);
  fs.writeFileSync(path.join(repo, "tasks.md"), v1Tasks);
  fs.rmSync(path.join(repo, ".current", "_primary", "tasks.md"), { force: true });
  fs.rmSync(path.join(repo, ".current", "tasks-index-receipt.json"), { force: true });
  const before = snapshotLedger(repo);
  runInit(repo, ["--artifacts=repo"]);
  assertSnapshotsEqual(before, snapshotLedger(repo), "[v1 existing] re-init");
  assert.equal(fs.existsSync(path.join(repo, ".current", "_primary", "tasks.md")), false);
  assert.equal(fs.existsSync(path.join(repo, ".current", "tasks-index-receipt.json")), false);
});
