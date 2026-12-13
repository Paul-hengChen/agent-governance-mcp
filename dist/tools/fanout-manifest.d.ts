/** Exact header of a dispatchable `## Lanes…` table, in order. */
export declare const LANES_HEADER: readonly ["lane", "票", "branch", "worktree", "擁有", "禁止", "範圍切線", "相依"];
/**
 * Optional 9th header cell of a dispatchable `## Lanes…` table. Absent in
 * every older manifest, so the 8-column shape stays exact and dispatchable.
 */
export declare const APPROVAL_COLUMN: "approval";
/**
 * Allowed `approval` cell values ("" = empty cell, "—" is U+2014). Anything
 * else is a row error: a misspelt `human` must never read as "not human".
 */
export declare const APPROVAL_VALUES: readonly ["human", "—", ""];
/**
 * Optional wave header cell of a dispatchable `## Lanes…` table, right after
 * `相依` and before `approval`. While present, `相依` is a checked lane list.
 */
export declare const WAVE_COLUMN: "\u6CE2\u6B21";
/** Exact header of a spec's `## Cut` table (= skill-pm's inline cut table header). */
export declare const CUT_HEADER: readonly ["id", "desc", "depends_on", "est. files", "touches", "design-link"];
/** `touches` value for a ticket that writes only governance bookkeeping. */
export declare const CUT_TOUCHES_NONE = "\u2014";
/** Exact header of the `## Decisions…` table, in order. */
export declare const DECISIONS_HEADER: readonly ["日期", "裁決者", "內容", "出處"];
/** Allowed `裁決者` values. */
export declare const DECIDERS: readonly ["人類", "整合者"];
/** The 8 `dispatch_pins` roles (mirrors tw_update_state's dispatch_pins keys). */
export declare const PIN_ROLES: readonly ["pm", "researcher", "design-auditor", "architect", "sr-engineer", "code-reviewer", "qa-engineer", "release-engineer"];
export declare const LANE_ID_RE: RegExp;
export declare const BASE_RE: RegExp;
/**
 * Integrator dispatch-prompt template — the single canonical copy (E178a).
 * `content/skill-integrator.md` (the `integrator` MCP prompt, stage 3) does
 * not restate it; it references it via `node scripts/fanout.mjs render`.
 * The bytes are pinned by the E177a render golden — do not edit the wording
 * here without re-baselining that golden.
 */
export declare const PROMPT_TEMPLATE_3B = "\u958B\u59CB\u505A <\u8A08\u5283\u6216 feature>\uFF0C\u4F60\u53EA\u8CA0\u8CAC <lane> lane \u7684 <\u7968>\uFF08<\u4E00\u53E5\u8A71>\uFF09\u3002\n\n\u5148\u5B8C\u6574\u8B80 docs/lane-protocol.md\uFF08\u5171\u540C\u898F\u5247\uFF0C\u5305\u62EC\u4FE1\u7BB1\u8207\u56DE\u5831\u683C\u5F0F\uFF09\uFF0C\u518D\u8B80 <\u8A08\u5283\u7684\u5FC5\u8B80\u7AE0\u7BC0> + <\u7968\u9762 row>\u3002\n`feature start` \u5EFA\u597D worktree \u4E4B\u5F8C\uFF0C\u547C\u53EB `EnterWorktree`\uFF08path = <worktree>\uFF09\u628A\u9019\u500B session \u5207\u9032\u53BB\uFF1B\u9019\u500B\u5DE5\u5177\u4E0D\u80FD\u7528\u6642\uFF0C\u6BCF\u500B Bash \u6307\u4EE4\u7167\u820A\u81EA\u5E36 `cd <worktree> &&`\u3002\n\u4F60\u53EA\u8CA0\u8CAC\u9019\u5F35\u7968\u8D70\u5230\u88C1\u5224\uFF08code-reviewer\uFF09PASS\uFF1B\u6CE2\u6B21\u5C64\u7D1A\u7684\u6838\u53D6\u9805\u5C6C\u65BC\u6574\u5408\u8005\u3002\n\n\u3010\u4F60\u7684\u6B04\u4F4D\u3011\n- primary: <primary \u8DEF\u5F91>    base: <base>    ticket-slug: <ticket-slug>\n- branch: <branch>    worktree: <worktree>    lane: <lane>\n- \u4FE1\u7BB1: <lanes-root>/_mailbox/<lane>/\uFF08\u4F60\u5BEB to-integrator.md\uFF0C\u8B80 to-lane.md\uFF09\n- dispatch pins: <\u4F8B\u5982 sr-engineer=fable>\n\n\u3010\u4F60\u64C1\u6709\u7684\u6A94\u6848\u3011<\u64C1\u6709>\uFF0C\u52A0\u4E0A\u9019\u5F35\u7968\u65B0\u5EFA\u7684\u6A94\u6848\u8207\u5B83\u81EA\u5DF1\u7684\u6E2C\u8A66\u6A94\n\u3010\u4E0D\u51C6\u78B0\u3011<\u7981\u6B62>\n\u3010\u7BC4\u570D\u5207\u7DDA\uFF08\u6574\u5408\u8005\u5DF2\u6C7A\u5B9A\uFF09\u3011\u505A\uFF1A<\u2026>\u3000\u4E0D\u505A\uFF1A<\u2026>\n\n\u9700\u8981\u8DDF\u6574\u5408\u8005\u8A0E\u8AD6\u7684\u4E8B\u4E00\u5F8B\u8D70\u4FE1\u7BB1\uFF0C\u4E0D\u8981\u8ACB\u6211\u8F49\u8CBC\u3002\u9700\u8981\u6211\u6838\u51C6\u7684\u4E8B\uFF0C\u7B49\u6211\u5728\u9019\u88E1\u89AA\u624B\u6253\u5B57\u3002\n";
/** The template's single lane-rules pointer, used while laneProtocolAddendum is unset. */
export declare const LANE_PROTOCOL_POINTER = "\u5148\u5B8C\u6574\u8B80 docs/lane-protocol.md\uFF08\u5171\u540C\u898F\u5247\uFF0C\u5305\u62EC\u4FE1\u7BB1\u8207\u56DE\u5831\u683C\u5F0F\uFF09\uFF0C";
/**
 * `template` with its one LANE_PROTOCOL_POINTER replaced by `replacement`,
 * or undefined when the pointer occurs zero times or more than once — so a
 * template whose wording drifted can never silently drop the addendum. (E343)
 */
