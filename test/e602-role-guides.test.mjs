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

const CORE_BLOCK = `${CORE_HEADING}\n${CORE_SENTENCE}\n\n`;
const SR_STEP = 4;
const SR_CORE_TIER = "opus";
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

function place(ws, fixture, rel) {
  const dest = path.join(ws, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(FIXTURES, fixture, "SKILL.md"), dest);
  return dest;
}

function fixtureBody(fixture) {
  const text = fs.readFileSync(path.join(FIXTURES, fixture, "SKILL.md"), "utf-8");
  const m = text.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  assert.ok(m, `fixture ${fixture} has front matter`);
  return text.slice(m[0].length);
}

function coreText(host) {
  const load = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
  const raw = composeSkill("skill-sr-engineer.md", hostCapabilitiesFor(host), load, () => false);
  const { body } = parseSkillFile(expandPartials(raw, load));
  return fillInstallRoot(applyTextTransforms(body, { fullDetail: false }));
}

function expectedPart({ warnings = [], core, guide }) {
  const head = warnings.length > 0 ? `${warnings.join("\n")}\n\n` : "";
  if (guide === undefined) return head + CORE_BLOCK + core;
  return head + CORE_BLOCK + core.replace(/\n+$/, "") + "\n\n" + guide;
}

function guideBlock({ compat, dir, tail }) {
  const lines = [GUIDE_HEADING];
  if (compat !== undefined) lines.push(compatLine(compat));
  lines.push(folderLine(dir));
  return `${lines.join("\n")}\n\n${tail}`;
}

const trimEnd = (s) => s.replace(/\s+$/, "");

function promptPart(text) {
  const start = text.indexOf(SEP);
  assert.notEqual(start, -1, "the prompt has a constitution / skill separator");
  const rest = text.slice(start + SEP.length);
  const hint = rest.indexOf(`\n\n${HINT}`);
  const end = hint !== -1 ? hint : rest.lastIndexOf(SEP);
  assert.ok(end > 0, "the role SOP part is followed by the model hint or the state block");
  return rest.slice(0, end);
}

function both(role, ws) {
  const res = JSON.parse(switchRole(role, ws));
  assert.equal(res.error, undefined, `switchRole(${role}) served without error: ${res.error}`);
  const promptText = buildPromptForRole(`skill-${role}.md`, "e602", ws).messages[0].content.text;
  return { res, promptText, sop: res.sop, prompt: promptPart(promptText) };
}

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

test("E602 S1: with no roleGuides key, sr-engineer is served as the core heading, the core sentence and the core text, identical on both render paths", async () => {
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
  const rel = "guides/go-craft/SKILL.md";
  const ws = await workspace({ roleGuides: { "sr-engineer": rel } });
  place(ws, "pasted", rel);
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

test("E602 S7: a registered role ignores its whole-file override — sr-engineer is served from the core, not from .current/skill-sr-engineer.md", async () => {
  const ws = await workspace();
  const srOverride = "# Skill: sr-engineer\n\nLocal whole-file override. Marker E602-S7-SR-OVERRIDE.\n";
  fs.writeFileSync(path.join(ws, ".current", "skill-sr-engineer.md"), srOverride);

  const sr = both("sr-engineer", ws);
  assert.equal(sr.sop, expectedPart({ core: coreText(undefined) }), "sr-engineer: core from content/, its .current/ override ignored");
  assert.ok(!sr.sop.includes("E602-S7-SR-OVERRIDE"), "sr-engineer: the .current/ override text is not served");
  assert.equal(sr.prompt, sr.sop, "sr-engineer: both render paths serve the same role SOP part");
});
