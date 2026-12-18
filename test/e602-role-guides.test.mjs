// Coded by @qa-engineer
// Tests (T-E602-01) for docs/tickets/E602.md S1-S7 (specs/e602-role-guides.md): a registered role (sr-engineer) is
// served as the agc core SOP plus the role guide the user names in `.current/.config.json` `roleGuides`.
// WHY: a user who wants their own craft on top of agc's process must not fork the whole role SOP (agc's process
// updates would then never reach them). The contract: (1) the core SOP is always served, under a fixed heading
// block, and an optional role guide follows it; (2) a role guide file is either pasted (front matter removed) or,
// for a Claude Code skill under .claude/skills/, handed to the host to load; (3) anything wrong with the role guide
// warns and degrades to the core, never fails the dispatch and never reads outside the workspace; (4) the model
// hint comes from the role guide's metadata.recommended_model, else from the core file; (5) roles not in the
// registry are served exactly as before. Both render paths, buildPromptForRole (the role prompt) and switchRole
// (tw_switch_role), must produce the same role SOP part for the same workspace (change 6).
// S8 is command-verified (node scripts/test-lock.mjs -- npm test); no test here.
// Fixtures: role guide SKILL.md files under test/fixtures/e602/, copied into temp workspaces under os.tmpdir().
// Expected core text is rebuilt from the exported composition stages over the shipped content/, so the tests do not
// pin the sr-engineer SOP's wording (E603 cuts it later). No absolute local path or sha is pinned.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { createRequire, syncBuiltinESMExports } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "e602");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole } = await imp("dist/prompts/build.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { composeSkill, hostCapabilitiesFor } = await imp("dist/prompts/skill-manifest.js");
const { expandPartials } = await imp("dist/prompts/partials-manifest.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { parseSkillFile } = await imp("dist/tools/skill-frontmatter.js");
const { fillInstallRoot } = await imp("dist/prompts/install-root.js");

// The ticket's strings table, verbatim.
const CORE_HEADING = "## Core SOP (agc)";
const CORE_SENTENCE =
  "This section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.";
const GUIDE_HEADING = "## Role guide";
const compatLine = (text) => `Compatibility: ${text}`;
const folderLine = (dir) => `Role guide folder: \`${dir}\` — read the files it names from there.`;
const hostLoadLine = (step, name) =>
  `Before core step ${step}, invoke the skill \`${name}\` with the Skill tool and follow it as this role guide.`;
const unreadableWarning = (p) => `Warning: role guide ${p} could not be read; this guide carries the core SOP only.`;
const oldFormatWarning = (p) =>
  `Warning: role guide ${p} calls tw_update_state( and looks like a whole role SOP; keep only your role guide in it, agc serves the core SOP.`;

// Layout (change 9): heading + sentence consecutive, one blank line, then the core text.
const CORE_BLOCK = `${CORE_HEADING}\n${CORE_SENTENCE}\n\n`;
const SR_STEP = 4; // the core step sr-engineer's role guide is loaded before (change 1)
const SR_CORE_TIER = "opus"; // content/skill-sr-engineer.md top-level recommended_model
const HINT = "Recommended model for this role:";
const SEP = "\n\n---\n\n";
const FEATURE = "e602-role-guides-fixture";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e602-role-guides-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;
const fresh = (label) => {
  const d = path.join(TMP, `${label}-${seq++}`);
  fs.mkdirSync(d, { recursive: true });
  return d;
};

/** A temp managed workspace with a handoff (no design arm) and an optional .current/.config.json. */
async function workspace({ host, roleGuides } = {}) {
  const ws = fresh("ws");
  setActiveStorage(new FileHandoffStorage());
  await new FileHandoffStorage().writeState(ws, FEATURE, "In_Progress", [], []);
  const config = { schema_version: 2 };
  if (host !== undefined) config.host = host;
  if (roleGuides !== undefined) config.roleGuides = roleGuides;
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(config));
  return ws;
}

/** Copy a fixture SKILL.md to `<ws>/<rel>`. */
function place(ws, fixture, rel) {
  const dest = path.join(ws, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(FIXTURES, fixture, "SKILL.md"), dest);
  return dest;
}

/** The fixture's body with its front matter removed (what a pasted role guide carries). */
function fixtureBody(fixture) {
  const text = fs.readFileSync(path.join(FIXTURES, fixture, "SKILL.md"), "utf-8");
  const m = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  assert.ok(m, `fixture ${fixture} has front matter`);
  return text.slice(m[0].length);
}