export declare function replaceLanePointer(template: string, replacement: string): string | undefined;
/** Batch first step: the launcher already opened the session in the worktree; confirm it. */
export declare const BATCH_FIRST_STEP_LINE = "worktree \u5DF2\u5EFA\u597D\uFF0C\u9019\u500B session \u5C31\u958B\u5728\u88E1\u9762\uFF1B\u5148\u7528\u5169\u6B21\u5404\u81EA\u7368\u7ACB\u7684 Bash \u547C\u53EB\u8DD1 `pwd` \u8207 `git branch --show-current`\uFF0C\u78BA\u8A8D\u524D\u8005\u662F <worktree>\u3001\u5F8C\u8005\u662F <branch>\uFF0C\u4E0D\u7B26\u5C31\u505C\u4E0B\u4F86\u56DE\u5831\u3002";
/** Batch closing line: nobody types approvals in a batch lane, so a human ruling stops the ticket. */
export declare const BATCH_CLOSING_LINE = "\u9700\u8981\u4EBA\u985E\u88C1\u5B9A\u7684\u4E8B\u4E00\u5F8B\u505C\u7968\uFF1A\u7167 lane \u898F\u5247\u7684\u300C\u6279\u6B21 lane\u300D\u628A\u554F\u984C\u5BEB\u9032\u7968\u6A94\u7684 `## Open question`\u3001\u56DE\u5831\u6574\u5408\u8005\uFF0C\u4E0D\u7B49\u6253\u5B57\u6838\u51C6\u3002";
/**
 * Error codes of this CLI whose spec names would otherwise read as absence /
 * mismatch conditions. These are CLI codes, not tw_update_state gate codes, so
 * they are named outside the test/error-code-contract.test.mjs gate-suffix
 * vocabulary (precedent: TASKS_LEDGER_ABSENT, tools/tasks-lane-migrate.ts:90).
 */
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
/**
 * validate warning for a dispatchable row whose worktree cell is an absolute
 * path. The absolute value is deliberately NOT echoed, so the warning never
 * repeats a local path in its own output. (E235b)
 */
export declare const WORKTREE_ABSOLUTE_WARN: (lane: string, line: number) => string;
/**
 * validate warning for an absolute `mailbox:` header. Like
 * WORKTREE_ABSOLUTE_WARN, the absolute value is deliberately NOT echoed.
 */
