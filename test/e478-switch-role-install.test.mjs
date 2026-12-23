import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { switchRole, handleSwitchRole } = await imp("dist/tools/role.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");

const PLACEHOLDER = "<agc install>";
const STAND_IN = "<AGC_INSTALL_ROOT>";
const E602_REGISTERED_SKILLS = new Set(["skill-sr-engineer.md", "skill-qa-engineer.md", "skill-code-reviewer.md", "skill-pm.md", "skill-architect.md"]);
const E602_CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";

const ROLES = {
  "pm": "skill-pm.md",
  "sr-engineer": "skill-sr-engineer.md",
  "code-reviewer": "skill-code-reviewer.md",
  "qa-engineer": "skill-qa-engineer.md",
  "architect": "skill-architect.md",
  "coordinator": "skill-coordinator.md",
  "ticket-reviewer": "skill-ticket-reviewer.md",
};
const PLACEHOLDER_ROLES = ["pm", "code-reviewer", "coordinator"];

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e478-install-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;
const fresh = (label) => {
  const d = path.join(TMP, `${label}-${seq++}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
};

const count = (hay, needle) => hay.split(needle).length - 1;
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const spellings = (root) => [...new Set([root, fs.realpathSync(root)])].sort((a, b) => b.length - a.length);
const countRoot = (text, root) => (text.match(new RegExp(spellings(root).map(escapeRe).join("|"), "g")) ?? []).length;
const replaceRoot = (text, root, to) => {
  for (const r of spellings(root)) text = text.split(r).join(to);
  return text;
};

function workspace(host) {
  const ws = fresh(host ? `ws-${host}` : "ws");
  if (host) {
    fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
    fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ schema_version: 2, host }));
  }
  return ws;
}

function rawSop(skillFile, host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill(skillFile, hostCapabilitiesFor(host), load, () => false);
  const { body } = parseSkillFile(expandPartials(raw, load));
  const sop = applyTextTransforms(body, { fullDetail: false });
  return E602_REGISTERED_SKILLS.has(skillFile) ? E602_CORE_BLOCK + sop : sop;
}

test("S1: every role tw_switch_role serves (no config and host claude-code) holds no <agc install>; every site names this checkout", async () => {
  const placeholderSites = {};
  for (const host of [undefined, "claude-code"]) {
    const ws = workspace(host);
    for (const [role, skillFile] of Object.entries(ROLES)) {
      const where = `${role} (host=${host ?? "none"})`;
      const res = JSON.parse(switchRole(role, ws));
      assert.equal(res.error, undefined, `${where}: served without error`);
      assert.equal(res.role, role, `${where}: role echoed`);
      const sop = res.sop;
      assert.equal(count(sop, PLACEHOLDER), 0, `${where}: no ${PLACEHOLDER} placeholder survives`);

      const raw = rawSop(skillFile, host);
      const rawCount = count(raw, PLACEHOLDER);
      placeholderSites[role] = Math.max(placeholderSites[role] ?? 0, rawCount);
      assert.ok(countRoot(sop, ROOT) >= rawCount, `${where}: install root named at least ${rawCount} times (one per placeholder site)`);
      assert.equal(
        replaceRoot(sop, ROOT, STAND_IN),
        raw.split(PLACEHOLDER).join(STAND_IN),
        `${where}: SOP = raw SOP with each placeholder -> install root`,
      );
    }
  }
  for (const role of PLACEHOLDER_ROLES) {
    assert.ok(placeholderSites[role] > 0, `sanity: ${role}'s source holds at least one ${PLACEHOLDER}`);
  }

  const ws = workspace("claude-code");
  const viaHandler = JSON.parse((await handleSwitchRole({ workspace_path: ws, role: "pm" })).content[0].text);
  assert.equal(count(viaHandler.sop, PLACEHOLDER), 0, "tw_switch_role handler: pm SOP holds no placeholder");
  assert.ok(countRoot(viaHandler.sop, ROOT) > 0, "tw_switch_role handler: pm SOP names this checkout");

  const ovr = workspace(undefined);
  fs.mkdirSync(path.join(ovr, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ovr, ".current", "skill-ticket-reviewer.md"), `# Skill: ticket-reviewer\n\nRun ${PLACEHOLDER}/scripts/x.mjs and ${PLACEHOLDER}/docs/y.md.\n`);
  const ovrSop = JSON.parse(switchRole("ticket-reviewer", ovr)).sop;
  assert.equal(count(ovrSop, PLACEHOLDER), 0, "override: no placeholder survives");
  assert.ok(
    replaceRoot(ovrSop, ROOT, STAND_IN).includes(`Run ${STAND_IN}/scripts/x.mjs and ${STAND_IN}/docs/y.md.`),
    "override: each placeholder names this checkout",
  );
});

