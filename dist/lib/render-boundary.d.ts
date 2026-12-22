export interface DataBlockSpec {
    heading: string;
    notice?: string;
    label: string;
    body: string;
    lang: string;
}
export declare const MIN_FENCE_LENGTH = 3;
export declare function longestBacktickRun(text: string): number;
export declare function fenceFor(body: string): string;
export declare function renderDataBlock(spec: DataBlockSpec): string;
//# sourceMappingURL=render-boundary.d.ts.map