import { getActiveStorage } from "./storage.js";
import { enforcePreFlight } from "../guards/session.js";
import { requireJudge } from "./transitions.js";
export function getNextTask(workspacePath) {
    return getActiveStorage().getNextTask(workspacePath);
}
export function completeTask(workspacePath, taskId, note) {
    return getActiveStorage().completeTask(workspacePath, taskId, note);
}
export function rollbackTask(workspacePath, taskId, reason) {
    return getActiveStorage().rollbackTask(workspacePath, taskId, reason);
}
export function voidTask(workspacePath, taskId, reason) {
    return getActiveStorage().voidTask(workspacePath, taskId, reason);
}
export function addTask(workspacePath, taskId, description, section) {
    return getActiveStorage().addTask(workspacePath, taskId, description, section);
}
export async function handleGetNextTask(args) {
    const { workspace_path } = args;
    const result = getNextTask(workspace_path);
    return { content: [{ type: "text", text: result }] };
}
export async function handleCompleteTask(parsed) {
    enforcePreFlight(parsed.workspace_path, "tw_complete_task");
    const gate = requireJudge(parsed.agent_id, "tw_complete_task");
    if (!gate.ok) {
        return { content: [{ type: "text", text: gate.message ?? "blocked" }], isError: true };
    }
    const result = await completeTask(parsed.workspace_path, parsed.task_id, parsed.note);
    return { content: [{ type: "text", text: result }] };
}
function isErrorEnvelope(text) {
    try {
        const value = JSON.parse(text);
        return typeof value === "object" && value !== null && "error" in value;
    }
    catch {
        return false;
    }
}
export async function handleRollbackTask(parsed) {
    enforcePreFlight(parsed.workspace_path, "tw_rollback_task");
    const result = await rollbackTask(parsed.workspace_path, parsed.task_id, parsed.reason);
    return {
        content: [{ type: "text", text: result }],
        ...(isErrorEnvelope(result) && { isError: true }),
    };
}
export async function handleVoidTask(parsed) {
    enforcePreFlight(parsed.workspace_path, "tw_void_task");
    const result = await voidTask(parsed.workspace_path, parsed.task_id, parsed.reason);
    return { content: [{ type: "text", text: result }] };
}
export async function handleAddTask(parsed) {
    enforcePreFlight(parsed.workspace_path, "tw_add_task");
    const result = await addTask(parsed.workspace_path, parsed.task_id, parsed.description, parsed.section);
    return { content: [{ type: "text", text: result }] };
}
//# sourceMappingURL=tasks.js.map