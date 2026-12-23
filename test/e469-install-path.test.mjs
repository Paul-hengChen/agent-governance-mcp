import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROOT_REAL = fs.realpathSync(ROOT);
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole, composeConstitution, stripOriginTags, stripRationale } = await imp("dist/prompts/build.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");
const { parseManifest, renderPrompt } = await imp("dist/tools/fanout-manifest.js");

const PLACEHOLDER = "<agc install>";
const STAND_IN = "<AGC_INSTALL_ROOT>";
const LITE_SKILL = "skill-coordinator-lite.md";
const SEP = "\n\n---\n\n";
const FEATURE = "e469-golden-feat";
const E602_REGISTERED_SKILLS = new Set(["skill-sr-engineer.md", "skill-qa-engineer.md", "skill-code-reviewer.md", "skill-pm.md", "skill-architect.md"]);
const E602_CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e469-install-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;
const fresh = (label) => {
  const d = path.join(TMP, `${label}-${seq++}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
};

const count = (hay, needle) => (needle === "" ? 0 : hay.split(needle).length - 1);
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const spellings = (root) => [...new Set([root, fs.realpathSync(root)])].sort((a, b) => b.length - a.length);
const countRoot = (text, root) => (text.match(new RegExp(spellings(root).map(escapeRe).join("|"), "g")) ?? []).length;
const replaceRoot = (text, root, to) => {
  for (const r of spellings(root)) text = text.split(r).join(to);
  return text;
};

function composedPart(promptText) {
  const i = promptText.lastIndexOf(SEP);
  assert.ok(i > 0, "the prompt ends with a state block after a separator");
  return promptText.slice(0, i);
}

async function makeWorkspace({ design }) {
  const ws = fresh(design ? "ws-design" : "ws");
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${FEATURE}.md`), "# Design\n\n## Mode\n\nfigma\n");
  }
  return ws;
}

function rawComposed(skillFile, ws, design, fullDetail) {
  const transform = (t) => (fullDetail ? stripOriginTags(t) : stripRationale(stripOriginTags(t)));
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const constitution = transform(composeConstitution({ chain: skillFile !== LITE_SKILL, design }, ws));
  const skillRaw = composeSkill(skillFile, hostCapabilitiesFor(undefined), load, () => false);
  const { body } = parseSkillFile(expandPartials(skillRaw, load));
  const skill = transform(body);
  return { constitution, skill: E602_REGISTERED_SKILLS.has(skillFile) ? E602_CORE_BLOCK + skill : skill };
}

test("S1: every registered role prompt (chain and lite, design and non-design, fullDetail both ways) holds no <agc install>; every site names this checkout", async () => {
  assert.ok(PROMPT_REGISTRY.length >= 11, "the prompt registry lists every role prompt");
  assert.ok(PROMPT_REGISTRY.some((p) => p.skillFile === LITE_SKILL), "the lite prompt is in the registry");
  const workspaces = { true: await makeWorkspace({ design: true }), false: await makeWorkspace({ design: false }) };
  let totalRaw = 0;
  for (const entry of PROMPT_REGISTRY) {
    for (const design of [false, true]) {
      for (const fullDetail of [false, true]) {
        const ws = workspaces[design];
        const where = `${entry.name} (${entry.skillFile}, design=${design}, fullDetail=${fullDetail})`;
        const text = composedPart(buildPromptForRole(entry.skillFile, entry.description, ws, fullDetail).messages[0].content.text);
        assert.ok(!text.includes("[ERROR:"), `${where}: every content file loaded`);
        assert.equal(count(text, PLACEHOLDER), 0, `${where}: no ${PLACEHOLDER} placeholder survives composition`);

        const raw = rawComposed(entry.skillFile, ws, design, fullDetail);
        const rawCount = count(raw.constitution, PLACEHOLDER) + count(raw.skill, PLACEHOLDER);
        totalRaw += rawCount;
        assert.ok(countRoot(text, ROOT) >= rawCount, `${where}: install root named at least ${rawCount} times (one per placeholder site)`);
        const back = replaceRoot(text, ROOT, PLACEHOLDER);
        assert.ok(back.startsWith(raw.constitution + SEP), `${where}: constitution = raw constitution with each placeholder -> install root`);
        assert.ok(back.includes(SEP + raw.skill), `${where}: skill = raw skill with each placeholder -> install root`);
      }
    }
  }
  assert.ok(totalRaw > 0, "sanity: the shipped content holds placeholder sites to substitute");
});

