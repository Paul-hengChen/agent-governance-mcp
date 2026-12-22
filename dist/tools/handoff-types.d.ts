import type { AgentName } from "./transitions.js";
export declare const READ_VIEW_MARKER_PREFIX = "\u27E6agc read-view\u27E7";
export interface PendingNotesTruncated {
    total_chars: number;
    limit: number;
    omitted_notes: number;
}
export type ExternalRefState = "fetched" | "indexed" | "user-confirmed-ignorable" | "unresolved";
export interface ExternalRef {
    ref: string;
    state: ExternalRefState;
}
export type ResumeOfTarget = "code-reviewer";
export type ReviewVerdict = "APPROVED" | "CHANGES_REQUESTED";
export type DispatchMode = "feature" | "bugfix";
export type DispatchMechanism = "task" | "switch_role" | "inline";
export interface HandoffState {
    active_feature: string;
    status: string;
    last_updated: string;
    blocking_reason?: string;
    last_agent?: string;
    completed_tasks: string[];
    pending_notes: string[];
    review_round: number;
    hop_count: number;
    review_rounds_total?: number;
    prd_path?: string;
    scope_decision?: string;
    scope_decision_why?: string;
    cut_approved?: boolean;
    cut_approved_source?: string;
    external_refs?: ExternalRef[];
    next_role?: AgentName;
    dispatched_at?: string;
    resume_of?: ResumeOfTarget;
    review_verdict?: ReviewVerdict;
    dispatch_pins?: Partial<Record<AgentName, string>>;
    dispatch_mode?: DispatchMode;
    evidence_schema?: number;
    dispatch_mechanism?: DispatchMechanism;
    dispatch_mechanism_tier?: string;
    sr_return_count?: number;
}
//# sourceMappingURL=handoff-types.d.ts.map