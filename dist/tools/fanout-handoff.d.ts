import type { CliResult, FanoutError, Manifest } from "./fanout-manifest.js";
export declare const HANDOFF_PRIMARY_KEYS: readonly ["目標分支", "目標分支對 origin", "git status", "worktree", "lane-status"];
export declare const HANDOFF_BACKGROUND_KEYS: readonly ["整合分支", "未 push 的 commit", "信箱", "watch baseline", "監看"];
export declare const HANDOFF_FACT_KEYS: readonly ["目標分支", "目標分支對 origin", "git status", "worktree", "lane-status", "整合分支", "未 push 的 commit", "信箱", "watch baseline", "監看"];
export type HandoffFactKey = (typeof HANDOFF_FACT_KEYS)[number];
export declare const HANDOFF_INTRO = "\uFF08\u4E8B\u5BE6\u6B04\u4F4D\u7531 `node scripts/fanout.mjs handoff` \u7522\u751F\uFF1B\u63A5\u624B\u6642\u5148\u8DD1 `node scripts/fanout.mjs handoff --check <manifest>`\u3002`<\u5F85\u586B\uFF1A\u2026>` \u7531\u6574\u5408\u8005\u586B\u5BEB\u3002\uFF09";
export declare const HANDOFF_PLACEHOLDER_CLOSED = "- <\u5F85\u586B\uFF1A\u672C\u6CE2\u6B21\u7D50\u679C\u3001lane \u7D00\u9304\u4F4D\u7F6E\u3001\u672A\u914D\u865F\u7684\u65B0\u767C\u73FE>";
export declare const HANDOFF_PLACEHOLDER_DECIDE = "- <\u5F85\u586B\uFF1A\u4E0B\u4E00\u6CE2\u8981\u4E0D\u8981\u958B\u3001\u5F85\u88C1\u5B9A\u7684\u984C\u76EE\u3001\u6574\u5408\u8005\u7684\u5EFA\u8B70>";
export declare const HANDOFF_NO_MAILBOX_NOTE = "note: no mailbox root (no mailbox: header and no --mailbox-root) \u2014 mailbox facts not collected.";
export declare const NOT_RELATIVE = "<\u975E\u76F8\u5C0D\u8DEF\u5F91>";
export declare const FOREIGN_WORKTREE_SUFFIX = " \uFF3B\u5225\u7684\u6E05\u55AE\uFF3D";
export declare const FACT_ABSENT = "\uFF08\u7F3A\uFF09";
export declare const HANDOFF_CHECK_SUMMARY: (checked: number, differ: number, moved: number) => string;
export declare const closingAnnotation: (target: string, integ: string, sha7: string) => string;
export declare const ORIGIN_ONLY_FACT: (b: string) => string;
export declare const LOCAL_CREATED_REASON: (b: string) => string;
export declare const HANDOFF_CLI_CODES: {
    readonly factDuplicate: "HANDOFF_FACT_DUPLICATE";
    readonly gitFailed: "HANDOFF_GIT_FAILED";
};
export declare function watchLockPath(file: string): string;
export declare function formatWatchCommand(entries: {
    file: string;
    key: string;
    lastRead: number;
}[]): string;
export declare function integrationBranchOf(text: string): string | undefined;
export type HandoffTargetSource = "flag" | "target-line" | "manifest" | "default";
export interface HandoffOptions {
    target?: string;
    targetSource?: HandoffTargetSource;
    repo: string;
    mailboxRoot?: string;
    closing?: boolean;
    manifestPath?: string;
}
export interface CollectedFacts {
    facts: Map<HandoffFactKey, string>;
    notes: string[];
    primary: string;
    primaryBranch: string | null;
    target: string;
    targetSha: string;
}
export declare function collectFacts(m: Manifest, manifestText: string, opts: HandoffOptions): CollectedFacts;
export declare function renderHandoffSection(facts: Map<HandoffFactKey, string>): string;
export declare function readHandoffFacts(text: string): {
    ok: true;
    facts: Map<HandoffFactKey, string>;
} | {
    ok: false;
    errors: FanoutError[];
};
export interface HandoffCheckReport {
    checked: number;
    differ: number;
    moved: number;
    output: string;
    exitCode: 0 | 1;
}
export declare const SISTER_REPO_CODES: {
    readonly unknown: "SISTER_REPO_UNKNOWN";
    readonly notGit: "SISTER_REPO_NOT_GIT";
};
export declare const EXTERNAL_DIFF_LINE: (repo: string, branch: string, recorded: string, now: string) => string;
export interface ExternalComparison {
    checked: number;
    differ: number;
    lines: string[];
}
export declare function compareExternalDeps(text: string, primary: string): ExternalComparison;
export declare function compareFacts(written: Map<HandoffFactKey, string>, c: CollectedFacts, external?: ExternalComparison): HandoffCheckReport;
export declare function runHandoff(args: string[]): CliResult;
//# sourceMappingURL=fanout-handoff.d.ts.map