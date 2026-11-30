// Coded by @qa-engineer
// Tests for Claude Code subagent dispatch (specs/subagent-dispatch.md and its
// short-name and watermark follow-ups). Locks tier consistency between
// templates/claude-code-agents/ and content/skill-*.md, so a tier change in
// one must be mirrored in the other. The coordinator template ships as `teamwork.md`.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { parseSkillFile } from "../dist/tools/skill-frontmatter.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const TEMPLATE_DIR = path.join(REPO_ROOT, "templates", "claude-code-agents");
const SKILL_DIR = path.join(REPO_ROOT, "content");

// "skill-coordinator.md" is the logical key of SKILL_SEGMENTS in
// prompts/skill-manifest.ts, composed from content/coord-01..07-*.md; it is not a
// file on disk. readSkillFile composes the full-capability (taskTool:true)
// reconstruction through composeSkill, a drop-in replacement for raw reads.
// composeSkill falls through to a plain read for any UNSPLIT skill (every
// other skill file), so this is safe to use uniformly.
const { composeSkill, hostCapabilitiesFor } = await import(path.join(REPO_ROOT, "dist", "prompts", "skill-manifest.js"));
function readSkillFile(f) {
  return composeSkill(f, hostCapabilitiesFor("claude-code"), (g) => fs.readFileSync(path.join(SKILL_DIR, g), "utf-8"));
}

// Source of truth: which roles ship as Claude Code subagents (AC1).
// v3.21.0: 12 templates — `coordinator-lite` renamed to `lite`, NEW `teamwork`.
const EXPECTED_ROLES = [
  "pm",
  "researcher",
  "architect",
  "design-auditor",
  "sr-engineer",
  "code-reviewer",
  "qa-engineer",
  "reviewer-visual",
  "doc-writer",
  "release-engineer",
  "lite",
  "teamwork",
  // Re-pinned by E481 (specs/e480-e481-ticket-reviewer.md S3): the ticket-reviewer template makes 13.
  "ticket-reviewer",
];

// Map subagent name -> corresponding content/skill-*.md. reviewer-visual's subagent
// delegates to the code-reviewer top-level role (it's a lazy sub-skill, not in
// the RoleName enum) — but its model tier comes from skill-reviewer-visual.md (E434).
// v3.21.0: `lite` maps to the unchanged skill-coordinator-lite.md;
// `teamwork` maps to the logical key skill-coordinator.md (the composed full
// coordinator; see readSkillFile above), not a file on disk.
const ROLE_TO_SKILL = {
  "pm": "skill-pm.md",
  "researcher": "skill-researcher.md",
  "architect": "skill-architect.md",
  "design-auditor": "skill-design-auditor.md",
  "sr-engineer": "skill-sr-engineer.md",
  "code-reviewer": "skill-code-reviewer.md",
  "qa-engineer": "skill-qa-engineer.md",
  "reviewer-visual": "skill-reviewer-visual.md",
  "doc-writer": "skill-doc-writer.md",
  "release-engineer": "skill-release-engineer.md",
  "lite": "skill-coordinator-lite.md",
  "teamwork": "skill-coordinator.md",
  // Re-pinned by E481: ticket-reviewer loads its SOP through tw_switch_role("ticket-reviewer").
  "ticket-reviewer": "skill-ticket-reviewer.md",
};

// Templates that delegate by file path instead of tw_switch_role: `lite` is
// server-read-only and references content/skill-coordinator-lite.md; `teamwork`
// loads its SOP through tw_switch_role("coordinator") (the coordinator key is a
// switchRole destination since E392) and names content/skill-coordinator.md only
// as the SOP's logical name — no such file exists on disk. The teamwork regex
// pins both the tool call and the logical-name clause, so the pre-E392 text
// ("Read content/skill-coordinator.md") no longer satisfies it.
const FILE_PATH_DELEGATES = {
  "lite": /content\/skill-coordinator-lite\.md/,
  "teamwork": /tw_switch_role\("coordinator"\)[\s\S]*`content\/skill-coordinator\.md` is only the SOP's logical name/,
};

function readTemplateRaw(role) {
  return fs.readFileSync(path.join(TEMPLATE_DIR, `${role}.md`), "utf-8");
}

