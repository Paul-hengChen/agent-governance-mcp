import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const count = (hay, needle) => hay.split(needle).length - 1;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

const WAIT_LIMIT =
  " (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command)";
const WAIT_CLAUSE =
  "wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check)";
const RETRY_ANCHORS = [
  "When GitHub refuses that command with *Pull request is in clean status*",
  "then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human",
];

function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e496-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

test("S1: Stage 6 step 3 holds sop.wait-limit right after the wait clause and still holds the clean-status retry rule", () => {
  const sop = fs.readFileSync(SOP_FILE, "utf8");
  const lines = sop.split("\n");
  const step3 = section(lines, "Stage 6").filter((l) => l.startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create`"));
  assert.equal(step3.length, 1, "## Stage 6 has exactly one step 3 (`gh pr create`) line");
  const line = step3[0];

  assert.ok(line.includes(WAIT_CLAUSE + WAIT_LIMIT), "sop.wait-limit follows the wait clause immediately, on the same line");
  assert.equal(count(sop, WAIT_LIMIT), 1, "sop.wait-limit occurs exactly once in the SOP");
  assert.equal(count(sop, WAIT_CLAUSE), 1, "the wait clause still occurs exactly once in the SOP");
  for (const anchor of RETRY_ANCHORS) assert.ok(line.includes(anchor), `Stage 6 step 3 still holds: ${anchor}`);

  assert.equal(count(composedIntegrator(), WAIT_CLAUSE + WAIT_LIMIT), 1, "the composed integrator prompt carries sop.wait-limit right after the wait clause, once");
});
