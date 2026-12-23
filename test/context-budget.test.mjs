import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");

const approxTokens = (t) => Math.ceil(t.length / 4);

const { stripRationale, stripOriginTags, buildPromptForRole, composeConstitution } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
function readSkillFile(f) {
  return composeSkill(f, hostCapabilitiesFor("claude-code"), (g) => fs.readFileSync(path.join(ROOT, "content", g), "utf-8"));
}
const { expandPartials } = await import(path.join(ROOT, "dist", "prompts", "partials-manifest.js"));
function loadPartial(f) {
  return fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
}
function expandSkill(rawBody) {
  return expandPartials(rawBody, loadPartial);
}

const CONSTITUTION = composeConstitution({ chain: true, design: true });

const LEAN_CONSTITUTION = composeConstitution({ chain: false, design: true }).replace(/\n{3,}/g, "\n\n");

const CHAIN_MARKERS = ["3.1 Server-enforced chain", "4. Routing Chain"];
const UNIVERSAL_MARKERS = ["NO YAPPING", "Strict typing", "Anti-Loop Circuit Breaker", "Access Denied", "Cognitive Discipline"];

const PM_RULE_MARKERS = [
  "1. `tw_get_state`",
  "3. **Resource Audit Gate**",
  "5. **Ambiguity Gate**",
  "8. `tw_update_state",
  "Copy / Strings",
  "Visual Tokens",
  "Scope Decision Gate",
  "Geometric-Density Split Gate",
  "Parallel-Lane Cut",
  "Per-AC `proof:` audit",
  "serial — shared layer",
  "MUST contain these H2",
];
const SR_RULE_MARKERS = [
  "2. **Clarification Gate**",
  "3. **Task-Size Check**",
  "3a. **Design-Aware Pre-Flight**",
  "1a. **Claim**",
  "5. **Role guide checks**",
  "Code-Review Round Reply",
  "4c. **Return routes**",
];

const STEP1_LINE = "1. `tw_get_state` → `tw_detect_drift`.";
const PARTIAL_ADOPTING_SKILLS = [
  "skill-architect.md",
  "skill-pm.md",
  "skill-sr-engineer.md",
];

test("AC2: expandPartials(step1-preflight token) equals the exact pre-refactor step-1 line (byte-identical)", () => {
  const actual = expandPartials("{{PARTIAL:step1-preflight}}", loadPartial);
  assert.equal(actual, STEP1_LINE, "expandPartials must reproduce the exact pre-refactor step-1 line, byte-for-byte");
});

test("AC2: unknown partial token fails loud (DR-6) instead of silently passing through", () => {
  const actual = expandPartials("{{PARTIAL:no-such-token}}", loadPartial);
  assert.equal(actual, "[ERROR: unknown partial token 'no-such-token']", "unknown token must substitute the visible fail-loud marker");
});

test("AC2: text with zero {{PARTIAL:...}} matches passes through expandPartials unchanged", () => {
  const text = "no partial tokens in this constitution fragment";
  assert.equal(expandPartials(text, loadPartial), text, "no-token text must be returned unchanged");
});

for (const skillFile of PARTIAL_ADOPTING_SKILLS) {
  test(`AC2: buildPromptForRole(${skillFile}) composed output carries the expanded step-1 line, no leaked token`, async () => {
    const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twa12-"));
    setActiveStorage(new FileHandoffStorage());
    const s = new FileHandoffStorage();
    await s.writeState(ws, "a12-fixture-feat", "In_Progress", [], []);
    const text = buildPromptForRole(skillFile, "a12-check", ws, false).messages[0].content.text;
    fs.rmSync(ws, { recursive: true, force: true });
    assert.ok(text.includes(STEP1_LINE), `${skillFile} composed dispatch must contain the expanded step-1 line verbatim`);
    assert.ok(!text.includes("{{PARTIAL:"), `${skillFile} composed dispatch must not leak a raw {{PARTIAL:...}} token`);
  });
}