// ---------------------------------------------------------------------------
// Templates exist with the expected file names (AC1, v3.20.0; AC1/AC2, v3.21.0)
// ---------------------------------------------------------------------------

test("AC1: templates/claude-code-agents/ contains the expected 13 subagent files", () => {
  const files = fs.readdirSync(TEMPLATE_DIR).filter((f) => f.endsWith(".md"));
  assert.equal(files.length, EXPECTED_ROLES.length, `expected ${EXPECTED_ROLES.length} files, got ${files.length}`);
  for (const role of EXPECTED_ROLES) {
    assert.ok(
      files.includes(`${role}.md`),
      `${role}.md missing from templates/claude-code-agents/`,
    );
  }
});

test("AC1: every template carries name / model / description frontmatter (S01-S03)", () => {
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    // Claude Code expects these literal keys — assert via direct grep so a
    // YAML-parser strip can't hide a missing key.
    assert.match(raw, /^name:\s*\S+/m, `${role}.md: missing 'name:' frontmatter key`);
    assert.match(raw, /^model:\s*(opus|sonnet|haiku)\s*$/m, `${role}.md: missing or invalid 'model:' frontmatter`);
    assert.match(raw, /^description:\s*\S+/m, `${role}.md: missing 'description:' frontmatter key`);
  }
});

