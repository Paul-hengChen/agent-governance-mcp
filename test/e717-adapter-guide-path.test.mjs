import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AGC_INIT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agc-init.mjs");
const GUIDE = "docs/install.md";

function guideLines(t, adapter, claudeFile) {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), "e717-guide-path-"));
  t.after(() => fs.rmSync(repo, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: repo });
  const run = spawnSync(process.execPath, [AGC_INIT, "init", `--adapter=${adapter}`], { cwd: repo, encoding: "utf-8" });
  assert.equal(run.status, 0, run.stderr);
  return [claudeFile, "AGENTS.md", ".antigravityrules"].flatMap((file) =>
    fs.readFileSync(path.join(repo, file), "utf-8").split("\n")
      .filter((line) => line.includes(GUIDE))
      .map((line) => ({ file, line })),
  );
}

test("S12: the files agc init writes say that docs/install.md is in the agent-governance-mcp repository", (t) => {
  for (const [adapter, claudeFile] of [["shared", "CLAUDE.md"], ["local", "CLAUDE.local.md"]]) {
    const named = guideLines(t, adapter, claudeFile);
    assert.ok(named.some(({ file }) => file === claudeFile), `${claudeFile} names ${GUIDE}`);
    for (const { file, line } of named) {
      assert.match(line, /agent-governance-mcp repository/, `${file} names ${GUIDE} without its repository`);
    }
  }
});
