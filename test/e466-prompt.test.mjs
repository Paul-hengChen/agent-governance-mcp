import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const DESCRIPTION =
  "Conductor — open a fresh integrator session for each wave of an approved fan-out manifest, check its wave-done report, close it. Human-started; writes no handoff state.";
const FIRST_12 = ["sr-engineer", "pm", "qa-engineer", "teamwork", "teamwork-lite", "architect", "code-reviewer", "integrator"];

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});
function mkWs() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e466-prompt-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

async function composedConductor() {
  const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
  setActiveStorage(new FileHandoffStorage());
  return buildPromptForRole("skill-conductor.md", DESCRIPTION, mkWs()).messages[0].content.text;
}

const PLACEHOLDER = "<agc install>";
const served = (s) => s.split(PLACEHOLDER).join(ROOT);

function sopFile() {
  const p = path.join(ROOT, "content", "skill-conductor.md");
  assert.ok(fs.existsSync(p), "content/skill-conductor.md exists");
  return fs.readFileSync(p, "utf-8");
}

function spawnAndAwait(messages, targetId, waitMs = 30000) {
  return new Promise((resolve) => {
    const p = spawn("node", [path.join(ROOT, "dist", "index.js")], { stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let settled = false;
    const finish = (msg) => {
      if (settled) return;
      settled = true;
      clearTimeout(ceiling);
      p.kill();
      resolve(msg ?? null);
    };
    p.stdout.on("data", (d) => {
      stdout += d.toString();
      for (const line of stdout.split("\n")) {
        if (!line.trim()) continue;
        try {
          const msg = JSON.parse(line);
          if (msg && msg.id === targetId) {
            finish(msg);
            return;
          }
        } catch {
        }
      }
    });
    p.stderr.on("data", () => {});
    p.on("close", () => finish(null));
    for (const m of messages) p.stdin.write(JSON.stringify(m) + "\n");
    const ceiling = setTimeout(() => finish(null), waitMs);
  });
}
const INIT = { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "qa-test", version: "0" } } };

test("S1: the prompt list holds conductor tenth, followed by ticket-reviewer, and tw_switch_role rejects conductor as a role", async () => {
  const { PROMPT_REGISTRY, TOOL_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));

  assert.equal(PROMPT_REGISTRY.length, 11, "eleven prompts");
  assert.equal(PROMPT_REGISTRY.at(-1).name, "ticket-reviewer", "ticket-reviewer follows conductor");
  assert.deepEqual(PROMPT_REGISTRY.slice(0, 9).map((e) => e.name), [...FIRST_12, "spec-workshop"], "the first nine untouched, in order");
  assert.deepEqual(PROMPT_REGISTRY[9], {
    name: "conductor",
    description: DESCRIPTION,
    skillFile: "skill-conductor.md",
    arguments: PROMPT_REGISTRY[0].arguments,
  });
  assert.deepEqual(PROMPT_REGISTRY[9].arguments.map((a) => a.name), ["workspace_path"]);

  const list = await spawnAndAwait([INIT, { jsonrpc: "2.0", method: "notifications/initialized" }, { jsonrpc: "2.0", id: 2, method: "prompts/list" }], 2);
  assert.ok(list && list.result, `received prompts/list response: ${JSON.stringify(list).slice(0, 200)}`);
  assert.equal(list.result.prompts.length, PROMPT_REGISTRY.length, "prompts/list returns every registered prompt");
  const entry = list.result.prompts.find((x) => x.name === "conductor");
  assert.ok(entry, "conductor listed");
  assert.equal(entry.description, DESCRIPTION);

  const sw = TOOL_REGISTRY.find((t) => t.name === "tw_switch_role");
  assert.ok(sw, "tw_switch_role registered");
  assert.ok(!sw.inputSchema.properties.role.enum.includes("conductor"), "advertised role enum excludes conductor");
  const rejects = async (role) => {
    try {
      const r = await sw.run({ workspace_path: mkWs(), role });
      return r.isError === true;
    } catch {
      return true;
    }
  };
  assert.equal(await rejects("conductor"), true, "tw_switch_role rejects role conductor");
  assert.equal(await rejects("pm"), false, "control: a real role is accepted");
  assert.ok(!/conductor/.test(read("tools", "role.ts")), "tools/role.ts does not mention conductor");
  assert.ok(!/conductor/.test(read("tools", "transitions.ts")), "tools/transitions.ts does not mention conductor");

  const ts = read("prompts", "conductor.ts");
  assert.match(ts, /buildPromptForRole\(\s*\n?\s*"skill-conductor\.md"/, "thin buildPromptForRole wrapper over skill-conductor.md");
});

