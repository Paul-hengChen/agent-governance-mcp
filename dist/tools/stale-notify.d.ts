export interface StaleDispatchAdvisory {
    role: string;
    dispatched_at: string;
    elapsed_minutes: number;
    threshold_minutes: number;
    message: string;
}
export interface StaleNotifyOutcome {
    emitted: boolean;
    path?: string;
    skipped_duplicate?: boolean;
    error?: string;
}
export declare function notifyStaleDispatch(workspacePath: string, advisory: StaleDispatchAdvisory): StaleNotifyOutcome | null;
//# sourceMappingURL=stale-notify.d.ts.map