test("AC2/DR-4: tools/role.ts switchRole (the second render path) also expands the step-1 partial for all 3 roles", async () => {
  const { switchRole } = await import(path.join(ROOT, "dist", "tools", "role.js"));
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twa12-role-"));
  try {
    const roleFor = {
      "skill-architect.md": "architect",
      "skill-pm.md": "pm",
      "skill-sr-engineer.md": "sr-engineer",
    };
    for (const [skillFile, role] of Object.entries(roleFor)) {
      const response = JSON.parse(switchRole(role, ws));
      assert.ok(response.sop.includes(STEP1_LINE), `switchRole("${role}") sop must contain the expanded step-1 line verbatim`);
      assert.ok(!response.sop.includes("{{PARTIAL:"), `switchRole("${role}") sop must not leak a raw {{PARTIAL:...}} token`);
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test("DR-5 guard (T-A12-09): no literal {{PARTIAL:...}} token may appear in any const-*.md, coord-*.md or skill-coordinator-lite.md source file", () => {
  const CONTENT_DIR = path.join(ROOT, "content");
  const files = fs.readdirSync(CONTENT_DIR).filter((f) => /^const-\d\d-/.test(f));
  files.push(...fs.readdirSync(CONTENT_DIR).filter((f) => /^coord-\d\d-/.test(f)), "skill-coordinator-lite.md");
  for (const f of files) {
    const body = fs.readFileSync(path.join(CONTENT_DIR, f), "utf-8");
    assert.ok(!/\{\{PARTIAL:/.test(body), `${f} must not contain a literal {{PARTIAL:...}} token (DR-5: rendered outside expandPartials)`);
  }
});

test("AC2: lean always-on bundle is below the raw baseline and within target (<= 6241 ~tok)", () => {
  const liteSkill = fs.readFileSync(path.join(ROOT, "content", "skill-coordinator-lite.md"), "utf-8");
  const SEP = "\n\n---\n\n";
  const raw = approxTokens(CONSTITUTION + SEP + liteSkill);
  const lean = approxTokens(LEAN_CONSTITUTION + SEP + liteSkill);
  assert.ok(lean < raw, `lean (${lean}) must be < raw (${raw})`);

  assert.ok(lean <= 6241, `lean always-on (${lean} ~tok) must meet the <= 6241 target (E643 re-baseline: the const-15 section 6 Comment discipline bullet says code carries no comments, -36 ~tok, measured 6241 on a scratch copy with the ticket's S1 and S2 texts applied; was 6277, zero headroom)`);
});

test("AC3: lite (stripped) constitution OMITS chain-only sections", () => {
  for (const m of CHAIN_MARKERS) {
    assert.ok(!LEAN_CONSTITUTION.includes(m), `lite constitution must NOT contain chain-only marker: ${m}`);
  }
});

test("AC3: lite (stripped) constitution RETAINS all universal rules", () => {
  for (const m of UNIVERSAL_MARKERS) {
    assert.ok(LEAN_CONSTITUTION.includes(m), `lite constitution must still contain universal rule: ${m}`);
  }
});

test("AC3/AC4: full (chain-role) constitution RETAINS chain-only sections verbatim", () => {
  for (const m of [...CHAIN_MARKERS, ...UNIVERSAL_MARKERS]) {
    assert.ok(CONSTITUTION.includes(m), `full constitution must contain: ${m}`);
  }
});

function runHook(env) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "agc-hook-test-"));
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  try {
    const out = execFileSync("node", [path.join(ROOT, "bin", "agent-governance-context.mjs")], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: ws, ...env },
      encoding: "utf-8",
    });
    return JSON.parse(out).hookSpecificOutput.additionalContext;
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

test("AC3: SessionStart hook LITE output strips chain sections, keeps universal", () => {
  const ctx = runHook({ AGC_DEFAULT_SKILL: "lite" });
  for (const m of CHAIN_MARKERS) assert.ok(!ctx.includes(m), `lite hook must omit: ${m}`);
  for (const m of UNIVERSAL_MARKERS) assert.ok(ctx.includes(m), `lite hook must keep: ${m}`);
});

test("AC3: SessionStart hook FULL output retains chain sections", () => {
  const ctx = runHook({ AGC_DEFAULT_SKILL: "full" });
  for (const m of [...CHAIN_MARKERS, ...UNIVERSAL_MARKERS]) {
    assert.ok(ctx.includes(m), `full hook must contain: ${m}`);
  }
});

test("AC-9: omitConstitution=true bundle is measurably smaller than the full bundle by a concrete floor", async () => {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twac9-"));
  setActiveStorage(new FileHandoffStorage());
  const s = new FileHandoffStorage();
  await s.writeState(ws, "ac9-fixture-feat", "In_Progress", [], []);
  const full = buildPromptForRole("skill-coordinator-lite.md", "ac9", ws, false, "workspace_path arg", false).messages[0].content.text;
  const omitted = buildPromptForRole("skill-coordinator-lite.md", "ac9", ws, false, "workspace_path arg", true).messages[0].content.text;
  fs.rmSync(ws, { recursive: true, force: true });
  const fullTok = approxTokens(full);
  const omittedTok = approxTokens(omitted);
  assert.ok(omittedTok < fullTok, `omit=true bundle (${omittedTok} ~tok) must be smaller than omit=false (${fullTok} ~tok)`);
  assert.ok(
    fullTok - omittedTok >= 1200,
    `dual-injection saving (${fullTok - omittedTok} ~tok) must be >= 1200 ~tok (AC-9 concrete measurement)`,
  );
});

test("AC1: measure-context-cost script runs headlessly and exits 0", () => {
  const out = execFileSync("node", [path.join(ROOT, "scripts", "measure-context-cost.mjs")], {
    encoding: "utf-8",
  });
  assert.ok(out.length > 0, "script must produce output");
});

test("AC1: measure script prints the spec'd Copy/Strings labels + token table", () => {
  const out = execFileSync("node", [path.join(ROOT, "scripts", "measure-context-cost.mjs")], {
    encoding: "utf-8",
  });
  assert.ok(out.includes("Always-on context budget"), "must print measure.report.title verbatim");
  assert.ok(
    out.includes("TOTAL always-on (constitution + default skill)"),
    "must print measure.report.total verbatim",
  );
  assert.match(out, /~tokens/, "must print a token column");
});

test("DR-4: hook and measure script import the shared constitution-manifest (no duplicated chain-only regex)", () => {
  const files = [
    ["build.ts", path.join(ROOT, "prompts", "build.ts")],
    ["hook", path.join(ROOT, "bin", "agent-governance-context.mjs")],
    ["measure script", path.join(ROOT, "scripts", "measure-context-cost.mjs")],
  ];
  const chainOnlyRegexLiteral = /<!-- chain-only:start -->\[\\s\\S\]\*\?<!-- chain-only:end -->/;
  for (const [name, file] of files) {
    const src = fs.readFileSync(file, "utf-8");
    assert.match(src, /constitution-manifest(\.js)?["']/, `${name} must import the shared constitution-manifest module`);
    assert.ok(
      !chainOnlyRegexLiteral.test(src),
      `${name} must not hold its own duplicated chain-only-span regex (DR-4: structural import replaces textual regex-parity)`,
    );
  }
});

test("T-GTS-07/AC3: stripOriginTags is idempotent, no-marker passthrough, and removes fenced spans", () => {
  const noop = "no markers here";
  assert.equal(stripOriginTags(noop), noop, "text without markers is unchanged (safety default)");
  assert.equal(stripOriginTags(""), "", "empty string passthrough");
  const stripped = stripOriginTags(CONSTITUTION);
  assert.ok(stripped.length < CONSTITUTION.length, "stripped constitution must be shorter than raw");
  assert.equal(stripOriginTags(stripped), stripped, "stripOriginTags must be idempotent");
  assert.ok(!stripped.includes("origin:start"), "origin:start markers must be removed");
  assert.ok(!stripped.includes("origin:end"), "origin:end markers must be removed");
  assert.ok(
    CONSTITUTION.includes("3.1 Server-enforced chain<!-- origin:start --> (v3.2.0)<!-- origin:end -->"),
    "fixture assumption: raw source carries this fenced site (test would be vacuous otherwise)",
  );
  assert.ok(!stripped.includes("(v3.2.0)"), "the fenced version stamp must be removed by the span-removal");
  assert.ok(stripped.includes("3.1 Server-enforced chain"), "the un-fenced heading text must survive");
});

test("T-GTS-07/AC2: mixed-content site keeps its normative half after stripOriginTags (string-level)", () => {
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  assert.ok(
    SKILL_PM.includes("**Visual Structural Assertions** (<!-- origin:start -->v3.26.0; <!-- origin:end -->MANDATORY when"),
    "fixture assumption: raw skill-pm.md carries this mixed-content fenced site",
  );
  const stripped = stripOriginTags(SKILL_PM);
  assert.ok(
    stripped.includes("**Visual Structural Assertions** (MANDATORY when `design/<feature>.md` mode ≠ no-design)"),
    "the normative MUST-clause qualifier must survive verbatim after the provenance substring is stripped",
  );
  assert.ok(!stripped.includes("v3.26.0"), "the provenance version stamp must be gone");
});

test("T-GTS-07/AC1/AC2: mixed-content site survives end-to-end through buildPromptForRole (design arm)", async () => {
  const text = await buildOnFixture({ mode: "figma" });
  assert.ok(
    text.includes("`## Mode` is ≠ `no-design` (the\nself-arming signal), and a visual rejection counts in `review_round` (§3.1)."),
    "the surviving cross-reference clause must be present verbatim in the built prompt",
  );
  assert.ok(!text.includes("(the v3.16.0"), "the provenance-tagged form must not leak into the built prompt");
  assert.ok(!text.includes("origin:start"), "no origin fence marker may leak into the built prompt");
});

test("T-GTS-07/AC4: stripOriginTags composes order-independently with stripRationale", () => {
  const order1 = stripRationale(stripOriginTags(CONSTITUTION));
  const order2 = stripOriginTags(stripRationale(CONSTITUTION));
  assert.equal(order1, order2, "stripRationale and stripOriginTags must compose order-independently");
  for (const marker of ["rationale:start", "rationale:end", "origin:start", "origin:end"]) {
    assert.ok(!order1.includes(marker), `fully-stripped constitution must contain ZERO orphan markers: ${marker}`);
  }
});

test("AC9: stripRationale is idempotent and leaves text without fences unchanged", () => {
  const noop = "no fences here";
  assert.equal(stripRationale(noop), noop, "text without markers is unchanged");
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  const stripped = stripRationale(SKILL_PM);
  assert.equal(stripRationale(stripped), stripped, "stripRationale must be idempotent");
});

test("AC9: stripRationale removes rationale blocks from skill-pm.md", () => {
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  const stripped = stripRationale(SKILL_PM);
  assert.ok(stripped.length < SKILL_PM.length, "stripped skill-pm must be shorter than raw");
  assert.ok(!stripped.includes("<!-- rationale:start -->"), "rationale:start markers must be removed");
  assert.ok(!stripped.includes("<!-- rationale:end -->"), "rationale:end markers must be removed");
});

test("AC9: every operative rule/gate/SOP marker survives stripRationale in skill-pm.md", () => {
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  const stripped = stripRationale(expandSkill(SKILL_PM));
  for (const m of PM_RULE_MARKERS) {
    assert.ok(stripped.includes(m), `skill-pm stripped must still contain rule marker: ${JSON.stringify(m)}`);
  }
});

test("AC8 (skill-pm-consolidation): Ambiguity Gate STOP payload is byte-exact (em-dash, not hyphen)", () => {
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  assert.ok(
    SKILL_PM.includes("PM blocked: ambiguous — <detail>"),
    "skill-pm.md must contain the Ambiguity Gate STOP payload byte-exact, including U+2014 em-dash",
  );
});

test("AC9: every operative rule/gate/SOP marker survives stripRationale in skill-sr-engineer.md", () => {
  const SKILL_SR = fs.readFileSync(path.join(ROOT, "content", "skill-sr-engineer.md"), "utf-8");
  const expanded = expandSkill(SKILL_SR);
  const stripped = stripRationale(expanded);
  assert.equal(stripped, expanded, "skill-sr core carries no rationale fence (E603: the fenced craft moved to the role guide)");
  for (const m of SR_RULE_MARKERS) {
    assert.ok(stripped.includes(m), `skill-sr stripped must still contain rule marker: ${JSON.stringify(m)}`);
  }
});

test("AC1/AC2: skill-pm stripped token count meets ≤ 5010 cap", () => {
  const SKILL_PM = fs.readFileSync(path.join(ROOT, "content", "skill-pm.md"), "utf-8");
  const body = SKILL_PM.startsWith("---")
    ? SKILL_PM.slice(SKILL_PM.indexOf("---", 3) + 3).trimStart()
    : SKILL_PM;
  const stripped = stripRationale(stripOriginTags(expandSkill(body)));
  const toks = approxTokens(stripped);
  assert.ok(toks <= 5010, `skill-pm stripped body (${toks} ~tok) must be ≤ 5010 (AC9, E615 re-baseline, zero headroom)`);
});

test("AC21 (spec-workshop): skill-spec-workshop stripped token count meets ≤ 3432 cap", () => {
  const SKILL_SW = fs.readFileSync(path.join(ROOT, "content", "skill-spec-workshop.md"), "utf-8");
  const body = SKILL_SW.startsWith("---")
    ? SKILL_SW.slice(SKILL_SW.indexOf("---", 3) + 3).trimStart()
    : SKILL_SW;
  const stripped = stripRationale(stripOriginTags(expandSkill(body)));
  const toks = approxTokens(stripped);
  assert.ok(toks <= 3432, `skill-spec-workshop stripped body (${toks} ~tok) must be ≤ 3432 (AC21, E697 re-baseline: the exception for one agent ruling, zero headroom)`);
});

test("AC1/AC2: skill-sr-engineer stripped token count meets ≤ 3409 cap", () => {
  const SKILL_SR = fs.readFileSync(path.join(ROOT, "content", "skill-sr-engineer.md"), "utf-8");
  const body = SKILL_SR.startsWith("---")
    ? SKILL_SR.slice(SKILL_SR.indexOf("---", 3) + 3).trimStart()
    : SKILL_SR;
  const stripped = stripRationale(stripOriginTags(expandSkill(body)));
  const toks = approxTokens(stripped);
  assert.ok(toks <= 3409, `skill-sr stripped body (${toks} ~tok) must be ≤ 3409 (AC2, E426 re-baseline, zero headroom)`);
});

const CONST_RULE_MARKERS = [
  "## 1.",
  "## 7.",
  "3.1 Server-enforced chain",
  "3.2 Visual Verdict Authority",
  "MVP strict",
  "Self-converge relaxation",
  "External-reference policy",
  "skill-pm §Resource Audit Gate",
];
const CONST_FENCED_INTERIORS = ["column-scroller picker", "see XYZ"];

test("AC7: §3.1–§3.2 exclusion zone is byte-identical after stripRationale", () => {
  const a31 = CONSTITUTION.indexOf("3.1 Server-enforced chain");
  const a4 = CONSTITUTION.indexOf("4. Routing Chain");
  assert.ok(a31 > -1 && a4 > a31, "§3.1 and §4 anchors must be present and ordered");
  const rawSlice = CONSTITUTION.slice(a31, a4);
  const stripped = stripRationale(CONSTITUTION);
  const s31 = stripped.indexOf("3.1 Server-enforced chain");
  const s4 = stripped.indexOf("4. Routing Chain");
  const strippedSlice = stripped.slice(s31, s4);
  assert.equal(strippedSlice, rawSlice, "§3.1–§3.2 byte range must be untouched by stripRationale");
  assert.equal(
    (rawSlice.match(/rationale:(start|end)/g) || []).length,
    0,
    "no rationale fence marker may appear inside the §3.x exclusion zone",
  );
});

test("AC7: exactly two balanced rationale fences, both outside §3.x", () => {
  const starts = (CONSTITUTION.match(/<!-- rationale:start -->/g) || []).length;
  const ends = (CONSTITUTION.match(/<!-- rationale:end -->/g) || []).length;
  assert.equal(starts, 2, "exactly two rationale:start markers (§1 L16 + §7 L143)");
  assert.equal(ends, 2, "exactly two rationale:end markers");
});

test("AC8/AC-P2-7: rationale-stripped (design-arm) constitution is at/below the measured floor (≤ 9624 ~tok)", () => {
  const raw = approxTokens(CONSTITUTION);
  const stripped = approxTokens(stripRationale(stripOriginTags(CONSTITUTION)));

  assert.ok(stripped <= 9624, `stripped constitution (${stripped} ~tok) must be ≤ 9624 (AC8 design-arm floor, E700 re-baseline: the const-08 manifest tier takes an agent ruling's row in unattended mode, +35 ~tok, measured 9624 on a scratch copy with the ticket's constitution text applied; was 9589, zero headroom)`);
  assert.ok(
    raw - stripped >= 240,
    `constitution rationale+origin-tag saving (${raw - stripped} ~tok) must be ≥ 240 (AC8 measured min, c14-dispatch-pins re-baseline)`,
  );
});

test("AC8/AC-P2-7: teamwork coordinator bundle (design-arm, both strips) is at/below the floor (≤ 20082 ~tok)", () => {
  const skillCoord = readSkillFile("skill-coordinator.md");
  const body = skillCoord.startsWith("---")
    ? skillCoord.slice(skillCoord.indexOf("---", 3) + 3).trimStart()
    : skillCoord;
  const SEP = "\n\n---\n\n";
  const bundle = approxTokens(stripRationale(stripOriginTags(CONSTITUTION)) + SEP + stripRationale(stripOriginTags(body)));

  assert.ok(bundle <= 20082, `teamwork stripped bundle (${bundle} ~tok) must be ≤ 20082 (AC8 design-arm floor, E700 re-baseline: the const-08 manifest tier takes an agent ruling's row in unattended mode, +35 ~tok, measured 20082 on a scratch copy with the ticket's constitution text applied; was 20047, zero headroom)`);
});

test("AC9: every operative rule/gate/heading survives stripRationale on the constitution", () => {
  const stripped = stripRationale(CONSTITUTION);
  for (const m of CONST_RULE_MARKERS) {
    assert.ok(stripped.includes(m), `stripped constitution must retain rule marker: ${JSON.stringify(m)}`);
  }
  for (const m of CONST_FENCED_INTERIORS) {
    assert.ok(!stripped.includes(m), `stripped constitution must drop fenced illustration: ${JSON.stringify(m)}`);
  }
});

test("AC9/AC-P2-3: fullDetail retains both example lists verbatim (design-arm-aware round-trip)", async () => {
  for (const m of CONST_FENCED_INTERIORS) {
    assert.ok(CONSTITUTION.includes(m), `raw constitution must retain example-list interior: ${JSON.stringify(m)}`);
  }
  const ndFull = await buildOnFixture({ mode: null, skillFile: "skill-coordinator.md", fullDetail: true });
  assert.ok(ndFull.includes("see XYZ"), "fullDetail (non-design) must retain §7 rationale example: \"see XYZ\"");
  assert.ok(
    !ndFull.includes("column-scroller picker"),
    "fullDetail NON-design dispatch must NOT retain §1 design-only example (stripDesignOnly fires regardless of fullDetail)",
  );
  const dFull = await buildOnFixture({ mode: "figma", skillFile: "skill-coordinator.md", fullDetail: true });
  for (const m of CONST_FENCED_INTERIORS) {
    assert.ok(dFull.includes(m), `fullDetail DESIGN-arm bundle must retain example-list interior: ${JSON.stringify(m)}`);
  }
});

const SEP = "\n\n---\n\n";

const DESIGN_ONLY_SENTINELS = [
  "Visual evidence gate",
  "Visual report schema gate",
  "Visual rejections are review rounds",
  "there is no separate visual counter, cap or split threshold",
  "3.2 Visual Verdict Authority",
  "**Visual verdict is reviewer-visual-owned.**",
  "No global-frame metric",
];

const ANTI_SWEEP_SENTINELS = [
  "also record a scope decision",
  "Sequential-context assumption + reconcile",
  "4. Routing Chain",
];

const P2_S4_VISUAL_SENTINELS = [
  "Visual checks arm only when the workspace has a",
  "(the\nself-arming signal",
  "VISUAL_BASELINES_REQUIRED",
  "VISUAL_ASSERTIONS_REQUIRED",
  "VISUAL_REPORT_INCOMPLETE",
  "spec-workshop writes `design/<name>.md` in the design format",
  "Work with no design file skips the design chain",
];

const P2_S1_DESIGN_SENTINELS = [
  "**Visual Widgets exception**: when a widget is listed in the spec",
  "**Design-baseline scope**: For design-backed work, the design file and its exported baseline images",
  "**Self-converge relaxation**: inside sr-engineer",
];

const P2_S1_ANTISWEEP_SENTINELS = ["**MVP strict**", "**Surgical changes**"];

const P2_S4_ANTISWEEP_SENTINELS = [
  "pm → architect (if complex)",
  "Each code-reviewer rejection (`(code-reviewer, FAIL)`) counts once in `review_round`",
  "Each sr-engineer return to qa-engineer counts toward the `sr_return` cap",
  "Each role finishes with `tw_update_state`",
];

async function buildOnFixture({ mode, skillFile = "skill-sr-engineer.md", noState = false, fullDetail = false } = {}) {
  setActiveStorage(new FileHandoffStorage());
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "twccl-"));
  const feature = "ccl-fixture-feat";
  if (!noState) {
    const s = new FileHandoffStorage();
    await s.writeState(ws, feature, "In_Progress", [], []);
  }
  if (mode !== null && mode !== undefined) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(path.join(ws, "design", `${feature}.md`), `# Design\n\n## Mode\n\n${mode}\n`);
  }
  const text = buildPromptForRole(skillFile, "ccl", ws, fullDetail).messages[0].content.text;
  fs.rmSync(ws, { recursive: true, force: true });
  return text;
}

test("AC1: chain-role build on a NON-design workspace OMITS the §3.2 body + the §3.1 visual bullets", async () => {
  const text = await buildOnFixture({ mode: null });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!text.includes(s), `non-design dispatch must OMIT gated sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(!text.includes("design-only:start"), "non-design dispatch must not leak fence markers");
  for (const m of UNIVERSAL_MARKERS) {
    assert.ok(text.includes(m), `non-design dispatch must keep universal rule: ${m}`);
  }
});

test("AC2: chain-role build on a DESIGN-armed workspace LOADS the full §3.2 + visual §3.1", async () => {
  const text = await buildOnFixture({ mode: "figma" });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(text.includes(s), `design-armed dispatch must LOAD gated sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(text.includes("No global-frame metric"), "design arm must load §3.2 No-global-frame-metric rule");
  assert.ok(text.includes("**Visual verdict is reviewer-visual-owned.**"), "design arm must load §3.2 reviewer-visual-owned verdict rule (const11.head)");
});

test("AC2/AC4: the gated spans on the DESIGN arm are byte-equal to the constitution source", async () => {
  const text = await buildOnFixture({ mode: "figma" });
  const srcStart = CONSTITUTION.indexOf("### 3.2 Visual Verdict Authority");
  const srcEndAnchor = CONSTITUTION.indexOf("explicit structural assertions and canonical-state parity");
  assert.ok(srcStart > -1 && srcEndAnchor > srcStart, "§3.2 source span anchors must resolve");
  const srcSpan = stripOriginTags(CONSTITUTION.slice(srcStart, CONSTITUTION.indexOf("\n", srcEndAnchor)));
  assert.ok(text.includes(srcSpan), "design-arm §3.2 span must be byte-identical to constitution source (post stripOriginTags)");
});

test("AC3: NO handoff state => behaves as non-design (strips)", async () => {
  const text = await buildOnFixture({ noState: true, mode: null });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!text.includes(s), `no-state dispatch must strip gated sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(text.includes("NO YAPPING"), "no-state dispatch must still carry universal rules");
});

test("AC3: state present but NO design file, AND `## Mode` = no-design, both => strip", async () => {
  const noFile = await buildOnFixture({ mode: null });
  const noDesignMode = await buildOnFixture({ mode: "no-design" });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!noFile.includes(s), `no-design-file dispatch must strip: ${JSON.stringify(s)}`);
    assert.ok(!noDesignMode.includes(s), `mode=no-design dispatch must strip: ${JSON.stringify(s)}`);
  }
});

