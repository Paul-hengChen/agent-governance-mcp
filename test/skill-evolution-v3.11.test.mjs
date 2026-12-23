import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");

test("AC-10/11: tw_switch_role returns the role's SOP", async () => {
  const { switchRole } = await import(path.join(PROJECT_ROOT, "dist", "tools", "role.js"));

  const qaRes = JSON.parse(switchRole("qa-engineer", PROJECT_ROOT));
  assert.match(qaRes.sop, /# Skill: qa-engineer/, "qa-engineer skill file must contain its header");
});

test("AC-10: transitions.ts AgentName union constraint (side-channel)", () => {
  const transitionsTs = fs.readFileSync(path.join(PROJECT_ROOT, "tools", "transitions.ts"), "utf-8");
  assert.match(transitionsTs, /release-engineer/, "release-engineer stays in transitions.ts as the pre-6.0.0 exit keys (E615)");
});

test("AC-10: skill-file schema sanity checks (grep assertions)", () => {

  const coordinatorLiteContent = fs.readFileSync(path.join(PROJECT_ROOT, "content", "skill-coordinator-lite.md"), "utf-8");
  assert.match(coordinatorLiteContent, /## Scope-creep examples/, "coordinator-lite requires Scope-creep examples");

  const codeReviewerContent = fs.readFileSync(path.join(PROJECT_ROOT, "content", "skill-code-reviewer.md"), "utf-8");
  assert.match(codeReviewerContent, /\*\*Performance\*\*/, "code-reviewer requires Performance section");
});

test("AC-10: Constitution §6 contains the dependency-audit bullet", async () => {
  const { composeConstitution } = await import(path.join(PROJECT_ROOT, "dist", "prompts", "build.js"));
  const constitutionContent = composeConstitution({ chain: true, design: true });
  assert.match(constitutionContent, /Dependency audit at build gate/, "constitution §6 must contain dependency-audit bullet");
});
