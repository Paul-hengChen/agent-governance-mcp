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

test("AC-10: Constitution §6 contains the dependency-audit bullet", async () => {
  // compose-not-strip (ticket A9, DR-6): content/constitution.md is retired (AC8);
  // composeConstitution({chain:true,design:true}) reproduces it byte-for-byte
  // (Option R, architecture DR-1), so this mechanical swap changes no assertion.
  const { composeConstitution } = await import(path.join(PROJECT_ROOT, "dist", "prompts", "build.js"));
  const constitutionContent = composeConstitution({ chain: true, design: true });
  assert.match(constitutionContent, /Dependency audit at build gate/, "constitution §6 must contain dependency-audit bullet");
});
