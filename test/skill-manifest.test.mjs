// Coded by @qa-engineer
// Tests for specs/d6-host-capability-compose-axis.md: host-state unit tests for
// prompts/skill-manifest.ts (composeSkill, hostCapabilitiesFor,
// includeSkillSegment), plus the config `host` precedence, `.current/` override
// and unsplit-passthrough contracts its three call sites depend on.
// Spec-to-test map and precedence coverage:
// specs/e260h-comment-rationale.md (test/skill-manifest.test.mjs).

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const CONTENT_DIR = path.join(ROOT, "content");
const GOLDEN = path.join(ROOT, "test", "fixtures", "compose-golden", "skill-coordinator-monolith.txt");

const {
  composeSkill,
  hostCapabilitiesFor,
  includeSkillSegment,
  SKILL_SEGMENTS,
} = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
const { buildPromptForRole, stripOriginTags, stripRationale } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { switchRole } = await import(path.join(ROOT, "dist", "tools", "role.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
// The shared strip pass, plus the two stages switchRole runs it
// after (E51, T-E51-03) — needed to prove parity rather than re-implement the pipeline here.
const { applyTextTransforms } = await import(path.join(ROOT, "dist", "prompts", "text-transforms.js"));
const { fillInstallRoot } = await import(path.join(ROOT, "dist", "prompts", "install-root.js"));
const { parseSkillFile } = await import(path.join(ROOT, "dist", "tools", "skill-frontmatter.js"));
const { expandPartials } = await import(path.join(ROOT, "dist", "prompts", "partials-manifest.js"));

// The 9 per-role keys of ROLE_SKILL_MAP (tools/role.ts) whose skill file is
// `skill-<role>.md` on disk. ROLE_SKILL_MAP also holds a 10th key, `coordinator`
// (E392), mapped to the split logical skill `skill-coordinator.md`; it is NOT in
// this list because the witness test below reads `skill-${role}.md` from disk and
// that file does not exist. `teamwork` / `teamwork-lite` are prompt ids served by
// prompts/build.ts, not switchRole roles. The coordinator switchRole path is
// covered by test/e392-subagent-templates.test.mjs.
// E602 (docs/tickets/E602.md change 3): a role registered in prompts/role-guide.ts is served as the core heading
// block, then its core text (then an optional role guide, absent here: no roleGuides key). Registry: sr-engineer, qa-engineer (E605), code-reviewer (E606), pm (E607), architect (E609).
const E602_REGISTERED_ROLES = new Set(["sr-engineer", "qa-engineer", "code-reviewer", "pm", "architect"]);
const E602_CORE_BLOCK =
  "## Core SOP (agc)\nThis section is agc's process. Where the role guide below disagrees with it, this section wins. If your subagent definition carries a role guide of its own, that guide takes precedence over the role guide below.\n\n";

const ALL_SWITCHROLE_ROLES = [
  "pm",
  // "researcher" — deleted by E613 (docs/tickets/E613.md changes 1, 3): tw_switch_role no longer serves it.
  // "design-auditor" — deleted by E612 (docs/tickets/E612.md changes 1-2): tw_switch_role no longer serves it.
  "sr-engineer",
  "code-reviewer",
  "qa-engineer",
  "architect",
  // "doc-writer" — deleted by E616 (docs/tickets/E616.md changes 1-2): tw_switch_role no longer serves it.
  // "release-engineer" — deleted by E615 (docs/tickets/E615.md changes 1-2): tw_switch_role no longer serves it.
];

function readContent(f) {
  return fs.readFileSync(path.join(CONTENT_DIR, f), "utf-8");
}

function mkWorkspace() {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twd6-skillmanifest-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  return ws;
}

// ---------------------------------------------------------------------------
// hostCapabilitiesFor — pure capability map (architecture Interface Contracts)
// ---------------------------------------------------------------------------

test("hostCapabilitiesFor: \"claude-code\" is the only host string that yields taskTool:true", () => {
  assert.deepEqual(hostCapabilitiesFor("claude-code"), { taskTool: true });
});

test("t-hostcaps-default-lean — AC3 safe default: absent/unknown/empty host all yield taskTool:false", () => {
  for (const host of [undefined, "", "cursor", "continue", "anti-gravity", "Claude-Code", "claude_code"]) {
    assert.deepEqual(
      hostCapabilitiesFor(host),
      { taskTool: false },
      `hostCapabilitiesFor(${JSON.stringify(host)}) must default lean (case/spelling variants are NOT the canonical "claude-code" string)`,
    );
  }
});

// ---------------------------------------------------------------------------
// includeSkillSegment — pure predicate (mirrors constitution-manifest's includeSegment)
// ---------------------------------------------------------------------------

test("t-includeSkillSegment-pure: \"core\" always includes; \"host:claude-code\" gates strictly on caps.taskTool", () => {
  assert.equal(includeSkillSegment("core", { taskTool: true }), true);
  assert.equal(includeSkillSegment("core", { taskTool: false }), true);
  assert.equal(includeSkillSegment("host:claude-code", { taskTool: true }), true);
  assert.equal(includeSkillSegment("host:claude-code", { taskTool: false }), false);
});

// ---------------------------------------------------------------------------
// Golden byte-identity: composeSkill under the full-capability profile
// reproduces the retired monolith byte-for-byte (AC5). Compared against the FROZEN
// fixture (test/fixtures/compose-golden/skill-coordinator-monolith.txt), never
// the live content/skill-coordinator.md, which the same change retires (T-D6-04).
// ---------------------------------------------------------------------------

test("t-golden-byte-identity (AC1/AC5): composeSkill(\"skill-coordinator.md\", {taskTool:true}) === frozen golden monolith, byte-for-byte", () => {
  const golden = fs.readFileSync(GOLDEN, "utf-8");
  const composed = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), readContent);
  assert.equal(composed, golden, "full-capability composition must reproduce the golden monolith exactly (Option R invariant)");
  assert.equal(composed.length, golden.length, "byte length must also match exactly (defends against any invisible whitespace drift)");
});

