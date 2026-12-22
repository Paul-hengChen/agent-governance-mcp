import * as path from "path";
import { findTasksFile } from "../tools/config.js";
import type { TaskRecord } from "../tools/tasks-file.js";

export interface FeatureLaneLedger {
  readonly armed: boolean;
  readonly ledgerPath: string | null;
}

const TICKET_ROW_ID_RE = /^T-([a-z]+\d[a-z\d]*)-\d+$/i;

const DORMANT: FeatureLaneLedger = { armed: false, ledgerPath: null };

export function featureLaneLedger(workspacePath: string, activeFeature: string): FeatureLaneLedger {
  const ledgerPath = findTasksFile(workspacePath);
  if (!ledgerPath) return DORMANT;
  const rel = path.relative(path.resolve(workspacePath, ".current"), path.resolve(ledgerPath));
  const segs = rel.split(path.sep);
  if (path.isAbsolute(rel) || segs.length !== 2 || segs[0] === ".." || segs[0] === "") return DORMANT;
  const lane = segs[0];
  if (lane.startsWith("_")) return DORMANT;
  const feature = activeFeature.toLowerCase();
  if (feature !== lane && !feature.startsWith(`${lane}-`)) return DORMANT;
  return { armed: true, ledgerPath };
}

export function listOpenFeatureTasks(
  tasks: readonly TaskRecord[],
  completedIds: ReadonlySet<string>,
  activeFeature?: string,
): string[] {
  const featureParts = activeFeature === undefined ? null : new Set(activeFeature.toLowerCase().split("-"));
  const open: string[] = [];
  const seen = new Set<string>();
  for (const t of tasks) {
    if (t.completed || completedIds.has(t.id) || seen.has(t.id)) continue;
    if (featureParts && isSiblingTicketRow(t.id, featureParts)) continue;
    seen.add(t.id);
    open.push(t.id);
  }
  return open;
}

function isSiblingTicketRow(id: string, featureParts: ReadonlySet<string>): boolean {
  const m = TICKET_ROW_ID_RE.exec(id);
  return m !== null && !featureParts.has(m[1].toLowerCase());
}
