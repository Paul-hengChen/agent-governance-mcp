export declare const EXEMPTIONS_SCHEMA_VERSION = 1;
export interface ExemptionEntry {
    path: string;
    reason: string;
    expires_when: string;
}
export interface ExemptionsView {
    count: number;
    entries: ExemptionEntry[];
    errors: string[];
}
export declare function loadExemptions(workspacePath: string): ExemptionsView | null;
//# sourceMappingURL=exemptions.d.ts.map