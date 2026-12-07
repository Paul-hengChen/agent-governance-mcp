// Coded by @qa-engineer
// E538 (specs/e538-no-doc-reads-guard.md): no test file may read a repository document.
// Runs scripts/check-doc-reads.mjs on test/ (S1) and on a temp dir with one offending file (S2).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Runs the doc-read check on every *.test.mjs in dir, with the repository root as cwd. */
function checkDir(dir) {
  const files = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".test.mjs"))
    .sort()
    .map((name) => path.join(dir, name));
  assert.ok(files.length > 0, `no *.test.mjs files in ${dir}`);
  return spawnSync(process.execPath, ["scripts/check-doc-reads.mjs", ...files], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
}

test("S1 — no test file reads a document", () => {
  const res = checkDir(path.join(REPO_ROOT, "test"));
  assert.equal(res.status, 0, `check-doc-reads reported offenders:\n${res.stdout}${res.stderr}`);
});

test("S2 — a test file that reads a document fails the check and is named", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "e538-doc-reads-"));
  try {
    // Joined pieces keep a literal document path out of this file, so S1 stays green.
    const target = ["\"do" + "cs\"", "\"ins" + "tall." + "md\""].join(", ");
    const source = [
      'import { readFileSync } from "node:fs";',
      'import * as path from "node:path";',
      `readFileSync(path.join(process.cwd(), ${target}), "utf8");`,
      "",
    ].join("\n");
    const offender = path.join(dir, "offender.test.mjs");
    fs.writeFileSync(offender, source);

    const res = checkDir(dir);
    assert.equal(res.status, 1, `expected exit 1, got ${res.status}:\n${res.stdout}${res.stderr}`);
    assert.ok(res.stdout.includes(offender), `stdout does not name ${offender}:\n${res.stdout}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