test("AC4: §3.2 R10 (carve-out) survives byte-equal on BOTH arms — the gate never rewords it", async () => {
  const srcStart = CONSTITUTION.indexOf("- **Sequential-context assumption + reconcile<!-- origin:start --> (R10)<!-- origin:end -->.**");
  const srcEnd = CONSTITUTION.indexOf("## 4. Routing Chain");
  assert.ok(srcStart > -1 && srcEnd > srcStart, "R10 source span anchors must resolve");
  const r10 = stripOriginTags(CONSTITUTION.slice(srcStart, srcEnd).trimEnd());
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  assert.ok(nonDesign.includes(r10), "R10 must survive byte-equal on the NON-design arm (post stripOriginTags)");
  assert.ok(design.includes(r10), "R10 must survive byte-equal on the DESIGN arm (post stripOriginTags)");
});

test("AC4: every surviving (non-gated) rule on the non-design arm is byte-identical to source", async () => {
  const STAND_IN = "<AGC_INSTALL_ROOT>";
  let text = await buildOnFixture({ mode: null });
  for (const r of [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length)) text = text.split(r).join(STAND_IN);
  const expectedConstitution = stripRationale(stripOriginTags(composeConstitution({ chain: true, design: false }))).split("<agc install>").join(STAND_IN);
  assert.ok(
    text.startsWith(expectedConstitution),
    "non-design dispatch constitution must be byte-identical to stripRationale∘stripOriginTags∘composeConstitution({chain:true,design:false})",
  );
});