test("S2: a server running from another checkout (temp copy standing in for a lane worktree) names that copy, never this checkout", () => {
  const copy = fresh("lane-worktree");
  for (const d of ["dist", "content", "docs", "scripts", "templates"]) {
    if (fs.existsSync(path.join(ROOT, d))) fs.cpSync(path.join(ROOT, d), path.join(copy, d), { recursive: true });
  }
  fs.copyFileSync(path.join(ROOT, "package.json"), path.join(copy, "package.json"));
  fs.symlinkSync(fs.realpathSync(path.join(ROOT, "node_modules")), path.join(copy, "node_modules"), "dir");
  const ws = fresh("s2-ws");

  const child = `
    const [copy, ws] = process.argv.slice(1);
    const u = (rel) => new URL(rel, "file://" + copy + "/").href;
    const { buildPromptForRole } = await import(u("dist/prompts/build.js"));
    const { setActiveStorage, FileHandoffStorage } = await import(u("dist/tools/storage.js"));
    const { PROMPT_REGISTRY } = await import(u("dist/tools/registry.js"));
    setActiveStorage(new FileHandoffStorage());
    const out = {};
    for (const name of ["integrator", "conductor"]) {
      const e = PROMPT_REGISTRY.find((p) => p.name === name);
      if (e) out[name] = buildPromptForRole(e.skillFile, e.description, ws).messages[0].content.text;
    }
    process.stdout.write(JSON.stringify(out));
  `;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", child, copy, ws], { cwd: copy, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const prompts = JSON.parse(r.stdout);
  assert.ok(prompts.integrator, "the copy serves the integrator prompt");

  for (const [name, full] of Object.entries(prompts)) {
    const text = composedPart(full);
    assert.equal(count(text, PLACEHOLDER), 0, `${name}: no ${PLACEHOLDER} placeholder`);
    assert.equal(countRoot(text, ROOT), 0, `${name}: never names this checkout (the non-serving one)`);
    assert.ok(countRoot(text, copy) > 0, `${name}: names the serving copy`);
    const scriptPaths = text.match(new RegExp(`(?:${spellings(copy).map(escapeRe).join("|")})/scripts/[\\w.-]+\\.mjs`, "g")) ?? [];
    assert.ok(scriptPaths.length > 0, `${name}: tool calls name scripts/ under the serving copy`);
    if (name === "conductor") {
      assert.ok(scriptPaths.some((p) => p.endsWith("/scripts/conductor.mjs")), "conductor: names scripts/conductor.mjs under the serving copy");
    }
  }
});

const MANIFEST_FILE = path.join(ROOT, "test", "fixtures", "e177a", "fanout-wave7.md");
const manifest = () => parseManifest(fs.readFileSync(MANIFEST_FILE, "utf8"));
const unsetPointer = (generic) => `先完整讀 ${generic}（共同規則，包括信箱與回報格式），再讀 R1 + R2。`;
const twoLayer = (generic, addendum) =>
  `先完整讀 ${generic}（agc 通用規則，包括信箱與回報格式）和 ${addendum}（本 repo 的補充規則），再讀 R1 + R2。`;
const RELATIVE_START = "先完整讀 docs/lane-protocol.md";

function primaryWith(config, files = {}) {
  const dir = fresh("primary");
  if (config !== undefined) {
    fs.mkdirSync(path.join(dir, ".current"), { recursive: true });
    fs.writeFileSync(path.join(dir, ".current", ".config.json"), JSON.stringify({ schema_version: 2, ...config }));
  }
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}
function installRoot({ protocol = true } = {}) {
  const dir = fresh("install");
  if (protocol) {
    fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs", "lane-protocol.md"), "# generic rules\n");
  }
  return dir;
}
function render(primary, install) {
  const r = renderPrompt(manifest(), "e177a", { summary: "S", reading: ["R1", "R2"], mailboxRoot: "/m", primary, installRoot: install });
  assert.equal(r.ok, true, JSON.stringify(r.errors));
  return r.prompt.split("\n");
}
function cliRender(primary) {
  const r = spawnSync(
    process.execPath,
    [path.join(ROOT, "scripts", "fanout.mjs"), "render", MANIFEST_FILE, "e177a", "--summary", "S", "--reading", "R1", "--reading", "R2", "--mailbox-root", "/m", "--primary", primary],
    { cwd: ROOT, encoding: "utf8" },
  );
  assert.equal(r.status, 0, r.stderr);
  return replaceRoot(r.stdout, ROOT, STAND_IN).split("\n");
}
const lp = (root) => path.join(root, "docs", "lane-protocol.md");

