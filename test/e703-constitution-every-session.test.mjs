import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { FileHandoffStorage } = await import(pathToFileURL(path.join(ROOT, "dist/tools/storage.js")).href);

const FEATURE = "e703-probe";
const SEP = "\n\n---\n\n";
const OMISSION_LINE = "constitution already in context via hook — omitted";
const MARKER_REL = path.join(".current", ".agc-hook-marker.json");
const CHAIN_SECTION = /^### 3\.1 /m;
const DESIGN_SECTION = /^### 3\.2 /m;
const SECURITY_SECTION = /^## 6\. /m;
const OVERRIDDEN = "const-15-core-tail.md";
const OVERRIDE =
  "## 5. Override probe\n\nThe override names <agc install>/docs.<!-- origin:start --> (v0)<!-- origin:end -->" +
  "<!-- rationale:start --> A reason nobody needs.<!-- rationale:end -->\n";
const PROMPT_OF_ROLE = {
  "pm": "pm",
  "sr-engineer": "sr-engineer",
  "code-reviewer": "code-reviewer",
  "qa-engineer": "qa-engineer",
  "architect": "architect",
  "coordinator": "teamwork",
  "ticket-reviewer": "ticket-reviewer",
  "spec-workshop": "spec-workshop",
};
const ROLES = Object.keys(PROMPT_OF_ROLE);

const made = [];
after(() => {
  for (const d of made.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

function emptyWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e703-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"));
  return ws;
}

async function workspace({ design = false } = {}) {
  const ws = emptyWorkspace();
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"));
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}

async function withServer(use) {
  const child = spawn(process.execPath, [path.join(ROOT, "dist", "index.js")], { stdio: ["pipe", "pipe", "ignore"] });
  const waiting = new Map();
  let nextId = 0;
  let buffered = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (chunk) => {
    buffered += chunk;
    const lines = buffered.split("\n");
    buffered = lines.pop();
    for (const line of lines.filter((l) => l.trim())) {
      const msg = JSON.parse(line);
      waiting.get(msg.id)?.resolve(msg);
      waiting.delete(msg.id);
    }
  });
  child.on("close", (code) => {
    for (const { reject } of waiting.values()) reject(new Error(`the server stopped with code ${code}`));
  });
  const send = (msg) => child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...msg })}\n`);
  const request = async (method, params) => {
    const id = ++nextId;
    let timer;
    const answer = new Promise((resolve, reject) => {
      waiting.set(id, { resolve, reject });
      timer = setTimeout(() => reject(new Error(`no answer to ${method} in 30 s`)), 30_000);
    });
    send({ id, method, params });
    try {
      const msg = await answer;
      assert.ok(msg.result, `${method} must succeed, got: ${JSON.stringify(msg.error)}`);
      return msg.result;
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    await request("initialize", {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "e703-test", version: "0" },
    });
    send({ method: "notifications/initialized" });
    return await use({
      listTools: async () => (await request("tools/list", {})).tools,
      prompt: async (name, ws) =>
        (await request("prompts/get", { name, arguments: { workspace_path: ws } })).messages[0].content.text,
      switchRole: async (role, ws) => {
        const result = await request("tools/call", {
          name: "tw_switch_role",
          arguments: { workspace_path: ws, role },
        });
        assert.ok(!result.isError, `tw_switch_role(${role}) must succeed, got: ${result.content[0].text}`);
        return result.content[0].text;
      },
    });
  } finally {
    child.kill();
  }
}

const filledLines = (text) => text.split("\n").map((l) => l.trimEnd()).filter(Boolean);

function shippedConstitution({ chain }) {
  const dir = path.join(ROOT, "content");
  const text = fs.readdirSync(dir)
    .filter((f) => /^const-\d+-.*\.md$/.test(f) && !f.includes("-design-") && (chain || !f.includes("-chain-")))
    .sort()
    .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
    .join("");
  return filledLines(
    text
      .replace(/<!-- (origin|rationale):start -->[\s\S]*?<!-- \1:end -->/g, "")
      .replaceAll("<agc install>", ROOT),
  );
}

function split(text, label) {
  const at = text.indexOf(SEP);
  assert.ok(at > 0, `${label}: a separator stands between the constitution and the SOP`);
  return { constitution: text.slice(0, at), rest: text.slice(at + SEP.length) };
}

function assertWholeConstitution(text, label, { chain = true } = {}) {
  assert.ok(!text.includes(OMISSION_LINE), `${label}: must not hold the omission line`);
  const { constitution } = split(text, label);
  assert.equal(CHAIN_SECTION.test(constitution), chain, `${label}: section 3.1 is ${chain ? "present" : "absent"}`);
  assert.match(constitution, SECURITY_SECTION, `${label}: section 6 is present`);
  assert.deepEqual(filledLines(constitution), shippedConstitution({ chain }), `${label}: every line of the constitution is there`);
}

const tree = (dir) => fs.readdirSync(dir, { recursive: true }).map(String).sort();

test("S1: a second prompt in the same server process has the whole constitution, because the conversation that asks may be a new one", async () => {
  const ws = await workspace();
  await withServer(async (server) => {
    for (const nth of ["first", "second"]) {
      assertWholeConstitution(await server.prompt("spec-workshop", ws), `${nth} spec-workshop prompt`);
    }
  });
});

test("S2: the full mode after the lite mode has the chain sections, which the lite mode never sent", async () => {
  const ws = await workspace();
  await withServer(async (server) => {
    assertWholeConstitution(await server.prompt("teamwork-lite", ws), "teamwork-lite, first", { chain: false });
    assertWholeConstitution(await server.prompt("teamwork", ws), "teamwork after teamwork-lite");
  });
});

test("S3: a fresh hook marker of an earlier version takes nothing out of a prompt, and the SessionStart hook creates no file", async () => {
  const marked = await workspace();
  fs.writeFileSync(path.join(marked, MARKER_REL), JSON.stringify({ ts: Date.now(), pid: 1 }));
  await withServer(async (server) => {
    assertWholeConstitution(await server.prompt("teamwork", marked), "teamwork in a workspace with a fresh marker");
  });

  const unmarked = await workspace();
  const before = tree(unmarked);
  const out = execFileSync(process.execPath, [path.join(ROOT, "bin", "agent-governance-context.mjs")], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: unmarked, AGC_SERVER_ROOT: ROOT },
    encoding: "utf8",
  });
  assert.match(
    JSON.parse(out).hookSpecificOutput.additionalContext,
    /^# Constitution$/m,
    "the hook ran to its end and printed the constitution",
  );
  assert.deepEqual(tree(unmarked), before, "the hook leaves the workspace with the files it had");
});

test("S4: tw_switch_role returns, for every role, the constitution that the role's prompt carries, beside the SOP", async () => {
  const overridden = await workspace();
  fs.writeFileSync(path.join(overridden, ".current", OVERRIDDEN), OVERRIDE);
  const unreadable = await workspace({ design: true });
  fs.writeFileSync(
    path.join(unreadable, ".current", "_primary", "handoff.md"),
    `---\nactive_feature: "${FEATURE}\nstatus: In_Progress\n---\n`,
  );
  const cases = [
    { label: "no state", ws: emptyWorkspace(), design: false },
    { label: "a feature without a design", ws: await workspace(), design: false },
    { label: "a feature armed for design", ws: await workspace({ design: true }), design: true },
    { label: "an override of a fragment", ws: overridden, design: false },
    { label: "a state file that cannot be parsed", ws: unreadable, design: false },
  ];

  await withServer(async (server) => {
    for (const { label, ws, design } of cases) {
      for (const role of ROLES) {
        const at = `${role}, ${label}`;
        const result = JSON.parse(await server.switchRole(role, ws));
        assert.equal(typeof result.constitution, "string", `${at}: the result has the field constitution`);
        assert.deepEqual(
          Object.keys(result).slice(0, 4),
          ["role", "instruction", "constitution", "sop"],
          `${at}: the constitution stands before the SOP`,
        );

        const prompt = split(await server.prompt(PROMPT_OF_ROLE[role], ws), at);
        assert.equal(result.constitution, prompt.constitution, `${at}: the constitution is the one of the role's prompt`);
        assert.match(result.constitution, /^# Constitution$/m, `${at}: the text is the constitution`);
        assert.match(result.constitution, CHAIN_SECTION, `${at}: the chain sections are there`);
        assert.equal(
          DESIGN_SECTION.test(result.constitution),
          design,
          `${at}: the design sections are ${design ? "there" : "left out"}`,
        );
        if (ws === overridden) {
          assert.ok(
            result.constitution.includes(`## 5. Override probe\n\nThe override names ${ROOT}/docs.`),
            `${at}: the workspace's override takes the place of the shipped fragment`,
          );
          assert.doesNotMatch(result.constitution, SECURITY_SECTION, `${at}: the overridden fragment is not sent`);
        }

        assert.match(result.sop, new RegExp(`^# Skill: ${role}$`, "m"), `${at}: sop holds the role's SOP`);
        assert.ok(prompt.rest.startsWith(result.sop), `${at}: sop is the SOP of the role's prompt and nothing else`);

        assert.ok(
          result.instruction.startsWith(
            `Context-loading only: the server is returning the constitution and the "${role}" SOP for you to follow. ` +
            "No server-side role enforcement exists — other tw_* tools remain callable regardless. " +
            "The constitution binds in every role. Beside it, follow the SOP below, and no other role's SOP, " +
            "until the task is complete or you switch roles again.",
          ),
          `${at}: the instruction says that the constitution binds, got: ${result.instruction}`,
        );
        assert.doesNotMatch(result.instruction, /exclusively/, `${at}: the SOP does not shut the constitution out`);
      }
    }
  });
});

