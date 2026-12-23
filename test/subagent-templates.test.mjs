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

const { composeSkill, hostCapabilitiesFor } = await import(path.join(REPO_ROOT, "dist", "prompts", "skill-manifest.js"));
function readSkillFile(f) {
  return composeSkill(f, hostCapabilitiesFor("claude-code"), (g) => fs.readFileSync(path.join(SKILL_DIR, g), "utf-8"));
}

const EXPECTED_ROLES = [
  "pm",
  "architect",
  "sr-engineer",
  "code-reviewer",
  "qa-engineer",
  "reviewer-visual",
  "lite",
  "teamwork",
  "ticket-reviewer",
  "spec-workshop",
];

const ROLE_TO_SKILL = {
  "pm": "skill-pm.md",
  "architect": "skill-architect.md",
  "sr-engineer": "skill-sr-engineer.md",
  "code-reviewer": "skill-code-reviewer.md",
  "qa-engineer": "skill-qa-engineer.md",
  "reviewer-visual": "skill-reviewer-visual.md",
  "lite": "skill-coordinator-lite.md",
  "teamwork": "skill-coordinator.md",
  "ticket-reviewer": "skill-ticket-reviewer.md",
  "spec-workshop": "skill-spec-workshop.md",
};

const FILE_PATH_DELEGATES = {
  "lite": /content\/skill-coordinator-lite\.md/,
  "teamwork": /tw_switch_role\("coordinator"\)[\s\S]*`content\/skill-coordinator\.md` is only the SOP's logical name/,
};

function readTemplateRaw(role) {
  return fs.readFileSync(path.join(TEMPLATE_DIR, `${role}.md`), "utf-8");
}

test("AC1: templates/claude-code-agents/ contains the expected 10 subagent files", () => {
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
    assert.match(raw, /^name:\s*\S+/m, `${role}.md: missing 'name:' frontmatter key`);
    assert.match(raw, /^model:\s*(opus|sonnet|haiku)\s*$/m, `${role}.md: missing or invalid 'model:' frontmatter`);
    assert.match(raw, /^description:\s*\S+/m, `${role}.md: missing 'description:' frontmatter key`);
  }
});

test("AC1: every template body delegates to tw_get_state + tw_switch_role (S04 contract)", () => {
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

const MIRROR_EXEMPT_ROLES = {
  "lite": "2026-07-11: specs/d8-lite-recommended-model.md Amendment — skill recommended_model bumped to sonnet (no validating parent on direct/session surface); template model stays haiku (Task-subagent surface has a validating parent, coordinator validateWatermark). See spec's Decision Amendment subsection and AC8.",
};

test("AC1 contract: each template tier mirrors content/skill-*.md recommended_model", () => {
  for (const [role, skillFile] of Object.entries(ROLE_TO_SKILL)) {
    if (role in MIRROR_EXEMPT_ROLES) {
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
  assert.match(
    raw,
    /Call `tw_switch_role\(<next_role>\)` and follow the returned SOP in the same context\./,
    "Fallback paragraph must state the tw_switch_role fallback rule",
  );
  assert.doesNotMatch(raw, /pre-v3\.20\.0/, "no version-relative degradation sentence (E440)");
});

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

test("v3.21.1 AC1: every template body contains the watermark reminder, tier-agnostic (v3.58.0, C5a)", () => {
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
    assert.ok(modelMatch[1].length > 0, `${role}.md: frontmatter model: must still be present`);
  }
});

test("v3.21.1 AC3: adding watermark line did not mutate any template frontmatter", () => {
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    assert.match(raw, /^---\r?\n/, `${role}.md: must start with --- fence`);
    assert.match(raw, /\n---\r?\n/, `${role}.md: must have closing --- fence`);
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    const nonEmpty = body.split(/\r?\n/).filter((l) => l.trim().length > 0);
    assert.ok(
      nonEmpty.length >= 2,
      `${role}.md: body must have delegation line + watermark line (got ${nonEmpty.length} non-empty lines)`,
    );
  }
});

test("v3.21.2 AC1: every template body's FIRST non-blank line is the CRITICAL: watermark reminder, tier-agnostic (v3.58.0, C5a)", () => {
  for (const role of EXPECTED_ROLES) {
    const raw = readTemplateRaw(role);
    const nameMatch = raw.match(/^name:\s*(\S+)/m);
    assert.ok(nameMatch, `${role}.md: name: not found`);
    const name = nameMatch[1];
    const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
    const firstNonBlank = body.split(/\r?\n/).find((l) => l.trim().length > 0);
    const expected = `CRITICAL: End every reply with \`— @${name} (<the model tier you were actually invoked with>)\` per Constitution §1 (watermark).`;
    assert.equal(
      firstNonBlank,
      expected,
      `${role}.md: first non-blank body line must be the CRITICAL: reminder. Got: "${firstNonBlank}"`,
    );
  }
});

const HAIKU_ROLES = ["lite"];

test("v3.21.2 AC2: haiku templates each contain an example reply suffix line preceded by a blank line", () => {
  for (const role of HAIKU_ROLES) {
    const raw = readTemplateRaw(role);
    const nameMatch = raw.match(/^name:\s*(\S+)/m);
    assert.ok(nameMatch, `${role}.md: name: not found`);
    const name = nameMatch[1];
    const exampleLine = `Example reply suffix: … — @${name} (haiku)`;
    assert.ok(
      raw.includes(exampleLine),
      `${role}.md: missing example reply suffix line. Expected: "${exampleLine}"`,
    );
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
  const nonHaikuRoles = EXPECTED_ROLES.filter((r) => !HAIKU_ROLES.includes(r));
  for (const role of nonHaikuRoles) {
    const raw = readTemplateRaw(role);
    assert.ok(
      !raw.includes("Example reply suffix:"),
      `${role}.md: non-haiku template must NOT contain an "Example reply suffix:" line`,
    );
  }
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
