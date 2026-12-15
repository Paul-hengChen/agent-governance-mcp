// Coded by @qa-engineer
// Tests (T-E594-01, T-E594-02) for docs/tickets/E594.md S1-S8 and S10 (specs/e594-stack-pack-slots.md): stack packs
// fill ten named slots in the sr-engineer, qa-engineer and code-reviewer SOPs at compose time.
// WHY: the three SOPs hard-coded one toolchain (tsc, CSS literals, playwright, npm test, ...), so an agent on another
// stack guessed. The contract: (1) with no stack chosen the served SOPs are byte-for-byte today's (the `default` pack
// holds today's text); (2) a pack (built in content/stack-<name>.md or the workspace's .current/stack-<name>.md,
// the workspace one winning) replaces only the method text in the slots, on BOTH render paths (buildPromptForRole
// and switchRole, which does not go through it); (3) a slot a pack leaves out gets a fixed stack-neutral sentence,
// never the default pack's text, and an unfilled `references` slot stays empty; (4) a stack with no pack gets the
// neutral sentences plus one warning line naming it; (5) a stack name that is not a plain name reads no file;
// (6) no `{{STACK:` token ever reaches served text.
// Public interface only: the two render paths (dist/prompts/build.js buildPromptForRole, dist/tools/role.js
// switchRole), the `.current/.config.json` key `defaultStack`, the pack file format and the content/ files. The pack
// format is read through the test-local parser in test/fixtures/e594/stack-pack.mjs, never prompts/stack-manifest.
// Fixtures: test/fixtures/e594/ (frozen pre-change SOP baselines with the install root as `<agc install>`, pack
// files); temp workspaces under os.tmpdir(). S9 is a command scenario (npm run check:md-tables && npm run
// check:agent-map) run by the judge, not here.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIXTURES = path.join(ROOT, "test", "fixtures", "e594");
const imp = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href);

const { buildPromptForRole, composeConstitution } = await imp("dist/prompts/build.js");
const { applyTextTransforms } = await imp("dist/prompts/text-transforms.js");
const { fillInstallRoot } = await imp("dist/prompts/install-root.js");
const { switchRole } = await imp("dist/tools/role.js");
const { setActiveStorage, FileHandoffStorage } = await imp("dist/tools/storage.js");
const { PROMPT_REGISTRY } = await imp("dist/tools/registry.js");
const { STACK_SLOTS, STACK_ROLES, tokenFor, parsePack } = await import(pathToFileURL(path.join(FIXTURES, "stack-pack.mjs")).href);

setActiveStorage(new FileHandoffStorage());

const PLACEHOLDER = "<agc install>";
const SEP = "\n\n---\n\n";
const HINT_RE = /\n\nRecommended model for this role: [^\n]+\.$/;
// tw_switch_role's roles (tools/role.ts ROLE_SKILL_MAP keys), for S8's "every role SOP".
const SWITCH_ROLES = [
  "pm", "researcher", "design-auditor", "sr-engineer", "code-reviewer", "qa-engineer",
  "architect", "doc-writer", "release-engineer", "coordinator", "ticket-reviewer",
];

// Copy / Strings (specs/e594-stack-pack-slots.md), verbatim.
const NEUTRAL = {
  "geometry-read":
    "      - **Read method:** read the root container's declared width, height, outer margins and stage type from the implementation's source and compare those numbers with the `## Layout / Canvas` values.",
  "render-self-check": "build the widget in an isolated view and render it (with the project's existing render harness",
  "build-check": "the project's type checker and linter.",
  "security-checks": "   - No injection vectors in the inputs this stack handles.",
  "test-runner": "the project's test command",
  "coverage": "when the project's coverage tool measures it",
  "suite-run": "with no human interaction",
};
const warningFor = (name) =>
  `Warning: stack ${JSON.stringify(name)} has no pack (built-in or in .current/); the stack-specific steps below use stack-neutral text.`;