test("S5: the entry of tw_switch_role declares a size that its longest result stays below, so that a client delivers it as text", async () => {
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, ".current", ".config.json"), "utf8"));
  const served = [...Object.values(config.roleGuides), config.architectureMap];
  await withServer(async (server) => {
    const entry = (await server.listTools()).find((t) => t.name === "tw_switch_role");
    assert.ok(entry, "tw_switch_role is in the list of tools");
    const declared = entry._meta?.["anthropic/maxResultSizeChars"];
    assert.equal(declared, 200000, "the entry declares anthropic/maxResultSizeChars");
    assert.match(entry.description, /constitution.*SOP/, "the description names both parts of the result");

    for (const design of [false, true]) {
      for (const host of ["claude-code", undefined]) {
        const ws = await workspace({ design });
        for (const rel of served) fs.cpSync(path.join(ROOT, rel), path.join(ws, rel));
        fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ ...config, host }));
        for (const role of ROLES) {
          const text = await server.switchRole(role, ws);
          const at = `${role}, host ${host}, design ${design}`;
          const { constitution, sop } = JSON.parse(text);
          assert.match(constitution, /^# Constitution$/m, `${at}: the measured result holds the constitution`);
          assert.equal(DESIGN_SECTION.test(constitution), design, `${at}: the measured result is the one meant`);
          if (Object.hasOwn(config.roleGuides, role)) {
            assert.match(sop, /^## Role guide$/m, `${at}: the measured result holds this repository's role guide`);
          }
          assert.ok(text.length < declared, `${at}: ${text.length} characters must be below ${declared}`);
        }
      }
    }
  });
});