export declare const MAILBOX_ABSOLUTE_WARN: (line: number) => string;
export declare const PINS_NONE = "\u7121";
/** Usage of the owners subcommand, printed on its own usage errors. */
export declare const OWNERS_USAGE = "usage: node scripts/fanout.mjs owners <manifest> (--range <a>...<b> [--repo <dir>] | --paths <file|->)";
/** Usage of the handoff subcommand, printed on its own usage errors. */
export declare const HANDOFF_USAGE = "usage: node scripts/fanout.mjs handoff [--check] <manifest> [--target <branch>] [--repo <dir>] [--mailbox-root <dir>] [--closing]";
export declare const USAGE: string;
export declare const E158_NOTE: (base: string, branch: string) => string;
export declare const PROSE_NOTE = "note: prose restrictions inside \u64C1\u6709 (e.g. \uFF08\u53EA\u9650 \u2026\uFF09) are not machine-checked.";
export declare const CUT_GLOB_NOTE = "note: a glob in touches is in bounds only when byte-identical to an \u64C1\u6709 token; glob-in-glob containment is never inferred.";
/**
 * Which part of the manifest an error belongs to. render/check use it to
 * decide which errors are fatal for the lane they target (a Decisions error
 * never blocks a render; a row error blocks only its own lane).
 * "input" = a CLI/environment input (flag, git ref, file), not the manifest text.
 * "cut" = the `## Cut` table of a lane spec read by check --cut.
 * "handoff" = a closed manifest's `## 接手步驟` section (validate only).
 * "external" = the optional `## 外部依賴` section (validate and handoff --check only).
 */
export type FanoutErrorScope = "title" | "base" | "lanes" | "row" | "pins" | "decisions" | "cut" | "input" | "handoff" | "external";
export interface FanoutError {
    code: string;
    message: string;
    scope: FanoutErrorScope;
    /** Lanes the error is attributed to; undefined = manifest-wide. */
    lanes?: string[];
}
export interface DispatchableLane {
    lane: string;
    ticket: string;
    branch: string;
    worktree: string;
    /** `擁有` cell, trimmed but otherwise byte-verbatim (render source). */
    owned: string;
    /** `禁止` cell, verbatim. */
    forbidden: string;
    /** `範圍切線` cell, verbatim. */
    scopeCut: string;
    deps: string;
    /** Path tokens parsed from `擁有` (check source only). */
    ownedTokens: string[];
    /** Path tokens parsed from `禁止` (OUT-line annotation only). */
    forbiddenTokens: string[];
    /** The full `## Lanes…` heading line of the section holding the row. */
    heading: string;
    /** 1-based line number of the row in the manifest. */
    line: number;
    /**
     * Optional 9th `approval` cell: "human" when the cell is `human`; undefined
     * for `—`, empty, or an 8-column table. Read only by check --cut.
     */
    approval: "human" | undefined;
    /** `波次` cell as a number; absent for a row of a table without `波次`. */
    wave?: number;
    /** Lane ids of the `相依` cell (`無` = []); absent for a row of a table without `波次`. */
    depLanes?: string[];
}
export interface ProvisionalLane {
    lane: string;
    heading: string;
    line: number;
    /** Columns of the dispatchable header absent from this table's header (exact cell match). */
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
    /** 1-based data-row number within the Decisions table. */
    row: number;
    line: number;
}
export interface Manifest {
    title?: string;
    base?: string;
    mailbox?: string;
    /** 1-based line of the `mailbox:` header match that won (first match). */
    mailboxLine?: number;
    /** Set only when a `target: <branch>` header line is present. */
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
    /** Every format error found, in manifest order within each part. */
    errors: FanoutError[];
}
/** Split a table row on `|` not escaped as `\|`; trims each cell. */
export declare function splitRow(row: string): string[];
/**
 * Spec "path token": a backtick span that is path-shaped; every other span is
 * prose. A bare span (no `/`, no file extension) is a path only when
 * `rootFiles`, the files tracked at the repository root, holds it; `.` and
 * `..` never are. (E541)
 */
export declare function isPathToken(span: string, rootFiles?: ReadonlySet<string>): boolean;
export declare function pathTokens(cell: string, rootFiles?: ReadonlySet<string>): string[];
/**
 * Path tokens of an `擁有` cell. Same spans as pathTokens, except that a glob
 * span (isGlobToken) is not owned when it sits inside a parenthesis (ASCII or
 * full-width, any depth) or in a prose-led list item. Items split at `、` `，`
 * `,` `；` `;` outside spans and parentheses. Why: an explanatory clause such
 * as "其他跑 `scripts/**` 的 `test/**`（只限 …）" or an exclusion such as
 * "（`specs/fanout-*.md` 除外）" must not widen the lane to a whole glob. Only
 * globs are dropped: a concrete prose aside grants one file and is already
 * reported by the unmatched-owned warning, which skips globs. (E381)
 */
