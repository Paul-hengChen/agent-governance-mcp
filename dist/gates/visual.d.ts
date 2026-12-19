export declare function visualEvidencePath(workspacePath: string, taskId: string): string;
export declare function hasVisualBaselinesInDesign(workspacePath: string, activeFeature: string): {
    present: boolean;
    designPath: string;
};
export declare function hasDesignModeRequiringVisual(workspacePath: string, activeFeature: string): {
    required: boolean;
    mode: string | null;
    designPath: string;
};
export declare function unknownDesignModeNote(mode: string | null): string;
export declare function hasVisualEvidenceInFile(workspacePath: string, taskIds: string[]): {
    present: string[];
    missing: string[];
};
export interface VisualWidgetRow {
    widgetId: string;
    checked: boolean;
    rawLine: string;
}
export declare function parseVisualWidgetsChecklist(visualReportContent: string): VisualWidgetRow[];
export interface UncheckedWidgetsCheck {
    ok: boolean;
    uncheckedByTaskId: Record<string, string[]>;
}
export declare function hasUncheckedWidgets(workspacePath: string, taskIds: string[]): UncheckedWidgetsCheck;
export interface VisualReportValidation {
    ok: boolean;
    missingSections: string[];
    failedCanonicalStates: string[];
    failedStructuralAssertions: string[];
    failedRegionDiffs: string[];
    unlistedAcceptedDiffs: string[];
    verdictPass: boolean;
}
export declare function validateVisualReport(content: string, evidenceSchema?: number): VisualReportValidation;
export declare function designDeclaresStructuralAssertions(workspacePath: string, activeFeature: string): boolean;
export interface VisualReportsCheck {
    ok: boolean;
    byTaskId: Record<string, VisualReportValidation>;
}
export declare function validateVisualReports(workspacePath: string, taskIds: string[], evidenceSchema?: number): VisualReportsCheck;
export interface VisualProvenanceRow {
    surfaceId: string;
    fingerprint: string | null;
    diffMetric: string | null;
    isCarryForward: boolean;
    isFallback: boolean;
    pixelGateComplete: boolean;
}
export interface VisualProvenanceCheck {
    ok: boolean;
    offendingByTaskId: Record<string, string[]>;
}
export declare function isPlaceholderDiffMetric(value: string | null): boolean;
export declare function parsePixelGateAttestation(body: string): boolean;
export declare function parseVisualProvenanceRows(content: string): VisualProvenanceRow[];
export declare function checkVisualProvenance(workspacePath: string, taskIds: string[]): VisualProvenanceCheck;
export interface PixelGateAttestationCheck {
    ok: boolean;
    offendingByTaskId: Record<string, string[]>;
}
export declare function checkPixelGateAttestation(workspacePath: string, taskIds: string[]): PixelGateAttestationCheck;
//# sourceMappingURL=visual.d.ts.map