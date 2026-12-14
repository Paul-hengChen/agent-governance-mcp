// Coded by @qa-engineer
// E593 (docs/tickets/E593.md, specs/e593-red-test-manifest-brief.md): the coordinator's Dispatch Brief Template
// carries a `Red-test manifest:` line, so a Task-dispatched qa-engineer is reminded, at the moment it is briefed,
// to leave the red-test manifest or the no-new-test record. Without one of the two files the server rejects
// sr-engineer's first write on the qa-engineer -> sr-engineer hand-off (the bug-fix reproduction check), the most
// frequent rejection after v5. S1 and S2 are tested here; S3 and S4 are command-verified by the existing
// context-budget, served-text and skill-manifest suites.
//
// Resident-test hygiene: later lanes edit coord-02. Nothing here pins a line number, the full line wording or a
// cap: the label `Red-test manifest` and the two file names are fixed by the ticket, the rest is the builder's.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const LABEL = "Red-test manifest";
const MANIFEST = "qa_reports/expected-red_<feature>.txt";
const NO_NEW_TEST = "qa_reports/no-new-test_<feature>.txt";
const PLACEMENT_LABEL = "Test-file placement";
const FENCE = "````";

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

/**
 * The `teamwork` prompt text as the server serves it to the Claude Code host. coord-02 is a host:claude-code
 * segment (prompts/skill-manifest.ts), composed in only when the workspace config declares that host.
 */
function servedTeamwork() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "teamwork");
  assert.ok(entry, "the teamwork prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e593-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ host: "claude-code" }));
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

/**
 * Split the served prompt around the Dispatch Brief Template fence: the fenced body, and the paragraph that
 * follows the closing fence (the fill-instructions prose where the target-conditional rules live).
 */
function briefTemplate(served) {
  const head = served.indexOf("**Dispatch Brief Template**");
  assert.ok(head >= 0, "the served coordinator prompt holds the Dispatch Brief Template");
  const open = served.indexOf(FENCE, head);
  assert.ok(open >= 0, "the Dispatch Brief Template opens a fence");
  const bodyStart = served.indexOf("\n", open) + 1;
  const close = served.indexOf(FENCE, bodyStart);
  assert.ok(close > bodyStart, "the Dispatch Brief Template fence is closed");
  const fence = served.slice(bodyStart, close);
  assert.ok(fence.includes("Assignment:"), "sanity: located the Dispatch Brief Template fence");
  const rest = served.slice(close + FENCE.length).replace(/^[^\n]*\n/, "").replace(/^\s+/, "");
  const blank = rest.search(/\n\s*\n/);
  const prose = blank < 0 ? rest : rest.slice(0, blank);
  assert.ok(prose.length > 0, "a prose paragraph follows the fence");
  return { fence, prose };
}

test("E593 S1: the template carries the manifest line — a `Red-test manifest:` line in the Dispatch Brief Template fence names both qa_reports files and delete-only tickets", () => {
  // WHY: qa-engineer is Task-dispatched with only its brief. If the brief never names the two files, qa-engineer
  // hands off without either and the server rejects sr-engineer's first write. The line must name BOTH files
  // (either one satisfies the check) and say delete-only tickets are included, because a ticket that only deletes
  // code still needs the no-new-test record.
  const { fence } = briefTemplate(servedTeamwork());
  const lines = fence.split("\n");
  const hits = lines.filter((l) => l.startsWith(`${LABEL}:`));
  assert.equal(hits.length, 1, `the template fence holds exactly one line starting \`${LABEL}:\` — found ${hits.length}`);
  const line = hits[0];
  assert.ok(line.includes(MANIFEST), `the ${LABEL} line names ${MANIFEST}`);
  assert.ok(line.includes(NO_NEW_TEST), `the ${LABEL} line names ${NO_NEW_TEST}`);
  assert.match(line, /delete-only/i, `the ${LABEL} line mentions delete-only tickets`);
  // Placement fixed by the scope cut: directly after the Test-file placement line, its qa-engineer sibling.
  const at = lines.indexOf(line);
  assert.ok(at > 0 && lines[at - 1].startsWith(`${PLACEMENT_LABEL}:`),
    `the ${LABEL} line sits directly after the \`${PLACEMENT_LABEL}:\` line`);
});

test("E593 S2: the line is for qa-engineer dispatches only — the prose sentence after the fence that names the `Red-test manifest` line contains `ONLY when` and `qa-engineer`", () => {
  // WHY: the line tells the reader to write qa_reports files before handing off to sr-engineer. In a brief to any
  // other role it is a misplaced instruction, so the fill-instructions prose must make it target-conditional on a
  // qa-engineer dispatch, the same form the Test-file placement rule uses.
  const { prose } = briefTemplate(servedTeamwork());
  const sentences = prose.split(/(?<=\.)\s+/);
  const named = sentences.filter((s) => s.includes(LABEL));
  assert.ok(named.length >= 1, `a sentence in the prose after the fence names the \`${LABEL}\` line`);
  const rule = named.find((s) => /ONLY when/.test(s) && /qa-engineer/.test(s));
  assert.ok(rule, `the sentence naming the \`${LABEL}\` line contains \`ONLY when\` and \`qa-engineer\` — got: ${named.join(" | ")}`);
});