export declare function ownedPathTokens(cell: string, rootFiles?: ReadonlySet<string>): string[];
/** Spec "unquoted path": bare path-shaped words in `擁有` outside backtick spans. */
export declare function unquotedPaths(cell: string): string[];
/**
 * Parse a fan-out manifest. Never throws on malformed input: every problem is
 * recorded in `errors` (with a scope and lane attribution) and the offending
 * part is left out of the structured result rather than guessed at.
 * `rootFiles` (trackedRootFiles) lets a bare 擁有 or 禁止 span name a file
 * tracked at the repository root; without it such a span is prose.
 */
export declare function parseManifest(text: string, rootFiles?: ReadonlySet<string>): Manifest;
/**
 * Lanes sections whose table has a `lane` header but no `波次` column.
 *
 * Covers provisional tables too. Sections without a readable table are left
 * out: parseManifest already reports them. Returns the heading line and its
 * 1-based line number, in manifest order.
 */
export declare function lanesSectionsWithoutWave(text: string): {
    heading: string;
    line: number;
}[];
/**
 * True when a 擁有 or 禁止 cell of a readable Lanes table holds a bare span
 * that would be a path if a file of that name were tracked at the repository
 * root. Callers read trackedRootFiles only then, so a manifest without such a
 * span runs no extra git command.
 */
export declare function manifestHasBareCandidate(text: string): boolean;
/** Name of the handoff section a closed manifest must carry. */
export declare const HANDOFF_SECTION = "\u63A5\u624B\u6B65\u9A5F";
/** Sub-items (`### ` headings) every handoff section must hold, each exactly once with a non-empty body; their order is not checked. */
export declare const HANDOFF_SUBITEMS: readonly ["核對 primary", "已結案", "待人類決定", "進行中的背景工作"];
/** The sub-item whose single body line must read 無 once the wave is closed. */
export declare const HANDOFF_BACKGROUND = "\u9032\u884C\u4E2D\u7684\u80CC\u666F\u5DE5\u4F5C";
export declare const HANDOFF_NONE = "\u7121";
/**
 * Error codes of the closed-manifest handoff check. CLI codes, named outside
 * the gate-suffix vocabulary like FANOUT_CODES.
 */
export declare const HANDOFF_CODES: {
    readonly sectionAbsent: "HANDOFF_SECTION_ABSENT";
    readonly sectionDuplicate: "HANDOFF_SECTION_DUPLICATE";
    readonly subitemAbsent: "HANDOFF_SUBITEM_ABSENT";
    readonly subitemDuplicate: "HANDOFF_SUBITEM_DUPLICATE";
    readonly subitemEmpty: "HANDOFF_SUBITEM_EMPTY";
    readonly backgroundNotNone: "HANDOFF_BACKGROUND_NOT_NONE";
    readonly absolutePath: "HANDOFF_ABSOLUTE_PATH";
};
/** Heading name `name`, or `name` followed by a `（…）` / `(…)` qualifier. */
export declare function isNamedHeading(heading: string, name: string): boolean;
/**
 * Whether a manifest is closed: its status line — the first line before the
 * first `## ` heading that, with every `**` removed, starts `狀態：` (or
 * `狀態:`) — reads `已結案` right after the colon. Any other wording
 * (`結案 …`, `已合併`, `…；已結案`) is not closed.
 */
export declare function isManifestClosed(text: string): boolean;
/**
 * Format errors of a closed manifest's `## 接手步驟` section: present once,
 * each mandatory `### ` sub-item present once with a body, the background
 * sub-item reading 無, and no machine-local absolute path on any line.
 * Optional (`裝置`, `工具`) and unknown sub-items are not checked.
 */
export declare function handoffSectionErrors(text: string): FanoutError[];
/** Every `## 接手步驟` section (name optionally qualified), in file order. */
export declare function findHandoffSections(text: string): {
    heading: string;
    line: number;
    lines: {
        text: string;
        line: number;
    }[];
}[];
/** `無`, optionally after one `- ` / `* ` list marker and before one `。`. */
export declare function readsNone(line: string): boolean;
/** Name of the optional section recording work this wave depends on in sister repos. */
export declare const EXTERNAL_DEPS_SECTION = "\u5916\u90E8\u4F9D\u8CF4";
/** Exact header of the `## 外部依賴` table; `repo` is a `sisterRepos` name. */
export declare const EXTERNAL_DEPS_HEADER: readonly ["repo", "票", "branch", "sha", "協定出處"];
/**
 * Format error codes of the `## 外部依賴` section. CLI codes, named outside
 * the gate-suffix vocabulary like FANOUT_CODES.
 */