test("AC1: every template body delegates to tw_get_state + tw_switch_role (S04 contract)", () => {
  // Single source of truth principle — templates must NOT inline a SOP body;
  // they must delegate so content/skill-*.md remains the source of truth.
  // EXEMPTIONS (v3.21.0): two templates legitimately delegate by file path
  // instead of tw_switch_role — see FILE_PATH_DELEGATES above for the
  // per-template reason.
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    assert.match(
      body,
      /tw_get_state/,
      `${role}.md body must reference tw_get_state (pre-flight per Constitution §3)`,
    );
    if (role in FILE_PATH_DELEGATES) {
      assert.match(
        body,
        FILE_PATH_DELEGATES[role],
        `${role}.md (file-path delegate) must point readers to the documented skill file path`,
      );
    } else {
      assert.match(
        body,
        /tw_switch_role\(["']\S+["']\)/,
        `${role}.md body must delegate to tw_switch_role(<role>) for the SOP`,
      );
    }
  }
});

// v3.21.0: the v3.20.0 "full coordinator template is NOT shipped" assertion is
// REMOVED. v3.20.0 AC2 (recursive-spawn avoidance) was reversed once Claude
// Code Dynamic Workflows (May 2026) confirmed nested subagent spawn is
// supported. The `teamwork.md` template now ships — covered by the
// EXPECTED_ROLES membership tests above. See specs/subagent-short-names.md §AC3.

// ---------------------------------------------------------------------------
// Tier-consistency regression guard
// ---------------------------------------------------------------------------

// MIRROR_EXEMPT_ROLES: a narrow exemption from the tier-mirror assertion, for
// `lite` only (specs/d8-lite-recommended-model.md AC8). Its direct surface has
// no validating parent, so the skill recommends sonnet; the Task-subagent
// template stays haiku because the coordinator corrects a dropped watermark.
// Add no role without the same kind of spec-backed divergence.
const MIRROR_EXEMPT_ROLES = {
  "lite": "2026-07-11: specs/d8-lite-recommended-model.md Amendment — skill recommended_model bumped to sonnet (no validating parent on direct/session surface); template model stays haiku (Task-subagent surface has a validating parent, coordinator validateWatermark). See spec's Decision Amendment subsection and AC8.",
};

test("AC1 contract: each template tier mirrors content/skill-*.md recommended_model", () => {
  for (const [role, skillFile] of Object.entries(ROLE_TO_SKILL)) {
    if (role in MIRROR_EXEMPT_ROLES) {
      // Exempted — see MIRROR_EXEMPT_ROLES above for the dated rationale.
      // The assertion still runs (below, un-exempted) for the other 11 roles.
      continue;
    }
    const tplRaw = readTemplateRaw(role);
    const skillRaw = readSkillFile(skillFile);

    const tplModelMatch = tplRaw.match(/^model:\s*(opus|sonnet|haiku)\s*$/m);
    assert.ok(tplModelMatch, `${role}.md: model: line not parseable`);
    const tplModel = tplModelMatch[1];

    const { frontmatter: skillFm } = parseSkillFile(skillRaw);
    assert.equal(
      tplModel,
      skillFm.recommended_model,
      `${role}: template model "${tplModel}" must equal skill recommended_model "${skillFm.recommended_model}"`,
    );
  }
});

// ---------------------------------------------------------------------------
// The coordinator's dispatch sub-bullets are unchanged (AC3 / AC4, v3.20.0)
// ---------------------------------------------------------------------------

test("AC3: skill-coordinator.md §Auto-Routing has Subagent Dispatch sub-bullet (S06)", () => {
  const raw = readSkillFile("skill-coordinator.md");
  assert.match(
    raw,
    /\*\*Subagent Dispatch \(Claude Code\)\*\*/,
    "skill-coordinator.md must surface a **Subagent Dispatch (Claude Code)** sub-bullet under §Auto-Routing",
  );
  assert.match(
    raw,
    /ALLOWED_TRANSITIONS/,
    "Subagent Dispatch sub-bullet must reiterate that server-enforced ALLOWED_TRANSITIONS still gates writes",
  );
  assert.match(
    raw,
    /tw_get_state.*tw_detect_drift|tw_detect_drift.*tw_get_state/,
    "Subagent Dispatch sub-bullet must require dispatched subagents to run tw_get_state + tw_detect_drift",
  );
});

test("AC4: skill-coordinator.md §Auto-Routing documents tw_switch_role fallback", () => {
  const raw = readSkillFile("skill-coordinator.md");
  assert.match(
    raw,
    /\*\*Fallback \(`tw_switch_role`\)\*\*/,
    "skill-coordinator.md must surface a **Fallback (`tw_switch_role`)** paragraph",
  );
  // E440 removed the version-relative "pre-v3.20.0 ... no tw_* tool surface has changed" sentence; the
  // fallback rule itself (what to call, and that it runs in the same context) is the remaining contract.
  assert.match(
    raw,
    /Call `tw_switch_role\(<next_role>\)` and follow the returned SOP in the same context\./,
    "Fallback paragraph must state the tw_switch_role fallback rule",
  );
  assert.doesNotMatch(raw, /pre-v3\.20\.0/, "no version-relative degradation sentence (E440)");
});

// ---------------------------------------------------------------------------
// Canonical Dispatch Brief Template section (c17-dispatch-brief-template, spec AC1/AC2):
// the Subagent Dispatch paragraph must point at it (not a hand-paraphrased
// prompt= restatement), and the fenced template must carry the six invariant lines
// verbatim so every Task-dispatch brief opens identically.
// ---------------------------------------------------------------------------

test("c17 AC1/AC2: skill-coordinator.md has a Dispatch Brief Template section referenced by prompt=", () => {
  const raw = readSkillFile("skill-coordinator.md");
  assert.match(
    raw,
    /prompt="<brief composed per the \*\*Dispatch Brief Template\*\* below>"/,
    "Subagent Dispatch paragraph's prompt= must repoint to the Dispatch Brief Template (not a hand-paraphrased brief)",
  );
  assert.match(
    raw,
    /\*\*Dispatch Brief Template\*\*/,
    "skill-coordinator.md must surface a **Dispatch Brief Template** heading under §Auto-Routing",
  );
  for (const invariantLine of [
    "First action: `tw_get_state(workspace_path=<workspace_path>)` → `tw_detect_drift`.",
    'Known drift, ignore (do not reconcile): <ids from this session\'s `tw_detect_drift` vibe-drift list, or "none — drift clean">.',
    "Dispatch pins in effect: <current `dispatch_pins` map per `tw_get_state`, or \"none\">.",
    "Do NOT set `cut_approved` — you are Task-dispatched; the coordinator attests approval after the human approves in the coordinator's chat.",
    "Watermark your reply per Constitution §1 (Task-spawned: `— @<role> (<tier>)`; `<tier>` = the `dispatch_pins` entry above if it names your role, else your frontmatter default).",
  ]) {
    assert.ok(
      raw.includes(invariantLine),
      `Dispatch Brief Template must quote invariant line verbatim: "${invariantLine}"`,
    );
  }
});

// ---------------------------------------------------------------------------
// Token budget brake wording (b9-token-budget-brake, spec AC3/Copy-Strings budget.stop-note): the new
// "Token Budget Brake" section must exist and the Escalation Routes row must
// quote the budget.stop-note string verbatim — this is the sole Copy/Strings
// entry this feature ships, and it is easy for a future prose rewrite of the
// Escalation Routes table to silently paraphrase it.
// ---------------------------------------------------------------------------

test("b9 AC3/Copy-Strings: skill-coordinator.md has a Token Budget Brake section with the budget.stop-note string verbatim", () => {
  const raw = readSkillFile("skill-coordinator.md");
  assert.match(
    raw,
    /^## Token Budget Brake/m,
    "skill-coordinator.md must surface a ## Token Budget Brake section",
  );
  assert.match(
    raw,
    /\*\*Token budget brake\*\*/,
    "Escalation Routes table must carry a **Token budget brake** row",
  );
  assert.ok(
    raw.includes(
      "`token budget: {running_total} / {tokenBudgetPerFeature} ({pct}%) — handing to human`",
    ),
    "Escalation Routes row must quote the budget.stop-note Copy/Strings entry verbatim",
  );
});

// ---------------------------------------------------------------------------
// The README carries a subagent-install sub-section with its exact heading (AC5, v3.20.0)
// ---------------------------------------------------------------------------

test("AC5: README adds ### Claude Code subagent install (auto model-routing) sub-section (S05)", () => {
  const raw = fs.readFileSync(path.join(REPO_ROOT, "README.md"), "utf-8");
  assert.match(
    raw,
    /^### Claude Code subagent install \(auto model-routing\)$/m,
    "README must contain the literal S05 heading verbatim",
  );
  assert.match(
    raw,
    /templates\/claude-code-agents/,
    "README sub-section must reference the templates/claude-code-agents/ path",
  );
  assert.match(
    raw,
    /tw_switch_role/,
    "README sub-section must explain the tw_switch_role fallback path",
  );
});

// v3.21.0: README must surface @teamwork + @lite as primary entry points.
test("v3.21.0 AC4: README surfaces @teamwork and @lite primaries", () => {
  const raw = fs.readFileSync(path.join(REPO_ROOT, "README.md"), "utf-8");
  assert.match(
    raw,
    /@teamwork/,
    "README must surface @teamwork as a primary entry point",
  );
  assert.match(
    raw,
    /@lite/,
    "README must surface @lite as a primary entry point",
  );
});

// ---------------------------------------------------------------------------
// Every template carries the watermark reminder, and it stays tier-agnostic (AC1 / AC2, v3.21.1)
// ---------------------------------------------------------------------------

test("v3.21.1 AC1: every template body contains the watermark reminder, tier-agnostic (v3.58.0, C5a)", () => {
  // The CRITICAL reminder no longer hardcodes the frontmatter model:
  // tier — a dispatch_pins override (e.g. sr-engineer pinned to "fable")
  // would otherwise tell the subagent to stamp the WRONG tier. The
  // reminder now instructs the subagent to stamp whichever tier it was
  // actually invoked with; frontmatter model: remains the default (checked
  // separately below).
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    const nameMatch = raw.match(/^name:\s*(\S+)/m);
    const modelMatch = raw.match(/^model:\s*(\S+)/m);
    assert.ok(nameMatch, `${role}.md: name: not found`);
    assert.ok(modelMatch, `${role}.md: model: not found`);
    const name = nameMatch[1];
    const expected = `End every reply with \`— @${name} (<the model tier you were actually invoked with>)\` per Constitution §1 (watermark).`;
    assert.ok(
      raw.includes(expected),
      `${role}.md: missing watermark reminder line. Expected: ${expected}`,
    );
    // Frontmatter model: field must still name a real default tier — AC-1
    // requires it unchanged, not removed.
    assert.ok(modelMatch[1].length > 0, `${role}.md: frontmatter model: must still be present`);
  }
});

