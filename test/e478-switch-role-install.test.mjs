// Coded by @qa-engineer
// Tests (T-E478-01) for docs/tickets/E478.md S1-S3 (specs/e478-switch-role-install.md): role SOPs served by
// tw_switch_role name agc's real install path.
// WHY: E469 made the prompt path (buildPromptForRole) replace `<agc install>` with the directory the server runs
// from, but the second render path, switchRole behind tw_switch_role, still served the bare placeholder, so a role
// loaded that way (pm, code-reviewer, coordinator) could resolve it to the wrong checkout. The contract: (1) every
// SOP tw_switch_role serves holds no placeholder and names the install serving it at every site that held one;
// (2) the path comes from the serving install (a lane-worktree copy), never another checkout; (3) both render paths
// share one install-root module (ruling Q2) and the prompt path's output does not move (byte identity itself is
// proven by the unchanged compose goldens and test/e469-install-path.test.mjs in `npm test`).
// Install-root stand-in for every compare: "<AGC_INSTALL_ROOT>" (the E469 convention), deliberately distinct from
// the literal "<agc install>" so a missed substitution cannot pass. Fixtures: temp workspaces and a temp copy of the
// build under os.tmpdir(). No absolute local path is pinned.
// Note: INSTALL_ROOT derives from CONTENT_DIR (with the existsSync PROJECT_ROOT check), not import.meta.url alone;
// these tests only compare against the checkout / copy the build is served from, never assume a derivation.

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
// E602 (docs/tickets/E602.md change 3): a role registered in prompts/role-guide.ts is served as the core heading
// block, then its core text (then an optional role guide, absent here: no roleGuides key). Registry: sr-engineer, qa-engineer (E605), code-reviewer (E606), pm (E607), architect (E609).
const E602_REGISTERED_SKILLS = new Set(["skill-sr-engineer.md", "skill-qa-engineer.md", "skill-code-reviewer.md", "skill-pm.md", "skill-architect.md"]);
const E602_CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";

// tw_switch_role's role enum -> the skill file switchRole composes (tools/role.ts ROLE_SKILL_MAP; coordinator is
// the coord-*.md fragment set composed under the logical key skill-coordinator.md).
const ROLES = {
  "pm": "skill-pm.md",
  // "researcher" — removed from tw_switch_role by E613 (docs/tickets/E613.md change 3).
  // "design-auditor" — removed from tw_switch_role by E612 (docs/tickets/E612.md change 2).
  "sr-engineer": "skill-sr-engineer.md",
  "code-reviewer": "skill-code-reviewer.md",
  "qa-engineer": "skill-qa-engineer.md",
  "architect": "skill-architect.md",
  // "doc-writer" — removed from tw_switch_role by E616 (docs/tickets/E616.md change 2).
  // "release-engineer" — removed from tw_switch_role by E615 (docs/tickets/E615.md change 2).
  "coordinator": "skill-coordinator.md",
  // Added by E481 (specs/e480-e481-ticket-reviewer.md S2): the ticket-reviewer role joins tw_switch_role.
  "ticket-reviewer": "skill-ticket-reviewer.md",
};
// Roles whose shipped source holds the placeholder (the coordinator's via coord-02/coord-03).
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
/** Both spellings of a root (as resolved and as realpath), longest first, so a prefix never splits a match. */
const spellings = (root) => [...new Set([root, fs.realpathSync(root)])].sort((a, b) => b.length - a.length);
const countRoot = (text, root) => (text.match(new RegExp(spellings(root).map(escapeRe).join("|"), "g")) ?? []).length;
const replaceRoot = (text, root, to) => {
  for (const r of spellings(root)) text = text.split(r).join(to);
  return text;
};

/** A temp workspace; `host` set writes .current/.config.json declaring it. */
function workspace(host) {
  const ws = fresh(host ? `ws-${host}` : "ws");
  if (host) {
    fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
    fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ schema_version: 2, host }));
  }
  return ws;
}

/** The SOP switchRole would serve without the fill, rebuilt from the exported stages over the shipped content/. */
function rawSop(skillFile, host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill(skillFile, hostCapabilitiesFor(host), load, () => false);
  const { body } = parseSkillFile(expandPartials(raw, load));
  const sop = applyTextTransforms(body, { fullDetail: false });
  return E602_REGISTERED_SKILLS.has(skillFile) ? E602_CORE_BLOCK + sop : sop;
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — tw_switch_role SOPs carry the real install path
// ---------------------------------------------------------------------------------------------------------------

test("S1: every role tw_switch_role serves (no config and host claude-code) holds no <agc install>; every site names this checkout", async () => {
  // WHY: an agent loaded through tw_switch_role must open the script or document that really exists; a placeholder
  // it has to guess at is how a role resolved the wrong checkout.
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
      // Every site, and nothing else changed: install root -> stand-in equals raw with placeholder -> stand-in.
      assert.equal(
        replaceRoot(sop, ROOT, STAND_IN),
        raw.split(PLACEHOLDER).join(STAND_IN),
        `${where}: SOP = raw SOP with each placeholder -> install root`,
      );
    }
  }
  // Non-vacuity: the roles whose source holds the placeholder really carried sites to substitute.
  for (const role of PLACEHOLDER_ROLES) {
    assert.ok(placeholderSites[role] > 0, `sanity: ${role}'s source holds at least one ${PLACEHOLDER}`);
  }

  // The MCP handler path serves the same filled SOP.
  const ws = workspace("claude-code");
  const viaHandler = JSON.parse((await handleSwitchRole({ workspace_path: ws, role: "pm" })).content[0].text);
  assert.equal(count(viaHandler.sop, PLACEHOLDER), 0, "tw_switch_role handler: pm SOP holds no placeholder");
  assert.ok(countRoot(viaHandler.sop, ROOT) > 0, "tw_switch_role handler: pm SOP names this checkout");

  // A whole-file .current/ override passes through the fill too (as on the prompt path). E607 change 7: a registered
  // role (pm since E607) never reads its .current/ override, so the override role is ticket-reviewer, which R40 never
  // splits.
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

// ---------------------------------------------------------------------------------------------------------------
// S2 — the serving checkout wins over any other
// ---------------------------------------------------------------------------------------------------------------

test("S2: tw_switch_role served from a temp copy of the build (standing in for a lane worktree) names that copy, never this checkout", () => {
  // WHY: when the server runs from a lane worktree, the SOP must name that worktree's install, not the primary
  // checkout (or any other) that happens to exist too.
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

// ---------------------------------------------------------------------------------------------------------------
// S3 — role prompts unchanged: one shared install-root module, used by the prompt path (light check)
// ---------------------------------------------------------------------------------------------------------------

test("S3: prompts/install-root exports INSTALL_ROOT and fillInstallRoot, and buildPromptForRole's module uses it instead of a private copy", async () => {
  // WHY: one definition of the install root and its replacement, so the two render paths cannot drift apart again.
  // Byte identity of the prompt path is proven by the unchanged compose goldens and e469 tests under `npm test`.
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

  // Re-baselined by E602 (T-E602-01, sr_return 1): the role SOP of both render paths is now composed by the one
  // shared composer prompts/role-guide.ts (docs/tickets/E602.md, spec planner note), so each path reaches the
  // install-root module through it; build.js also imports it directly for the constitution. The property stays the
  // same: one install-root definition, every render path uses it, and no module carries a private copy.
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
