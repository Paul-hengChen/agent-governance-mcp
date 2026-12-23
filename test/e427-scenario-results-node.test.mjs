import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ADAPTER_PATH = path.join(ROOT, "scripts", "scenario-results-node.mjs");
const FIXTURE = "test/fixtures/e427/adapter-e2e.mjs";
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e427-adapter-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

test("AC10 the adapter reporter writes JUnit with the repo-relative file, and readResults returns full nested titles and D5 statuses", async () => {
  const xml = path.join(TMP, "r.xml");
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const node = spawnSync(
    process.execPath,
    [
      "--test",
      "--test-reporter=tap",
      "--test-reporter-destination=stdout",
      "--test-reporter=./scripts/scenario-results-node.mjs",
      `--test-reporter-destination=${xml}`,
      FIXTURE,
    ],
    { cwd: ROOT, encoding: "utf8", env },
  );
  assert.match(node.stdout, /^TAP version 13\n/, node.stdout + node.stderr);
  assert.ok(fs.existsSync(xml), `the adapter reporter wrote ${xml}\n${node.stderr}`);

  const { readResults } = await import(pathToFileURL(ADAPTER_PATH).href);
  assert.equal(typeof readResults, "function", "readResults is a named export");
  const entries = (await readResults(xml)).map((e) => ({ file: e.file, title: e.title, status: e.status }));
  const key = (e) => `${e.title}\u0000${e.file}\u0000${e.status}`;
  const expected = [
    { file: FIXTURE, title: "outer", status: "passed" },
    { file: FIXTURE, title: "outer > inner", status: "passed" },
    { file: FIXTURE, title: "outer > inner > leaf", status: "passed" },
    { file: FIXTURE, title: "skipped one", status: "skipped" },
    { file: FIXTURE, title: "todo one", status: "skipped" },
    { file: FIXTURE, title: "failing one", status: "failed" },
    { file: FIXTURE, title: "parent", status: "passed" },
    { file: FIXTURE, title: "parent > child", status: "passed" },
  ];
  assert.deepEqual(entries.map(key).sort(), expected.map(key).sort());
});
