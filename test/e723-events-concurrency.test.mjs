import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "conductor.mjs");
const EVENTS = "agc-conductor-events.jsonl";
const WRITERS = 6;
const CHECKS = 10;
const LINES = WRITERS * CHECKS;
const WRITER = [
  'const { spawnSync } = require("node:child_process");',
  `for (let i = 0; i < ${CHECKS}; i++) {`,
  '  const r = spawnSync(process.execPath, [process.argv[1], "check"], { stdio: "inherit" });',
  "  if (r.status !== 0) process.exit(r.status ?? 1);",
  "}",
].join("\n");
const ENV = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith("GIT_")));

const made = [];
after(() => {
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
});

function makeRepository() {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e723-writers-"));
  made.push(dir);
  const r = spawnSync("git", ["init", "-q"], { cwd: dir, env: ENV, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  fs.mkdirSync(path.join(dir, ".current"));
  fs.writeFileSync(path.join(dir, ".current", ".config.json"), `${JSON.stringify({ schema_version: 2, conductorEvents: true })}\n`);
  return dir;
}

function startWriter(repository) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["-e", WRITER, SCRIPT], { cwd: repository, env: ENV, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => { stdout += chunk; });
    child.stderr.on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

test("S11: commands that write at the same moment never tear a line and never repeat a seq", async () => {
  const repository = makeRepository();
  const gitDir = path.join(repository, ".git");
  const writers = await Promise.all(Array.from({ length: WRITERS }, () => startWriter(repository)));

  const stateLine = `conductor: manifest — record — wave 0 window — step none mailbox ${path.join(gitDir, "agc-conductor")}\n`;
  for (const w of writers) {
    assert.deepEqual(w, { code: 0, stdout: stateLine.repeat(CHECKS), stderr: "" }, "each check reads the repository of this test, and none has to give a line up");
  }

  assert.deepEqual(fs.readdirSync(gitDir).filter((n) => n.startsWith("agc-")), [EVENTS], "the event file alone is left, with no lock beside it");
  const raw = fs.readFileSync(path.join(gitDir, EVENTS), "utf8");
  assert.ok(raw.endsWith("\n"), "the last line is whole");
  const events = raw.slice(0, -1).split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(events.map((e) => e.seq), Array.from({ length: LINES }, (_, i) => i + 1), "one line for each check, numbered in the order of the file");
  for (const { seq, at, ...event } of events) {
    assert.match(at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/, `line ${seq}`);
    assert.deepEqual(event, { v: 1, type: "alive", kind: "alive", text: "conductor alive — step none, wave 0", step: "none", wave: 0 }, `line ${seq}`);
  }
});
