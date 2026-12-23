export declare const LANES_HEADER: readonly ["lane", "票", "branch", "worktree", "擁有", "禁止", "範圍切線", "相依"];
export declare const APPROVAL_COLUMN: "approval";
export declare const APPROVAL_VALUES: readonly ["human", "—", ""];
export declare const WAVE_COLUMN: "\u6CE2\u6B21";
export declare const CUT_HEADER: readonly ["id", "desc", "depends_on", "est. files", "touches"];
export declare const CUT_TOUCHES_NONE = "\u2014";
export declare const DECISIONS_HEADER: readonly ["日期", "裁決者", "內容", "出處"];
export declare const AGENT_DECIDER = "\u4EE3\u7406";
export declare const DECIDERS: readonly ["人類", "代理", "整合者"];
export type AgentDecisionPart = "依據" | "改回" | "起因" | "檢查" | "改前" | "改後" | "輸出";
export interface AgentDecision {
    kind?: "裁決" | "模擬驗收";
    subject?: string;
    scenarioIds?: string;
    outcome?: string;
    parts: Partial<Record<AgentDecisionPart, string>>;
    problems: string[];
}
export declare const PIN_ROLES: readonly ["pm", "architect", "sr-engineer", "code-reviewer", "qa-engineer"];
export declare const LANE_ID_RE: RegExp;
export declare const BASE_RE: RegExp;
export declare const PROMPT_TEMPLATE_3B = "\u958B\u59CB\u505A <\u8A08\u5283\u6216 feature>\uFF0C\u4F60\u53EA\u8CA0\u8CAC <lane> lane \u7684 <\u7968>\uFF08<\u4E00\u53E5\u8A71>\uFF09\u3002\n\n\u5148\u5B8C\u6574\u8B80 docs/lane-protocol.md\uFF08\u5171\u540C\u898F\u5247\uFF0C\u5305\u62EC\u4FE1\u7BB1\u8207\u56DE\u5831\u683C\u5F0F\uFF09\uFF0C\u518D\u8B80 <\u8A08\u5283\u7684\u5FC5\u8B80\u7AE0\u7BC0> + <\u7968\u9762 row>\u3002\n`feature start` \u5EFA\u597D worktree \u4E4B\u5F8C\uFF0C\u547C\u53EB `EnterWorktree`\uFF08path = <worktree>\uFF09\u628A\u9019\u500B session \u5207\u9032\u53BB\uFF1B\u9019\u500B\u5DE5\u5177\u4E0D\u80FD\u7528\u6642\uFF0C\u6BCF\u500B Bash \u6307\u4EE4\u7167\u820A\u81EA\u5E36 `cd <worktree> &&`\u3002\n\u4F60\u53EA\u8CA0\u8CAC\u9019\u5F35\u7968\u8D70\u5230\u88C1\u5224\uFF08code-reviewer\uFF09PASS\uFF1B\u6CE2\u6B21\u5C64\u7D1A\u7684\u6838\u53D6\u9805\u5C6C\u65BC\u6574\u5408\u8005\u3002\n\n\u3010\u4F60\u7684\u6B04\u4F4D\u3011\n- primary: <primary \u8DEF\u5F91>    base: <base>    ticket-slug: <ticket-slug>\n- branch: <branch>    worktree: <worktree>    lane: <lane>\n- \u4FE1\u7BB1: <lanes-root>/_mailbox/<lane>/\uFF08\u4F60\u5BEB to-integrator.md\uFF0C\u8B80 to-lane.md\uFF09\n- dispatch pins: <\u4F8B\u5982 sr-engineer=fable>\n\n\u3010\u4F60\u64C1\u6709\u7684\u6A94\u6848\u3011<\u64C1\u6709>\uFF0C\u52A0\u4E0A\u9019\u5F35\u7968\u65B0\u5EFA\u7684\u6A94\u6848\u8207\u5B83\u81EA\u5DF1\u7684\u6E2C\u8A66\u6A94\n\u3010\u4E0D\u51C6\u78B0\u3011<\u7981\u6B62>\n\u3010\u7BC4\u570D\u5207\u7DDA\uFF08\u6574\u5408\u8005\u5DF2\u6C7A\u5B9A\uFF09\u3011\u505A\uFF1A<\u2026>\u3000\u4E0D\u505A\uFF1A<\u2026>\n\n\u9700\u8981\u8DDF\u6574\u5408\u8005\u8A0E\u8AD6\u7684\u4E8B\u4E00\u5F8B\u8D70\u4FE1\u7BB1\uFF0C\u4E0D\u8981\u8ACB\u6211\u8F49\u8CBC\u3002\u9700\u8981\u6211\u6838\u51C6\u7684\u4E8B\uFF0C\u7B49\u6211\u5728\u9019\u88E1\u89AA\u624B\u6253\u5B57\u3002\n";
export declare const LANE_PROTOCOL_POINTER = "\u5148\u5B8C\u6574\u8B80 docs/lane-protocol.md\uFF08\u5171\u540C\u898F\u5247\uFF0C\u5305\u62EC\u4FE1\u7BB1\u8207\u56DE\u5831\u683C\u5F0F\uFF09\uFF0C";
export declare function replaceLanePointer(template: string, replacement: string): string | undefined;
export declare const BATCH_FIRST_STEP_LINE = "worktree \u5DF2\u5EFA\u597D\uFF0C\u9019\u500B session \u5C31\u958B\u5728\u88E1\u9762\uFF1B\u5148\u7528\u5169\u6B21\u5404\u81EA\u7368\u7ACB\u7684 Bash \u547C\u53EB\u8DD1 `pwd` \u8207 `git branch --show-current`\uFF0C\u78BA\u8A8D\u524D\u8005\u662F <worktree>\u3001\u5F8C\u8005\u662F <branch>\uFF0C\u4E0D\u7B26\u5C31\u505C\u4E0B\u4F86\u56DE\u5831\u3002";
export declare const BATCH_CLOSING_LINE = "\u9700\u8981\u4EBA\u985E\u88C1\u5B9A\u7684\u4E8B\u4E00\u5F8B\u505C\u7968\uFF1A\u7167 lane \u898F\u5247\u7684\u300C\u6279\u6B21 lane\u300D\u628A\u554F\u984C\u5BEB\u9032\u7968\u6A94\u7684 `## Open question`\u3001\u56DE\u5831\u6574\u5408\u8005\uFF0C\u4E0D\u7B49\u6253\u5B57\u6838\u51C6\u3002";
export declare const FANOUT_CODES: {
    readonly titleAbsent: "MANIFEST_TITLE_ABSENT";
    readonly baseAbsent: "BASE_ABSENT";
    readonly lanesSectionAbsent: "LANES_SECTION_ABSENT";
    readonly lanesTableAbsent: "LANES_TABLE_ABSENT";
    readonly scopeCutMarkersAbsent: "SCOPE_CUT_MARKERS_ABSENT";
    readonly pinsSectionAbsent: "PINS_SECTION_ABSENT";
    readonly pinsLaneAbsent: "PINS_LANE_ABSENT";
    readonly decisionsSectionAbsent: "DECISIONS_SECTION_ABSENT";
    readonly decisionsTableAbsent: "DECISIONS_TABLE_ABSENT";
    readonly decisionsHeaderDiffers: "DECISIONS_HEADER_DIFFERS";
    readonly summaryAbsent: "SUMMARY_ABSENT";
    readonly readingAbsent: "READING_ABSENT";
    readonly mailboxRootAbsent: "MAILBOX_ROOT_ABSENT";
    readonly primaryNotFound: "PRIMARY_NOT_FOUND";
    readonly worktreeEmpty: "WORKTREE_EMPTY";
    readonly worktreeTilde: "WORKTREE_TILDE";
    readonly mailboxTilde: "MAILBOX_TILDE";
    readonly approvalValueUnknown: "APPROVAL_VALUE_UNKNOWN";
    readonly waveNotInteger: "WAVE_NOT_INTEGER";
    readonly depsNotLaneList: "DEPS_NOT_LANE_LIST";
    readonly depsSelf: "DEPS_SELF";
    readonly depsLaneUnknown: "DEPS_LANE_UNKNOWN";
    readonly depsLaterWave: "DEPS_LATER_WAVE";
    readonly depsSameWave: "DEPS_SAME_WAVE";
    readonly ticketFileAbsent: "TICKET_FILE_ABSENT";
    readonly ticketFileDuplicate: "TICKET_FILE_DUPLICATE";
    readonly ticketFileInvalid: "TICKET_FILE_INVALID";
    readonly ticketCellEmpty: "TICKET_CELL_EMPTY";
    readonly templateBatchLineAbsent: "TEMPLATE_BATCH_LINE_ABSENT";
    readonly approvalHuman: "APPROVAL_HUMAN";
    readonly decisionsHumanRowAbsent: "DECISIONS_HUMAN_ROW_ABSENT";
    readonly manifestChanged: "MANIFEST_CHANGED";
    readonly cutSectionAbsent: "CUT_SECTION_ABSENT";
    readonly cutSectionDuplicate: "CUT_SECTION_DUPLICATE";
    readonly cutTableAbsent: "CUT_TABLE_ABSENT";
    readonly cutHeaderDiffers: "CUT_HEADER_DIFFERS";
    readonly cutRowMalformed: "CUT_ROW_MALFORMED";
    readonly cutTouchesUnquotedPath: "CUT_TOUCHES_UNQUOTED_PATH";
    readonly cutTouchesEmpty: "CUT_TOUCHES_EMPTY";
    readonly cutTouchesMalformedPath: "CUT_TOUCHES_MALFORMED_PATH";
    readonly specUnreadable: "SPEC_UNREADABLE";
    readonly rangeInvalid: "RANGE_INVALID";
    readonly pathsUnreadable: "PATHS_UNREADABLE";
    readonly addendumInvalid: "ADDENDUM_INVALID";
    readonly addendumAbsent: "ADDENDUM_ABSENT";
    readonly laneProtocolAbsent: "LANE_PROTOCOL_ABSENT";
    readonly templatePointerAbsent: "TEMPLATE_POINTER_ABSENT";
    readonly gitDiffFailed: "GIT_DIFF_FAILED";
    readonly rangeEmpty: "RANGE_EMPTY";
};
export declare const WORKTREE_ABSOLUTE_WARN: (lane: string, line: number) => string;
export declare const MAILBOX_ABSOLUTE_WARN: (line: number) => string;
export declare const PINS_NONE = "\u7121";
export declare const OWNERS_USAGE = "usage: node scripts/fanout.mjs owners <manifest> (--range <a>...<b> [--repo <dir>] | --paths <file|->)";
export declare const HANDOFF_USAGE = "usage: node scripts/fanout.mjs handoff [--check] <manifest> [--target <branch>] [--repo <dir>] [--mailbox-root <dir>] [--closing]";
export declare const USAGE: string;
export declare const E158_NOTE: (base: string, branch: string) => string;
export declare const PROSE_NOTE = "note: prose restrictions inside \u64C1\u6709 (e.g. \uFF08\u53EA\u9650 \u2026\uFF09) are not machine-checked.";
export declare const CUT_GLOB_NOTE = "note: a glob in touches is in bounds only when byte-identical to an \u64C1\u6709 token; glob-in-glob containment is never inferred.";
export type FanoutErrorScope = "title" | "base" | "lanes" | "row" | "pins" | "decisions" | "cut" | "input" | "handoff" | "external";
export interface FanoutError {
    code: string;
    message: string;
    scope: FanoutErrorScope;
    lanes?: string[];
}
export interface DispatchableLane {
    lane: string;
    ticket: string;
    branch: string;
    worktree: string;
    owned: string;
    forbidden: string;
    scopeCut: string;
    deps: string;
    ownedTokens: string[];
    forbiddenTokens: string[];
    heading: string;
    line: number;
    approval: "human" | undefined;
    wave?: number;
    depLanes?: string[];
}
export interface ProvisionalLane {
    lane: string;
    heading: string;
    line: number;
    missingColumns: string[];
    header: string[];
}
export interface PinBullet {
    lanes: string[];
    pins: {
        role: string;
        tier: string;
    }[];
    explicitNone: boolean;
    line: number;
}
export interface Decision {
    date: string;
    decider: string;
    content: string;
    source: string;
    row: number;
    line: number;
}
export interface Manifest {
    title?: string;
    base?: string;
    mailbox?: string;
    mailboxLine?: number;
    target?: string;
    dispatchable: DispatchableLane[];
    provisional: ProvisionalLane[];
    pins: {
        present: boolean;
        bullets: PinBullet[];
    };
    decisions: {
        present: boolean;
        rows: Decision[];
    };
    errors: FanoutError[];
}
export declare function splitRow(row: string): string[];
export declare function isPathToken(span: string, rootFiles?: ReadonlySet<string>): boolean;
export declare function pathTokens(cell: string, rootFiles?: ReadonlySet<string>): string[];
export declare function ownedPathTokens(cell: string, rootFiles?: ReadonlySet<string>): string[];
export declare function unquotedPaths(cell: string): string[];
export declare function parseManifest(text: string, rootFiles?: ReadonlySet<string>): Manifest;
export declare function lanesSectionsWithoutWave(text: string): {
    heading: string;
    line: number;
}[];
export declare function manifestHasBareCandidate(text: string): boolean;
export declare function readAgentDecision(content: string): AgentDecision;
export declare const HANDOFF_SECTION = "\u63A5\u624B\u6B65\u9A5F";
export declare const HANDOFF_SUBITEMS: readonly ["核對 primary", "已結案", "待人類決定", "進行中的背景工作"];
export declare const HANDOFF_BACKGROUND = "\u9032\u884C\u4E2D\u7684\u80CC\u666F\u5DE5\u4F5C";
export declare const HANDOFF_NONE = "\u7121";
export declare const HANDOFF_CODES: {
    readonly sectionAbsent: "HANDOFF_SECTION_ABSENT";
    readonly sectionDuplicate: "HANDOFF_SECTION_DUPLICATE";
    readonly subitemAbsent: "HANDOFF_SUBITEM_ABSENT";
    readonly subitemDuplicate: "HANDOFF_SUBITEM_DUPLICATE";
    readonly subitemEmpty: "HANDOFF_SUBITEM_EMPTY";
    readonly backgroundNotNone: "HANDOFF_BACKGROUND_NOT_NONE";
    readonly absolutePath: "HANDOFF_ABSOLUTE_PATH";
};
export declare function isNamedHeading(heading: string, name: string): boolean;
export declare function isManifestClosed(text: string): boolean;
export declare function handoffSectionErrors(text: string): FanoutError[];
export declare function findHandoffSections(text: string): {
    heading: string;
    line: number;
    lines: {
        text: string;
        line: number;
    }[];
}[];
export declare function readsNone(line: string): boolean;
export declare const EXTERNAL_DEPS_SECTION = "\u5916\u90E8\u4F9D\u8CF4";
export declare const EXTERNAL_DEPS_HEADER: readonly ["repo", "票", "branch", "sha", "協定出處"];
export declare const EXTERNAL_DEPS_CODES: {
    readonly sectionDuplicate: "EXTERNAL_DEPS_SECTION_DUPLICATE";
    readonly tableAbsent: "EXTERNAL_DEPS_TABLE_ABSENT";
    readonly headerDiffers: "EXTERNAL_DEPS_HEADER_DIFFERS";
    readonly rowInvalid: "EXTERNAL_DEPS_ROW_INVALID";
};
export interface ExternalDep {
    repo: string;
    ticket: string;
    branch: string;
    sha: string;
    source: string;
    row: number;
    line: number;
}
export interface ExternalDepsRead {
    present: boolean;
    rows: ExternalDep[];
    errors: FanoutError[];
}
export declare function readExternalDeps(text: string): ExternalDepsRead;
export declare function validateManifest(text: string, rootFiles?: ReadonlySet<string>): {
    manifest: Manifest;
    errors: FanoutError[];
};
export declare function ticketIds(cell: string): string[];
export interface TicketFileInfo {
    id: string;
    title: string;
    file: string;
    scenarioIds: string[];
    allowedPaths: string[];
}
export type TicketLookup = {
    ok: true;
    tickets: TicketFileInfo[];
} | {
    ok: false;
    errors: FanoutError[];
};
export declare function lookupTicketFiles(primary: string, ids: string[], ticketDir?: string): TicketLookup;
export interface RenderOptions {
    summary?: string;
    reading?: string[];
    mailboxRoot?: string;
    primary?: string;
    base?: string;
    manifestDir?: string;
    installRoot?: string;
    template?: string;
    batch?: boolean;
    skipTickets?: string[];
}
export type RenderResult = {
    ok: true;
    prompt: string;
    warnings?: string[];
} | {
    ok: false;
    errors: FanoutError[];
};
export declare const CONFIG_UNREADABLE_WARN: (configError: string) => string;
export declare function resolvePrimary(dir: string): string | undefined;
export declare function trackedRootFiles(dir: string): Set<string>;
export declare function isAbsoluteWorktree(cell: string): boolean;
export type WorktreeResolution = {
    ok: true;
    path: string;
} | {
    ok: false;
    code: string;
    message: string;
};
export declare function resolveWorktree(cell: string, primary: string): WorktreeResolution;
export type MailboxResolution = {
    ok: true;
    path: string;
} | {
    ok: false;
    code: string;
    message: string;
};
export declare function resolveMailboxHeader(header: string, primary: string): MailboxResolution;
export declare function isValidAddendumPath(value: string): boolean;
export declare function renderPrompt(m: Manifest, laneId: string, opts: RenderOptions): RenderResult;
export declare function expandBraces(glob: string): string[];
export declare function globToRegExps(token: string): RegExp[];
export declare function matchesGlob(filePath: string, token: string): boolean;
export declare function isImplicitBookkeeping(filePath: string, lane: string): boolean;
export type CheckBaseSource = "flag" | "target-line" | "manifest" | "default";
export interface CheckOptions {
    base?: string;
    baseSource?: CheckBaseSource;
    repo?: string;
    manifestFile?: string;
}
export interface CheckReport {
    lane: string;
    branch: string;
    base: string;
    changed: string[];
    out: {
        path: string;
        forbidden?: string;
        reason?: string;
    }[];
    rebaseline?: string[];
    unmatchedOwned: string[];
    unmatchedCheckError?: string;
    output: string;
    exitCode: 0 | 1;
}
export type CheckResult = {
    ok: true;
    report: CheckReport;
} | {
    ok: false;
    errors: FanoutError[];
};
export declare const UNMATCHED_OWNED_WARN: (token: string, base: string, branch: string) => string;
export declare function isGlobToken(token: string): boolean;
export declare function unmatchedOwnedTokens(ownedTokens: string[], basePaths: string[], addedPaths: string[]): string[];
export declare function gitErrorLine(err: unknown): string;
export interface ResolvedTarget {
    name: string;
    sha: string;
    ref: string;
    viaOrigin: boolean;
}
export declare function resolveTargetRef(written: string, cwd: string): ResolvedTarget | undefined;
export declare function checkLane(m: Manifest, laneId: string, opts?: CheckOptions): CheckResult;
export interface RebaselineContext {
    scenarios: string[][];
    ticketDir?: string;
    manifest?: string;
}
export interface CutTicket {
    id: string;
    touches: string[];
    line: number;
}
export type CutSectionResult = {
    ok: true;
    tickets: CutTicket[];
} | {
    ok: false;
    errors: FanoutError[];
};
export interface CutOut {
    token: string;
    ticket: string;
    forbidden?: string;
}
export interface CutCheckReport {
    lane: string;
    tickets: number;
    tokens: number;
    out: CutOut[];
    rebaseline?: string[];
    approval: "human" | undefined;
    humanDecisions: {
        count: number;
        latest?: string;
    };
    failures: FanoutError[];
    output: string;
    exitCode: 0 | 1;
}
export type CutCheckResult = {
    ok: true;
    report: CutCheckReport;
} | {
    ok: false;
    errors: FanoutError[];
};
export declare function parseCutSection(specText: string, rootFiles?: ReadonlySet<string>): CutSectionResult;
export declare function isCutTokenInBounds(token: string, lane: DispatchableLane): boolean;
export declare function checkCut(m: Manifest, laneId: string, specText: string, extraFailures?: FanoutError[], rebaselineCtx?: RebaselineContext, rootFiles?: ReadonlySet<string>): CutCheckResult;
export interface OwnersHit {
    path: string;
    owners: {
        lane: string;
        token?: string;
    }[];
}
export interface OwnersReport {
    paths: string[];
    hits: OwnersHit[];
    output: string;
    exitCode: 0 | 1;
}
export type OwnersResult = {
    ok: true;
    report: OwnersReport;
} | {
    ok: false;
    errors: FanoutError[];
};
export declare const OWNERS_RANGE_NOTE: (range: string) => string;
export declare const OWNERS_PATHS_NOTE: (file: string) => string;
export declare function ownersOf(m: Manifest, paths: string[], sourceNote: string): OwnersResult;
export declare function parseOwnersRange(range: string): [string, string] | undefined;
export declare function rangePaths(sides: [string, string], repo: string): {
    paths: string[];
} | {
    errors: FanoutError[];
};
export declare function parsePathList(text: string): string[];
export interface CliResult {
    stdout: string;
    stderr: string;
    exitCode: 0 | 1 | 2;
}
export declare function formatError(e: Pick<FanoutError, "code" | "message">): string;
export declare function usageResult(message?: string): CliResult;
export declare function runValidate(args: string[]): CliResult;
export declare function runRender(args: string[]): CliResult;
export declare function runCheck(args: string[]): CliResult;
export declare function runOwners(args: string[]): CliResult;
export declare function manifestChangedFailure(manifestFile: string, cwd?: string): FanoutError | undefined;
export declare function runCheckCut(args: string[]): CliResult;
//# sourceMappingURL=fanout-manifest.d.ts.map