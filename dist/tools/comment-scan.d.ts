import type { LangSpec, LexedLine } from "./comment-types.js";
export type { LineKind, LexedLine } from "./comment-types.js";
export { lexJs as lexLines } from "./comment-lang-js.js";
export declare const commentLimits: Readonly<{
    readonly maxListed: 50;
    readonly maxContentBytes: 1048576;
    readonly binarySniffBytes: 8192;
}>;
export interface FileAnalysis {
    lines: LexedLine[];
    flagged: number[];
}
export type AddedLines = ReadonlySet<number> | "all";
export interface Finding {
    path: string;
    line: number;
}
export interface CommentScanOptions {
    write?: (line: string) => void;
}
export declare const commentCopy: Readonly<{
    line: (p: string, line: number) => string;
    more: (n: number) => string;
    summary: (n: number, m: number) => string;
    error: (why: string) => string;
    whyLoad: "cannot load dist/tools/comment-scan.js — run `npm run build`";
    whyUnexpected: "unexpected error";
}>;
export declare function analyzeText(text: string, lang?: LangSpec): FileAnalysis;
export declare function findingsForFile(p: string, a: FileAnalysis, added: AddedLines): Finding[];
export declare function unquoteGitPath(s: string): string;
export declare function parseAddedLines(patch: string): Map<string, Set<number>>;
export declare function formatFindings(f: Finding[]): string[];
export declare function resolveBase(cwd: string): string | null;
export declare function collectAdded(cwd: string, base: string): Map<string, AddedLines>;
export declare function readScannable(cwd: string, rel: string): string | null;
export declare function runCommentScan(cwd: string, opts?: CommentScanOptions): Finding[] | null;
//# sourceMappingURL=comment-scan.d.ts.map