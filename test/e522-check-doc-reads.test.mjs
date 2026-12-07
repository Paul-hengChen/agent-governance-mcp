// Coded by @qa-engineer
// Tests (T-E522-01) for ticket E522, scenarios S1-S4 and S6: scripts/check-doc-reads.mjs, the static
// scanner that lists the test files which read a repository document. Editing a document must never turn
// a test red again (R11); this script is the check that stops new document reads (R13). The tests drive
// only its command-line interface: exit 1 plus one line per offending file naming the file and each
// document it reads, exit 0 when no named file reads a document, exit 2 with a usage line on a usage error.
//
// S6 constraint: this file is itself scanned (S6) and must come out clean. So every document path below is
// assembled at run time from fragments plus an extension built from char codes; no document-extension
// literal appears anywhere in this source, and this file reads no file at all. The fake test files the
// scenarios need are written into mkdtemp directories and passed to the script as arguments.
// S5 is not a test here: its verification reads ticket files, which would itself be a document read.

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

// The document extension, built from char codes so no literal of it sits in this source (S6).
const EXT = String.fromCharCode(46, 109, 100);
/** A repository-relative document path, e.g. doc("docs", "install") -> "docs/" + "install" + EXT. */
const doc = (...parts) => parts.join("/") + EXT;

// Git-tracked files of this repository, named in the fake test files' source text.
const INSTALL = doc("docs", "install"); // a document (under docs/)
const CONFIG = doc("docs", "config"); // a document (under docs/)
const CLAUDE = doc("CLAUDE"); // a document (repository root)
const CONTENT_PM = doc("content", "skill-pm"); // served text: not a document
const TEMPLATE_TICKET = doc("templates", "ticket"); // served text: not a document
const FIXTURE = doc("test", "fixtures", "e125c-frozen", "primary-tasks"); // a fixture (R28): not a document

// The exec call name of the S2 git fake, interpolated so this source holds no literal git-exec call:
// test/render-structure.test.mjs (T-E77-02) scans every test/ file for `git show` invocations, and the
// fake's call is text written to a temp file, not a call this file makes.
const EXEC_FILE_SYNC = ["execFile", "Sync"].join("");

let n = 0;
/** Writes a fake test file into its own mkdtemp subdirectory and returns its absolute path. */
function fakeTest(name, source) {
  const dir = path.join(TMP, `d${n++}`);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, name);
  fs.writeFileSync(file, source);
  return file;
}

/** The import block every fake test file opens with, as a real repository test would. */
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

/** True when one stdout line names both the offending file and the document it reads. */
function lineNames(stdout, file, document) {
  return stdout.split("\n").some((line) => line.includes(file) && line.includes(document));
}

test("S1 — a direct read under the repository root is reported", () => {
  // A readFileSync on a path joined from the repository root pins a real document's text: the
  // exact form R11 forbids, so the script must name both the file and the document.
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
  // Indirection does not launder a document read: a local helper that joins the repository root, and
  // `git show HEAD:<doc>`, both make the test depend on the document's committed text.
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
  // Precision matters as much as recall: a test that writes its own copy into a temp dir, a frozen
  // fixture under test/fixtures/ (R28) and the served text under content/ and templates/ are not
  // document reads, and flagging them would push the next wave to delete legitimate tests.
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
  // The exit-code convention of scripts/check-tickets.mjs: 2 means the run itself was wrong, so a
  // caller (E538's guard test, a lane's own check) never mistakes a typo for a clean result.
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
  // The guard's own test must obey the rule it enforces, or E538 would flag it on day one.
  const r = run([SELF]);
  assert.equal(r.status, 0, `expected exit 0, got ${r.status}; stdout: ${r.stdout}; stderr: ${r.stderr}`);
});