test("AC6: non-visual contracts (scope-decision, R10, §4 diagram) survive on BOTH arms", async () => {
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  for (const s of ANTI_SWEEP_SENTINELS) {
    assert.ok(nonDesign.includes(s), `anti-sweep contract must SURVIVE the non-design strip: ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `anti-sweep contract must be present on the design arm: ${JSON.stringify(s)}`);
  }
});

test("AC7: lite + non-design strips §3.2 once (no reintroduction), consistent with chain-only", async () => {
  const liteNonDesign = await buildOnFixture({ mode: null, skillFile: "skill-coordinator-lite.md" });
  for (const s of DESIGN_ONLY_SENTINELS) {
    assert.ok(!liteNonDesign.includes(s), `lite+non-design must NOT contain gated visual sentinel: ${JSON.stringify(s)}`);
  }
  for (const m of ["design-only:start", "design-only:end", "chain-only:start"]) {
    assert.ok(!liteNonDesign.includes(m), `lite+non-design must leak no marker: ${m}`);
  }
  assert.ok(!liteNonDesign.includes("3.2 Visual Verdict Authority"), "lite already strips §3.2 (inside chain-only)");
});

test("AC8/AC-P2-7: non-design (design-only + rationale stripped) constitution is at/below the floor (≤ 7935 ~tok)", () => {
  const ratStripped = approxTokens(stripRationale(stripOriginTags(CONSTITUTION)));
  const nonDesign = approxTokens(stripRationale(stripOriginTags(composeConstitution({ chain: true, design: false }))));

  assert.ok(nonDesign <= 7935, `non-design constitution (${nonDesign} ~tok) must be ≤ 7935 (AC8 non-design floor, E700 re-baseline: the const-08 manifest tier takes an agent ruling's row in unattended mode, +36 ~tok, measured 7935 on a scratch copy with the ticket's constitution text applied; was 7899, zero headroom)`);
  assert.ok(
    ratStripped - nonDesign >= 1657,
    `design-only strip saving (${ratStripped - nonDesign} ~tok) must be ≥ 1657 (E612 re-baseline: the design-only const-07 Baseline manifest gate bullet is deleted and the const-07 / const-13 design-file text is reworded, -245 ~tok, measured 1657, was 1902; E604 re-baseline: the both-arms const-15 Document Priority line grows and the design-only const-04 Self-converge line shrinks, -10 ~tok, measured 1902, was 1912; E435 re-baseline: the design-only const-11 loses "on the test-first chain" (T-E435-41), -6 ~tok, measured 1912, was 1918; E434 re-baseline: core loses 62 ~tok, the design arm 46, measured 1918, was 1902; E433 re-baseline: the test-first wording adds +425 ~tok design arm vs +426 non-design (rounding), measured 1902, was 1903; E393 re-baseline: builder ≠ judge moved from the design-only §3.2 fragment into core §3; E437-E440 re-baseline, ruling R2 = a, 2026-11-18: const-11 §3.2 preamble and const-02/13 labels shrink the design-only fragments, floor was 1999, measured 1903)`,
  );
});

test("AC8/AC-P2-7: chain-role non-design bundle is ~1784 ~tok lighter than the design-armed bundle", () => {
  const skillSr = fs.readFileSync(path.join(ROOT, "content", "skill-sr-engineer.md"), "utf-8");
  const body = skillSr.startsWith("---")
    ? skillSr.slice(skillSr.indexOf("---", 3) + 3).trimStart()
    : skillSr;
  const skillBody = stripRationale(body);
  const designBundle = approxTokens(stripRationale(CONSTITUTION) + SEP + skillBody);
  const nonDesignBundle = approxTokens(stripRationale(composeConstitution({ chain: true, design: false })) + SEP + skillBody);
  assert.ok(
    designBundle - nonDesignBundle >= 1784,
    `non-design bundle must be ≥ 1784 ~tok lighter (design ${designBundle} − non-design ${nonDesignBundle})`,
  );
});

test("AC8/HC3: build.ts arm probe uses the SAME helper as the server PASS gates", () => {
  const buildSrc = fs.readFileSync(path.join(ROOT, "prompts", "build.ts"), "utf-8");
  const orchestratorSrc = fs.readFileSync(path.join(ROOT, "tools", "handoff-orchestrator.ts"), "utf-8");
  assert.match(buildSrc, /import\s*\{\s*hasDesignModeRequiringVisual\s*\}\s*from\s*["']\.\.\/gates\/visual\.js["']/,
    "build.ts must import hasDesignModeRequiringVisual from gates/visual");
  assert.match(buildSrc, /hasDesignModeRequiringVisual\(workspacePath,\s*state\.active_feature\)\.required/,
    "build.ts arm probe must read .required off the shared helper");
  assert.match(orchestratorSrc, /import[\s\S]*hasDesignModeRequiringVisual[\s\S]*from\s*["']\.\.\/gates\/visual\.js["']/,
    "tools/handoff-orchestrator.ts must import the same helper the server PASS gates call");
});

test("AC-P2-1: §4 visual block (S3/S4/S5 + the design-file paragraph) is ABSENT on the non-design arm", async () => {
  const text = await buildOnFixture({ mode: null });
  for (const s of P2_S4_VISUAL_SENTINELS) {
    assert.ok(!text.includes(s), `non-design §4 must OMIT visual sentinel: ${JSON.stringify(s)}`);
  }
  assert.ok(!text.includes("design-only:start"), "non-design dispatch must not leak fence markers");
});

test("AC-P2-2: §4 visual block (S3/S4/S5 + the design-file paragraph) is PRESENT on the design arm", async () => {
  const text = await buildOnFixture({ mode: "figma" });
  for (const s of P2_S4_VISUAL_SENTINELS) {
    assert.ok(text.includes(s), `design arm §4 must LOAD visual sentinel: ${JSON.stringify(s)}`);
  }
});

test("AC-P2-3: §1 L16/L17 + L19 are ABSENT on non-design, PRESENT on design; L15/L18 retained on both", async () => {
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  for (const s of P2_S1_DESIGN_SENTINELS) {
    assert.ok(!nonDesign.includes(s), `non-design §1 must OMIT inert bullet: ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `design arm §1 must LOAD inert bullet: ${JSON.stringify(s)}`);
  }
  for (const s of P2_S1_ANTISWEEP_SENTINELS) {
    assert.ok(nonDesign.includes(s), `non-design §1 must RETAIN universal bullet (anti-sweep): ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `design arm §1 must retain universal bullet: ${JSON.stringify(s)}`);
  }
});

test("AC-P2-5: §4 reflow is REORDER-ONLY — every §4 rule sentence is byte-present (no reword)", async () => {
  const S4_SENTENCE_ANCHORS = [
    "pm → architect (if complex) → qa-engineer → sr-engineer → code-reviewer",
    "Each code-reviewer rejection (`(code-reviewer, FAIL)`) counts once in `review_round`",
    "Each sr-engineer return to qa-engineer counts toward the `sr_return` cap",
    "Each role finishes with `tw_update_state` whose first-class `next_role` field names the successor role",
    "Visual checks arm only when the workspace has a\n`design/<active_feature>.md` whose `## Mode` is ≠ `no-design` (the<!-- origin:start --> v3.16.0<!-- origin:end -->\nself-arming signal), and a visual rejection counts in `review_round` (§3.1).",
    "is blocked at PASS with `VISUAL_BASELINES_REQUIRED` rather than",
    "rejects PASS with `VISUAL_ASSERTIONS_REQUIRED`",
    "spec-workshop writes `design/<name>.md` in the design format with the",
  ];
  for (const s of S4_SENTENCE_ANCHORS) {
    assert.ok(CONSTITUTION.includes(s), `§4 reflow must keep sentence byte-identical (reorder-only): ${JSON.stringify(s.slice(0, 60))}`);
  }
  const design = await buildOnFixture({ mode: "figma" });
  const visStart = CONSTITUTION.indexOf("Visual checks arm only when");
  const visEnd = CONSTITUTION.indexOf("skips the design chain\nentirely.") + "skips the design chain\nentirely.".length;
  assert.ok(visStart > -1 && visEnd > visStart, "§4 visual block anchors must resolve in source");
  const visBlockSrc = stripOriginTags(CONSTITUTION.slice(visStart, visEnd));
  assert.ok(design.includes(visBlockSrc), "design-arm §4 visual block must be byte-identical to post-reflow source (no reword, post stripOriginTags)");
});

test("AC-P2-6: non-visual §4 (DIAGRAM/S1/S2/S6) + §1 (L15/L18) survive byte-for-byte on BOTH arms", async () => {
  const nonDesign = await buildOnFixture({ mode: null });
  const design = await buildOnFixture({ mode: "figma" });
  for (const s of [...P2_S4_ANTISWEEP_SENTINELS, ...P2_S1_ANTISWEEP_SENTINELS]) {
    assert.ok(nonDesign.includes(s), `anti-sweep contract must SURVIVE the non-design strip: ${JSON.stringify(s)}`);
    assert.ok(design.includes(s), `anti-sweep contract must be present on the design arm: ${JSON.stringify(s)}`);
  }
});
