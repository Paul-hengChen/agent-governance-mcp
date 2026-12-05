// Coded by @qa-engineer
// Test (T-E496-01) for docs/tickets/E496.md S1 (specs/e486-e496-checks-wait.md, Copy / Strings sop.wait-limit).
// S2 is the full suite (command npm test) with the re-pinned literals in test/e428-tracker-mirror.test.mjs and
// test/e472-integrator-merge.test.mjs.
// WHY: when GitHub refuses `gh pr merge --auto --merge` with "Pull request is in clean status", Stage 6 step 3 of
// the integrator SOP has the integrator wait until the pull request's checks have started, then retry once. That
// wait had no limit: on a base branch that requires no check it never ends and the conductor never receives a
// wave-done report. The wait now lasts at most 10 minutes; with no check started by then the integrator stops,
// tells the human, and runs no merge command. The limit is inserted in place, on the same line, right after the
// wait clause. Step 3 is found by its own text prefix in `## Stage 6` and must still carry the clean-status retry
// rule around the limit (E511d: no line count, no frozen before-text, so an unrelated edit elsewhere in the SOP
// leaves this test green).
// The line checks read the content file; one check reads the COMPOSED integrator prompt (what an adopter's
// integrator actually receives). The title starts with its scenario id.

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

// FROZEN: Copy / Strings of docs/tickets/E496.md, verbatim. Starts with one space.
const WAIT_LIMIT =
  " (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command)";
// The wait clause sop.wait-limit follows (ticket Copy / Strings placement).
const WAIT_CLAUSE =
  "wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check)";
// Rule anchors of the clean-status retry around the wait (E511d, R3): step 3 must still carry these sentences.
const RETRY_ANCHORS = [
  "When GitHub refuses that command with *Pull request is in clean status*",
  "then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human",
];

/** Lines of the `## <name>` section (heading included), up to the next `## ` heading. */
function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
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
  // Re-pinned by E492 (specs/e486-e492-stage6-any-host.md sop.host-first): step 3 now starts with sop.host-first; was "3. `gh pr create`".
  const step3 = section(lines, "Stage 6").filter((l) => l.startsWith("3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `gh pr create`"));
  assert.equal(step3.length, 1, "## Stage 6 has exactly one step 3 (`gh pr create`) line");
  const line = step3[0];

  // The limit sits right after the wait clause, on the same line.
  assert.ok(line.includes(WAIT_CLAUSE + WAIT_LIMIT), "sop.wait-limit follows the wait clause immediately, on the same line");
  assert.equal(count(sop, WAIT_LIMIT), 1, "sop.wait-limit occurs exactly once in the SOP");
  assert.equal(count(sop, WAIT_CLAUSE), 1, "the wait clause still occurs exactly once in the SOP");
  // The rest of the clean-status rule: the refusal it answers and the single retry after the wait.
  for (const anchor of RETRY_ANCHORS) assert.ok(line.includes(anchor), `Stage 6 step 3 still holds: ${anchor}`);

  // What an adopter's integrator receives carries the new step once.
  assert.equal(count(composedIntegrator(), WAIT_CLAUSE + WAIT_LIMIT), 1, "the composed integrator prompt carries sop.wait-limit right after the wait clause, once");
});
