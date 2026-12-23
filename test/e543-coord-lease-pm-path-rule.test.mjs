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

const PM_CLAUSE = "; a span with neither is also a path when the repository tracks a root file of exactly that name";
const PM_RULE = "a span is a path when it contains `/` or ends in an extension";

const REPO_PATH = /[\w.-]+\/[\w.-]+|\b[\w-]+\.(?:md|mjs|js|ts|json|txt|ya?ml)\b/;
const TICKET_ID = /\bE\d+[a-z]?\b/;

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

function served(name) {
  const entry = PROMPT_REGISTRY.find((p) => p.name === name);
  assert.ok(entry, `the ${name} prompt is registered`);
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), `e543-${name}-`));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
}

test("E543 S3 — The PM SOP states the extensionless root file case: the pm prompt's Cut bullet keeps the `/`-or-extension rule and adds pm.cut-path-root, which names no repository path and no ticket id", () => {
  assert.ok(!REPO_PATH.test(PM_CLAUSE), "fixture: pm.cut-path-root holds no repository path");
  assert.ok(!TICKET_ID.test(PM_CLAUSE), "fixture: pm.cut-path-root holds no ticket id");

  const cut = served("pm").split("\n").filter((l) => l.startsWith("- **Cut** —"));
  assert.equal(cut.length, 1, "one Cut bullet is served in the pm prompt");
  const c = cut[0];
  assert.ok(c.includes(PM_RULE), "the Cut bullet still says a span is a path when it contains `/` or ends in an extension");
  assert.ok(c.includes(PM_CLAUSE), "the Cut bullet holds pm.cut-path-root byte for byte");
  assert.ok(c.includes(`(${PM_RULE}${PM_CLAUSE})`), "pm.cut-path-root follows the rule inside the same parenthesis");
});