test("S3: with no laneProtocolAddendum, render names <install>/docs/lane-protocol.md by absolute path, never relative to the workspace", () => {
  const cases = [
    ["no config", primaryWith(undefined)],
    ["config without the key", primaryWith({})],
  ];
  for (const [label, primary] of cases) {
    const install = installRoot();
    const lines = render(primary, install);
    assert.ok(lines.includes(unsetPointer(lp(install))), `${label}: pointer names the absolute install docs/lane-protocol.md`);
    assert.ok(!lines.some((l) => l.startsWith(RELATIVE_START)), `${label}: no relative docs/lane-protocol.md pointer`);

    const same = primaryWith(label === "no config" ? undefined : {}, { "docs/lane-protocol.md": "# generic\n" });
    const sameLines = render(same, same);
    assert.ok(sameLines.includes(unsetPointer(lp(same))), `${label}, install = primary: still the absolute path`);
    assert.ok(!sameLines.some((l) => l.startsWith(RELATIVE_START)), `${label}, install = primary: no relative pointer`);
  }
  const bare = installRoot({ protocol: false });
  assert.ok(render(primaryWith(undefined), bare).includes(unsetPointer(lp(bare))), "install without the file: still renders the absolute path");

  const cli = cliRender(primaryWith(undefined));
  assert.ok(cli.includes(unsetPointer(`${STAND_IN}/docs/lane-protocol.md`)), "fanout.mjs render names this install's docs/lane-protocol.md");
  assert.ok(!cli.some((l) => l.startsWith(RELATIVE_START)), "fanout.mjs render: no relative pointer");
});

test("S4: with laneProtocolAddendum set, render names the absolute <install>/docs/lane-protocol.md and still names the addendum", () => {
  const addendum = "docs/lane-protocol-addendum.md";
  const primary = primaryWith({ laneProtocolAddendum: addendum }, { [addendum]: "# addendum\n" });
  const install = installRoot();
  const lines = render(primary, install);
  assert.ok(lines.includes(twoLayer(lp(install), addendum)), "two-layer pointer: absolute install generic + the addendum");
  assert.ok(!lines.some((l) => l.startsWith(RELATIVE_START)), "no relative generic pointer");

  const same = primaryWith({ laneProtocolAddendum: addendum }, { [addendum]: "x", "docs/lane-protocol.md": "# generic\n" });
  const sameLines = render(same, same);
  assert.ok(sameLines.includes(twoLayer(lp(same), addendum)), "install = primary: absolute, not relative");
  assert.ok(!sameLines.some((l) => l.startsWith(RELATIVE_START)), "install = primary: no relative generic pointer");

  const cli = cliRender(primaryWith({ laneProtocolAddendum: addendum }, { [addendum]: "# addendum\n" }));
  assert.ok(cli.includes(twoLayer(`${STAND_IN}/docs/lane-protocol.md`, addendum)), "fanout.mjs render names this install's docs/lane-protocol.md and the addendum");
});

test("S5: no file under test/fixtures/compose-golden/ holds this checkout's absolute path or the home directory", () => {
  const dir = path.join(ROOT, "test", "fixtures", "compose-golden");
  const files = fs.readdirSync(dir, { recursive: true }).map(String).filter((f) => fs.statSync(path.join(dir, f)).isFile());
  assert.ok(files.length > 0, "goldens present");
  const home = os.homedir();
  const forbidden = [...spellings(ROOT), ...(home && home.length > 1 && fs.existsSync(home) ? spellings(home) : [])];
  for (const f of files) {
    const text = fs.readFileSync(path.join(dir, f), "utf8");
    for (const p of forbidden) assert.ok(!text.includes(p), `${f} holds a local absolute path`);
  }
});
