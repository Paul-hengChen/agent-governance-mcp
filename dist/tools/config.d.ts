import "../schema/migrations-config.js";
export interface CutApprovalAutoTier {
    maxFiles: number;
    maxPriority: string;
    allowSchemaChange: boolean;
    allowDesignArmed: boolean;
    manifest: boolean;
}
export declare const CUT_APPROVAL_AUTO_TIER_DEFAULTS: Readonly<CutApprovalAutoTier>;
export interface WorkspaceConfig {
    taskPattern?: string;
    taskPaths?: string[];
    driftBaselineIds?: string[];
    tokenBudgetPerFeature?: number;
    host?: string;
    cutApprovalAutoTier?: CutApprovalAutoTier;
    staleDispatchNotifyFile?: string;
    artifacts?: WorkspaceArtifactsMode;
    knowledge?: WorkspaceKnowledgeMode;
    nodeModulesLinks?: string[];
    laneProtocolAddendum?: string;
    sisterRepos?: SisterRepo[];
    ticketDir?: string;
    laneLaunchLimit?: number;
    unattendedAfterMinutes?: number;
    waveDoneAt?: WaveDoneAt;
    launchOptions?: WindowLaunchOptions;
    prHost?: PrHostSetting;
    prAutoMerge?: boolean;
    conductorEvents?: boolean;
    conductorAnswers?: boolean;
    architectureMap?: string;
    roleGuides?: Record<string, string>;
}
export interface SisterRepo {
    name: string;
    path: string;
    owns: string;
    backlog?: string;
    contracts?: string[];
}
export type WorkspaceArtifactsMode = "local" | "repo";
export type WorkspaceKnowledgeMode = "local" | "repo";
export type WaveDoneAt = "merged" | "pr-open";
export declare const DEFAULT_WAVE_DONE_AT: WaveDoneAt;
declare const LAUNCH_WINDOW_KINDS: readonly ["lane", "integrator", "conductor"];
declare const LAUNCH_SETTINGS_KEYS: readonly ["disableClaudeAiConnectors", "enableArtifact", "autoMemoryEnabled", "disableBundledSkills"];
export type LaunchWindowKind = (typeof LAUNCH_WINDOW_KINDS)[number];
export type LaunchSettingsKey = (typeof LAUNCH_SETTINGS_KEYS)[number];
export type LaunchSettings = Partial<Record<LaunchSettingsKey, boolean>>;
export interface LaunchWindowOptions {
    model?: string;
    effort?: string;
    settings?: LaunchSettings;
}
export type WindowLaunchOptions = Partial<Record<LaunchWindowKind, LaunchWindowOptions>>;
export type PrHostSetting = "github" | "azure-devops" | "none";
export interface NodeModulesLinksParse {
    links: string[];
    rejected: unknown[];
}
export declare function parseNodeModulesLinks(value: unknown): NodeModulesLinksParse | null;
export declare function parseSisterRepos(value: unknown): SisterRepo[] | null;
export declare const DEFAULT_TICKET_DIR = "docs/tickets";
export declare const DEFAULT_TASK_REGEX: RegExp;
export declare function loadConfig(workspacePath: string): WorkspaceConfig;
export declare function getConfigError(workspacePath: string): string | null;
export declare function resolveTaskPaths(workspacePath: string): string[];
export declare function resolveTicketDir(workspacePath: string): string;
export declare function resolveWaveDoneAt(workspacePath: string): {
    waveDoneAt: WaveDoneAt;
    rejected?: unknown;
};
export declare function resolveLaunchOptions(workspacePath: string): {
    launchOptions: WindowLaunchOptions;
    unusable: string[];
};
export interface ArchitectureMapSection {
    start: number;
    end: number;
    heading: string;
}
export type ArchitectureMapResolution = {
    kind: "absent";
} | {
    kind: "refused";
    value: unknown;
} | {
    kind: "missing";
    path: string;
} | {
    kind: "ok";
    path: string;
    sections: ArchitectureMapSection[];
};
export declare function resolveArchitectureMap(workspacePath: string): ArchitectureMapResolution;
export declare function findTasksFile(workspacePath: string): string | null;
export declare function findLegacyTasksFile(workspacePath: string): string | null;
export declare function resolveTaskRegex(workspacePath: string): RegExp;
export {};
//# sourceMappingURL=config.d.ts.map