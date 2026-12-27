import type { WindowDriver } from "./lane-launch.js";
export interface TmuxCallOptions {
    env: NodeJS.ProcessEnv;
    timeout: number;
}
export type TmuxRunner = (args: string[], options: TmuxCallOptions) => string;
export interface TmuxDriverOptions {
    socketName?: string;
    socketPath?: string;
    env?: NodeJS.ProcessEnv;
    run?: TmuxRunner;
}
export declare const TMUX_TIMEOUT_MS = 30000;
export declare const TMUX_SOCKET_NAME = "agc";
export declare const runTmux: TmuxRunner;
export declare function createTmuxDriver(options?: TmuxDriverOptions): WindowDriver;
//# sourceMappingURL=window-tmux.d.ts.map