test("S2: tw_switch_role served from a temp copy of the build (standing in for a lane worktree) names that copy, never this checkout", () => {
  const copy = fresh("lane-worktree");
  for (const d of ["dist", "content"]) fs.cpSync(path.join(ROOT, d), path.join(copy, d), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "package.json"), path.join(copy, "package.json"));
  fs.symlinkSync(fs.realpathSync(path.join(ROOT, "node_modules")), path.join(copy, "node_modules"), "dir");
  const wsPlain = workspace(undefined);
  const wsHost = workspace("claude-code");

  const child = `
    const [copy, wsPlain, wsHost] = process.argv.slice(1);
    const { switchRole } = await import(new URL("dist/tools/role.js", "file://" + copy + "/").href);
    const out = {
      pm: JSON.parse(switchRole("pm", wsPlain)),
      "code-reviewer": JSON.parse(switchRole("code-reviewer", wsPlain)),
      coordinator: JSON.parse(switchRole("coordinator", wsHost)),
    };
    process.stdout.write(JSON.stringify(out));
  `;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", child, copy, wsPlain, wsHost], { cwd: copy, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const served = JSON.parse(r.stdout);

  for (const [role, res] of Object.entries(served)) {
    assert.equal(res.error, undefined, `${role}: served from the copy without error`);
    const sop = res.sop;
    assert.equal(count(sop, PLACEHOLDER), 0, `${role}: no ${PLACEHOLDER} placeholder`);
    assert.equal(countRoot(sop, ROOT), 0, `${role}: never names this checkout (the non-serving one)`);
    assert.ok(countRoot(sop, copy) > 0, `${role}: names the serving copy`);
  }
});

test("S3: prompts/install-root exports INSTALL_ROOT and fillInstallRoot, and buildPromptForRole's module uses it instead of a private copy", async () => {
  const modPath = path.join(ROOT, "dist", "prompts", "install-root.js");
  assert.ok(fs.existsSync(modPath), "dist/prompts/install-root.js is built");
  const mod = await import(pathToFileURL(modPath).href);
  assert.equal(typeof mod.fillInstallRoot, "function", "fillInstallRoot is exported");
  assert.equal(typeof mod.INSTALL_ROOT, "string", "INSTALL_ROOT is exported");
  assert.ok(spellings(ROOT).includes(mod.INSTALL_ROOT) || fs.realpathSync(mod.INSTALL_ROOT) === fs.realpathSync(ROOT), "INSTALL_ROOT is this checkout");
  assert.equal(
    mod.fillInstallRoot(`a ${PLACEHOLDER}/x ${PLACEHOLDER}/y`),
    `a ${mod.INSTALL_ROOT}/x ${mod.INSTALL_ROOT}/y`,
    "fillInstallRoot replaces every placeholder with INSTALL_ROOT",
  );
  assert.equal(mod.fillInstallRoot("no placeholder here"), "no placeholder here", "text without the placeholder is unchanged");

  const IMPORTS_INSTALL_ROOT = /from\s+["'](?:\.\/|\.\.\/prompts\/)install-root\.js["']/;
  const IMPORTS_ROLE_GUIDE = /from\s+["'](?:\.\/|\.\.\/prompts\/)role-guide\.js["']/;
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
  assert.ok(fs.existsSync(path.join(ROOT, "dist", "prompts", "role-guide.js")), "dist/prompts/role-guide.js is built");
  assert.match(read("dist/prompts/role-guide.js"), IMPORTS_INSTALL_ROOT, "the shared role SOP composer imports the shared install-root module");
  assert.match(read("dist/prompts/build.js"), IMPORTS_INSTALL_ROOT, "dist/prompts/build.js imports the shared install-root module (constitution)");
  assert.match(read("dist/prompts/build.js"), IMPORTS_ROLE_GUIDE, "dist/prompts/build.js composes the role SOP through the shared composer");
  assert.match(read("dist/tools/role.js"), IMPORTS_ROLE_GUIDE, "dist/tools/role.js composes the role SOP through the shared composer");

  for (const rel of ["dist/prompts/build.js", "dist/tools/role.js", "dist/prompts/role-guide.js"]) {
    const src = read(rel);
    assert.doesNotMatch(src, /function\s+fillInstallRoot\s*\(/, `${rel} defines no private fillInstallRoot`);
    assert.doesNotMatch(src, /(?:const|let|var)\s+fillInstallRoot\s*=/, `${rel} binds no private fillInstallRoot`);
    assert.doesNotMatch(src, /(?:const|let|var)\s+INSTALL_ROOT\s*=/, `${rel} defines no private INSTALL_ROOT`);
    assert.doesNotMatch(src, /\.replace(?:All)?\(\s*(?:["'`]<agc install>["'`]|\/<agc install>\/)/, `${rel} does no private <agc install> replacement`);
  }
});
