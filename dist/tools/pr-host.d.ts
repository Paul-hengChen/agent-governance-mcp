import type { PrHostSetting, WorkspaceConfig } from "./config.js";
import type { GitRunner } from "./lane-launch.js";
export type PrHost = PrHostSetting | "unknown";
export interface PrHostResolution {
    host: PrHost;
    source: "config" | "origin";
    originHost?: string;
}
/** Printed in place of a host for an origin that is a local path or a file:// URL. */
export declare const LOCAL_PATH_ORIGIN = "local path";
/** The host table, for a caller that already holds the origin URL. */
export declare function prHostFromOriginUrl(url: string): {
    host: "github" | "azure-devops" | "unknown";
    originHost: string;
};
/**
 * The pull-request host for the checkout at `primary`: `config.prHost` when
 * set, else `git remote get-url origin` through `git` by the host table. No
 * origin, no repository, or a failing git resolve to "none". Never throws.
 */
export declare function resolvePrHost(primary: string, config: WorkspaceConfig, git: GitRunner): PrHostResolution;
/** The line a caller prints when the key is unset and the host came from origin. */
export declare function prHostNotSetHint(host: string, originHost: string): string;
//# sourceMappingURL=pr-host.d.ts.map