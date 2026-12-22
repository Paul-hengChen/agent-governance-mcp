import * as path from "path";
import { findTasksFile } from "../tools/config.js";
const TICKET_ROW_ID_RE = /^T-([a-z]+\d[a-z\d]*)-\d+$/i;
const DORMANT = { armed: false, ledgerPath: null };
export function featureLaneLedger(workspacePath, activeFeature) {
    const ledgerPath = findTasksFile(workspacePath);
    if (!ledgerPath)
        return DORMANT;
    const rel = path.relative(path.resolve(workspacePath, ".current"), path.resolve(ledgerPath));
    const segs = rel.split(path.sep);
    if (path.isAbsolute(rel) || segs.length !== 2 || segs[0] === ".." || segs[0] === "")
        return DORMANT;
    const lane = segs[0];
    if (lane.startsWith("_"))
        return DORMANT;
    const feature = activeFeature.toLowerCase();
    if (feature !== lane && !feature.startsWith(`${lane}-`))
        return DORMANT;
    return { armed: true, ledgerPath };
}
export function listOpenFeatureTasks(tasks, completedIds, activeFeature) {
    const featureParts = activeFeature === undefined ? null : new Set(activeFeature.toLowerCase().split("-"));
    const open = [];
    const seen = new Set();
    for (const t of tasks) {
        if (t.completed || completedIds.has(t.id) || seen.has(t.id))
            continue;
        if (featureParts && isSiblingTicketRow(t.id, featureParts))
            continue;
        seen.add(t.id);
        open.push(t.id);
    }
    return open;
}
function isSiblingTicketRow(id, featureParts) {
    const m = TICKET_ROW_ID_RE.exec(id);
    return m !== null && !featureParts.has(m[1].toLowerCase());
}
//# sourceMappingURL=open-tasks.js.map