export declare const EXTERNAL_DEPS_CODES: {
    readonly sectionDuplicate: "EXTERNAL_DEPS_SECTION_DUPLICATE";
    readonly tableAbsent: "EXTERNAL_DEPS_TABLE_ABSENT";
    readonly headerDiffers: "EXTERNAL_DEPS_HEADER_DIFFERS";
    readonly rowInvalid: "EXTERNAL_DEPS_ROW_INVALID";
};
/** One well-formed `## 外部依賴` row (repo, branch and sha with one backtick pair stripped). */
export interface ExternalDep {
    repo: string;
    ticket: string;
    branch: string;
    sha: string;
    source: string;
    /** 1-based data-row number within the table. */
    row: number;
    line: number;
}
export interface ExternalDepsRead {
    /** Whether the manifest has at least one `## 外部依賴` heading. */
    present: boolean;
    /** Well-formed rows in table order; empty whenever a section-level error is found. */
    rows: ExternalDep[];
    errors: FanoutError[];
}
/**
 * Read the optional `## 外部依賴` section (heading name optionally qualified).
 * Pure. No section ⇒ no rows and no errors. Otherwise: exactly one section,
 * its first table headed exactly EXTERNAL_DEPS_HEADER with at least one data
 * row, and one EXTERNAL_DEPS_ROW_INVALID per malformed row. Validated whether
 * or not the manifest is closed. parseManifest never calls it, so render,
 * check, owners and handoff generate are unaffected by the section.
 */
export declare function readExternalDeps(text: string): ExternalDepsRead;
/**
 * Every format error in the manifest (validate reports all of them). A
 * closed manifest's handoff section and the optional `## 外部依賴` section
 * are checked here only, never by the parser, so render and both check
 * modes never see those errors.
 */
