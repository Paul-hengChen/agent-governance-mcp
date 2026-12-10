export declare function qaEvidencePath(workspacePath: string, taskId: string): string;
export declare function recordReviewInFile(workspacePath: string, taskIds: string[], status: "PASS" | "FAIL", reviewer: string, notes: string): Promise<void>;
export declare function recordReviewInFileUndoable(workspacePath: string, taskIds: string[], status: "PASS" | "FAIL", reviewer: string, notes: string): Promise<() => void>;
export declare function hasPassEvidenceInFile(workspacePath: string, taskIds: string[]): {
    present: string[];
    missing: string[];
};
export declare function hasEvidenceInFile(workspacePath: string, taskIds: string[]): {
    present: string[];
    missing: string[];
};
export interface JudgeSuiteResult {
    passed: number;
    total: number;
    failed?: number;
    exit_code?: number;
    command?: string;
}
export interface ExpectedRedDiffRow {
    test: string;
    disposition: string;
}
export type ExpectedRedDiffField = "skipped-no-manifest" | {
    manifest_entries: number;
    still_red: ExpectedRedDiffRow[];
    red_off_manifest: ExpectedRedDiffRow[];
};
export interface AcExecutionLogEntry {
    scenario_id: string;
    ran: string;
    outcome: string;
    result: "pass" | "fail" | "manual";
}
export declare function renderSuiteResultLine(r: JudgeSuiteResult, includeCounts?: boolean): string;
export declare function renderExpectedRedDiffSection(diff: ExpectedRedDiffField): string;
export declare function renderAcExecutionLogSection(log: AcExecutionLogEntry[]): string;
export interface JudgeReportFields {
    qaReview?: string;
    suite?: JudgeSuiteResult;
    expectedRedDiff?: ExpectedRedDiffField;
    acExecutionLog?: AcExecutionLogEntry[];
}
export declare function hasJudgeReportField(f: JudgeReportFields): boolean;
export declare function composeJudgeReportNotes(f: JudgeReportFields): string;
//# sourceMappingURL=qa-review.d.ts.map