/** sr-engineer's core text as served today: shipped content/, partial expansion, transforms, install-root fill. */
function coreText(host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill("skill-sr-engineer.md", hostCapabilitiesFor(host), load, () => false);
  const { body } = parseSkillFile(expandPartials(raw, load));
  return fillInstallRoot(applyTextTransforms(body, { fullDetail: false }));
}

/** Expected role SOP part. One blank line between warnings / core / role guide block (change 9). */
function expectedPart({ warnings = [], core, guide }) {
  const head = warnings.length > 0 ? `${warnings.join("\n")}\n\n` : "";
  if (guide === undefined) return head + CORE_BLOCK + core;
  return head + CORE_BLOCK + core.replace(/\n+$/, "") + "\n\n" + guide;
}

/** Role guide block: heading, [compatibility], folder line, blank line, then body or host-load line. */
function guideBlock({ compat, dir, tail }) {
  const lines = [GUIDE_HEADING];
  if (compat !== undefined) lines.push(compatLine(compat));
  lines.push(folderLine(dir));
  return `${lines.join("\n")}\n\n${tail}`;
}

const trimEnd = (s) => s.replace(/\s+$/, "");

/** The role SOP part of a role prompt: after the constitution's separator, before the model hint / map / state. */
function promptPart(text) {
  const start = text.indexOf(SEP);
  assert.notEqual(start, -1, "the prompt has a constitution / skill separator");
  const rest = text.slice(start + SEP.length);
  const hint = rest.indexOf(`\n\n${HINT}`);
  const end = hint !== -1 ? hint : rest.lastIndexOf(SEP);
  assert.ok(end > 0, "the role SOP part is followed by the model hint or the state block");
  return rest.slice(0, end);
}

/** Compose `role` through both render paths. */
function both(role, ws) {
  const res = JSON.parse(switchRole(role, ws));
  assert.equal(res.error, undefined, `switchRole(${role}) served without error: ${res.error}`);
  const promptText = buildPromptForRole(`skill-${role}.md`, "e602", ws).messages[0].content.text;
  return { res, promptText, sop: res.sop, prompt: promptPart(promptText) };
}

/** Run `fn` with process.stderr.write captured; returns [result, stderr text]. */
function withStderr(fn) {
  const orig = process.stderr.write;
  let captured = "";
  process.stderr.write = (chunk, ...rest) => {
    captured += String(chunk);
    return true;
  };
  try {
    return [fn(), captured];
  } finally {
    process.stderr.write = orig;
  }
}

/** Run `fn` while recording every path passed to the sync fs readers the dist modules can use. */
function withReadSpy(fn) {
  const require = createRequire(import.meta.url);
  const fsc = require("node:fs");
  const names = ["readFileSync", "openSync", "readlinkSync", "createReadStream"];
  const origs = Object.fromEntries(names.map((n) => [n, fsc[n]]));
  const seen = [];
  for (const n of names) {
    fsc[n] = function spied(p, ...rest) {
      if (typeof p === "string" || p instanceof URL || Buffer.isBuffer(p)) seen.push(String(p instanceof URL ? fileURLToPath(p) : p));
      return origs[n].call(this, p, ...rest);
    };
  }
  syncBuiltinESMExports();
  try {
    return [fn(), seen];
  } finally {
    for (const n of names) fsc[n] = origs[n];
    syncBuiltinESMExports();
  }
}

// ---------------------------------------------------------------------------------------------------------------

test("E602 S1: with no roleGuides key, sr-engineer is served as the core heading, the core sentence and the core text, identical on both render paths", async () => {
  // WHY: the core SOP is always served (R20: agc ships no role guide), and the heading block tells the agent which
  // part is agc's process before any role guide exists. No entry means no role guide block and no warning.
  const ws = await workspace();
  const { sop, prompt, res, promptText } = both("sr-engineer", ws);
  const expected = expectedPart({ core: coreText(undefined) });
  assert.equal(sop, expected, "switchRole: core heading block + core text, nothing else");
  assert.equal(prompt, expected, "buildPromptForRole: core heading block + core text, nothing else");
  assert.equal(prompt, sop, "both render paths serve the same role SOP part (change 6)");
  assert.ok(!sop.includes(GUIDE_HEADING), "no role guide heading without an entry");
  assert.ok(!sop.includes("Warning: role guide"), "no warning without an entry");
  assert.equal(res.recommended_model, SR_CORE_TIER, "model hint from the core file");
  assert.ok(promptText.includes(`\n\n${HINT} ${SR_CORE_TIER}.`), "prompt carries the core file's model hint");
});

