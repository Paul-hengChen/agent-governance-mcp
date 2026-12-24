import type { HandoffState } from "../tools/handoff.js";
export declare function loadIntroduction(workspacePath: string): string | undefined;
export declare function composeConstitution(opts: {
    chain: boolean;
    design: boolean;
}, workspacePath?: string): string;
export declare const ARCHITECTURE_MAP_SKILL_FILES: ReadonlySet<string>;
export declare function renderArchitectureMapBlock(workspacePath: string): string | null;
export declare function normalizeWorkspacePath(p: string, platform?: NodeJS.Platform): string;
export declare function renderHandoffStateBlock(state: HandoffState): string;
export declare function renderStateLookupFailedBlock(handoffPath: string, error: Error): string;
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
export declare function composeServedConstitution(skillFile: string, workspacePath: string, fullDetail?: boolean): {
    constitution: string;
    state: HandoffState | null;
    stateError: Error | null;
};
export declare function buildPromptForRole(skillFile: string, description: string, workspacePath: string, fullDetail?: boolean, resolutionSource?: WorkspaceSource): {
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