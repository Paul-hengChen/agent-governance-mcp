import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts", "check-doc-reads.mjs");
const SELF = fileURLToPath(import.meta.url);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e522-doc-reads-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const EXT = String.fromCharCode(46, 109, 100);
const doc = (...parts) => parts.join("/") + EXT;

const INSTALL = doc("docs", "install");
const CONFIG = doc("docs", "config");
const CLAUDE = doc("CLAUDE");
const CONTENT_PM = doc("content", "skill-pm");
const TEMPLATE_TICKET = doc("templates", "ticket");
const FIXTURE = doc("test", "fixtures", "e125c-frozen", "primary-tasks");

const EXEC_FILE_SYNC = ["execFile", "Sync"].join("");

let n = 0;
function fakeTest(name, source) {
  const dir = path.join(TMP, `d${n++}`);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  fs.writeFileSync(file, source);
  return file;
}

const HEADER = [
  `import { test } from "node:test";`,
  `import assert from "node:assert/strict";`,
  `import { readFileSync, writeFileSync, mkdtempSync, mkdirSync } from "node:fs";`,
  `import { join, dirname } from "node:path";`,
  `import { tmpdir } from "node:os";`,
  `import { execFileSync } from "node:child_process";`,
  `import { fileURLToPath } from "node:url";`,
  ``,
  `const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");`,
  ``,
].join("\n");

function run(args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: ROOT, encoding: "utf8" });
}

function lineNames(stdout, file, document) {
  return stdout.split("\n").some((line) => line.includes(file) && line.includes(document));
}

test("S1 — a direct read under the repository root is reported", () => {
  const file = fakeTest(
    "s1-direct-read.test.mjs",
    HEADER +
      `test("install doc names the package", () => {\n` +
      `  const text = readFileSync(join(repoRoot, ${JSON.stringify(path.dirname(INSTALL))}, ${JSON.stringify(path.basename(INSTALL))}), "utf8");\n` +
      `  assert.match(text, /npx/);\n` +
      `});\n`,
  );
  const r = run([file]);
  assert.equal(r.status, 1, `expected exit 1, got ${r.status}; stderr: ${r.stderr}`);
  assert.ok(lineNames(r.stdout, file, INSTALL), `stdout must name ${file} and ${INSTALL} on one line:\n${r.stdout}`);
});

test("S2 — a read through a root-joining helper or through git is reported", () => {
  const helperFile = fakeTest(
    "s2-helper-read.test.mjs",
    HEADER +
      `function readRepo(rel) {\n` +
      `  return readFileSync(join(repoRoot, rel), "utf8");\n` +
      `}\n` +
      `test("config doc lists the keys", () => {\n` +
      `  assert.match(readRepo(${JSON.stringify(CONFIG)}), /taskPattern/);\n` +
      `});\n`,
  );
  const gitFile = fakeTest(
    "s2-git-show.test.mjs",
    HEADER +
      `test("committed CLAUDE doc names the server", () => {\n` +
      `  const text = ${EXEC_FILE_SYNC}("git", ["show", ${JSON.stringify("HEAD:" + CLAUDE)}], { cwd: repoRoot, encoding: "utf8" });\n` +
      `  assert.match(text, /MCP/);\n` +
      `});\n`,
  );
  const r = run([helperFile, gitFile]);
  assert.equal(r.status, 1, `expected exit 1, got ${r.status}; stderr: ${r.stderr}`);
  assert.ok(lineNames(r.stdout, helperFile, CONFIG), `stdout must name ${helperFile} and ${CONFIG} on one line:\n${r.stdout}`);
  assert.ok(lineNames(r.stdout, gitFile, CLAUDE), `stdout must name ${gitFile} and ${CLAUDE} on one line:\n${r.stdout}`);
});

test("S3 — a temporary copy, a fixture and served text are not reported", () => {
  const copyFile = fakeTest(
    "s3-temp-copy.test.mjs",
    HEADER +
      `test("reads back its own temp copy", () => {\n` +
      `  const dir = mkdtempSync(join(tmpdir(), "copy-"));\n` +
      `  mkdirSync(join(dir, "docs"), { recursive: true });\n` +
      `  writeFileSync(join(dir, ${JSON.stringify(INSTALL)}), "# Install\\n");\n` +
      `  assert.equal(readFileSync(join(dir, ${JSON.stringify(INSTALL)}), "utf8"), "# Install\\n");\n` +
      `});\n`,
  );
  const fixtureFile = fakeTest(
    "s3-fixture.test.mjs",
    HEADER +
      `test("reads a frozen fixture", () => {\n` +
      `  const text = readFileSync(join(repoRoot, ${JSON.stringify(FIXTURE)}), "utf8");\n` +
      `  assert.ok(text.length > 0);\n` +
      `});\n`,
  );
  const servedFile = fakeTest(
    "s3-served-text.test.mjs",
    HEADER +
      `test("reads served SOP and template text", () => {\n` +
      `  const sop = readFileSync(join(repoRoot, ${JSON.stringify(CONTENT_PM)}), "utf8");\n` +
      `  const tpl = readFileSync(join(repoRoot, ${JSON.stringify(TEMPLATE_TICKET)}), "utf8");\n` +
      `  assert.ok(sop.length > 0 && tpl.length > 0);\n` +
      `});\n`,
  );
  const r = run([copyFile, fixtureFile, servedFile]);
  assert.equal(r.status, 0, `expected exit 0, got ${r.status}; stdout: ${r.stdout}; stderr: ${r.stderr}`);
  for (const f of [copyFile, fixtureFile, servedFile]) {
    assert.ok(!r.stdout.includes(f), `stdout must not name ${f}:\n${r.stdout}`);
  }
});

test("S4 — usage errors exit 2 (no argument; nonexistent path)", async (t) => {
  const usage = (r) => `${r.stderr}\n${r.stdout}`;

  await t.test("no argument", () => {
    const r = run([]);
    assert.equal(r.status, 2, `expected exit 2, got ${r.status}`);
    assert.match(usage(r), /check-doc-reads/, `a usage line naming the script is expected:\n${usage(r)}`);
  });

  await t.test("nonexistent path", () => {
    const missing = path.join(TMP, "does-not-exist", "nope.test.mjs");
    const r = run([missing]);
    assert.equal(r.status, 2, `expected exit 2, got ${r.status}`);
    assert.match(usage(r), /check-doc-reads/, `a usage line naming the script is expected:\n${usage(r)}`);
  });
});

test("S6 — the script's own test reads no document", () => {
  const r = run([SELF]);
  assert.equal(r.status, 0, `expected exit 0, got ${r.status}; stdout: ${r.stdout}; stderr: ${r.stderr}`);
});