test("E602 S2: a pasted role guide follows the core — heading, compatibility, folder line, body without front matter; no other front matter value; identical on both paths", async () => {
  // WHY: the role guide is the user's own standard Agent Skills SKILL.md; agc turns only `compatibility` into text
  // (R28) and points at the guide's folder (R24) so the files it names can be found. Every other front matter
  // field (name, description, allowed-tools, license) is the host's business, never pasted (R25, R30).
  const rel = "guides/go-craft/SKILL.md";
  const ws = await workspace({ roleGuides: { "sr-engineer": rel } });
  place(ws, "pasted", rel);
  // The workspace root reached through a symlink must resolve the same (change 2: symlinks followed on the root too).
  const wsLink = path.join(TMP, `ws-link-${seq++}`);
  fs.symlinkSync(ws, wsLink, "dir");

  const expected = expectedPart({
    core: coreText(undefined),
    guide: guideBlock({ compat: "Requires Go 1.22 and golangci-lint", dir: "guides/go-craft", tail: fixtureBody("pasted") }),
  });
  for (const [label, root] of [["workspace", ws], ["workspace via symlink", wsLink]]) {
    const { sop, prompt } = both("sr-engineer", root);
    assert.equal(trimEnd(sop), trimEnd(expected), `${label}: switchRole serves core, then the pasted role guide block`);
    assert.equal(prompt, sop, `${label}: both render paths serve the same role SOP part (change 6)`);
    for (const value of ["e602-s2-name-value", "E602 S2 description value", "E602-S2-allowed-tools-value", "E602-S2-license-value"]) {
      assert.ok(!sop.includes(value), `${label}: front matter value ${JSON.stringify(value)} is not turned into text`);
    }
    assert.ok(!sop.includes("Warning: role guide"), `${label}: no warning for a readable role guide`);
    assert.ok(!sop.includes("\n---\n"), `${label}: the role guide's front matter fence is removed`);
  }
});

test("E602 S3: with host claude-code and a .claude/skills/<dir>/SKILL.md path, the host loads it — folder line + host-load line naming step 4 and the skill name (else <dir>), no body; with host absent it is pasted", async () => {
  // WHY: on Claude Code a skill under .claude/skills/ is loaded natively by the host, which then handles its
  // official fields; pasting its body as well would serve it twice (R29). The host-load line names the skill by
  // its front matter `name`, falling back to the folder name Claude Code would use.
  const rel = ".claude/skills/go-backend/SKILL.md";
  const dir = ".claude/skills/go-backend";
  for (const [fixture, name] of [["host-named", "go-api"], ["host-unnamed", "go-backend"]]) {
    const ws = await workspace({ host: "claude-code", roleGuides: { "sr-engineer": rel } });
    place(ws, fixture, rel);
    const { sop, prompt } = both("sr-engineer", ws);
    const expected = expectedPart({
      core: coreText("claude-code"),
      guide: guideBlock({ dir, tail: hostLoadLine(SR_STEP, name) }),
    });
    assert.equal(trimEnd(sop), trimEnd(expected), `${fixture}: role guide block = folder line + host-load line naming ${name}`);
    assert.equal(prompt, sop, `${fixture}: both render paths serve the same role SOP part (change 6)`);
    assert.ok(!sop.includes("E602-S3-BODY"), `${fixture}: none of the file's body is pasted`);
  }

  // Host absent: the same file is an ordinary pasted role guide, as in S2.
  const ws = await workspace({ roleGuides: { "sr-engineer": rel } });
  place(ws, "host-named", rel);
  const { sop, prompt } = both("sr-engineer", ws);
  const expected = expectedPart({
    core: coreText(undefined),
    guide: guideBlock({ dir, tail: fixtureBody("host-named") }),
  });
  assert.equal(trimEnd(sop), trimEnd(expected), "host absent: the body is pasted after the folder line");
  assert.equal(prompt, sop, "host absent: both render paths serve the same role SOP part");
  assert.ok(!sop.includes("Skill tool"), "host absent: no host-load line");
});

