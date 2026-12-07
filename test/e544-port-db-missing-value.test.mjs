// E544 — the server stops with an error when --port or --db is given no value.
//
// Contract (docs/tickets/E544.md, rulings R4 + R10): a startup flag whose value
// is missing, or whose value slot holds another `--flag`, must stop the server
// with a non-zero exit and a stderr line naming the flag. The failure mode this
// guards against is silent: today `--port` as the last argument starts a stdio
// server nobody asked for, and `--db --port 3000` creates a SQLite file literally
// named `--port` in the working directory. The valid HTTP start (S3) and the
// plain stdio start (S4) must stay as they were.
//
// Every test spawns the built server (dist/index.js) — the public interface is
// the command line, its exit status and its stderr — in a fresh temporary
// working directory, and kills any process still alive when the test ends.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const SERVER = path.join(REPO_ROOT, "dist", "index.js");

// Copy table (specs/e544-port-db-missing-value.md, ## Copy / Strings).
const MISSING_PORT = "Missing value for --port.";
const MISSING_DB = "Missing value for --db.";
// Existing start lines of dist/index.js (unchanged interface).
const FAIL_PREFIX = "Agent Governance MCP failed to start:";
const STDIO_ONLINE = "Agent Governance MCP is online. (Tools + Prompts + Guards)";
const HTTP_ONLINE_RE = /Agent Governance MCP is online \(HTTP :(\d+)\)\. MCP endpoint: http:\/\/localhost:(\d+)\/mcp/;

// How long a run may take before we treat it as "still serving" and kill it.
const RUN_TIMEOUT_MS = 8_000;

const live = new Set();
const tempDirs = [];

after(() => {
  for (const child of live) {
    try { child.kill("SIGKILL"); } catch { /* already gone */ }
  }
  for (const dir of tempDirs) {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ }
  }
});

function makeTempCwd() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e544-"));
  tempDirs.push(dir);
  return dir;
}

/**
 * Start dist/index.js with `args` in `cwd`.
 * Resolves when the process exits on its own, or when it prints an "online"
 * line (it is serving: we record that and kill it), or on timeout (killed).
 * `exitedOnItsOwn` distinguishes a real startup failure from our kill.
 */
function runServer(args, { cwd, timeoutMs = RUN_TIMEOUT_MS } = {}) {
  return new Promise((resolve) => {
    const env = { ...process.env };
    delete env.TW_AUTH_TOKEN;
    delete env.TW_ALLOWED_ORIGINS;
    const child = spawn(process.execPath, [SERVER, ...args], {
      cwd,
      env,
      stdio: ["pipe", "pipe", "pipe"],
    });
    live.add(child);
    let stderr = "";
    let online = false;
    let killedByUs = false;
    let settled = false;

    const killIt = () => {
      if (child.exitCode === null && child.signalCode === null) {
        killedByUs = true;
        child.kill("SIGKILL");
      }
    };
    const timer = setTimeout(killIt, timeoutMs);

    child.stdout.on("data", () => {});
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString("utf8");
      if (!online && (stderr.includes(STDIO_ONLINE) || HTTP_ONLINE_RE.test(stderr))) {
        online = true;
        // Give any trailing start lines a moment to flush, then stop it.
        setTimeout(killIt, 300);
      }
    });
    child.on("close", (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      live.delete(child);
      resolve({
        code,
        signal,
        stderr,
        online,
        exitedOnItsOwn: !killedByUs,
      });
    });
  });
}

