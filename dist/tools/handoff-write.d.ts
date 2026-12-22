import type { AgentName } from "./transitions.js";
import type { ExternalRef, ResumeOfTarget, ReviewVerdict, DispatchMode, DispatchMechanism } from "./handoff-types.js";
export interface WriteHandoffStateOptions {
    workspacePath: string;
    activeFeature: string;
    status: string;
    completedTasks?: string[];
    pendingNotes?: string[];
    blockingReason?: string;
    lastAgent?: string;
    prdPath?: string;
    reviewRound?: number;
    visualRound?: number;
    hopCount?: number;
    reviewRoundsTotal?: number;
    visualRoundsTotal?: number;
    scopeDecision?: string;
    scopeDecisionWhy?: string;
    cutApproved?: boolean;
    completedTasksCarry?: {
        remove: readonly string[];
    };
    externalRefs?: ExternalRef[];
    nextRole?: AgentName;
    resumeOf?: ResumeOfTarget;
    reviewVerdict?: ReviewVerdict;
    dispatchPins?: Partial<Record<AgentName, string>>;
    dispatchMode?: DispatchMode;
    evidenceSchema?: number;
    cutApprovedSource?: string;
    dispatchMechanism?: DispatchMechanism;
    dispatchMechanismTier?: string;
    srReturnCount?: number;
    preserveLastUpdated?: boolean;
}
export declare function writeHandoffState(opts: WriteHandoffStateOptions): Promise<string>;
export declare function writeHandoffState(workspacePath: string, activeFeature: string, status: string, completedTasks: string[], pendingNotes: string[], blockingReason?: string, lastAgent?: string, _qaRound?: number, prdPath?: string, reviewRound?: number, _visualRound?: number, hopCount?: number): Promise<string>;
//# sourceMappingURL=handoff-write.d.ts.map