test("E602 S4: an unreadable role guide (missing, absolute, .. outside, symlink outside) warns on the first line and serves the core; no file outside the workspace is read", async () => {
  // WHY: a broken role guide must not stop the chain (R26): the agent gets the core SOP and a line telling the
  // user what to fix. A path the user could point outside the repository (absolute, `..`, or a symlink) is a
  // read of an arbitrary file into a prompt, so it is refused before any read, not after.
  const outside = fresh("outside");
  const secret = path.join(outside, "SKILL.md");
  fs.writeFileSync(secret, "---\nname: outside\ndescription: outside\n---\n# Outside\n\nMarker E602-S4-OUTSIDE.\n");
  const outsideReal = fs.realpathSync(outside);

  const cases = [
    ["missing file", () => "guides/missing/SKILL.md", () => {}],
    ["absolute path", () => secret, () => {}],
    ["`..` leading outside", (ws) => path.relative(ws, secret).split(path.sep).join("/"), () => {}],
    [
      "symlink to a file outside",
      () => "guides/linked/SKILL.md",
      (ws) => {
        fs.mkdirSync(path.join(ws, "guides", "linked"), { recursive: true });
        fs.symlinkSync(secret, path.join(ws, "guides", "linked", "SKILL.md"));
      },
    ],
  ];
  for (const [label, makePath, setup] of cases) {
    const ws = await workspace();
    const configured = makePath(ws);
    if (label === "`..` leading outside") assert.ok(configured.startsWith("../"), "sanity: the relative path leads outside with ..");
    fs.writeFileSync(
      path.join(ws, ".current", ".config.json"),
      JSON.stringify({ schema_version: 2, roleGuides: { "sr-engineer": configured } }),
    );
    setup(ws);

    const [{ sop, prompt }, reads] = withReadSpy(() => both("sr-engineer", ws));
    const expected = expectedPart({ warnings: [unreadableWarning(configured)], core: coreText(undefined) });
    assert.equal(sop.split("\n")[0], unreadableWarning(configured), `${label}: first line is the unreadable warning naming the configured path`);
    assert.equal(sop, expected, `${label}: warning, blank line, then the core; no role guide block`);
    assert.equal(prompt, sop, `${label}: both render paths serve the same role SOP part`);
    assert.ok(!sop.includes(GUIDE_HEADING), `${label}: no role guide block`);
    assert.ok(!sop.includes("E602-S4-OUTSIDE"), `${label}: the outside file's text is not served`);
    assert.ok(reads.length > 0, "sanity: the read spy saw the render paths read their content files");
    const outsideReads = reads.filter((p) => {
      const abs = path.resolve(ws, p);
      const resolved = fs.existsSync(abs) ? fs.realpathSync(abs) : abs;
      return resolved === outsideReal || resolved.startsWith(outsideReal + path.sep);
    });
    assert.deepEqual(outsideReads, [], `${label}: no file outside the workspace is read`);
  }
});

test("E602 S5: a role guide containing tw_update_state( gets the old-format warning before the core heading and is still served", async () => {
  // WHY: a user moving a whole old .current/skill-sr-engineer.md into roleGuides would serve agc's process twice,
  // the old copy disagreeing with the core; the warning says so (R19), but the chain keeps running with the guide.
  const rel = "guides/old/SKILL.md";
  const ws = await workspace({ roleGuides: { "sr-engineer": rel } });
  place(ws, "old-format", rel);
  const { sop, prompt } = both("sr-engineer", ws);
  const expected = expectedPart({
    warnings: [oldFormatWarning(rel)],
    core: coreText(undefined),
    guide: guideBlock({ dir: "guides/old", tail: fixtureBody("old-format") }),
  });
  assert.equal(sop.split("\n")[0], oldFormatWarning(rel), "the old-format warning is the first line");
  assert.ok(sop.indexOf(oldFormatWarning(rel)) < sop.indexOf(CORE_HEADING), "the warning comes before the core heading");
  assert.equal(trimEnd(sop), trimEnd(expected), "warning, core, then the role guide block with the body still pasted");
  assert.ok(sop.includes("E602-S5-BODY"), "the role guide is still served");
  assert.equal(prompt, sop, "both render paths serve the same role SOP part");
});

