import type { PrHostSetting, WorkspaceConfig } from "./config.js";
import type { GitRunner } from "./lane-launch.js";
export type PrHost = PrHostSetting | "unknown";
export interface PrHostResolution {
    host: PrHost;
    source: "config" | "origin";
    originHost?: string;
}
export declare const LOCAL_PATH_ORIGIN = "local path";
export declare function prHostFromOriginUrl(url: string): {
    host: "github" | "azure-devops" | "unknown";
    originHost: string;
};
export declare function resolvePrHost(primary: string, config: WorkspaceConfig, git: GitRunner): PrHostResolution;
export declare function prHostNotSetHint(host: string, originHost: string): string;
//# sourceMappingURL=pr-host.d.ts.map