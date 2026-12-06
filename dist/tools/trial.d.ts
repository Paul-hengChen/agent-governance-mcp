export declare const TRIAL_USAGE = "agc trial: usage: agc trial --file <path> [--file <path>]... [--delete-line <text>] [--insert-after-h1 <text>] [--append <text>] [--ref <ref>] -- <command> [<arg>...]";
export interface TrialOptions {
    files: string[];
    deleteLine?: string;
    insertAfterH1?: string;
    append?: string;
    ref: string;
    command: string[];
}
/** A failure that ends `agc trial` with exit 2 before the command runs. */
export declare class TrialError extends Error {
    readonly usage: boolean;
    constructor(message: string, usage?: boolean);
}
/** Parses the argv after `trial`. Throws a usage TrialError on any malformed line. */
export declare function parseTrialArgs(argv: string[]): TrialOptions;
/** Applies the edits to `content`, in order delete-line, insert-after-h1, append; throws naming `file` and the edit. */
export declare function applyTrialEdits(content: string, file: string, opts: Pick<TrialOptions, "deleteLine" | "insertAfterH1" | "append">): string;
/**
 * Runs `agc trial` with the parsed options from `cwd` (inside a git work tree). Returns the exit status: the
 * command's own, 2 for a bad ref, file or edit (the command never runs), 127 when the command cannot start.
 * The scratch directory is made under os.tmpdir() and removed in a `finally` on every path.
 */
export declare function runTrial(opts: TrialOptions, cwd: string, stderr: (s: string) => void): number;
//# sourceMappingURL=trial.d.ts.map