// Where each neutral sentence must land (Interface Contracts 1: the token's place in the SOP line).
const NEUTRAL_IN_CONTEXT = {
  "sr-engineer": [
    ["geometry-read", NEUTRAL["geometry-read"]],
    ["render-self-check", `you MUST see your own output before handoff: ${NEUTRAL["render-self-check"]} — reuse it, don't add infra you won't keep)`],
    ["build-check", `5. Run type/lint: ${NEUTRAL["build-check"]} ZERO errors required.`],
    ["security-checks", `   - All external/user input validated at system boundaries.\n${NEUTRAL["security-checks"]}\n`],
  ],
  "qa-engineer": [
    ["test-runner", `   - **CI Runnability**: ${NEUTRAL["test-runner"]} runs headlessly with zero human interaction.`],
  ],
  "code-reviewer": [
    ["coverage", `Coverage: ≥ 80% line coverage on new/modified files ${NEUTRAL["coverage"]}; say so when it cannot.`],
    ["suite-run", `6. **Run the full suite** ${NEUTRAL["suite-run"]}, to completion within this turn;`],
  ],
};

// The reading step of each role (ticket change 1: the `references` token ends this line), by its line prefix and the
// sentence the line ends with today.
const READING_STEP = {
  "sr-engineer": { prefix: "4. Read the relevant ", end: "goes out by step 4c." },
  "qa-engineer": { prefix: "3. **Read first**", end: "they are decided, not open." },
  "code-reviewer": { prefix: "3. **Read inputs**", end: "stand in as the scenarios." },
};

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e594-stack-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

/**
 * A temp workspace with `.current/`. `defaultStack` set -> `.current/.config.json` declares it; `packs` maps a file
 * name under `.current/` to a fixture file name; `rootFiles` maps a workspace-root file name to a fixture file name.
 */
function workspace({ defaultStack, packs = {}, rootFiles = {}, dirs = [] } = {}) {
  const ws = path.join(TMP, `ws-${seq++}`);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  if (defaultStack !== undefined) {
    fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ schema_version: 2, defaultStack }));
  }
  for (const [name, fixture] of Object.entries(packs)) fs.copyFileSync(path.join(FIXTURES, fixture), path.join(ws, ".current", name));
  for (const [name, fixture] of Object.entries(rootFiles)) fs.copyFileSync(path.join(FIXTURES, fixture), path.join(ws, name));
  for (const d of dirs) fs.mkdirSync(path.join(ws, d), { recursive: true });
  return ws;
}

const spellings = (root) => [...new Set([root, fs.realpathSync(root)])].sort((a, b) => b.length - a.length);
/** The install root put back to the placeholder (the S1 comparison basis). */
const rootBack = (text) => {
  for (const r of spellings(ROOT)) text = text.split(r).join(PLACEHOLDER);
  return text;
};

/** The role SOP part of the prompt path: after the constitution's separator, before the state block, no model hint. */
function viaBuild(role, ws) {
  const text = buildPromptForRole(`skill-${role}.md`, `e594 ${role}`, ws, false).messages[0].content.text;
  const constitution = fillInstallRoot(applyTextTransforms(composeConstitution({ chain: true, design: false }, ws), { fullDetail: false }));
  assert.ok(text.startsWith(constitution + SEP), `buildPromptForRole(${role}): the prompt opens with the constitution and its separator`);
  const part = text.slice(constitution.length + SEP.length, text.lastIndexOf(SEP));
  assert.match(part, HINT_RE, `buildPromptForRole(${role}): the role part ends with the model hint`);
  return rootBack(part.replace(HINT_RE, ""));
}

/** The SOP switchRole serves. */
function viaSwitch(role, ws) {
  const res = JSON.parse(switchRole(role, ws));
  assert.equal(res.error, undefined, `switchRole(${role}) served without error`);
  return rootBack(res.sop);
}

const PATHS = { buildPromptForRole: viaBuild, switchRole: viaSwitch };
const count = (hay, needle) => hay.split(needle).length - 1;
const baseline = (role) => fs.readFileSync(path.join(FIXTURES, `baseline-${role}.txt`), "utf-8");
const fixturePack = (file) => parsePack(fs.readFileSync(path.join(FIXTURES, file), "utf-8"));
const lineStarting = (text, prefix, where) => {
  const hits = text.split("\n").filter((l) => l.startsWith(prefix));
  assert.equal(hits.length, 1, `${where}: exactly one line starts with ${JSON.stringify(prefix)}`);
  return hits[0];
};
/** The value a filled slot shows in served text (Interface Contracts 3: composer adds one space before references). */
const served = (slot, value) => (slot === "references" && value !== "" ? ` ${value}` : value);