test("t-full-includes-host (AC1): full composition contains every host-tagged fragment's unique content", () => {
  const full = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), readContent);
  assert.match(full, /\*\*Subagent Dispatch \(Claude Code\)\*\*/, "must include coord-02 dispatch prose");
  assert.match(full, /## Subagent Reply Watermark Validation/, "must include coord-04 watermark prose");
  assert.match(full, /## Subagent Token Observability/, "must include coord-06 token-observability prose");
  assert.match(full, /Token Budget Brake/, "must include coord-06 token-budget-brake prose");
});

// ---------------------------------------------------------------------------
// Behavioural pin for the dispatch-pin obligations (E91, E103). The golden test
// pins bytes, which a re-baseline could make pass after an obligation was
// dropped. This runs the coordinator's real render path (composeSkill, strip
// frontmatter, stripOriginTags, stripRationale) and asserts the obligations
// survive and the three retired enforcement-implying strings are absent.
// ---------------------------------------------------------------------------

test("t-e91-e103-behavioural-pin: explicit-model dispatch obligation and self-report framing survive strip passes; retired enforcement wording does not", () => {
  const raw = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), readContent);
  const body = raw.startsWith("---") ? raw.slice(raw.indexOf("---", 3) + 3).trimStart() : raw;
  const composed = stripRationale(stripOriginTags(body));

  // The model argument is required on every Task dispatch, with an
  // explicit resolution order and a stop-and-report escape hatch (E103 iii).
  assert.match(
    composed,
    /the `model` argument is REQUIRED on every call, omitting it is the defect/,
    "coord-02's REQUIRED-model dispatch obligation must survive composition",
  );
  assert.match(
    composed,
    /resolve `<resolved tier>` from the `dispatch_pins` entry for `<next_role>` if present, else that role's `~\/\.claude\/agents\/<role>\.md` `model` frontmatter/,
    "coord-02's dispatch_pins-else-agent-frontmatter resolution order must survive composition",
  );
  assert.match(
    composed,
    /a role with no resolvable tier is a report to the human, not a silent omission/,
    "coord-02's no-resolvable-tier escape hatch must survive composition",
  );

  // The coordinator has no channel to confirm which model actually
  // served a turn — pins are self-reported, not verified (E91 iii).
  assert.match(
    composed,
    /that is how a dispatch-time `model` pin gets silently dropped from the resume call/,
    "coord-03's reworded Crash-Resume step-3 warrant must survive composition",
  );
  assert.match(
    composed,
    /Passing the override is all the coordinator can do here — it has no channel to confirm which model\s+actually served the resumed turn/,
    "coord-03's self-report disclaimer must survive composition",
  );
  assert.match(
    composed,
    /this is a \*\*self-report\*\* check, not a served-model verification/,
    "coord-04's Pinned-tier self-report framing must survive composition",
  );
  assert.match(
    composed,
    /a mismatch means only that the reply\s+did not claim the pinned tier, and a match never establishes which model actually served the turn/,
    "coord-04's self-report premise must survive composition",
  );
  assert.match(
    composed,
    /also surface in your relay that the reply did not claim the pin/,
    "coord-04's honest relay obligation must survive composition",
  );

  // The three retired enforcement-implying strings must be gone from the
  // composed bundle, not merely absent from the source diff — this is what a
  // golden refresh alone cannot detect (a byte-identity fixture re-baselines
  // to whatever the source currently says, so it never fails if the source
  // regresses to the old wording AND the fixture is regenerated in the same
  // change).
  for (const retired of [
    "the pin did not take effect",
    "verify they're honored",
    "silently degrades back to frontmatter default",
  ]) {
    assert.ok(
      !composed.includes(retired),
      `retired enforcement-implying string must NOT survive composition: ${JSON.stringify(retired)}`,
    );
  }
});

