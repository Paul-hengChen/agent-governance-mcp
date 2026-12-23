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
  const { fence } = briefTemplate(servedTeamwork());
  const lines = fence.split("\n");
  const hits = lines.filter((l) => l.startsWith(`${LABEL}:`));
  assert.equal(hits.length, 1, `the template fence holds exactly one line starting \`${LABEL}:\` — found ${hits.length}`);
  const line = hits[0];
  assert.ok(line.includes(MANIFEST), `the ${LABEL} line names ${MANIFEST}`);
  assert.ok(line.includes(NO_NEW_TEST), `the ${LABEL} line names ${NO_NEW_TEST}`);
  assert.match(line, /delete-only/i, `the ${LABEL} line mentions delete-only tickets`);
  const at = lines.indexOf(line);
  assert.ok(at > 0 && lines[at - 1].startsWith(`${PLACEMENT_LABEL}:`),
    `the ${LABEL} line sits directly after the \`${PLACEMENT_LABEL}:\` line`);
});

test("E593 S2: the line is for qa-engineer dispatches only — the prose sentence after the fence that names the `Red-test manifest` line contains `ONLY when` and `qa-engineer`", () => {
  const { prose } = briefTemplate(servedTeamwork());
  const sentences = prose.split(/(?<=\.)\s+/);
  const named = sentences.filter((s) => s.includes(LABEL));
  assert.ok(named.length >= 1, `a sentence in the prose after the fence names the \`${LABEL}\` line`);
  const rule = named.find((s) => /ONLY when/.test(s) && /qa-engineer/.test(s));
  assert.ok(rule, `the sentence naming the \`${LABEL}\` line contains \`ONLY when\` and \`qa-engineer\` — got: ${named.join(" | ")}`);
});