/** Non-vacuity: the shipped SOP source carries each of its role's slot tokens exactly once. */
function assertTokensInSource() {
  for (const role of STACK_ROLES) {
    const src = fs.readFileSync(path.join(ROOT, "content", `skill-${role}.md`), "utf-8");
    for (const slot of STACK_SLOTS[role]) {
      assert.equal(count(src, tokenFor(slot)), 1, `content/skill-${role}.md holds ${tokenFor(slot)} exactly once`);
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — no stack chosen: served SOPs are unchanged
// ---------------------------------------------------------------------------------------------------------------

test("S1: with no defaultStack and no .current/stack-*.md, the sr-engineer, qa-engineer and code-reviewer SOPs equal the pre-change baselines byte for byte on both paths", () => {
  // WHY: existing adopters choose no stack; turning the method text into slots must not move one byte of what they
  // are served. The baselines were captured from the pre-change code (install root as <agc install>, no state block,
  // no model hint). The token check makes the equality non-vacuous: it must come from expanding the default pack,
  // not from SOP files that were never slotted.
  assertTokensInSource();
  const ws = workspace();
  for (const role of STACK_ROLES) {
    for (const [name, render] of Object.entries(PATHS)) {
      assert.equal(render(role, ws), baseline(role), `${role} via ${name} equals test/fixtures/e594/baseline-${role}.txt`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — a pack replaces every slot in both paths
// ---------------------------------------------------------------------------------------------------------------

test("S2: a workspace pack filling all ten slots (defaultStack fixture) puts every marker in its role's SOP on both paths and removes the default toolchain text", () => {
  // WHY: a non-web project must get its own method text in every slot, on both render paths, and none of the web
  // toolchain words the default pack carries.
  const pack = fixturePack("stack-all-slots.md");
  const ws = workspace({ defaultStack: "fixture", packs: { "stack-fixture.md": "stack-all-slots.md" } });
  for (const [name, render] of Object.entries(PATHS)) {
    const sops = Object.fromEntries(STACK_ROLES.map((r) => [r, render(r, ws)]));
    for (const role of STACK_ROLES) {
      const where = `${role} via ${name}`;
      assert.ok(!sops[role].startsWith("Warning: stack"), `${where}: the pack is found, so no warning line`);
      for (const slot of STACK_SLOTS[role]) {
        const v = pack[role][slot];
        assert.ok(v && v.includes("E594-MARK"), `fixture sanity: ${role}/${slot} has marker text`);
        assert.equal(count(sops[role], served(slot, v)), 1, `${where}: slot ${slot} holds the pack's marker text once`);
      }
      const { prefix, end } = READING_STEP[role];
      assert.equal(
        lineStarting(sops[role], prefix, where),
        lineStarting(baseline(role), prefix, `baseline ${role}`) + served("references", pack[role].references),
        `${where}: the references sentence ends the reading step, after one space`,
      );
      assert.ok(lineStarting(baseline(role), prefix, "baseline").endsWith(end), `baseline sanity: ${role} reading step ends ${end}`);
    }
    for (const word of ["npx tsc --noEmit", "getBoundingClientRect", "kitchen-sink", "playwright", "XSS"]) {
      assert.ok(!sops["sr-engineer"].includes(word), `sr-engineer via ${name}: no ${word}`);
    }
    assert.ok(!sops["qa-engineer"].includes("npm test"), `qa-engineer via ${name}: no npm test`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S3 — a slot the pack leaves out gets the neutral sentence
// ---------------------------------------------------------------------------------------------------------------

test("S3: a pack that fills every slot except coverage gives the code-reviewer SOP the neutral coverage sentence on both paths, never the default pack's text", () => {
  // WHY: falling back to the default pack would hand a non-web stack web-tooling method text; the neutral sentence
  // is stack-free.
  const pack = fixturePack("stack-no-coverage.md");
  assert.equal(Object.prototype.hasOwnProperty.call(pack["code-reviewer"], "coverage"), false, "fixture sanity: no coverage slot");
  const ws = workspace({ defaultStack: "nocov", packs: { "stack-nocov.md": "stack-no-coverage.md" } });
  for (const [name, render] of Object.entries(PATHS)) {
    const sop = render("code-reviewer", ws);
    const where = `code-reviewer via ${name}`;
    assert.equal(count(sop, NEUTRAL_IN_CONTEXT["code-reviewer"][0][1]), 1, `${where}: the coverage sentence holds the neutral text`);
    assert.ok(!sop.includes("when tooling measures it"), `${where}: the default pack's coverage text is absent`);
    assert.equal(count(sop, pack["code-reviewer"]["suite-run"]), 1, `${where}: the slots the pack fills still hold its text`);
    assert.ok(!sop.startsWith("Warning: stack"), `${where}: the pack is found, so no warning line`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S4 — a stack with no pack: neutral sentences and one warning
// ---------------------------------------------------------------------------------------------------------------

test("S4: defaultStack appel with no appel pack anywhere gives every non-references slot its neutral sentence, empty references, and one leading warning line naming appel, on both paths", () => {
  // WHY: a typo'd or not-yet-written stack must not silently serve the web method text; the agent is told once, up
  // front, that the stack-specific steps are generic.
  assert.ok(!fs.existsSync(path.join(ROOT, "content", "stack-appel.md")), "precondition: no built-in appel pack");
  const ws = workspace({ defaultStack: "appel" });
  for (const [name, render] of Object.entries(PATHS)) {
    for (const role of STACK_ROLES) {
      const sop = render(role, ws);
      const where = `${role} via ${name}`;
      const lines = sop.split("\n");
      assert.equal(lines[0], warningFor("appel"), `${where}: the SOP part starts with the warning line`);
      assert.equal(count(sop, "Warning: stack"), 1, `${where}: exactly one warning line`);
      assert.equal(lines.slice(1).join("\n").startsWith("Warning:"), false, `${where}: the line after the warning is the SOP`);
      for (const [slot, inContext] of NEUTRAL_IN_CONTEXT[role]) {
        assert.equal(count(sop, inContext), 1, `${where}: slot ${slot} holds its neutral sentence in place`);
      }
      const { prefix } = READING_STEP[role];
      assert.equal(
        lineStarting(sop, prefix, where),
        lineStarting(baseline(role), prefix, `baseline ${role}`),
        `${where}: the references slot is empty — the reading step reads as today`,
      );
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S5 — a workspace pack replaces the built-in pack of the same name
// ---------------------------------------------------------------------------------------------------------------

test("S5: a workspace .current/stack-default.md filling sr-engineer build-check puts its marker where npx tsc --noEmit stood, with no defaultStack key, on both paths", () => {
  // WHY: an adopter tunes the default stack without forking whole SOP files; the workspace pack wins over the
  // built-in one of the same name, as a skill override does.
  const ws = workspace({ packs: { "stack-default.md": "stack-default-override.md" } });
  for (const [name, render] of Object.entries(PATHS)) {
    const sop = render("sr-engineer", ws);
    const where = `sr-engineer via ${name}`;
    assert.equal(
      lineStarting(sop, "5. Run type/lint:", where),
      "5. Run type/lint: E594-OVERRIDE-build-check ZERO errors required.",
      `${where}: the marker stands where the type/lint commands stood`,
    );
    assert.ok(!sop.includes("npx tsc --noEmit"), `${where}: the built-in default pack's build-check text is gone`);
    assert.ok(!sop.startsWith("Warning: stack"), `${where}: the workspace pack is found, so no warning line`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S6 — every built-in pack fills every slot
// ---------------------------------------------------------------------------------------------------------------

test("S6: every built-in content/stack-*.md has sr-engineer, qa-engineer and code-reviewer sections filling every slot of the role", () => {
  // WHY: a built-in pack that drops a slot would serve the neutral sentence for a stack agc claims to support; only
  // `references` may be empty (R23).
  const packs = fs.readdirSync(path.join(ROOT, "content")).filter((f) => /^stack-.*\.md$/.test(f));
  assert.ok(packs.includes("stack-default.md"), "content/stack-default.md ships (the default pack holds today's text)");
  for (const file of packs) {
    const pack = parsePack(fs.readFileSync(path.join(ROOT, "content", file), "utf-8"));
    for (const role of STACK_ROLES) {
      assert.ok(pack[role], `content/${file}: has a ## ${role} section`);
      for (const slot of STACK_SLOTS[role]) {
        assert.ok(Object.prototype.hasOwnProperty.call(pack[role], slot), `content/${file}: ${role} fills ${slot}`);
        if (slot !== "references") assert.notEqual(pack[role][slot], "", `content/${file}: ${role}/${slot} is not empty`);
      }
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S7 — a stack name that is not a plain name reads no file
// ---------------------------------------------------------------------------------------------------------------

test("S7: defaultStack a/../../x is treated as a stack with no pack (warning naming the value) and the pack-shaped x.md at the workspace root never reaches the SOP, on both paths", () => {
  // WHY: the stack name becomes part of a file path; a name with path separators must not let a config value read
  // an arbitrary file into an agent's instructions. `.current/stack-a/` exists so that the traversal path really
  // resolves to <ws>/x.md, i.e. an implementation that skipped the name check would read it.
  const ws = workspace({ defaultStack: "a/../../x", rootFiles: { "x.md": "root-x.md" }, dirs: [".current/stack-a"] });
  assert.ok(fs.existsSync(path.join(ws, ".current", "stack-a/../../x.md")), "precondition: the traversal path resolves to the planted file");
  for (const [name, render] of Object.entries(PATHS)) {
    const sop = render("sr-engineer", ws);
    const where = `sr-engineer via ${name}`;
    assert.equal(sop.split("\n")[0], warningFor("a/../../x"), `${where}: composed as a stack with no pack, the warning naming the given value`);
    assert.ok(!sop.includes("E594-ROOTX"), `${where}: none of the root x.md text appears`);
    for (const [slot, inContext] of NEUTRAL_IN_CONTEXT["sr-engineer"]) {
      assert.equal(count(sop, inContext), 1, `${where}: slot ${slot} holds its neutral sentence`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S8 — no slot token reaches served text
// ---------------------------------------------------------------------------------------------------------------

test("S8: in the S1, S2 and S4 workspaces, no prompt and no tw_switch_role SOP contains {{STACK:", () => {
  // WHY: a raw token in served text is an instruction the agent cannot follow. Non-vacuous only while the SOP sources
  // hold tokens, so the source check runs first.
  assertTokensInSource();
  const workspaces = {
    S1: workspace(),
    S2: workspace({ defaultStack: "fixture", packs: { "stack-fixture.md": "stack-all-slots.md" } }),
    S4: workspace({ defaultStack: "appel" }),
  };
  for (const [label, ws] of Object.entries(workspaces)) {
    for (const entry of PROMPT_REGISTRY) {
      for (const fullDetail of [false, true]) {
        const text = buildPromptForRole(entry.skillFile, entry.description, ws, fullDetail).messages[0].content.text;
        assert.ok(!text.includes("{{STACK:"), `${label}: prompt ${entry.name} (fullDetail=${fullDetail}) holds no {{STACK:`);
      }
    }
    for (const role of SWITCH_ROLES) {
      const res = JSON.parse(switchRole(role, ws));
      assert.equal(res.error, undefined, `${label}: switchRole(${role}) served`);
      assert.ok(!res.sop.includes("{{STACK:"), `${label}: switchRole(${role}) holds no {{STACK:`);
    }
  }
});

// ---------------------------------------------------------------------------------------------------------------
// S10 — a references slot the pack leaves out stays empty
// ---------------------------------------------------------------------------------------------------------------

test("S10: a pack filling every slot except the three references slots leaves each role's reading step as the default pack serves it, with no neutral sentence, on both paths", () => {
  // WHY: `references` lists documents a stack must read first; there is no stack-neutral list, so an unfilled one
  // adds nothing (R23) rather than a filler sentence.
  const pack = fixturePack("stack-no-references.md");
  const ws = workspace({ defaultStack: "noref", packs: { "stack-noref.md": "stack-no-references.md" } });
  for (const [name, render] of Object.entries(PATHS)) {
    for (const role of STACK_ROLES) {
      assert.equal(Object.prototype.hasOwnProperty.call(pack[role], "references"), false, `fixture sanity: ${role} has no references slot`);
      const sop = render(role, ws);
      const where = `${role} via ${name}`;
      const { prefix, end } = READING_STEP[role];
      const line = lineStarting(sop, prefix, where);
      assert.equal(line, lineStarting(baseline(role), prefix, `baseline ${role}`), `${where}: the reading step reads as with the default pack`);
      assert.ok(line.endsWith(end), `${where}: the reading step still ends with its own sentence`);
      const other = STACK_SLOTS[role].find((s) => s !== "references");
      assert.equal(count(sop, pack[role][other]), 1, `${where}: the pack's other slots are applied (${other})`);
      assert.ok(!sop.startsWith("Warning: stack"), `${where}: the pack is found, so no warning line`);
    }
  }
});