// ---------------------------------------------------------------------------
// Lean composition excludes every host-tagged fragment, keeps every core
// fragment (AC2). Verified two ways: (a) negative/positive content assertions on the
// unique per-fragment markers above, AND (b) exact string equality against an
// INDEPENDENTLY concatenated core-only reconstruction (hardcoded fragment list,
// not derived from SKILL_SEGMENTS — so a registry bug can't hide from this test).
// ---------------------------------------------------------------------------

test("t-lean-excludes-host (AC2): lean composition (taskTool:false) drops every host-tagged fragment's unique content", () => {
  const lean = composeSkill("skill-coordinator.md", hostCapabilitiesFor(undefined), readContent);
  assert.doesNotMatch(lean, /\*\*Subagent Dispatch \(Claude Code\)\*\*/, "lean must NOT include coord-02 dispatch prose");
  assert.doesNotMatch(lean, /## Subagent Reply Watermark Validation/, "lean must NOT include coord-04 watermark prose");
  assert.doesNotMatch(lean, /## Subagent Token Observability/, "lean must NOT include coord-06 token-observability prose");
  assert.doesNotMatch(lean, /Dispatch Brief Template/, "lean must NOT include the coord-02 dispatch brief template");
});

test("t-lean-keeps-core (AC2/AC3): lean composition still carries the tw_switch_role fallback and the SOP (non-CC hosts must not lose shared rules)", () => {
  const lean = composeSkill("skill-coordinator.md", hostCapabilitiesFor(undefined), readContent);
  assert.match(lean, /Fallback \(`tw_switch_role`\)/, "lean must retain the core fallback instruction (non-CC host's own routing rule)");
  assert.match(lean, /## SOP/, "lean must retain the core SOP section");
  assert.match(lean, /## Visual Verdict Boundary/, "lean must retain the core Visual Verdict Boundary section");
  assert.match(lean, /recommended_model: sonnet/, "lean must retain the frontmatter (lives in the first CORE fragment, coord-01)");
});

test("t-lean-exact-core-concat (AC2): lean composition equals the exact concatenation of ONLY the core-tagged fragments, in document order", () => {
  // Independent oracle: hardcoded fragment list (not read from SKILL_SEGMENTS)
  // so this test would catch a registry mis-tag, not just re-confirm it.
  const expectedLean = [
    "coord-01-core-head.md",
    "coord-03-core-fallback.md",
    "coord-05-core-visual-drift.md",
    "coord-07-core-sop.md",
  ].map(readContent).join("");
  const lean = composeSkill("skill-coordinator.md", hostCapabilitiesFor(undefined), readContent);
  assert.equal(lean, expectedLean, "lean composition must equal the exact core-fragment concatenation — no more, no less");
});

test("SKILL_SEGMENTS registry: skill-coordinator.md's 7 fragments carry exactly 4 core + 3 host:claude-code tags, in document order", () => {
  const segs = SKILL_SEGMENTS["skill-coordinator.md"];
  assert.ok(Array.isArray(segs) && segs.length === 7, "registry must list exactly 7 ordered fragments");
  const tags = segs.map((s) => s.tag);
  assert.deepEqual(tags, ["core", "host:claude-code", "core", "host:claude-code", "core", "host:claude-code", "core"]);
});

// ---------------------------------------------------------------------------
// Unsplit-skill passthrough (precedence 3): a skill filename absent from
// SKILL_SEGMENTS composes as the whole file, identically regardless of caps.
// ---------------------------------------------------------------------------

test("t-unsplit-passthrough: composeSkill on an unsplit skill (skill-pm.md) is whole-file passthrough, host-independent", () => {
  const whole = readContent("skill-pm.md");
  const full = composeSkill("skill-pm.md", hostCapabilitiesFor("claude-code"), readContent);
  const lean = composeSkill("skill-pm.md", hostCapabilitiesFor(undefined), readContent);
  assert.equal(full, whole, "unsplit skill under taskTool:true must equal the raw file verbatim");
  assert.equal(lean, whole, "unsplit skill under taskTool:false must ALSO equal the raw file verbatim (AC6(b): unsplit skills are byte-identical on every path)");
  assert.equal(full, lean, "unsplit skill composition must be host-independent");
});

// ---------------------------------------------------------------------------
// Whole-file `.current/` override bypass (precedence 1): an explicit workspace
// override wins over BOTH fragment composition and host filtering — even when
// caps would otherwise select the lean or the full profile.
// ---------------------------------------------------------------------------

test("t-override-bypass-lean: a whole-file .current/ override returns verbatim under taskTool:false, bypassing fragment filtering", () => {
  const overrideText = "# OVERRIDDEN SKILL TEXT — workspace-local, no fragments\n";
  const hasOverride = (f) => f === "skill-coordinator.md";
  const load = (f) => (f === "skill-coordinator.md" ? overrideText : readContent(f));
  const out = composeSkill("skill-coordinator.md", hostCapabilitiesFor(undefined), load, hasOverride);
  assert.equal(out, overrideText, "override must be returned verbatim, not fragment-filtered");
});

test("t-override-bypass-full: a whole-file .current/ override returns verbatim under taskTool:true too (override wins regardless of caps)", () => {
  const overrideText = "# OVERRIDDEN SKILL TEXT — workspace-local, no fragments\n";
  const hasOverride = (f) => f === "skill-coordinator.md";
  const load = (f) => (f === "skill-coordinator.md" ? overrideText : readContent(f));
  const out = composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), load, hasOverride);
  assert.equal(out, overrideText, "override must win even when caps.taskTool is true (precedence 1 beats precedence 2 unconditionally)");
});

test("composeSkill: no hasOverride callback provided (optional param) falls through to fragment composition, not a crash", () => {
  const out = composeSkill("skill-coordinator.md", hostCapabilitiesFor(undefined), readContent);
  assert.match(out, /Fallback \(`tw_switch_role`\)/, "with no hasOverride arg, composition proceeds via the fragment registry");
});

// ---------------------------------------------------------------------------
// Config `host` field precedence — end-to-end through the real call site
// (prompts/build.ts buildPromptForRole), which is what actually derives
// hostCaps from loadConfig(workspacePath).host. composeSkill itself is
// caps-source-agnostic; this is the integration proof the wiring works.
// ---------------------------------------------------------------------------

test("t-config-host-precedence-lean-default (AC3): buildPromptForRole with NO .current/.config.json composes skill-coordinator.md LEAN (in-server GetPrompt default)", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  const text = buildPromptForRole("skill-coordinator.md", "teamwork", ws, false, "workspace_path arg", true).messages[0].content.text;
  assert.doesNotMatch(text, /\*\*Subagent Dispatch \(Claude Code\)\*\*/, "no config host -> lean: no Task-dispatch prose in the composed prompt");
  assert.match(text, /Fallback \(`tw_switch_role`\)/, "no config host -> lean still retains the core fallback instruction");
  fs.rmSync(ws, { recursive: true, force: true });
});

test("t-config-host-precedence-full-path (explicit config wins): .current/.config.json {\"host\":\"claude-code\"} composes skill-coordinator.md FULL via buildPromptForRole", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ host: "claude-code" }));
  const text = buildPromptForRole("skill-coordinator.md", "teamwork", ws, false, "workspace_path arg", true).messages[0].content.text;
  assert.match(text, /\*\*Subagent Dispatch \(Claude Code\)\*\*/, "explicit host:\"claude-code\" config must restore Task-dispatch prose on the in-server path");
  assert.match(text, /## Subagent Reply Watermark Validation/, "explicit host config must restore watermark-validation prose");
  fs.rmSync(ws, { recursive: true, force: true });
});