test("S2: the composed conductor prompt states the loop (fan-out <record> first, 接手 <manifest> + wave later, notify and stop after the last wave, never another manifest) and the SOP has no tw_update_state", async () => {
  const sop = sopFile();
  assert.match(sop, /^---\nrecommended_model: opus\n---\n/, "frontmatter recommended_model: opus");

  const text = await composedConductor();
  assert.ok(text.includes("# Skill: conductor"), "the composed prompt carries the SOP body");
  const body = sop.replace(/^---\n[\s\S]*?\n---\n/, "");
  for (const para of body.split("\n\n").map((p) => p.trim()).filter(Boolean)) {
    assert.ok(text.includes(served(para)), `composed prompt carries the SOP paragraph (install path filled): ${para.slice(0, 80)}`);
  }
  assert.ok(sop.includes(PLACEHOLDER), "the SOP file itself keeps the <agc install> placeholder");
  assert.ok(!text.includes(PLACEHOLDER), "the served prompt carries no unfilled <agc install>");
  assert.ok(text.includes(`node ${ROOT}/scripts/conductor.mjs <command>`), "the served Tool calls line names this install's conductor script");

  assert.ok(text.includes("gives it the path of an approved discussion record"), "starts from an approved discussion record");
  assert.ok(text.includes("`conductor.mjs open --record <discussion record>`: it opens the first integrator window and sends the integrator prompt line followed by `fan-out <record>`"), "first integrator opened with fan-out <record>");
  const nextIntegrator = text.split("\n").filter((l) => l.includes("the next wave's integrator") && l.includes("`接手 <manifest>，開始第 <n> 波次`"));
  assert.ok(nextIntegrator.length >= 1, "later integrators opened with 接手 <manifest> and the wave number");
  assert.ok(text.includes("notify the human that every wave of the manifest is done, and stop"), "after the last wave: notify the human and stop");
  assert.ok(text.includes("Never start another manifest: a new manifest always needs the human."), "never starts another manifest");

  assert.equal(count(sop, "tw_update_state"), 0, "the conductor SOP contains no tw_update_state string");
  assert.ok(sop.includes("It writes no handoff state"), "the SOP states it writes no handoff state");

  assert.ok(!BARE_TICKET_RE.test(sop), "no bare ticket id in the served SOP");
  assert.ok(!BARE_TICKET_RE.test(DESCRIPTION), "no bare ticket id in the prompt description");
});

test("S7: the conductor SOP wakes the paused integrator and paused-stopped lanes after its own automatic continue, and paused-weekly lanes only after the human says the weekly limit reset", async () => {
  const sop = sopFile();
  const text = await composedConductor();
  const lines = sop.split("\n");
  const at = lines.indexOf("## Usage limits");
  assert.ok(at >= 0, "## Usage limits section present");
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  const section = lines.slice(at, end < 0 ? lines.length : end).join("\n");

  assert.ok(section.includes("After the conductor's own automatic continue following a session-limit reset"), "the trigger is the conductor's own automatic continue after a session-limit reset");
  assert.ok(section.includes("wake the paused integrator (`conductor.mjs wake`)"), "wakes the paused integrator");
  assert.ok(section.includes("re-run the launcher (`node <agc install>/scripts/lane-launch.mjs <manifest>`) to wake `paused-stopped` lanes"), "re-runs the launcher to wake paused-stopped lanes");
  assert.ok(section.includes("After the human says the weekly limit has reset, also wake `paused-weekly` lanes with the launcher's weekly-wake option (`lane-launch.mjs <manifest> --wake-weekly`)"), "paused-weekly lanes woken with --wake-weekly after the human's word");
  assert.ok(section.indexOf("paused-stopped") < section.indexOf("paused-weekly"), "session-limit wake stated before the weekly wake");
  assert.ok(text.includes(served(section.split("\n").slice(2).join("\n").trim())), "the composed prompt serves the Usage limits text (install path filled)");
  assert.ok(text.includes(`re-run the launcher (\`node ${ROOT}/scripts/lane-launch.mjs <manifest>\`) to wake \`paused-stopped\` lanes`), "served: the launcher re-run names this install's script");
  assert.ok(!BARE_TICKET_RE.test(section), "no bare ticket id in the served section");
});
