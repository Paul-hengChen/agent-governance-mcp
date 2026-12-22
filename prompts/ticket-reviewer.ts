import { buildPromptForRole, type PromptResult } from "./build.js";

export function buildTicketReviewerPrompt(workspacePath: string): PromptResult {
  return buildPromptForRole(
    "skill-ticket-reviewer.md",
    "Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.",
    workspacePath,
  );
}
