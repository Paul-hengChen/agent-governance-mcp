import type { HandoffState } from "../tools/handoff.js";
export declare function loadStackPack(packFile: string, workspacePath: string): string | null;
/**
 * The active ticket's `stack:` value, or undefined when there is none.
 *
 * The active ticket is the ticket file whose `id` matches, ignoring case, the
 * ticket id at the start of `activeFeature`. Never throws: a missing ticket
 * directory, an unreadable or unparseable file, or no match gives undefined.
 * Shared with tools/role.ts switchRole(), the second render path.
 */
export declare function resolveTicketStack(workspacePath: string, activeFeature: string | undefined): string | undefined;
export declare function composeConstitution(opts: {
    chain: boolean;
    design: boolean;
}, workspacePath?: string): string;
/** Skill files whose prompt (and tw_switch_role result) carries the map index. */
export declare const ARCHITECTURE_MAP_SKILL_FILES: ReadonlySet<string>;
/**
 * The architecture map block for the workspace: the section index, the
 * refused-value notice or the missing-file notice; null when the config sets
 * no architectureMap.
 */
export declare function renderArchitectureMapBlock(workspacePath: string): string | null;
/**
 * Make a resolved workspace path absolute and normalized for every source.
 * A bare `~` or a leading `~/` expands to the home directory (a JSON-arg `~`
 * never reached a shell), and so does a leading `~\` when `platform` is win32
 * (on POSIX `\` is a legal filename character, so it stays literal). `~user`
 * forms are not expanded. path.resolve anchors a relative path at the server
 * cwd; an already absolute, normalized input comes back unchanged. (E172)
 */
export declare function normalizeWorkspacePath(p: string, platform?: NodeJS.Platform): string;
/**
 * The one renderer for a parsed handoff state, shared by buildPromptForRole
 * and the SessionStart hook (via dist/) so both emit byte-identical blocks.
 * sanitizeForRender deep-clones first, JSON encoding escapes every newline,
 * and renderDataBlock supplies the unclosable fence (specs/e137-render-sanitise.md).
 * The previous hop's dispatch_mechanism_tier is left out, as tw_get_state does,
 * so the next writer reports its own tier instead of copying it. (E376)
 */
export declare function renderHandoffStateBlock(state: HandoffState): string;
/**
 * The S02 "lookup failed" block (E137), shared by buildPromptForRole and the
 * SessionStart hook. The error message (which may be HANDOFF_LAYOUT_CONFLICT,
 * a refuse-loud schema-version throw, or a YAML parse error quoting lines of
 * the file) renders inside the render boundary, never as top-level text.
 */
export declare function renderStateLookupFailedBlock(handoffPath: string, error: Error): string;
/**
 * The "no state" diagnostic footer (E137; spec ruling item 4, Copy/Strings
 * footer.bothpaths): the "no state" diagnostic names BOTH the lane-scoped
 * handoff path and the legacy flat one, because the read path (parseHandoff)
 * falls back lane → flat — a reader debugging a missing state needs to know
 * both places were looked at. `workspacePath` is resolved to an absolute path
 * first (L-SCHEMA-NEW-9).
 */
export declare function describeMissingHandoff(workspacePath: string): string;
export { stripRationale, stripOriginTags } from "./text-transforms.js";
export type WorkspaceSource = "workspace_path arg" | "CLAUDE_PROJECT_DIR env" | "cwd fallback";
export type PromptResult = {
    description: string;
    messages: Array<{
        role: "user";
        content: {
            type: "text";
            text: string;
        };
    }>;
};
export declare function resolvePrdPath(workspacePath: string, state: HandoffState | null): string | null;
export declare function appendSpecContext(result: PromptResult, workspacePath: string, role?: string): Promise<PromptResult>;
export declare function buildPromptForRole(skillFile: string, description: string, workspacePath: string, fullDetail?: boolean, resolutionSource?: WorkspaceSource, omitConstitution?: boolean): {
    description: string;
    messages: Array<{
        role: "user";
        content: {
            type: "text";
            text: string;
        };
    }>;
};
//# sourceMappingURL=build.d.ts.map