test("E602 S6: the model hint is the role guide's metadata.recommended_model when a tier, else the core file's; a top-level one in the guide is not read; an invalid metadata tier gets the stderr line", async () => {
  // WHY: the user tunes the model for their craft in the Agent Skills `metadata` map (R15, R16); a top-level
  // `recommended_model` is not an Agent Skills field and must not silently win. An invalid tier falls back to the
  // core and is reported on stderr the same way an invalid core value is today.
  const invalidLine = `[skill-frontmatter] invalid recommended_model value "gpt" — expected one of opus/sonnet/haiku/fable`;
  for (const [fixture, tier, stderrLine] of [
    ["meta-sonnet", "sonnet", null],
    ["top-haiku", SR_CORE_TIER, null],
    ["meta-gpt", SR_CORE_TIER, invalidLine],
  ]) {
    const rel = `guides/${fixture}/SKILL.md`;
    const ws = await workspace({ roleGuides: { "sr-engineer": rel } });
    place(ws, fixture, rel);

    const [res, errSwitch] = withStderr(() => JSON.parse(switchRole("sr-engineer", ws)));
    const [promptText, errPrompt] = withStderr(
      () => buildPromptForRole("skill-sr-engineer.md", "e602", ws).messages[0].content.text,
    );
    assert.equal(res.recommended_model, tier, `${fixture}: switchRole recommended_model is ${tier}`);
    assert.ok(res.instruction.includes(`${HINT} ${tier}.`), `${fixture}: switchRole instruction names ${tier}`);
    assert.ok(promptText.includes(`\n\n${HINT} ${tier}.`), `${fixture}: the prompt's model hint names ${tier}`);
    for (const other of ["sonnet", "haiku", "opus"].filter((t) => t !== tier)) {
      assert.ok(!promptText.includes(`${HINT} ${other}.`), `${fixture}: the prompt's model hint does not name ${other}`);
    }
    assert.equal(promptPart(promptText), res.sop, `${fixture}: both render paths serve the same role SOP part`);
    if (stderrLine) {
      assert.ok(errSwitch.includes(stderrLine), `${fixture}: switchRole writes the invalid-value stderr line (got: ${errSwitch})`);
      assert.ok(errPrompt.includes(stderrLine), `${fixture}: buildPromptForRole writes the invalid-value stderr line (got: ${errPrompt})`);
    } else {
      assert.ok(!errSwitch.includes("invalid recommended_model"), `${fixture}: no invalid-value stderr line on switchRole`);
      assert.ok(!errPrompt.includes("invalid recommended_model"), `${fixture}: no invalid-value stderr line on the prompt`);
    }
  }
});

test("E602 S7: roles outside the registry are unchanged — sr-engineer ignores .current/skill-sr-engineer.md; qa-engineer is served from its .current/ file exactly, with no core heading and its roleGuides entry ignored", async () => {
  // WHY: a registered role is the core plus a role guide, so its whole-file override is no longer read (R23); every
  // other role keeps today's behaviour, override included, until a later ticket registers it.
  // E605 change 7: qa-engineer is registered now, so the role outside the registry is ticket-reviewer (never split by
  // R40); the title is kept because done ticket docs/tickets/E602.md names it.
  const qaRel = "guides/qa/SKILL.md";
  const ws = await workspace({ roleGuides: { "ticket-reviewer": qaRel } });
  place(ws, "qa-guide", qaRel);
  const srOverride = "# Skill: sr-engineer\n\nLocal whole-file override. Marker E602-S7-SR-OVERRIDE.\n";
  const qaOverride = "# Skill: ticket-reviewer\n\nLocal whole-file override. Marker E602-S7-QA-OVERRIDE.\n";
  fs.writeFileSync(path.join(ws, ".current", "skill-sr-engineer.md"), srOverride);
  fs.writeFileSync(path.join(ws, ".current", "skill-ticket-reviewer.md"), qaOverride);

  const sr = both("sr-engineer", ws);
  assert.equal(sr.sop, expectedPart({ core: coreText(undefined) }), "sr-engineer: core from content/, its .current/ override ignored");
  assert.ok(!sr.sop.includes("E602-S7-SR-OVERRIDE"), "sr-engineer: the .current/ override text is not served");
  assert.equal(sr.prompt, sr.sop, "sr-engineer: both render paths serve the same role SOP part");

  const qa = both("ticket-reviewer", ws);
  assert.equal(qa.sop, qaOverride, "ticket-reviewer (switchRole): served from its .current/ file exactly as before");
  assert.equal(qa.prompt, qaOverride, "ticket-reviewer (prompt): served from its .current/ file exactly as before");
  assert.ok(!qa.sop.includes(CORE_HEADING), "ticket-reviewer: no core heading");
  assert.ok(!qa.sop.includes("E602-S7-QA-GUIDE") && !qa.sop.includes(GUIDE_HEADING), "ticket-reviewer: its roleGuides entry is ignored");
});
