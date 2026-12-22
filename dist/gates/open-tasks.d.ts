import type { TaskRecord } from "../tools/tasks-file.js";
export interface FeatureLaneLedger {
    readonly armed: boolean;
    readonly ledgerPath: string | null;
}
export declare function featureLaneLedger(workspacePath: string, activeFeature: string): FeatureLaneLedger;
export declare function listOpenFeatureTasks(tasks: readonly TaskRecord[], completedIds: ReadonlySet<string>, activeFeature?: string): string[];
//# sourceMappingURL=open-tasks.d.ts.map