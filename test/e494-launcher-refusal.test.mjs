// Coded by @qa-engineer
// Test (T-E494-01) for docs/tickets/E494.md S1 (specs/e486-e494-launcher-refusal.md, Copy / Strings sop.refusal).
// S2 is the full suite (command npm test) with the three re-pinned literals in test/e428-tracker-mirror.test.mjs,
// test/e443b-served-text.test.mjs and test/e466-integrator-sop.test.mjs.
// WHY: the Stage 3 launcher paragraph ended with one unconditional sentence (a refused wave stays hand-started).
// It did not tell a run under a conductor from one without, so an integrator under a conductor read it as
// permission to hand out prompts — the work the conductor exists to remove. The ticket replaces that last
// sentence, on the same line, with the conductor rule: without a conductor the hand-start rule is kept; under a
// conductor a refusal stops the integrator, which asks the human through the conductor's mailbox. The rule is SOP
// text only, at the end of the launcher line, right after the pr-open watch sentence.
// The line is found by its own text (the Stage 3 `**Render**` line holding `**Lane launcher**`), never by a line
// index or a frozen copy of the text before the sentence, so an unrelated edit to the SOP does not turn this test
// red. The served check reads the COMPOSED integrator prompt (what an adopter's integrator receives); the content
// check reads the file, because the prompt build rewrites parts of that line (origin tags). The title starts with
// the scenario id.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOP_FILE = path.join(ROOT, "content", "skill-integrator.md");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));

// FROZEN: Copy / Strings sop.refusal of docs/tickets/E494.md, verbatim.
const REFUSAL =
  "Without a conductor, a wave it refuses stays hand-started: render and hand out the prompts as above. Under a conductor, a refusal stops you: send its reasons and their fixes to the conductor's mailbox as one `type: question`, change no wave the human approved, never propose or start hand-started lanes, and re-run the launcher once the human answers; hand-start a wave only when the human says so in this session, with a Decisions row decided by `human`.";
// The sentence sop.refusal replaces (the old end of the launcher paragraph).
const OLD_SENTENCE = "A wave it refuses stays hand-started: render and hand out the prompts as above.";
// The sentence sop.refusal follows on the launcher line (the end of the pr-open watch), with its one space.
const WATCH_TAIL = "those waiting lanes finish. ";
// The launcher paragraph's lead-in, on the same line.
const LAUNCHER_ANCHOR = "**Lane launcher**:";

/** The composed integrator prompt text, built the way the registered `integrator` prompt builds it. */
function composedIntegrator() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "integrator");
  assert.ok(entry, "the integrator prompt is registered");
  assert.equal(entry.skillFile, "skill-integrator.md");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e494-integrator-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

/** Lines of the `## <name>` section (heading included), up to the next `## ` heading. */
function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

/** The one Stage 3 line that carries the launcher paragraph (the `**Render**` line holding `**Lane launcher**`). */
function launcherLine(lines) {
  const host = section(lines, "Stage 3").filter((l) => l.startsWith("**Render**:") && l.includes("**Lane launcher**:"));
  assert.equal(host.length, 1, "exactly one Stage 3 **Render** line carries the launcher paragraph");
  return host[0];
}

test("S1: the integrator prompt serves sop.refusal at the end of the Stage 3 launcher paragraph, right after the pr-open watch sentence, in place of the old unconditional sentence", () => {
  // Sanity on the frozen literals: the Copy is adopter-portable and keeps the no-conductor rule word for word.
  assert.ok(!BARE_TICKET_RE.test(REFUSAL), "sop.refusal carries no bare ticket id (content/** ships to adopters)");
  assert.ok(REFUSAL.startsWith("Without a conductor, " + OLD_SENTENCE.replace(/^A /, "a ")), "sanity: sop.refusal keeps the old hand-start rule for runs without a conductor");

  // Served text: what an integrator actually reads. The launcher paragraph ends with sop.refusal, once, and the
  // old unconditional sentence is gone.
  const served = composedIntegrator();
  const servedLine = launcherLine(served.split("\n"));
  assert.ok(servedLine.endsWith(" " + REFUSAL), "served launcher paragraph ends with sop.refusal, one space after the previous sentence");
  assert.equal(count(served, REFUSAL), 1, "sop.refusal occurs exactly once in the composed prompt");
  assert.equal(count(served, OLD_SENTENCE), 0, "the old unconditional refused-wave sentence is no longer served");

  // Content file: the same line ends with sop.refusal, right after the pr-open watch sentence it follows, and
  // still holds the launcher paragraph's lead-in; nothing follows sop.refusal on the line.
  const sop = fs.readFileSync(SOP_FILE, "utf-8");
  const line = launcherLine(sop.split("\n"));
  assert.ok(line.endsWith(" " + REFUSAL), "content launcher paragraph ends with sop.refusal");
  assert.ok(line.endsWith(WATCH_TAIL + REFUSAL), "sop.refusal follows the pr-open watch sentence on the line");
  assert.ok(line.includes(LAUNCHER_ANCHOR), "the line still holds the launcher paragraph");
  assert.equal(count(sop, REFUSAL), 1, "sop.refusal occurs exactly once in the content file");
  assert.equal(count(sop, OLD_SENTENCE), 0, "the old unconditional refused-wave sentence is replaced");
});
