// Coded by @qa-engineer
// Tests for spec: specs/skill-evolution-v3.11.md.
// Spec-to-Test map: the new role skills, role-switch registration and skill-file
// sanity requirements (AC-10/AC-11) -> t1..t7.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

// The monolithic content/skill-coordinator.md is retired, so it is no longer a
// compose source (host-capability compose axis, T-D6-04). readContentFile composes the
// full-capability (taskTool:true) reconstruction for that one filename
// (byte-identical to the retired monolith, AC5) and falls through to a plain
// read for every other (unsplit) content file.
const { composeSkill, hostCapabilitiesFor } = await import(path.join(PROJECT_ROOT, "dist", "prompts", "skill-manifest.js"));
function readContentFile(f) {
  return composeSkill(f, hostCapabilitiesFor("claude-code"), (g) => fs.readFileSync(path.join(PROJECT_ROOT, "content", g), "utf-8"));
}

test("AC-10: ROLE_SKILL_MAP contains doc-writer and release-engineer, and their files exist", () => {
  const roleTs = fs.readFileSync(path.join(PROJECT_ROOT, "tools", "role.ts"), "utf-8");
  assert.match(roleTs, /"doc-writer":\s*"skill-doc-writer\.md"/, "doc-writer must be in ROLE_SKILL_MAP");
  assert.match(roleTs, /"release-engineer":\s*"skill-release-engineer\.md"/, "release-engineer must be in ROLE_SKILL_MAP");
  
  const docWriterPath = path.join(PROJECT_ROOT, "content", "skill-doc-writer.md");
  const releaseEngineerPath = path.join(PROJECT_ROOT, "content", "skill-release-engineer.md");
  
  assert.ok(fs.existsSync(docWriterPath), "skill-doc-writer.md must exist");
  assert.ok(fs.existsSync(releaseEngineerPath), "skill-release-engineer.md must exist");
});

test("AC-10/11: tw_switch_role logic and registry registration", async () => {
  // Use dynamic import to avoid ESM static resolution issues with dist/
  const { switchRole } = await import(path.join(PROJECT_ROOT, "dist", "tools", "role.js"));

  // `switchRole` returns the SOP body correctly (AC-11)
  const docWriterRes = JSON.parse(switchRole("doc-writer", PROJECT_ROOT));
  assert.match(docWriterRes.sop, /# Skill: doc-writer/, "doc-writer skill file must contain its header");

  const releaseEngineerRes = JSON.parse(switchRole("release-engineer", PROJECT_ROOT));
  assert.match(releaseEngineerRes.sop, /# Skill: release-engineer/, "release-engineer skill file must contain its header");

  // Verify the zod enum strings — relocated from index.ts to tools/registry.ts by
  // the registry-pattern refactor (registration mechanics only, same enum literal).
  const registryTs = fs.readFileSync(path.join(PROJECT_ROOT, "tools", "registry.ts"), "utf-8");
  assert.match(registryTs, /role: z\.enum\(\[[^\]]*"doc-writer"[^\]]*\]\)/, "tools/registry.ts zod enum must contain doc-writer");
  assert.match(registryTs, /role: z\.enum\(\[[^\]]*"release-engineer"[^\]]*\]\)/, "tools/registry.ts zod enum must contain release-engineer");

  // Verify the dispatcher routing — the 11-branch if-chain was replaced by
  // PROMPT_REGISTRY, a declarative array iterated/looked-up by name. Drive the
  // actual registered behavior instead of regexing dispatch source text.
  const { PROMPT_REGISTRY } = await import(path.join(PROJECT_ROOT, "dist", "tools", "registry.js"));
  assert.ok(PROMPT_REGISTRY.some((p) => p.name === "doc-writer"), "PROMPT_REGISTRY must route doc-writer prompt");
  assert.ok(PROMPT_REGISTRY.some((p) => p.name === "release-engineer"), "PROMPT_REGISTRY must route release-engineer prompt");
});

test("AC-10: transitions.ts AgentName union constraint (side-channel)", () => {
  // v3.11 constraint: doc-writer is a content-only role and must NOT appear in the
  // ALLOWED_TRANSITIONS state machine — it has no qa-flow routing.
  // v3.28.0 (A5 matrix fix): release-engineer WAS deliberately added to transitions.ts
  // as a terminal PASS role so the state machine can route the judge's PASS
  // (code-reviewer:PASS since E435) → release-engineer:In_Progress without a human-break. This is an intentional
  // promotion of release-engineer from "human decision" to a first-class chain role.
  const transitionsTs = fs.readFileSync(path.join(PROJECT_ROOT, "tools", "transitions.ts"), "utf-8");
  assert.doesNotMatch(transitionsTs, /doc-writer/, "doc-writer must NOT be in transitions.ts (content-only role, no qa-flow routing)");
  assert.match(transitionsTs, /release-engineer/, "release-engineer MUST be in transitions.ts (v3.28.0 A5 matrix promotion — terminal PASS role)");
});

test("AC-10 (E591): schema/versions.ts handoff schema is 18, sqlite stays 2", () => {
  // Each handoff bump from v6 to v16 added frontmatter fields (most stamp-only,
  // seeding nothing); v17 (E435) drops chain_path, qa_round and qa_rounds_total;
  // v18 (E591) drops visual_round and visual_rounds_total.
  // sqlite stays at 2 because only hop_count reached SQLite,
  // via an idempotent ALTER with no schema_meta bump.
  // Version history: specs/e260h-comment-rationale.md (test/skill-evolution-v3.11.test.mjs).
  const versionsTs = fs.readFileSync(path.join(PROJECT_ROOT, "schema", "versions.ts"), "utf-8");
  assert.match(versionsTs, /handoff:\s*18,/, "CURRENT_VERSIONS.handoff must be 18 (E591 drops visual_round/visual_rounds_total)");
  assert.match(versionsTs, /sqlite:\s*2,/, "CURRENT_VERSIONS.sqlite must remain 2");
});

