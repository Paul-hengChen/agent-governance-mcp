type FileKind = "handoff" | "tasks";
export declare function markStateRead(workspacePath: string): void;
export declare function snapshotExtra(workspacePath: string, key: string, value: string | null): void;
export declare function verifyExtra(workspacePath: string, key: string, currentValue: string | null): void;
export declare function hasReadState(workspacePath: string): boolean;
export declare function enforcePreFlight(workspacePath: string, toolName: string): void;
export declare function verifyFreshness(workspacePath: string, filePath: string, kind: FileKind): void;
export declare function refreshSnapshotFor(workspacePath: string, filePath: string, kind: FileKind): void;
export declare function resetSession(workspacePath: string): void;
export declare function cleanupStaleSessions(maxAgeMs: number): void;
export {};
//# sourceMappingURL=session.d.ts.map