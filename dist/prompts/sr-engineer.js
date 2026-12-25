import { buildPromptForRole } from "./build.js";
export function buildSrEngineerPrompt(workspacePath) {
    return buildPromptForRole("skill-sr-engineer.md", "Sr-engineer role. Build the ticket until qa-engineer's tests pass; no verdict.", workspacePath);
}
//# sourceMappingURL=sr-engineer.js.map