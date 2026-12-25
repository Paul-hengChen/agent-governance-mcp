import { getActiveStorage } from "./storage.js";
import { enforcePreFlight } from "../guards/session.js";
function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export async function reconcileTasks(workspacePath) {
    const storage = getActiveStorage();
    const handoff = storage.parse(workspacePath);
    const tasks = storage.listTasks(workspacePath);
    if (!handoff) {
        return JSON.stringify({
            ok: false,
            synced: [],
            refusedVibeDrift: [],
            message: "No handoff state — nothing authoritative to reconcile against.",
        });
    }
    if (!tasks || tasks.length === 0) {
        return JSON.stringify({
            ok: true,
            synced: [],
            refusedVibeDrift: [],
            message: "No task list — nothing to reconcile.",
        });
    }
    const vocab = tasks.map((t) => t.id);
    const completedInTasks = new Set(tasks.filter((t) => t.completed).map((t) => t.id));
    const incompleteIds = tasks.filter((t) => !t.completed).map((t) => t.id);
    const handoffCompleted = new Set();
    for (const id of vocab) {
        const re = new RegExp(`\\b${escapeRegExp(id)}\\b`);
        if (handoff.completed_tasks.some((c) => re.test(c)))
            handoffCompleted.add(id);
    }
    const toSync = incompleteIds.filter((id) => handoffCompleted.has(id));
    const synced = [];
    for (const id of toSync) {
        try {
            await storage.completeTask(workspacePath, id, "tw_sync: mirrored from handoff.completed_tasks (R10)");
            synced.push(id);
        }
        catch {
        }
    }
    const refusedVibeDrift = [...completedInTasks].filter((id) => !handoffCompleted.has(id));
    const base = synced.length
        ? `Reconciled ${synced.length} task(s) to the handoff ledger: ${synced.join(", ")}.`
        : "Nothing reconciled: no task was newly ticked in tasks.md.";
    const message = refusedVibeDrift.length
        ? `${base} REFUSED to promote ${refusedVibeDrift.length} tasks.md-only completion(s): ${refusedVibeDrift.join(", ")}. ` +
            `A task that passed in an earlier feature needs nothing (in file mode tw_detect_drift shows no drift for it, unless its judge report is gone); any other is vibe drift and needs a code-reviewer PASS with evidence, or tw_rollback_task.`
        : base;
    return JSON.stringify({ ok: true, synced, refusedVibeDrift, message });
}
export async function handleSync(args) {
    const { workspace_path } = args;
    enforcePreFlight(workspace_path, "tw_sync");
    const result = await reconcileTasks(workspace_path);
    return { content: [{ type: "text", text: result }] };
}
//# sourceMappingURL=sync.js.map