import * as fs from "fs";
import * as path from "path";
export function hasScopeDecision(workspacePath, handoffState) {
    const splitPath = path.join(workspacePath, ".current", "feature-split.md");
    if (fs.existsSync(splitPath))
        return true;
    return handoffState?.scope_decision === "single-feature";
}
//# sourceMappingURL=scope-decision.js.map