test("AC-10: skill-file schema sanity checks (grep assertions)", () => {
  const docWriterContent = fs.readFileSync(path.join(PROJECT_ROOT, "content", "skill-doc-writer.md"), "utf-8");
  assert.match(docWriterContent, /## Persona/, "doc-writer requires Persona");
  assert.match(docWriterContent, /## Output rule/, "doc-writer requires Output rule");
  assert.match(docWriterContent, /## Hard rules/, "doc-writer requires Hard rules");
  assert.match(docWriterContent, /## Artifact/, "doc-writer requires Artifact");
  assert.match(docWriterContent, /## SOP/, "doc-writer requires SOP");

  const releaseEngineerContent = fs.readFileSync(path.join(PROJECT_ROOT, "content", "skill-release-engineer.md"), "utf-8");
  assert.match(releaseEngineerContent, /## Persona/, "release-engineer requires Persona");
  assert.match(releaseEngineerContent, /## Output rule/, "release-engineer requires Output rule");
  assert.match(releaseEngineerContent, /## Hard rules/, "release-engineer requires Hard rules");
  assert.match(releaseEngineerContent, /## Artifact/, "release-engineer requires Artifact");
  assert.match(releaseEngineerContent, /## SOP/, "release-engineer requires SOP");

  const researcherContent = fs.readFileSync(path.join(PROJECT_ROOT, "content", "skill-researcher.md"), "utf-8");
  assert.match(researcherContent, /Depth/, "researcher requires Depth clause");
  assert.match(researcherContent, /Source Credibility Tier/, "researcher requires Source Credibility Tier clause");
  assert.match(researcherContent, /Recency Gate/, "researcher requires Recency Gate clause");

  const coordinatorLiteContent = fs.readFileSync(path.join(PROJECT_ROOT, "content", "skill-coordinator-lite.md"), "utf-8");
  assert.match(coordinatorLiteContent, /## Scope-creep examples/, "coordinator-lite requires Scope-creep examples");

  const codeReviewerContent = fs.readFileSync(path.join(PROJECT_ROOT, "content", "skill-code-reviewer.md"), "utf-8");
  assert.match(codeReviewerContent, /\*\*Performance\*\*/, "code-reviewer requires Performance section");
});

test("c9-protocol-fields (T-C9-12..16, AC-7): all 13 in-scope content files have retired the next_role:/resume_of:/review: pending_notes token convention", () => {
  // Every content file that told roles to put `next_role:`, `resume_of:` or
  // `review:` inside pending_notes must now point to the first-class field.
  // A sweep over the spec's 13 files; five of them have no other test for it.
  const AC7_FILES = [
    "const-05-core-standards.md",
    "const-08-chain-31-mid.md",
    "const-12-chain-r10-s4.md",
    "skill-coordinator.md",
    "skill-pm.md",
    "skill-sr-engineer.md",
    "skill-architect.md",
    "skill-code-reviewer.md",
    "skill-reviewer-visual.md", // E434: renamed from skill-qa-visual.md
    "skill-release-engineer.md",
    // "skill-design-auditor.md" — deleted by E612 (docs/tickets/E612.md change 1).
    "skill-doc-writer.md",
    "skill-researcher.md",
  ];
  // Retired shapes: a colon-form pending_notes token, e.g. `next_role: pm` or
  // `"next_role: sr-engineer"` inside a note string. The new convention uses
  // `next_role="<role>"` / `next_role=<role>` (a tw_update_state kwarg) or a
  // bare table cell — neither of which this pattern matches.
  const RETIRED_NEXT_ROLE = /next_role:\s*[a-z-]/;
  const RETIRED_RESUME_OF = /resume_of:\s*[a-z-]/;
  const RETIRED_REVIEW_VERDICT = /review:\s*(APPROVED|CHANGES_REQUESTED)/;
  for (const file of AC7_FILES) {
    const body = readContentFile(file);
    assert.doesNotMatch(body, RETIRED_NEXT_ROLE, `${file} must not retain the retired 'next_role: <role>' pending_notes token`);
    assert.doesNotMatch(body, RETIRED_RESUME_OF, `${file} must not retain the retired 'resume_of: <role>' pending_notes token`);
    assert.doesNotMatch(body, RETIRED_REVIEW_VERDICT, `${file} must not retain the retired 'review: APPROVED|CHANGES_REQUESTED' pending_notes token`);
  }
});

test("AC-10: Constitution §6 contains the dependency-audit bullet", async () => {
  // compose-not-strip (ticket A9, DR-6): content/constitution.md is retired (AC8);
  // composeConstitution({chain:true,design:true}) reproduces it byte-for-byte
  // (Option R, architecture DR-1), so this mechanical swap changes no assertion.
  const { composeConstitution } = await import(path.join(PROJECT_ROOT, "dist", "prompts", "build.js"));
  const constitutionContent = composeConstitution({ chain: true, design: true });
  assert.match(constitutionContent, /Dependency audit at build gate/, "constitution §6 must contain dependency-audit bullet");
});
