import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole, composeConstitution, stripRationale, stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));

const count = (hay, needle) => hay.split(needle).length - 1;

const NEW_PAREN = "(`status != PASS`; `Blocked` counts as held, except a batch stop (`blocking_reason` starting `stopped — `))";

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

function servedTeamwork() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "teamwork");
  assert.ok(entry, "the teamwork prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e517-s1-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

test("E517 S1: the served coordinator SOP names the batch-stop exception — the teamwork prompt's Feature lease paragraph holds coord.lease-batch-stop exactly once", () => {
  const served = servedTeamwork();
  assert.equal(count(served, NEW_PAREN), 1, "the served teamwork prompt holds coord.lease-batch-stop exactly once");
  const para = served.split("\n").filter((l) => l.includes("**Feature lease**") && l.includes("`FEATURE_LEASE_HELD`"));
  assert.equal(para.length, 1, "one Feature lease paragraph is served");
  assert.equal(count(para[0], NEW_PAREN), 1, "the Feature lease paragraph holds coord.lease-batch-stop");
  assert.ok(para[0].includes("`FEATURE_LEASE_HELD`"), "the paragraph still names FEATURE_LEASE_HELD");
  const skill = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), (f) => read("content", f));
  assert.equal(count(skill, NEW_PAREN), 1, "the composed coordinator skill holds coord.lease-batch-stop exactly once");
});

const BUDGET = path.join("test", "context-budget.test.mjs");
const TEAMWORK_TITLE = /^test\("AC8\/AC-P2-7: teamwork coordinator bundle/m;
const approxTokens = (t) => Math.ceil(t.length / 4);
const SEP = "\n\n---\n\n";
const stripFrontmatter = (s) => (s.startsWith("---") ? s.slice(s.indexOf("---", 3) + 3).trimStart() : s);

function measureTeamwork() {
  const body = stripFrontmatter(composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), (f) => read("content", f)));
  return approxTokens(stripRationale(stripOriginTags(composeConstitution({ chain: true, design: true }))) + SEP + stripRationale(stripOriginTags(body)));
}

test("E517 S3: the coordinator bundle cap moves by the measured amount only — title cap = assertion cap = re-measured size", () => {
  const src = read(BUDGET);
  const m = TEAMWORK_TITLE.exec(src);
  assert.ok(m, "the teamwork bundle test is in test/context-budget.test.mjs");
  const next = src.indexOf("\ntest(", m.index + 1);
  const body = src.slice(m.index, next < 0 ? src.length : next);
  const asserted = [...body.matchAll(/assert\.ok\(bundle <= (\d+),/g)].map((x) => Number(x[1]));
  assert.equal(asserted.length, 1, "one `bundle <= N` cap assertion");
  const titleCap = /≤\s*(\d+)\s*~tok/.exec(body.split("\n")[0]);
  assert.ok(titleCap, "the test title names its cap as `≤ N ~tok`");
  assert.equal(Number(titleCap[1]), asserted[0], "the title and the assertion name the same cap");
  const measured = measureTeamwork();
  assert.equal(asserted[0], measured, `the cap is the re-measured size (${measured} ~tok), zero headroom`);
});
