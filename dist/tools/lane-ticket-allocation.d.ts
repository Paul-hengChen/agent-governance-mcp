export interface PendingTicketEntry {
    laneLocalId: string;
    title: string;
    priority: string;
    dependsOn: string[];
    source?: string;
    targetRepo?: string;
    body: string;
    lane: string;
}
export interface ParsePendingTicketsOptions {
    appliedLaneLocalIds?: ReadonlySet<string>;
}
export interface ParsePendingTicketsResult {
    entries: PendingTicketEntry[];
    errors: string[];
}
export interface AllocatedTicket {
    id: string;
    laneLocalId: string;
    lane: string;
    title: string;
    priority: string;
    dependsOn: string[];
    source?: string;
    body: string;
    backlogRow: string;
}
export interface UnresolvedDependency {
    id: string;
    laneLocalId: string;
    lane: string;
    reference: string;
    reason: string;
}
export interface AllocationResult {
    allocated: AllocatedTicket[];
    unresolvedDependencies: UnresolvedDependency[];
    maxAllocatedId: number;
}
export interface AllocateTicketIdsInput {
    currentMaxId: number;
    batches: {
        lane: string;
        entries: PendingTicketEntry[];
    }[];
}
export declare function parsePendingTickets(fileText: string, lane: string, opts?: ParsePendingTicketsOptions): ParsePendingTicketsResult;
export declare function allocateTicketIds(input: AllocateTicketIdsInput): AllocationResult;
export declare function extractMaxBacklogId(backlogText: string): number;
export declare function findAppliedProvenance(backlogText: string, lane: string): Map<string, string>;
export declare function appendBacklogRows(backlogText: string, rows: string[]): string;
export declare function detectOrphanLanes(branches: {
    branch: string;
    hasUnappliedPendingTickets: boolean;
}[], liveWorktreeBranches: string[]): {
    orphans: string[];
};
export declare function markApplied(fileText: string, appliedLaneLocalIds: string[]): string;
//# sourceMappingURL=lane-ticket-allocation.d.ts.map