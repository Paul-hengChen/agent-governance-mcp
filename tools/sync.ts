import { getActiveStorage } from "./storage.js";
import { enforcePreFlight } from "../guards/session.js";
import type { ToolResult, WorkspaceOnlyInput } from "./registry.js";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface ReconcileReport {
  ok: boolean;
  synced: string[];
  refusedVibeDrift: string[];
  message: string;
}

export async function reconcileTasks(workspacePath: string): Promise<string> {
  const storage = getActiveStorage();
  const handoff = storage.parse(workspacePath);
  const tasks = storage.listTasks(workspacePath);

  if (!handoff) {
    return JSON.stringify({
      ok: false,
      synced: [],
      refusedVibeDrift: [],
      message: "No handoff state — nothing authoritative to reconcile against.",
    } satisfies ReconcileReport);
  }
  if (!tasks || tasks.length === 0) {
    return JSON.stringify({
      ok: true,
      synced: [],
      refusedVibeDrift: [],
      message: "No task list — nothing to reconcile.",
    } satisfies ReconcileReport);
  }

  const vocab = tasks.map((t) => t.id);
  const completedInTasks = new Set(tasks.filter((t) => t.completed).map((t) => t.id));
  const incompleteIds = tasks.filter((t) => !t.completed).map((t) => t.id);

  const handoffCompleted = new Set<string>();
  for (const id of vocab) {
    const re = new RegExp(`\\b${escapeRegExp(id)}\\b`);
    if (handoff.completed_tasks.some((c) => re.test(c))) handoffCompleted.add(id);
  }

  const toSync = incompleteIds.filter((id) => handoffCompleted.has(id));
  const synced: string[] = [];
  for (const id of toSync) {
    try {
      await storage.completeTask(workspacePath, id, "tw_sync: mirrored from handoff.completed_tasks (R10)");
      synced.push(id);
    } catch {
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

  return JSON.stringify({ ok: true, synced, refusedVibeDrift, message } satisfies ReconcileReport);
}

export async function handleSync(args: WorkspaceOnlyInput): Promise<ToolResult> {
  const { workspace_path } = args;
  enforcePreFlight(workspace_path, "tw_sync");
  const result = await reconcileTasks(workspace_path);
  return { content: [{ type: "text" as const, text: result }] };
}