test("v3.21.1 AC3: adding watermark line did not mutate any template frontmatter", () => {
  // Frontmatter keys must still be parseable and unchanged from AC1 tests above.
  // This is a structural guard — if the watermark edit accidentally touched
  // the --- fences or frontmatter keys, this will catch it.
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    assert.match(raw, /^---\r?\n/, `${role}.md: must start with --- fence`);
    assert.match(raw, /\n---\r?\n/, `${role}.md: must have closing --- fence`);
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    // Body must have at least two non-empty lines (delegation + watermark)
    const nonEmpty = body.split(/\r?\n/).filter((l) => l.trim().length > 0);
    assert.ok(
      nonEmpty.length >= 2,
      `${role}.md: body must have delegation line + watermark line (got ${nonEmpty.length} non-empty lines)`,
    );
  }
});

// ---------------------------------------------------------------------------
// v3.21.2 AC1: CRITICAL: must be the FIRST non-blank body line in every template
// ---------------------------------------------------------------------------

test("v3.21.2 AC1: every template body's FIRST non-blank line is the CRITICAL: watermark reminder, tier-agnostic (v3.58.0, C5a)", () => {
  // Contract: haiku models attend strongly to top-of-context content.
  // The watermark instruction MUST be the first thing a subagent reads after
  // the frontmatter fence — not buried after SOP prose — so it cannot be
  // deferred or skipped regardless of reply length. Tier phrasing is now
  // tier-agnostic (C5a) — see the AC1 test above for rationale.
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    const nameMatch = raw.match(/^name:\s*(\S+)/m);
    assert.ok(nameMatch, `${role}.md: name: not found`);
    const name = nameMatch[1];
    // Strip frontmatter (everything up to and including the closing --- fence).
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    // First non-blank line of the body must be the CRITICAL: reminder verbatim.
    const firstNonBlank = body.split(/\r?\n/).find((l) => l.trim().length > 0);
    const expected = `CRITICAL: End every reply with \`— @${name} (<the model tier you were actually invoked with>)\` per Constitution §1 (watermark).`;
    assert.equal(
      firstNonBlank,
      expected,
      `${role}.md: first non-blank body line must be the CRITICAL: reminder. Got: "${firstNonBlank}"`,
    );
  }
});