/** Assert a run stopped by itself, non-zero, before serving, naming `expected`. */
function assertStoppedWith(run, expected, label) {
  assert.equal(run.online, false,
    `${label}: the server must not start serving (it printed an online line). stderr:\n${run.stderr}`);
  assert.equal(run.exitedOnItsOwn, true,
    `${label}: the server must exit by itself, not keep running until killed. stderr:\n${run.stderr}`);
  assert.notEqual(run.code, 0,
    `${label}: exit status must be non-zero, got ${run.code}. stderr:\n${run.stderr}`);
  assert.ok(run.stderr.includes(FAIL_PREFIX),
    `${label}: stderr must carry the existing failed-to-start prefix. stderr:\n${run.stderr}`);
  assert.ok(run.stderr.includes(expected),
    `${label}: stderr must say "${expected}". stderr:\n${run.stderr}`);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function betterSqliteLoadError() {
  try {
    const require = createRequire(path.join(REPO_ROOT, "package.json"));
    const Database = require("better-sqlite3");
    const db = new Database(":memory:");
    db.close();
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : String(err);
  }
}

test("S1 — --port with no value stops the server", async () => {
  // Why: a trailing --port means the operator asked for HTTP mode; silently
  // serving stdio instead hides the mistake (docs/http-mode.md:18, R4).
  const cwd = makeTempCwd();
  const run = await runServer(["--port"], { cwd });
  assertStoppedWith(run, MISSING_PORT, "S1 `--port`");
  assert.ok(!run.stderr.includes(STDIO_ONLINE),
    `S1: the stdio start line must never be printed. stderr:\n${run.stderr}`);
});

test("S2 — --db with no value stops the server", async () => {
  // Why: a trailing --db yields an undefined database path; the server must
  // refuse before opening any database rather than guess one.
  const cwd = makeTempCwd();
  const run = await runServer(["--port", "3000", "--db"], { cwd });
  assertStoppedWith(run, MISSING_DB, "S2 `--port 3000 --db`");
  assert.deepEqual(fs.readdirSync(cwd), [],
    "S2: no database (or any other file) may be created in the working directory");
});

test("S5 — --db with no value stops the server without --port too", async () => {
  // Why: R10 — the --db value is checked whether or not --port is given, so a
  // malformed command line never degrades to a silent stdio start.
  const cwd = makeTempCwd();
  const run = await runServer(["--db"], { cwd });
  assertStoppedWith(run, MISSING_DB, "S5 `--db`");
  assert.ok(!run.stderr.includes(STDIO_ONLINE),
    `S5: the stdio start line must never be printed. stderr:\n${run.stderr}`);
});

test("S6 — A flag in the value's place counts as no value", async (t) => {
  // Why: R10 — an argument starting with `--` in a value slot is another flag,
  // not a value; taking it as one creates a database file named `--port`.
  await t.test("S6 run 1 — `--db --port 3000` names --db and creates no file named --port", async () => {
    const cwd = makeTempCwd();
    const run = await runServer(["--db", "--port", "3000"], { cwd });
    assertStoppedWith(run, MISSING_DB, "S6 run 1 `--db --port 3000`");
    assert.equal(fs.existsSync(path.join(cwd, "--port")), false,
      "S6 run 1: no file named `--port` may be created in the working directory");
    assert.deepEqual(fs.readdirSync(cwd), [],
      "S6 run 1: no file of any name may be created before the server stops");
  });

  await t.test("S6 run 2 — `--port --db x.db` names --port", async () => {
    const cwd = makeTempCwd();
    const run = await runServer(["--port", "--db", "x.db"], { cwd });
    assertStoppedWith(run, MISSING_PORT, "S6 run 2 `--port --db x.db`");
    assert.equal(fs.existsSync(path.join(cwd, "--port")), false,
      "S6 run 2: no file named `--port` may be created in the working directory");
    assert.deepEqual(fs.readdirSync(cwd), [],
      "S6 run 2: no file of any name (x.db included) may be created before the server stops");
  });
});

test("S3 — Valid values still start HTTP mode", async (t) => {
  // Why: the new value checks must not break the supported HTTP start.
  const loadError = betterSqliteLoadError();
  if (loadError !== null) {
    t.skip(`better-sqlite3 cannot be loaded (HTTP mode needs it): ${loadError}`);
    return;
  }
  const cwd = makeTempCwd();
  const port = await freePort();
  const dbPath = path.join(cwd, "e544-s3.db");
  const run = await runServer(["--port", String(port), "--db", dbPath], { cwd });
  if (!run.online && /better-sqlite3/.test(run.stderr)) {
    t.skip(`better-sqlite3 cannot be loaded by the server: ${run.stderr.trim().split("\n")[0]}`);
    return;
  }
  const m = run.stderr.match(HTTP_ONLINE_RE);
  assert.ok(m, `S3: stderr must log the HTTP start line with its endpoint. stderr:\n${run.stderr}`);
  assert.equal(m[1], String(port), "S3: the HTTP start line must name the requested port");
  assert.equal(m[2], String(port), "S3: the endpoint URL must use the requested port");
  assert.ok(run.stderr.includes(`Storage: SQLite → ${dbPath}`),
    `S3: the storage line must name the given --db path. stderr:\n${run.stderr}`);
  assert.ok(!run.stderr.includes(FAIL_PREFIX),
    `S3: a valid start must not print the failed-to-start line. stderr:\n${run.stderr}`);
});

test("S4 — No --port still starts stdio mode", async () => {
  // Why: the default (no flags) start is stdio, and must stay so.
  const cwd = makeTempCwd();
  const run = await runServer([], { cwd });
  assert.equal(run.online, true,
    `S4: the server must print the stdio start line. stderr:\n${run.stderr}`);
  assert.ok(run.stderr.includes(STDIO_ONLINE), "S4: the start line must be the stdio one");
  assert.ok(!HTTP_ONLINE_RE.test(run.stderr), "S4: the server must not start HTTP mode");
  assert.ok(!run.stderr.includes(FAIL_PREFIX),
    `S4: a plain start must not print the failed-to-start line. stderr:\n${run.stderr}`);
});
