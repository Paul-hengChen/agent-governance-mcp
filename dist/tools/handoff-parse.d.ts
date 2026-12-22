import "../schema/migrations-handoff.js";
import type { HandoffState, PendingNotesTruncated } from "./handoff-types.js";
export declare function formatElidedMarker(n: number): string;
export declare function selectPendingNotesView(notes: readonly string[], limit: number): {
    notes: string[];
    truncated: PendingNotesTruncated | null;
};
export declare function isInsideWorkspace(workspacePath: string, candidateAbs: string): boolean;
export declare function relativizePrdPath(workspacePath: string, prdPath: string): string | undefined;
export declare function resolveStoredPrdPath(workspacePath: string, stored: string): string | undefined;
export declare function getFlatHandoffPath(workspacePath: string): string;
export declare function assertNoHandoffLayoutConflict(workspacePath: string): void;
export declare const DISPATCH_PIN_TIER_VALUES: readonly ["opus", "sonnet", "haiku", "fable"];
export declare function parseCutApprovedSource(raw: unknown): string | undefined;
export declare function parseHandoff(workspacePath: string): HandoffState | null;
export declare function readHandoffState(workspacePath: string): string;
//# sourceMappingURL=handoff-parse.d.ts.map