// ---------------------------------------------------------------------------
// v3.21.2 AC2: haiku templates must contain an example reply suffix block
// ---------------------------------------------------------------------------

const HAIKU_ROLES = ["lite", "doc-writer"];

test("v3.21.2 AC2: haiku templates each contain an example reply suffix line preceded by a blank line", () => {
  // Contract: a one-shot output-shape example is required for haiku-tier templates
  // because haiku models show compliance gaps on short replies without it.
  // The example must appear AFTER the main SOP body (at file end) and must be
  // preceded by a blank line so it reads as a distinct block, not inline prose.
  for (const role of HAIKU_ROLES) {
    const raw = readTemplateRaw(role);
    const nameMatch = raw.match(/^name:\s*(\S+)/m);
    assert.ok(nameMatch, `${role}.md: name: not found`);
    const name = nameMatch[1];
    const exampleLine = `Example reply suffix: … — @${name} (haiku)`;
    // The exact example line must be present.
    assert.ok(
      raw.includes(exampleLine),
      `${role}.md: missing example reply suffix line. Expected: "${exampleLine}"`,
    );
    // The line preceding the example must be blank (empty or whitespace-only)
    // so it forms a visually distinct block — this is load-bearing for the
    // output-shape grounding contract.
    const lines = raw.split(/\r?\n/);
    const exampleIdx = lines.findIndex((l) => l === exampleLine);
    assert.ok(exampleIdx > 0, `${role}.md: example line must not be the first line`);
    const prevLine = lines[exampleIdx - 1];
    assert.equal(
      prevLine.trim(),
      "",
      `${role}.md: line before "${exampleLine}" must be blank. Got: "${prevLine}"`,
    );
  }
});

test("v3.21.2 AC2: non-haiku templates do NOT contain an example reply suffix line", () => {
  // Contract: the example-reply addition is haiku-only (spec §Out of Scope).
  // Non-haiku templates must not drift toward adding the example block.
  const nonHaikuRoles = EXPECTED_ROLES.filter((r) => !HAIKU_ROLES.includes(r));
  for (const role of nonHaikuRoles) {
    const raw = readTemplateRaw(role);
    assert.ok(
      !raw.includes("Example reply suffix:"),
      `${role}.md: non-haiku template must NOT contain an "Example reply suffix:" line`,
    );
  }
});

