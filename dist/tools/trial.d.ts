export declare const TRIAL_USAGE = "agc trial: usage: agc trial --file <path> [--file <path>]... [--delete-line <text>] [--insert-after-h1 <text>] [--append <text>] [--ref <ref>] -- <command> [<arg>...]";
export interface TrialOptions {
    files: string[];
    deleteLine?: string;
    insertAfterH1?: string;
    append?: string;
    ref: string;
    command: string[];
}
export declare class TrialError extends Error {
    readonly usage: boolean;
    constructor(message: string, usage?: boolean);
}
export declare function parseTrialArgs(argv: string[]): TrialOptions;
export declare function applyTrialEdits(content: string, file: string, opts: Pick<TrialOptions, "deleteLine" | "insertAfterH1" | "append">): string;
export declare function runTrial(opts: TrialOptions, cwd: string, stderr: (s: string) => void): number;
//# sourceMappingURL=trial.d.ts.map