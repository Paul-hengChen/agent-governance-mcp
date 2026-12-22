import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
export const TRIAL_USAGE = "agc trial: usage: agc trial --file <path> [--file <path>]... [--delete-line <text>] [--insert-after-h1 <text>] [--append <text>] [--ref <ref>] -- <command> [<arg>...]";
export class TrialError extends Error {
    usage;
    constructor(message, usage = false) {
        super(message);
        this.usage = usage;
    }
}
const VALUE_OPTIONS = new Set(["--delete-line", "--insert-after-h1", "--append", "--ref"]);
export function parseTrialArgs(argv) {
    const usage = () => new TrialError(TRIAL_USAGE, true);
    const files = [];
    const seen = new Map();
    let i = 0;
    for (; i < argv.length; i += 1) {
        const a = argv[i];
        if (a === "--")
            break;
        if (a !== "--file" && !VALUE_OPTIONS.has(a))
            throw usage();
        if (i + 1 >= argv.length)
            throw usage();
        const value = argv[++i];
        if (a === "--file") {
            files.push(value);
        }
        else {
            if (seen.has(a))
                throw usage();
            seen.set(a, value);
        }
    }
    if (i >= argv.length)
        throw usage();
    const command = argv.slice(i + 1);
    if (files.length === 0 || command.length === 0)
        throw usage();
    const deleteLine = seen.get("--delete-line");
    if (deleteLine === "")
        throw usage();
    const ref = seen.get("--ref") ?? "HEAD";
    if (ref === "" || ref.startsWith("-"))
        throw usage();
    return { files, deleteLine, insertAfterH1: seen.get("--insert-after-h1"), append: seen.get("--append"), ref, command };
}
function unescapeText(text) {
    return text.replace(/\\n/g, "\n");
}
export function applyTrialEdits(content, file, opts) {
    let out = content;
    if (opts.deleteLine !== undefined) {
        const needle = opts.deleteLine;
        const trailing = out.endsWith("\n");
        const lines = (trailing ? out.slice(0, -1) : out).split("\n");
        const kept = lines.filter((l) => !l.includes(needle));
        if (kept.length === lines.length) {
            throw new TrialError(`agc trial: ${file}: --delete-line ${JSON.stringify(needle)} matches no line`);
        }
        out = kept.length === 0 ? "" : kept.join("\n") + (trailing ? "\n" : "");
    }
    if (opts.insertAfterH1 !== undefined) {
        const lines = out.split("\n");
        const at = lines.findIndex((l) => l.startsWith("# "));
        if (at < 0)
            throw new TrialError(`agc trial: ${file}: --insert-after-h1 found no line starting with "# "`);
        lines.splice(at + 1, 0, ...unescapeText(opts.insertAfterH1).split("\n"));
        out = lines.join("\n");
    }
    if (opts.append !== undefined) {
        out = `${out}\n${unescapeText(opts.append)}\n`;
    }
    return out;
}
function git(cwd, args) {
    const r = spawnSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
    if (r.error)
        return { status: 1, stdout: "", stderr: r.error.message };
    return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}
function insideCopy(copy, rel) {
    if (rel === "" || path.isAbsolute(rel))
        return null;
    const abs = path.resolve(copy, rel);
    return abs.startsWith(copy + path.sep) ? abs : null;
}
function signalExitCode(signal) {
    const n = os.constants.signals[signal];
    return typeof n === "number" ? 128 + n : 1;
}
export function runTrial(opts, cwd, stderr) {
    const top = git(cwd, ["rev-parse", "--show-toplevel"]);
    if (top.status !== 0)
        throw new TrialError(`agc trial: not inside a git work tree (${top.stderr.trim()})`);
    const root = top.stdout.trim();
    const tree = git(root, ["rev-parse", "--verify", "--quiet", `${opts.ref}^{tree}`]);
    if (tree.status !== 0)
        throw new TrialError(`agc trial: --ref ${JSON.stringify(opts.ref)} names no commit`);
    const treeId = tree.stdout.trim();
    const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "agc-trial-")));
    try {
        const tarFile = path.join(scratch, "copy.tar");
        const copy = path.join(scratch, "copy");
        fs.mkdirSync(copy);
        const archive = git(root, ["archive", "--format=tar", "-o", tarFile, treeId]);
        if (archive.status !== 0)
            throw new TrialError(`agc trial: git archive failed (${archive.stderr.trim()})`);
        const tar = spawnSync("tar", ["-xf", tarFile, "-C", copy], { encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
        if (tar.error || tar.status !== 0) {
            throw new TrialError(`agc trial: cannot extract the copy (${tar.error ? tar.error.message : (tar.stderr ?? "").trim()})`);
        }
        fs.rmSync(tarFile, { force: true });
        for (const rel of opts.files) {
            const abs = insideCopy(copy, rel);
            let st = null;
            if (abs !== null) {
                try {
                    st = fs.lstatSync(abs);
                }
                catch {
                    st = null;
                }
            }
            if (abs === null || st === null || !st.isFile()) {
                throw new TrialError(`agc trial: --file ${rel} is not a file in the committed tree of ${opts.ref}`);
            }
            fs.writeFileSync(abs, applyTrialEdits(fs.readFileSync(abs, "utf-8"), rel, opts));
        }
        const modules = path.join(root, "node_modules");
        if (fs.existsSync(modules) && !fs.existsSync(path.join(copy, "node_modules"))) {
            fs.symlinkSync(modules, path.join(copy, "node_modules"), process.platform === "win32" ? "junction" : "dir");
        }
        const [cmd, ...args] = opts.command;
        const r = spawnSync(cmd, args, { cwd: copy, stdio: "inherit", shell: false });
        if (r.error) {
            stderr(`agc trial: cannot run ${cmd}: ${r.error.message}\n`);
            return 127;
        }
        if (r.signal)
            return signalExitCode(r.signal);
        return r.status ?? 1;
    }
    finally {
        fs.rmSync(scratch, { recursive: true, force: true });
    }
}
//# sourceMappingURL=trial.js.map