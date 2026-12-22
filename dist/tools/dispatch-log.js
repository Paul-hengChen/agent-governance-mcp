import * as fs from "fs";
import * as path from "path";
import { resolveCurrentLanePaths } from "./lane-paths.js";
export function dispatchLogPath(workspacePath) {
    return resolveCurrentLanePaths(path.resolve(workspacePath)).dispatchLogPath;
}
export function appendDispatchRecord(workspacePath, input) {
    try {
        const logPath = dispatchLogPath(workspacePath);
        fs.mkdirSync(path.dirname(logPath), { recursive: true });
        const record = {
            ts: new Date().toISOString(),
            feature: input.feature ?? null,
            agent_id: input.agent_id ?? null,
            dispatch_mechanism: input.dispatch_mechanism,
            dispatch_mechanism_tier: input.dispatch_mechanism_tier ?? null,
        };
        fs.appendFileSync(logPath, JSON.stringify(record) + "\n", "utf-8");
    }
    catch {
    }
}
//# sourceMappingURL=dispatch-log.js.map