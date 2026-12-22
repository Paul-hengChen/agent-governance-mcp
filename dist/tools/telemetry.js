import * as fs from "fs";
import * as path from "path";
import { gate } from "../gates/registry.js";
import { resolveCurrentLanePaths } from "./lane-paths.js";
function telemetryPath(workspacePath) {
    return resolveCurrentLanePaths(workspacePath).telemetryPath;
}
const GATE_TEXT_RE = /^⛔\s+([A-Z_]+)/;
export function extractGateCodeFromText(text) {
    const m = GATE_TEXT_RE.exec(text.trim());
    return m ? m[1] : null;
}
export function emitGateTelemetry(workspacePath, errorCode, agentId, feature) {
    try {
        const file = telemetryPath(workspacePath);
        fs.mkdirSync(path.dirname(file), { recursive: true });
        let producer = "unknown";
        try {
            producer = gate(errorCode).producer;
        }
        catch {
        }
        const event = {
            ts: new Date().toISOString(),
            gate: producer,
            error_code: errorCode,
            agent_id: agentId ?? null,
            feature: feature ?? null,
        };
        fs.appendFileSync(file, JSON.stringify(event) + "\n", "utf-8");
    }
    catch {
    }
}
//# sourceMappingURL=telemetry.js.map