test("t-config-host-precedence: an unrecognized host string (e.g. \"cursor\") still composes LEAN, same as absent", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ host: "cursor" }));
  const text = buildPromptForRole("skill-coordinator.md", "teamwork", ws, false, "workspace_path arg", true).messages[0].content.text;
  assert.doesNotMatch(text, /\*\*Subagent Dispatch \(Claude Code\)\*\*/, "unrecognized host must NOT be treated as claude-code");
  fs.rmSync(ws, { recursive: true, force: true });
});

test("t-config-host-precedence: a workspace-local whole-file .current/skill-coordinator.md override wins even with host:\"claude-code\" configured", async () => {
  setActiveStorage(new FileHandoffStorage());
  const ws = mkWorkspace();
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify({ host: "claude-code" }));
  const overrideText = "---\nrecommended_model: sonnet\n---\n# Workspace override skill text\n";
  fs.writeFileSync(path.join(ws, ".current", "skill-coordinator.md"), overrideText);
  const text = buildPromptForRole("skill-coordinator.md", "teamwork", ws, false, "workspace_path arg", true).messages[0].content.text;
  assert.match(text, /Workspace override skill text/, "whole-file override must win over fragment composition even when host caps would otherwise be full");
  assert.doesNotMatch(text, /\*\*Subagent Dispatch \(Claude Code\)\*\*/, "override text must be used verbatim — no fragment content should leak in");
  fs.rmSync(ws, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// switchRole (tools/role.ts), the second render path. The 9 per-role keys listed
// above map to unsplit skills, so host filtering has no visible effect there;
// this pins that an unsplit skill's output is host-independent. (The one split
// skill reachable via switchRole, `coordinator`, is host-filtered and is covered
// by test/e392-subagent-templates.test.mjs.)
// ---------------------------------------------------------------------------

test("t-switchRole-unsplit-host-independent: switchRole(\"sr-engineer\", ws) returns identical sop text with and without host:\"claude-code\" configured", () => {
  const wsLean = mkWorkspace();
  const wsFull = mkWorkspace();
  fs.writeFileSync(path.join(wsFull, ".current", ".config.json"), JSON.stringify({ host: "claude-code" }));
  const leanResp = JSON.parse(switchRole("sr-engineer", wsLean));
  const fullResp = JSON.parse(switchRole("sr-engineer", wsFull));
  assert.equal(leanResp.sop, fullResp.sop, "unsplit skill-sr-engineer.md must be identical via switchRole regardless of host config");
  fs.rmSync(wsLean, { recursive: true, force: true });
  fs.rmSync(wsFull, { recursive: true, force: true });
});

test("t-switchRole-does-not-throw: switchRole succeeds for every ROLE_SKILL_MAP role on a workspace with no config at all (AC3 default path, no crash)", () => {
  const ws = mkWorkspace();
  for (const role of ALL_SWITCHROLE_ROLES) {
    const resp = JSON.parse(switchRole(role, ws));
    assert.ok(!resp.error, `switchRole("${role}") must not error on a config-less workspace: ${resp.error}`);
    assert.ok(resp.sop && resp.sop.length > 0, `switchRole("${role}") must return non-empty sop text`);
  }
  fs.rmSync(ws, { recursive: true, force: true });
});

// ---------------------------------------------------------------------------
// Strip parity across both skill-render paths (E51). switchRole, the busier
// path, used to skip stripOriginTags and stripRationale, so role SOPs reached
// agents with raw origin and rationale markers. These tests pin marker-free
// output for every role and the strip-pass contract.
// Spec-to-test map: specs/e260h-comment-rationale.md (test/skill-manifest.test.mjs).
// ---------------------------------------------------------------------------

const ORIGIN_MARKER = "<!-- origin:";
const RATIONALE_MARKER = "<!-- rationale:";

// WHY a witness test guards AC1: "output contains no marker" passes trivially if
// the markers were deleted from content/ instead of stripped at render time.
// This pins that the fences still EXIST in source, so t-e51-switchRole-marker-free
// is measuring the strip pass rather than an empty input.
test("t-e51-witness-fences-exist-in-source: at least one switchRole-reachable skill file still carries raw origin/rationale fences on disk", () => {
  const withFences = ALL_SWITCHROLE_ROLES
    .map((role) => `skill-${role}.md`)
    .filter((f) => {
      const raw = readContent(f);
      return raw.includes(ORIGIN_MARKER) || raw.includes(RATIONALE_MARKER);
    });
  assert.ok(
    withFences.length > 0,
    "no skill file carries origin/rationale fences any more — t-e51-switchRole-marker-free would be vacuous; re-derive that test against real fenced input",
  );
});

test("t-e51-switchRole-marker-free: switchRole sop carries zero origin/rationale markers for every ROLE_SKILL_MAP role", () => {
  const ws = mkWorkspace();
  for (const role of ALL_SWITCHROLE_ROLES) {
    const { sop } = JSON.parse(switchRole(role, ws));
    assert.ok(
      !sop.includes(ORIGIN_MARKER),
      `switchRole("${role}") leaked an origin marker — the acting agent must never see maintainer provenance fences`,
    );
    assert.ok(
      !sop.includes(RATIONALE_MARKER),
      `switchRole("${role}") leaked a rationale marker — tw_switch_role is a dispatch path and strips rationale like buildPromptForRole does`,
    );
  }
  fs.rmSync(ws, { recursive: true, force: true });
});

// WHY: parity means the SAME implementation, not two functions that happen to
// agree today. Recomputing the expected text through the strippers imported from
// dist/prompts/build.js and asserting byte-equality would pass even if role.ts
// held a private copy — so this asserts equality against the SHARED pass, and
// t-e51-build-reexport-surface pins that build.js's names resolve to that same
// module.
test("t-e51-switchRole-uses-the-shared-pass: sop is byte-identical to applyTextTransforms(body, {fullDetail:false}) over the same composed input", () => {
  const ws = mkWorkspace();
  for (const role of ALL_SWITCHROLE_ROLES) {
    const skillFile = `skill-${role}.md`;
    const loadFile = (f) => readContent(f);
    const composed = composeSkill(skillFile, hostCapabilitiesFor(undefined), loadFile, () => false);
    const { body } = parseSkillFile(expandPartials(composed, loadFile));
    const core = fillInstallRoot(applyTextTransforms(body, { fullDetail: false }));
    const expected = E602_REGISTERED_ROLES.has(role) ? E602_CORE_BLOCK + core : core;
    const { sop } = JSON.parse(switchRole(role, ws));
    assert.equal(sop, expected, `switchRole("${role}") must render through the shared text-transform pass, byte-for-byte`);
  }
  fs.rmSync(ws, { recursive: true, force: true });
});

// WHY: the E51 cut mandated a re-export rather than a moved export, because ~40
// call sites in test/context-budget.test.mjs and scripts/measure-context-cost.mjs
// import both names from dist/prompts/build.js. This pins that public surface so a
// future tidy-up cannot quietly break every token-budget test at once.
test("t-e51-build-reexport-surface: stripRationale/stripOriginTags remain importable from build.js and are the same functions text-transforms.js exports", async () => {
  const fromBuild = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const fromModule = await import(path.join(ROOT, "dist", "prompts", "text-transforms.js"));
  assert.equal(typeof fromBuild.stripRationale, "function", "build.js must still export stripRationale");
  assert.equal(typeof fromBuild.stripOriginTags, "function", "build.js must still export stripOriginTags");
  assert.equal(fromBuild.stripRationale, fromModule.stripRationale, "build.js's stripRationale must BE text-transforms.js's — a copy would reintroduce the drift E51 closed");
  assert.equal(fromBuild.stripOriginTags, fromModule.stripOriginTags, "build.js's stripOriginTags must BE text-transforms.js's — a copy would reintroduce the drift E51 closed");
});

// WHY: fullDetail is the one knob that must survive relocation — buildPromptForRole
// still needs a full-detail mode that keeps rationale prose, while origin fences
// are stripped unconditionally at every detail level.
test("t-e51-applyTextTransforms-contract: origin stripped always, rationale only when fullDetail is false; idempotent; no-marker passthrough", () => {
  const text = [
    "Rule text<!-- origin:start --> (v9.9.9)<!-- origin:end --> continues.",
    "<!-- rationale:start -->Reason: war story.<!-- rationale:end -->",
    "Trailing rule.",
  ].join("\n");

  const dispatch = applyTextTransforms(text, { fullDetail: false });
  assert.ok(!dispatch.includes(ORIGIN_MARKER) && !dispatch.includes("(v9.9.9)"), "dispatch mode strips origin spans and their content");
  assert.ok(!dispatch.includes(RATIONALE_MARKER) && !dispatch.includes("war story"), "dispatch mode strips rationale blocks");
  assert.ok(dispatch.includes("Rule text") && dispatch.includes("Trailing rule."), "no operative rule text may be lost");

  const full = applyTextTransforms(text, { fullDetail: true });
  assert.ok(!full.includes(ORIGIN_MARKER) && !full.includes("(v9.9.9)"), "origin spans are stripped at EVERY detail level");
  assert.ok(full.includes("war story"), "fullDetail must retain rationale prose");

  assert.equal(applyTextTransforms(dispatch, { fullDetail: false }), dispatch, "must be idempotent");
  const plain = "No markers here.\nJust text.\n";
  assert.equal(applyTextTransforms(plain, { fullDetail: false }), plain, "no-marker input must pass through unchanged (safety default)");
});

// WHY: the pass runs AFTER parseSkillFile, on the body only. If it ever ran over
// the whole file, YAML frontmatter would be in scope and recommended_model — the
// model hint the coordinator honours — could be corrupted by a fence in prose.
test("t-e51-frontmatter-survives-strip: switchRole still surfaces recommended_model on a marker-stripped role", () => {
  const ws = mkWorkspace();
  const resp = JSON.parse(switchRole("sr-engineer", ws));
  assert.ok(resp.recommended_model, "recommended_model must survive the strip pass — frontmatter is parsed off before it runs");
  assert.ok(!resp.sop.includes("---\n"), "frontmatter must not reappear in the sop body");
  assert.ok(!resp.sop.includes(ORIGIN_MARKER), "and the body must still be marker-free");
  fs.rmSync(ws, { recursive: true, force: true });
});

// WHY: composeSkill returns a whole-file `.current/` override verbatim, and the
// strip pass now runs downstream of it — so overrides are stripped too. That is
// deliberate parity with buildPromptForRole (which has always stripped
// overrides), documented here so the behaviour is not mistaken for a leak later.
test("t-e51-override-is-stripped: a workspace whole-file override carrying fences is delivered marker-free via switchRole", () => {
  const ws = mkWorkspace();
  fs.writeFileSync(
    path.join(ws, ".current", "skill-ticket-reviewer.md"),
    "# Skill: ticket-reviewer\n\nOverride rule<!-- origin:start --> (vX)<!-- origin:end -->.\n<!-- rationale:start -->Reason: because.<!-- rationale:end -->\nTail.\n",
  );
  // E607 change 7: a registered role (pm since E607) never reads its .current/ override, so the override role is
  // ticket-reviewer, which R40 never splits.
  const { sop } = JSON.parse(switchRole("ticket-reviewer", ws));
  assert.match(sop, /Override rule/, "override text must still be used");
  assert.ok(!sop.includes(ORIGIN_MARKER) && !sop.includes("(vX)"), "override origin fences are stripped, same as on the buildPromptForRole path");
  assert.ok(!sop.includes(RATIONALE_MARKER) && !sop.includes("because"), "override rationale fences are stripped too");
  fs.rmSync(ws, { recursive: true, force: true });
});

// WHY: the E51 cut deliberately left bin/agent-governance-context.mjs as a
// non-caller (governance-text-load-architecture DR-2/DR-4). This pins that
// boundary so a future "obvious" tidy-up has to read the DR and decide on
// purpose, rather than widening E51's scope by accident. Delete this test as part
// of whichever ticket decides the hook SHOULD strip.
test("t-e51-hook-remains-non-caller: the SessionStart hook does not import or call the strip passes", () => {
  const hook = fs.readFileSync(path.join(ROOT, "bin", "agent-governance-context.mjs"), "utf-8");
  for (const name of ["applyTextTransforms", "stripOriginTags", "stripRationale"]) {
    assert.ok(
      !hook.includes(name),
      `bin/agent-governance-context.mjs references ${name} — that is a deliberate non-caller per DR-2/DR-4; if this changed on purpose, retire this test in that ticket`,
    );
  }
});
