// Coded by @qa-engineer
// Tests for spec: specs/skill-evolution-v3.11.md.
// Covers role switching and skill-file sanity requirements (AC-10/AC-11).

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

test("AC-10/11: tw_switch_role returns the role's SOP", async () => {
  // Use dynamic import to avoid ESM static resolution issues with dist/
  const { switchRole } = await import(path.join(PROJECT_ROOT, "dist", "tools", "role.js"));

  // `switchRole` returns the SOP body correctly (AC-11). E616: doc-writer is gone, so a registered role stands in.
  const qaRes = JSON.parse(switchRole("qa-engineer", PROJECT_ROOT));
  assert.match(qaRes.sop, /# Skill: qa-engineer/, "qa-engineer skill file must contain its header");
});

test("AC-10: transitions.ts AgentName union constraint (side-channel)", () => {
  // v3.28.0 (A5 matrix fix): release-engineer WAS deliberately added to transitions.ts
  // as a terminal PASS role so the state machine can route the judge's PASS
  // (code-reviewer:PASS since E435) → release-engineer:In_Progress without a human-break. This is an intentional
  // promotion of release-engineer from "human decision" to a first-class chain role.
  // E615 (R10): the role left agc; transitions.ts keeps only its release-engineer:* exit keys (pm-only) for a
  // handoff written before 6.0.0, so the name still appears there.
  const transitionsTs = fs.readFileSync(path.join(PROJECT_ROOT, "tools", "transitions.ts"), "utf-8");
  assert.match(transitionsTs, /release-engineer/, "release-engineer stays in transitions.ts as the pre-6.0.0 exit keys (E615)");
});

test("AC-10: skill-file schema sanity checks (grep assertions)", () => {
  // E616 (R5): content/skill-doc-writer.md is deleted, so its section checks go with it.

  // E615: content/skill-release-engineer.md is deleted, so its section checks go with it.

  // E613 (docs/tickets/E613.md R7): content/skill-researcher.md is deleted, so its Depth / Source Credibility
  // Tier / Recency Gate checks go with it.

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
    // "skill-release-engineer.md" — deleted by E615 (docs/tickets/E615.md change 1).
    // "skill-design-auditor.md" — deleted by E612 (docs/tickets/E612.md change 1).
    // "skill-doc-writer.md" — deleted by E616 (docs/tickets/E616.md change 1).
    // "skill-researcher.md" — deleted by E613 (docs/tickets/E613.md change 1).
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