// ---------------------------------------------------------------------------
// Version checks
// ---------------------------------------------------------------------------

test("AC8: package.json + index.ts versions match", () => {
  // v3.24.0 (B3 backlog fix): read package.json version dynamically so this
  // test does not break on every release bump. The real invariant is that
  // package.json and index.ts Server() literal agree — not that they equal
  // a specific version string. scripts/check-version.mjs remains the primary
  // coherence gate; this test is supplementary.
  const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, "package.json"), "utf-8"));
  const expectedVersion = pkg.version;
  const idx = fs.readFileSync(path.join(REPO_ROOT, "index.ts"), "utf-8");
  // Escape ALL regex metacharacters so semver strings with +, -, (, etc. are safe.
  const escapedVersion = expectedVersion.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  assert.match(
    idx,
    new RegExp(`name: "agent-governance-mcp", version: "${escapedVersion}"`),
    `index.ts Server() literal must read ${expectedVersion} (matching package.json)`,
  );
});

// ---------------------------------------------------------------------------
// The release-engineer.md dispatch template carries the no-MCP-path relay
// paragraph (stamp integrity, e9a-stamp-integrity AC2) forward into the dispatch context itself
// (not only the skill SOP loaded later via tw_switch_role).
// ---------------------------------------------------------------------------

test("e9a AC2: templates/claude-code-agents/release-engineer.md carries the no-MCP-path relay paragraph", () => {
  const raw = readTemplateRaw("release-engineer");
  assert.match(
    raw,
    /CRITICAL: If this session has no MCP tool-invocation path at all \(no `tw_\*` tools reachable\)/,
    "release-engineer.md must carry the CRITICAL no-MCP-path paragraph opening verbatim",
  );
  assert.match(
    raw,
    /NEVER hand-edit `\.current\/<lane>\/handoff\.md` or `tasks\.md` to simulate a `tw_update_state` write/,
    "paragraph must forbid hand-editing to simulate a tw_update_state write",
  );
  assert.match(
    raw,
    /marked with a `RELAY REQUIRED:` prefix/,
    "paragraph must instruct marking the relay payload with the RELAY REQUIRED: prefix",
  );
  assert.ok(
    raw.includes("exact literal `tw_update_state` call — every argument, verbatim values"),
    "paragraph must require the exact literal call with every argument / verbatim values",
  );
  assert.match(
    raw,
    /Emit `Done\. Released <tag>\.` only after a confirmed write/,
    "paragraph must carry the amended Output-rule gate on a confirmed write",
  );
});

test("AC6: no persisted-state schema_version bumped (content-only feature)", () => {
  const versionsSrc = fs.readFileSync(
    path.join(REPO_ROOT, "schema", "versions.ts"),
    "utf-8",
  );
  assert.match(
    versionsSrc,
    /export\s+const\s+CURRENT_VERSIONS/,
    "schema/versions.ts must still export CURRENT_VERSIONS (no accidental rename)",
  );
});

test("E435: no subagent template makes qa-engineer the closing role; code-reviewer's template writes PASS", () => {
  // WHY: E435 leaves one judge — code-reviewer writes PASS and completes tasks; qa-engineer writes the tests.
  // A template describing qa-engineer as the verdict or closing role would route a Claude Code user to the old chain.
  const desc = (role) => (readTemplateRaw(role).match(/^description:\s*(.+)$/m) ?? [])[1] ?? "";
  assert.match(desc("code-reviewer"), /judge[\s\S]*writes PASS/, "code-reviewer description names the judge and PASS");
  assert.match(desc("qa-engineer"), /Test author/, "qa-engineer description is the test author");
  assert.match(desc("qa-engineer"), /never judges/);
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    assert.ok(!/qa-engineer[^\n.]*\b(writes PASS|closes the feature|the judge|verdict)/i.test(raw), `${role}.md: qa-engineer is not the closing role`);
    assert.ok(!raw.includes("chain_path") && !raw.includes("(qa-engineer, PASS)"), `${role}.md: no marker, no qa-engineer PASS`);
  }
});
