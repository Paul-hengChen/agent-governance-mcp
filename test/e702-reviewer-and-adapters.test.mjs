import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC = path.join(ROOT, "bin", "agc-init.mjs");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");

const SEP = "\n\n---\n\n";

const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function mkTmp() {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e702-new-")));
  made.push(dir);
  return dir;
}

async function servedSops(promptName, role, host) {
  const ws = mkTmp();
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, "e702-probe", "In_Progress", [], []);
  const config = host === undefined ? { schema_version: 2 } : { schema_version: 2, host };
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(config));
  const entry = PROMPT_REGISTRY.find((p) => p.name === promptName);
  assert.ok(entry, `the ${promptName} prompt is registered`);
  const text = buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  const at = text.indexOf(SEP);
  assert.ok(at > 0, "the prompt holds the constitution and the SOP");
  return [
    { label: `${promptName} prompt, host ${host}`, sop: text.slice(at + SEP.length) },
    { label: `tw_switch_role ${role}, host ${host}`, sop: JSON.parse(switchRole(role, ws)).sop },
  ];
}

function onlyLine(text, start, label) {
  const found = text.split("\n").filter((l) => l.startsWith(start));
  assert.equal(found.length, 1, `${label}: exactly one line starts with: ${start}`);
  return found[0];
}

function says(text, phrases, label) {
  for (const p of phrases) assert.ok(text.includes(p), `${label}: must say: ${p}`);
}

test("S4: the reviewer's SOP turns away the conversation that built the change, also on the human's order", async () => {
  for (const host of ["claude-code", undefined]) {
    for (const { label, sop } of await servedSops("code-reviewer", "code-reviewer", host)) {
      const rule = onlyLine(sop, "- **Clean context**", label);
      const at = rule.indexOf("WHEN this conversation built or edited the change → DO STOP before step 2");
      assert.ok(at >= 0, `${label}: a conversation that built or edited the change stops before the claim`);
      onlyLine(sop, "2. **Claim review**", label);
      says(rule.slice(at), [
        "also when the human orders the review here",
        "an opinion in chat is fine",
        "write no report, verdict or state",
        "hand the review to a new subagent that does not inherit this conversation or, where the host can open none, ask for a new session in the same directory",
      ], label);
    }

    for (const { label, sop } of await servedSops("teamwork", "coordinator", host)) {
      const row = onlyLine(sop, "| no independent judge for the review", label);
      says(row, ["The builder of a change MUST NOT author its verdict or PASS (builder ≠ judge, §3), not even on the human's order"], label);
    }
  }
});

test("S5: agc init in an empty repository writes adapters whose dispatch line keeps the review out of the building conversation", () => {
  const repo = mkTmp();
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: repo });
  const run = spawnSync(process.execPath, [AGC, "init"], { cwd: repo, encoding: "utf-8" });
  assert.equal(run.status, 0, `agc init exits 0 (stderr: ${run.stderr})`);

  for (const file of ["AGENTS.md", ".antigravityrules"]) {
    const line = onlyLine(fs.readFileSync(path.join(repo, file), "utf-8"), "- Subagent dispatch:", file);
    says(line, [
      "when this tool can open subagents, the coordinator runs each role step in a new one that does not inherit its conversation.",
      "When it cannot, switch roles with `tw_switch_role` in the same context, but never review in the conversation that built the change",
      "ask the human for a new session, which starts the `code-reviewer` prompt or, without MCP prompts, calls `tw_switch_role(\"code-reviewer\")`",
    ], file);
    assert.doesNotMatch(
      line,
      /not available|unavailable|unverified|not supported|unsupported|has no subagent|(?:codex|antigravity) (?:can|has|does)/i,
      `${file}: the line does not say whether the tool has subagents`,
    );
  }
});
