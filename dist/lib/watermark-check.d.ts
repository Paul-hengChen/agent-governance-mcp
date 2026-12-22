export declare const WATERMARK_REGEX: RegExp;
export declare function buildWatermark(name: string, tier: string): string;
export interface WatermarkCheckResult {
    present: boolean;
    corrected: string;
}
export declare function validateWatermark(reply: string, name: string, tier: string): WatermarkCheckResult;
//# sourceMappingURL=watermark-check.d.ts.map