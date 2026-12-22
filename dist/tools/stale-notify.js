import * as fs from "fs";
import * as path from "path";
import { getConfigError, loadConfig } from "./config.js";
export function notifyStaleDispatch(workspacePath, advisory) {
    const configError = getConfigError(workspacePath);
    if (configError) {
        return {
            emitted: false,
            error: `stale-notify: cannot read .current/.config.json — ` +
                `${configError} — notify emit skipped.`,
        };
    }
    const notifyRel = loadConfig(workspacePath).staleDispatchNotifyFile;
    if (!notifyRel)
        return null;
    const notifyPath = path.resolve(workspacePath, notifyRel);
    try {
        const prior = JSON.parse(fs.readFileSync(notifyPath, "utf-8"));
        if (prior !== null &&
            typeof prior === "object" &&
            !Array.isArray(prior) &&
            prior.dispatched_at === advisory.dispatched_at &&
            prior.role === advisory.role) {
            return { emitted: false, path: notifyPath, skipped_duplicate: true };
        }
    }
    catch {
    }
    try {
        fs.mkdirSync(path.dirname(notifyPath), { recursive: true });
        const payload = {
            ...advisory,
            workspace: workspacePath,
            emitted_at: new Date().toISOString(),
        };
        const tmpPath = `${notifyPath}.${process.pid}.${Date.now()}.tmp`;
        fs.writeFileSync(tmpPath, `${JSON.stringify(payload, null, 2)}\n`, "utf-8");
        fs.renameSync(tmpPath, notifyPath);
        return { emitted: true, path: notifyPath };
    }
    catch (err) {
        return {
            emitted: false,
            path: notifyPath,
            error: `stale-notify: failed to write ${notifyPath} — ` +
                `${err.message} — notify emit skipped.`,
        };
    }
}
//# sourceMappingURL=stale-notify.js.map