export declare function validateManifest(text: string, rootFiles?: ReadonlySet<string>): {
    manifest: Manifest;
    errors: FanoutError[];
};
/** Ticket ids of a `票` cell: split on `,` `，` `、`, trimmed, empty parts dropped, order kept. */
export declare function ticketIds(cell: string): string[];
/** One ticket file matched by its `id` field. */
export interface TicketFileInfo {
    id: string;
    title: string;
    /** Path relative to primary, `/`-separated. */
    file: string;
    /** Every scenario id in file order, `## Added during build` ones included. */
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
/**
 * Look up each ticket id in primary's ticket directory (`ticketDir`, default
 * docs/tickets): the top-level ticket files whose `id` field is byte-equal to
 * it. Every absent, duplicated or unparsable ticket is reported, with paths
 * relative to primary. Read-only. `ticketDir` (absolute) replaces the
 * configured directory, so a caller that must not load the config can pass it.
 */
export declare function lookupTicketFiles(primary: string, ids: string[], ticketDir?: string): TicketLookup;
export interface RenderOptions {
    summary?: string;
    reading?: string[];
    mailboxRoot?: string;
    primary?: string;
    base?: string;
    /** Directory used to resolve `primary` via `git worktree list --porcelain` when `primary` is absent. */
    manifestDir?: string;
    /**
     * Test seam: the agc install root whose docs/lane-protocol.md is the
     * generic lane rules. The CLI never sets it; the default is the install
     * that holds this module.
     */
    installRoot?: string;
    /**
     * Test seam: the dispatch-prompt template to fill. The CLI never sets it;
     * the default is PROMPT_TEMPLATE_3B.
     */
    template?: string;
    /**
     * Batch prompt: the summary and reading list come from the lane's ticket
     * files (summary / reading are then ignored), and the template's first-step
     * line and closing sentence are replaced by the batch lines.
     */
    batch?: boolean;
    /**
     * Batch prompt only: ticket ids left out of the `<一句話>` and the reading
     * list (the lane launcher passes the lane worktree's settled tickets). Absent
     * or empty, or naming every ticket of the lane, every ticket is listed. The
     * CLI never sets it.
     */
    skipTickets?: string[];
}
/** `warnings`: non-fatal lines for stderr (render still succeeds); present only when non-empty. */
export type RenderResult = {
    ok: true;
    prompt: string;
    warnings?: string[];
} | {
    ok: false;
    errors: FanoutError[];
};
/** render warning: primary's config cannot be used, so the addendum pointer is dropped. */
export declare const CONFIG_UNREADABLE_WARN: (configError: string) => string;
/** First `worktree` entry of `git worktree list --porcelain` (git lists the main worktree first). */
export declare function resolvePrimary(dir: string): string | undefined;
/**
 * Names of the files tracked at the root of the repository holding `dir`,
 * whichever subdirectory `dir` is, from one read-only `git ls-files`. A
 * submodule entry (mode 160000) is a directory and is left out. Empty when
 * `dir` is in no repository or git fails, so callers keep today's reading.
 */
export declare function trackedRootFiles(dir: string): Set<string>;
/** True when a worktree cell is an absolute path (platform `path.isAbsolute`). */
export declare function isAbsoluteWorktree(cell: string): boolean;
export type WorktreeResolution = {
    ok: true;
    path: string;
} | {
    ok: false;
    code: string;
    message: string;
};
/**
 * Resolve a manifest worktree cell to an absolute, `cd`-able path.
 * render substitutes it into the dispatch prompt. Pure: no fs access. Empty →
 * WORKTREE_EMPTY; leading "~" → WORKTREE_TILDE (no home expansion);
 * absolute → the cell, byte-verbatim; relative → path.resolve(primary, cell).
 */
export declare function resolveWorktree(cell: string, primary: string): WorktreeResolution;
export type MailboxResolution = {
    ok: true;
    path: string;
} | {
    ok: false;
    code: string;
    message: string;
};
/**
 * Resolve a manifest `mailbox:` header to an absolute mailbox root.
 * Same rules as resolveWorktree minus the empty case (MAILBOX_RE requires a
 * value, and render treats a blank source as absent). Pure: no fs access.
 * Leading "~" → MAILBOX_TILDE (value not echoed); absolute → byte-verbatim;
 * relative → path.resolve(primary, header), and `..` above primary is allowed.
 */
export declare function resolveMailboxHeader(header: string, primary: string): MailboxResolution;
/**
 * Whether a laneProtocolAddendum value is a path relative to the repo root
 * that stays inside it: not absolute (POSIX or Windows form), not starting
 * with "~", and not normalizing to "." or to a path whose first segment is "..".
 */
export declare function isValidAddendumPath(value: string): boolean;
/**
 * Render the §3b dispatch prompt for one dispatchable lane. Every field comes
 * from a stated source (spec "Render field sources"); an absent source is an
 * error, never a default. If the lane itself cannot be read (not found,
 * provisional, row errors) that is the whole answer; otherwise every missing
 * source is collected before returning.
 */
export declare function renderPrompt(m: Manifest, laneId: string, opts: RenderOptions): RenderResult;
/** Expand `{a,b}` alternation (non-nested groups, any number of them). */
export declare function expandBraces(glob: string): string[];
/**
 * Compile one glob (spec "Glob semantics"): repo-relative, `/`-separated;
 * `**` = zero or more whole segments, `*` = within one segment, `{a,b}` =
 * alternation, trailing `/` = `<token>**`, no glob chars = exact path.
 */
export declare function globToRegExps(token: string): RegExp[];
export declare function matchesGlob(filePath: string, token: string): boolean;
/** Implicit lane bookkeeping — always in bounds for `check`. */
export declare function isImplicitBookkeeping(filePath: string, lane: string): boolean;
/** `manifest` = the recorded 目標分支 fact; `target-line` = the `target:` header line. */
export type CheckBaseSource = "flag" | "target-line" | "manifest" | "default";
export interface CheckOptions {
    base?: string;
    /**
     * Where `base` came from, which picks the REF_NOT_FOUND wording. Default:
     * `flag` when `base` is given, else `default` (base `main`). (E390)
     */
    baseSource?: CheckBaseSource;
    /** Directory inside the target repo. Library default: cwd; the CLI defaults to the manifest's directory. */
    repo?: string;
    /** The manifest file being checked; never a re-baseline when it lies inside the repo. (E500) */
    manifestFile?: string;
}
export interface CheckReport {
    lane: string;
    branch: string;
    base: string;
    changed: string[];
    /** `reason`: why an own ticket file on the branch does not parse. (E572) */
    out: {
        path: string;
        forbidden?: string;
        reason?: string;
    }[];
    /** Changed paths let through as re-baselines (out.rebaseline); present only when non-empty. (E500) */
    rebaseline?: string[];
    /** Exact 擁有 tokens matching no path at base and no file added on the branch. Warning only. (E208) */
    unmatchedOwned: string[];
    /** Set when the owned-token existence check could not run (the git ls-tree read failed). (E208) */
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
/** Warning line for an owned token that matches nothing (spec e178b Copy/Strings fanout.warn). (E208) */
export declare const UNMATCHED_OWNED_WARN: (token: string, base: string, branch: string) => string;
/**
 * Glob token: contains `*` or `{`, or ends with `/`. Never warned about —
 * the lane may be the one creating the files it names. (E208)
 */
export declare function isGlobToken(token: string): boolean;
/**
 * Owned exact (non-glob) tokens that match no base or added path.
 * `addedPaths` are files the lane branch added vs base (a declared new file
 * such as `新檔 tools/fanout-manifest.ts`). Pure; each token reported once, in
 * 擁有 order. A token that matches nothing grants no ownership either, so it
 * is usually a prose aside that happens to be path-shaped.
 */
export declare function unmatchedOwnedTokens(ownedTokens: string[], basePaths: string[], addedPaths: string[]): string[];
/** First non-blank stderr line of a failed git call, else the first line of its message. */
export declare function gitErrorLine(err: unknown): string;
/** A written target branch resolved by {@link resolveTargetRef}. */
export interface ResolvedTarget {
    /** Branch name, without a leading `origin/`. */
    name: string;
    /** Full commit sha. */
    sha: string;
    /** Ref to pass to git: as written, or `origin/<name>` when only origin has it. */
    ref: string;
    /** True when the commit is `refs/remotes/origin/<name>`. */
    viaOrigin: boolean;
}
/**
 * Resolve a written target branch for handoff and check. `origin/<b>` names
 * branch `<b>` at the remote-tracking commit, even when a local `<b>`
 * exists. Anything else resolves as written first, so a local branch, sha or
 * tag wins, then falls back to `origin/<w>`. Undefined when neither resolves.
 * (E503)
 */
export declare function resolveTargetRef(written: string, cwd: string): ResolvedTarget | undefined;
/**
 * Fan-in ownership check: every file the lane branch changed vs `<base>`
 * (committed changes only, so uncommitted work never counts) that is
 * outside the owned tokens and the implicit bookkeeping set is listed on its
 * own OUT line; exit 1 if any. An empty range is the RANGE_EMPTY input
 * error, never a vacuous pass. (E158)
 */
export declare function checkLane(m: Manifest, laneId: string, opts?: CheckOptions): CheckResult;
/**
 * What the re-baseline rule reads besides the manifest: the readable lines of
 * this lane's own `## Added during build` scenarios, the repo-relative ticket
 * directory and the repo-relative manifest being checked (when inside the repo).
 */
export interface RebaselineContext {
    /** One entry per added scenario: its heading and its Given/When/Then/And, Added: and Verification: lines. */
    scenarios: string[][];
    /** `/`-separated, no trailing `/`; undefined when unknown. */
    ticketDir?: string;
    manifest?: string;
}
export interface CutTicket {
    /** `id` cell, trimmed. */
    id: string;
    /** Path tokens of the `touches` cell (pathTokens order, de-duplicated within the row); [] when the cell is exactly `—`. */
    touches: string[];
    /** 1-based line of the row in the spec. */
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
    /** The 禁止 token it matches, when any (annotation only, as in checkLane). */
    forbidden?: string;
}
export interface CutCheckReport {
    lane: string;
    tickets: number;
    /** Sum over tickets of their (row-de-duplicated) touches tokens. */
    tokens: number;
    out: CutOut[];
    /** Exact touches tokens let through as re-baselines (out.rebaseline); present only when non-empty. (E500) */
    rebaseline?: string[];
    approval: "human" | undefined;
    humanDecisions: {
        count: number;
        latest?: string;
    };
    /** APPROVAL_HUMAN / DECISIONS_HUMAN_ROW_ABSENT, in that order, only when failing, then any caller-supplied failure (MANIFEST_CHANGED). */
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
/**
 * Parse the `## Cut` table of a lane spec. Pure. Only a section named
 * exactly `Cut` is read, so prose sections such as `## Cut Decisions` are
 * ignored. Every row error is collected before returning.
 *
 * Any line a Markdown renderer shows as a Cut heading (CUT_HEADING_RE: up to
 * three leading spaces, a tab after `##`, any letter case, closing `#`s)
 * counts toward CUT_SECTION_DUPLICATE, so a second table under such a
 * variant can never hide behind the one that is read. A lone variant is
 * still CUT_SECTION_ABSENT, because only a `## Cut` section is read.
 *
 * Known limits: fenced code blocks are not recognised (shared with the
 * manifest parser), so a fenced Cut heading line counts as one; setext
 * headings (`Cut` underlined with `---`) and homoglyph headings (e.g. a
 * Cyrillic `С`) are not recognised as Cut headings.
 *
 * The section and each `touches` cell are whitelists, so anything the
 * grammar does not name is an error rather than skipped (a skipped line or
 * word could name a file outside the lane and still read as in bounds):
 * - section: blank lines plus one table — header, separator row, one or more
 *   ticket rows, each line starting with `|`, no blank line inside;
 * - touches: exactly `—`, or backtick spans joined only by `、`, `,` or
 *   whitespace, each span a usable path token (`malformedCutSpan`).
 * A carriage return not followed by a line feed anywhere in the spec text is
 * an error, because Markdown renders it as a line break the parser would not
 * see. `rootFiles` is read as in parseManifest.
 */
export declare function parseCutSection(specText: string, rootFiles?: ReadonlySet<string>): CutSectionResult;
/**
 * Whether one `touches` token is inside the lane's owned set. An exact token
 * may match an 擁有 glob or the implicit bookkeeping set; a glob token is in
 * bounds only when byte-identical to an 擁有 token, because containment of
 * one glob in another is never inferred.
 */
export declare function isCutTokenInBounds(token: string, lane: DispatchableLane): boolean;
/**
 * Pre-commit containment check of a lane spec's `## Cut` against its manifest
 * row, plus the two manifest-side facts the manifest tier needs (`approval`
 * not human, at least one 人類 Decisions row). Pure: no fs, no git. `rebaselineCtx`
 * (read by the caller) lets an exact token through as a re-baseline. (E500)
 * `rootFiles` (read by the caller) is passed to parseCutSection.
 */
export declare function checkCut(m: Manifest, laneId: string, specText: string, extraFailures?: FanoutError[], rebaselineCtx?: RebaselineContext, rootFiles?: ReadonlySet<string>): CutCheckResult;
export interface OwnersHit {
    path: string;
    /** Owning lanes in table order; `token` undefined = implicit bookkeeping. */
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
/** Source note for paths read from a git range (Copy owners.note.range). */
export declare const OWNERS_RANGE_NOTE: (range: string) => string;
/** Source note for paths read from a list file or stdin (Copy owners.note.paths). */
export declare const OWNERS_PATHS_NOTE: (file: string) => string;
/**
 * Every dispatchable lane that owns each path, through an 擁有 token or the
 * implicit bookkeeping set (a base fix that brings in a lane's own state is
 * not a clean merge either). Pure. A Lanes or row error is fatal, since a
 * dropped row could be the lane that owns a path; Pins / Decisions errors
 * are not. Provisional lanes are named as not checked.
 */
export declare function ownersOf(m: Manifest, paths: string[], sourceNote: string): OwnersResult;
/**
 * The two sides of an `<a>...<b>` range, or undefined when it is not exactly
 * that: one `...`, both sides non-empty, no whitespace, no side starting
 * with `-`, and no `..` or leading / trailing `.` inside a side (none of
 * which a git ref can hold, so `a....b` is refused rather than resolved).
 */
export declare function parseOwnersRange(range: string): [string, string] | undefined;
/** Paths changed on `<b>` since merge-base with `<a>`; none = RANGE_EMPTY. */
export declare function rangePaths(sides: [string, string], repo: string): {
    paths: string[];
} | {
    errors: FanoutError[];
};
/** One repo-relative path per line: trailing CR and surrounding space trimmed, blanks skipped. */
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
/**
 * `owners <manifest> (--range <a>...<b> [--repo <dir>] | --paths <file|->)`:
 * exit 0 = no path is owned, 1 = at least one is, 2 = usage / input /
 * manifest error. Reads only; git is run read-only.
 */
export declare function runOwners(args: string[]): CliResult;
/**
 * The MANIFEST_CHANGED failure for check --cut, or undefined. It applies only
 * when `cwd` is inside a linked worktree whose primary checkout sets
 * `"knowledge": "local"`: the manifest then lives untracked in the lane as a
 * copy taken at lane start, so it is compared byte for byte with the same
 * repo-relative path in the primary checkout, and a missing primary copy
 * counts as changed. A `.git` directory or no `.git` at all (not a linked
 * worktree) means no git command and no further read. A manifest outside the
 * lane worktree is not compared.
 */
export declare function manifestChangedFailure(manifestFile: string, cwd?: string): FanoutError | undefined;
/**
 * `check --cut <manifest> <lane> <spec>`: no writes. It reads the two files,
 * then the lane's ticket files and the raw config in the working tree holding
 * the spec, for the re-baseline rule (workingTreeRebaselineContext). Outside a
 * linked worktree its only git command is one `git ls-files` of the files
 * tracked at that tree's root (trackedRootFiles), run only when the tree has a
 * `.git` entry and a 擁有 or 禁止 cell or a `touches` cell holds a bare span
 * such as `Dockerfile`. Inside a linked worktree it may add the
 * MANIFEST_CHANGED comparison (manifestChangedFailure).
 */
export declare function runCheckCut(args: string[]): CliResult;
//# sourceMappingURL=fanout-manifest.d.ts.map