// Coded by @sr-engineer
// MCP Prompt: ticket-reviewer role. Also loaded through tw_switch_role for its
// subagent template; not an agent_id role.
import { buildPromptForRole, type PromptResult } from "./build.js";

export function buildTicketReviewerPrompt(workspacePath: string): PromptResult {
  return buildPromptForRole(
    "skill-ticket-reviewer.md",
    "Ticket reviewer — challenge a spec-workshop run's ticket files and discussion record until each challenge is closed, before the human approves. Never approves; writes no file and no handoff state.",
    workspacePath,
  );
}
