import { buildPromptForRole, type PromptResult } from "./build.js";

export function buildSrEngineerPrompt(workspacePath: string): PromptResult {
  return buildPromptForRole(
    "skill-sr-engineer.md",
    "Sr-engineer role. Build the ticket until qa-engineer's tests pass; no verdict.",
    workspacePath,
  );
}
