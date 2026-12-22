import { getActiveStorage } from "./storage.js";
import { enforcePreFlight } from "../guards/session.js";
import { requireJudge } from "./transitions.js";
import type {
  ToolResult,
  WorkspaceOnlyInput,
  CompleteTaskInput,
  RollbackTaskInput,
  VoidTaskInput,
  AddTaskInput,
} from "./registry.js";

export function getNextTask(workspacePath: string): string {
  return getActiveStorage().getNextTask(workspacePath);
}

export function completeTask(
  workspacePath: string,
  taskId: string,
  note?: string,
): Promise<string> {
  return getActiveStorage().completeTask(workspacePath, taskId, note);
}

export function rollbackTask(
  workspacePath: string,
  taskId: string,
  reason: string,
): Promise<string> {
  return getActiveStorage().rollbackTask(workspacePath, taskId, reason);
}

export function voidTask(
  workspacePath: string,
  taskId: string,
  reason: string,
): Promise<string> {
  return getActiveStorage().voidTask(workspacePath, taskId, reason);
}

export function addTask(
  workspacePath: string,
  taskId: string,
  description: string,
  section?: string,
): Promise<string> {
  return getActiveStorage().addTask(workspacePath, taskId, description, section);
}

export async function handleGetNextTask(args: WorkspaceOnlyInput): Promise<ToolResult> {
  const { workspace_path } = args;
  const result = getNextTask(workspace_path);
  return { content: [{ type: "text" as const, text: result }] };
}

export async function handleCompleteTask(parsed: CompleteTaskInput): Promise<ToolResult> {
  enforcePreFlight(parsed.workspace_path, "tw_complete_task");
  const gate = requireJudge(parsed.agent_id, "tw_complete_task");
  if (!gate.ok) {
    return { content: [{ type: "text" as const, text: gate.message ?? "blocked" }], isError: true };
  }
  const result = await completeTask(parsed.workspace_path, parsed.task_id, parsed.note);
  return { content: [{ type: "text" as const, text: result }] };
}

function isErrorEnvelope(text: string): boolean {
  try {
    const value: unknown = JSON.parse(text);
    return typeof value === "object" && value !== null && "error" in value;
  } catch {
    return false;
  }
}

export async function handleRollbackTask(parsed: RollbackTaskInput): Promise<ToolResult> {
  enforcePreFlight(parsed.workspace_path, "tw_rollback_task");
  const result = await rollbackTask(parsed.workspace_path, parsed.task_id, parsed.reason);
  return {
    content: [{ type: "text" as const, text: result }],
    ...(isErrorEnvelope(result) && { isError: true }),
  };
}

export async function handleVoidTask(parsed: VoidTaskInput): Promise<ToolResult> {
  enforcePreFlight(parsed.workspace_path, "tw_void_task");
  const result = await voidTask(parsed.workspace_path, parsed.task_id, parsed.reason);
  return { content: [{ type: "text" as const, text: result }] };
}

export async function handleAddTask(parsed: AddTaskInput): Promise<ToolResult> {
  enforcePreFlight(parsed.workspace_path, "tw_add_task");
  const result = await addTask(
    parsed.workspace_path,
    parsed.task_id,
    parsed.description,
    parsed.section,
  );
  return { content: [{ type: "text" as const, text: result }] };
}
