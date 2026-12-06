// Coded by @sr-engineer
// Conductor window script core (scripts/conductor.mjs): opens, closes and wakes
// the integrator session of each wave of a fan-out manifest, keeps its state and
// mailbox in the git common dir, and checks a wave-done report before closing.
// Why: specs/e466-conductor-architecture.md
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { loadConfig, resolveWaveDoneAt, } from "./config.js";
import { isManifestClosed, parseManifest } from "./fanout-manifest.js";
import { OUT as LAUNCH_OUT, WAKE_LINE, closeWindow, createHostDeps, createItermDriver, hostRefusals, launchCommand, oldSlashLine, parseMailboxMessages, resolveLaunchContext, runLaneLaunch, sendText, startSession, } from "./lane-launch.js";
import { HISTORY_BUCKET_RE, resolveLaneName } from "./lane-paths.js";
import { prHostNotSetHint, resolvePrHost } from "./pr-host.js";
// --- §A constants, output lines, state shape -----------------------------------
export const CONDUCTOR_STATE_FILE = "agc-conductor.json";
export const CONDUCTOR_MAILBOX_DIR = "agc-conductor";
export const CONDUCTOR_STATE_VERSION = 1;
export const INTEGRATOR_SLASH_LINE = oldSlashLine("integrator");
export const CONDUCTOR_SLASH_LINE = oldSlashLine("conductor");
export const CONDUCTOR_USAGE = "usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | close | wake | wave-done [--pr-confirmed] | check";
export const fanoutLine = (record) => `fan-out ${record}`;
export const takeoverLine = (manifest, n) => `接手 ${manifest}，開始第 ${n} 波次`;
/** Sent to a fresh conductor session after the `conductor` slash line; `n` is the wave just closed. */
export const conductorTakeoverLine = (manifest, n) => `接手調節 ${manifest}，第 ${n} 波次已關閉`;
export const CONDUCTOR_STEPS = ["opening", "integrator-open", "wave-closed", "integrator-gone", "done"];
const DASH = "—";
/** Fixes for the two launcher reasons whose text names none; the other reasons already end with their own. */
const LAUNCHER_FIX = new Map([
    [LAUNCH_OUT.refusedTier, '; fix: the human sets "cutApprovalAutoTier": { "manifest": true } in .current/.config.json — the conductor never sets it'],
    [LAUNCH_OUT.refusedIterm, "; fix: install iTerm2 — the launcher opens lane windows only there"],
]);
const orDash = (v) => v ?? DASH;
export const CONDUCTOR_OUT = {
    opened: (n, id) => `opened integrator — wave ${n}, window ${id}`,
    closed: (id) => `closed integrator — window ${id}`,
    notClosed: (id) => `not closed integrator — window ${id}`,
    woken: (id) => `woken integrator — window ${id}`,
    unmet: (n, fact) => `wave ${n} not done — ${fact}; integrator kept open`,
    allDone: (manifest) => `all waves done — ${manifest}`,
    conductorOpened: (id) => `opened conductor — window ${id}; this conductor stops now`,
    conductorClosed: (id) => `closed conductor — window ${id}`,
    conductorNotClosed: (id) => `not closed conductor — window ${id}; close it by hand`,
    conductorReminder: "close the earlier conductor's window by hand — the conductor script did not open it",
    conductorNotOpened: (why) => `conductor not opened — ${why}; open a conductor session by hand`,
    skipped: (n) => `wave ${n} skipped — every lane has a finish record`,
    closedManifest: (manifest) => `manifest closed — ${manifest}; no later wave opened`,
    gone: (n, what, id) => `integrator gone — wave ${n} of ${what}, window ${id}; no new window opened`,
    ok: (n, id) => `integrator alive — wave ${n}, window ${id}`,
    unknown: (n, id) => `integrator window unknown — wave ${n}, window ${id}; the window check timed out, checking again at the next watch`,
    waiting: (id, seq, question) => `integrator waiting for an answer — window ${id}, to-lane#${seq}: ${question}`,
    factPr: (pr, state, waveDoneAt) => `pull request #${pr} is ${state}, waveDoneAt ${waveDoneAt} needs ${waveDoneAt === "pr-open" ? "OPEN/MERGED" : "MERGED"}`,
    factHandoff: (manifest, code) => `fanout.mjs handoff --check ${manifest} exited ${code}`,
    factReport: (n, manifest, pr) => `the wave-done report does not read "wave ${n} of ${manifest}, pull request #${pr}"`,
    replyUnmet: (n, facts) => `Wave ${n} is not done yet: ${facts.join("; ")}. Fix it and send the wave-done report again.`,
    stateLine,
    refused: (reason) => `conductor: refused — ${reason}`,
    refusedOpen: (id) => `an integrator is already open — window ${id}; close it first`,
    refusedNoWindow: "no integrator window is recorded",
    refusedWindowGone: (id) => `integrator window ${id} does not exist`,
    refusedStart: (id, why) => `integrator window ${id}: ${why}`,
    refusedStep: (step) => `wave-done needs step integrator-open or wave-closed, not ${step}`,
    refusedNotRepo: (dir) => `${dir} is not inside a git repository`,
    refusedNotOnTarget: (key, branch) => `${key} is not on origin/${branch}`,
    refusedNotInPrimary: (key) => `${key} is not in the primary checkout`,
    refusedFetch: (branch, why) => `git fetch origin ${branch} failed: ${why}`,
    refusedLauncher: (reason) => `the lane launcher would refuse: ${reason}${LAUNCHER_FIX.get(reason) ?? ""}`,
    targetGiven: (branch) => `target ${branch} (given)`,
    targetOriginDefault: (branch) => `target ${branch} (origin default branch)`,
    targetFallback: (why) => `target main (default ${DASH} origin default branch not found: ${why})`,
    targetManifest: (branch) => `target ${branch} (manifest)`,
    factTarget: (manifestTarget, runTarget) => `manifest target ${manifestTarget} differs from the run's target ${runTarget}`,
    prUnverifiable: (pr, why) => `pull request #${pr} state cannot be verified (${why}) ${DASH} ask the human; once they confirm it, run conductor.mjs wave-done --pr-confirmed`,
    prHostUnknown: (originHost) => `pull-request host unknown (origin ${originHost})`,
    prHostNone: "prHost none",
    prConfirmed: (pr) => `pull request #${pr} taken as confirmed by the human (--pr-confirmed)`,
    refusedNoRemote: (record) => `no origin remote (prHost none): the conductor does not support this workspace yet; open a session with the integrator prompt and type fan-out ${record} ${DASH} the integrator runs the lane launcher itself`,
};
export function stateLine(state, paths) {
    const s = state;
    return `conductor: manifest ${orDash(s?.manifest)} record ${orDash(s?.record)} wave ${s?.wave ?? 0} window ${orDash(s?.windowId)} ` +
        `step ${s?.step ?? "none"} mailbox ${paths.mailboxDir}`;
}
const realOr = (p) => { try {
    return fs.realpathSync(p);
}
catch {
    return path.resolve(p);
} };
const firstLine = (s) => s.trim().split("\n")[0] ?? "";
const isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const strOrNull = (v) => v === null || typeof v === "string";
/** Same two git calls as resolveLaunchContext, from `cwd`. */
export function resolveConductorContext(cwd, git) {
    const notRepo = { error: CONDUCTOR_OUT.refusedNotRepo(cwd) };
    const list = git(["worktree", "list", "--porcelain"], cwd);
    const line = list.status === 0 ? list.stdout.split("\n").find((l) => l.startsWith("worktree ")) : undefined;
    if (line === undefined)
        return notRepo;
    const primary = line.slice("worktree ".length);
    const common = git(["rev-parse", "--git-common-dir"], primary);
    if (common.status !== 0)
        return notRepo;
    return { primary, gitCommonDir: realOr(path.resolve(primary, common.stdout.trim())) };
}
export function conductorPaths(gitCommonDir) {
    const mailboxDir = path.join(gitCommonDir, CONDUCTOR_MAILBOX_DIR);
    return {
        state: path.join(gitCommonDir, CONDUCTOR_STATE_FILE),
        mailboxDir,
        toLane: path.join(mailboxDir, "to-lane.md"),
        toIntegrator: path.join(mailboxDir, "to-integrator.md"),
    };
}
function isStoredState(v) {
    return isObj(v) && v.version === CONDUCTOR_STATE_VERSION && strOrNull(v.record) && strOrNull(v.manifest) &&
        Number.isInteger(v.wave) && strOrNull(v.windowId) && CONDUCTOR_STEPS.includes(v.step) &&
        Number.isInteger(v.reportFloor) && typeof v.updatedAt === "string" &&
        (v.target === undefined || (typeof v.target === "string" && v.target !== "")) &&
        (v.conductorWindowId === undefined || strOrNull(v.conductorWindowId)) &&
        (v.previousConductorWindowId === undefined || strOrNull(v.previousConductorWindowId)) &&
        (v.conductorReminderDue === undefined || typeof v.conductorReminderDue === "boolean");
}
/** The conductor-window fields of a recorded run; none recorded → null, null, false. */
function conductorWindowFields(state) {
    return {
        conductorWindowId: state?.conductorWindowId ?? null,
        previousConductorWindowId: state?.previousConductorWindowId ?? null,
        conductorReminderDue: state?.conductorReminderDue ?? false,
    };
}
/** Absent file → no run recorded; anything unreadable is refused, never overwritten. */
export function readConductorState(file) {
    if (!fs.existsSync(file))
        return { ok: true, state: undefined };
    const bad = { ok: false, error: `the conductor state ${file} does not parse; move it aside` };
    let raw;
    try {
        raw = JSON.parse(fs.readFileSync(file, "utf8"));
    }
    catch {
        return bad;
    }
    return isStoredState(raw) ? { ok: true, state: { ...raw, target: raw.target ?? DEFAULT_TARGET, ...conductorWindowFields(raw) } } : bad;
}
export function writeConductorState(file, state) {
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`);
    fs.renameSync(tmp, file);
}
export function ensureConductorMailbox(paths) {
    fs.mkdirSync(paths.mailboxDir, { recursive: true });
    for (const f of [paths.toLane, paths.toIntegrator])
        fs.writeFileSync(f, "", { flag: "a" });
}
/** Primary-relative, `/`-separated key of `p` (realpath on both sides). */
export function toPrimaryKey(primary, p) {
    return path.relative(realOr(primary), realOr(p)).split(path.sep).join("/");
}
const readText = (file) => { try {
    return fs.readFileSync(file, "utf8");
}
catch {
    return "";
} };
// --- §B2 target-branch and primary-checkout reads ----------------------------------
// The integrator switches the shared primary checkout between branches, so a tracked file is read from
// origin/<target> after a fetch, never from the working tree. A file git does not track in this workspace (the
// manifest under `"knowledge": "local"`, a file under `.current/` under `"artifacts": "local"`) exists only in the
// primary checkout, where branch switches never change it, so it is read there. Neither side falls back to the other.
export const DEFAULT_TARGET = "main";
const CONFIG_KEY = ".current/.config.json";
/** The run for `target`, with the config read the way the lane launcher reads it. */
export function conductorRun(primary, target) {
    return { target, config: loadConfig(primary) };
}
/**
 * The reasons the lane launcher would refuse a run from `primary` before reading any manifest: the tier, then the
 * host checks for the primary checkout alone. Reads only; it never changes a setting.
 */
export function launcherRefusals(primary, host) {
    // The launcher exports its tier text but not the predicate alone (that sits with the manifest checks), so the
    // one-line predicate is restated here over the same working-tree config read.
    const tier = loadConfig(primary).cutApprovalAutoTier?.manifest !== true ? [LAUNCH_OUT.refusedTier] : [];
    return [...tier, ...hostRefusals({ primary, laneWorktrees: [] }, host)];
}
const gitWhy = (stderr, status) => {
    const line = stderr.split("\n")[0] ?? "";
    return line.trim() === "" ? `exit ${status}` : line;
};
/** `git fetch -q -- origin <branch>` in primary; the refusal reason when it fails. */
export function fetchOriginTarget(primary, git, branch) {
    // `--` ends option parsing: a branch from a manifest, the state or the server may start with `-`.
    const r = git(["fetch", "-q", "--", "origin", branch], primary);
    if (r.status === 0)
        return { ok: true };
    return { ok: false, why: gitWhy(r.stderr, r.status) };
}
/** The branch `git ls-remote --symref origin HEAD` names, asked of the server; `main` with the reason otherwise. */
export function resolveOriginDefault(primary, git) {
    const r = git(["ls-remote", "--symref", "origin", "HEAD"], primary);
    if (r.status !== 0)
        return { branch: DEFAULT_TARGET, line: CONDUCTOR_OUT.targetFallback(gitWhy(r.stderr, r.status)) };
    const m = /^ref: refs\/heads\/(\S+)\tHEAD$/m.exec(r.stdout);
    return m ? { branch: m[1], line: CONDUCTOR_OUT.targetOriginDefault(m[1]) } : { branch: DEFAULT_TARGET, line: CONDUCTOR_OUT.targetFallback("origin names no HEAD") };
}
/** Normalised primary-relative key, or undefined when it is empty or leaves the primary. */
function insideKey(key) {
    if (key === "" || path.isAbsolute(key) || path.posix.isAbsolute(key))
        return undefined;
    const k = path.posix.normalize(key).replace(/\/+$/, "");
    return k === "" || k === "." || k === ".." || k.startsWith("../") ? undefined : k;
}
/** Where a key is read: the primary checkout when git does not track it under the run's config, else the target. */
export function conductorReadSide(key, run) {
    const underCurrent = key === ".current" || key.startsWith(".current/");
    const local = underCurrent ? run.config.artifacts === "local" : run.config.knowledge === "local";
    return local ? "primary" : "target";
}
/** Text of a primary-relative file on its side; undefined when absent there, a directory, or outside the primary. */
export function readConductorFile(primary, key, git, run) {
    const k = insideKey(key);
    if (k === undefined)
        return undefined;
    if (conductorReadSide(k, run) === "primary") {
        const abs = path.join(primary, k);
        try {
            return fs.statSync(abs).isFile() ? fs.readFileSync(abs, "utf8") : undefined;
        }
        catch {
            return undefined;
        }
    }
    // `cat-file blob` fails on a tree, so a directory reads as absent.
    const r = git(["cat-file", "blob", `origin/${run.target}:${k}`], primary);
    return r.status === 0 ? r.stdout : undefined;
}
/** Sorted entry names (files and directories) of a primary-relative directory on its side; [] when absent. */
export function listConductorDir(primary, dir, git, run) {
    const k = insideKey(dir);
    if (k === undefined)
        return [];
    if (conductorReadSide(k, run) === "primary") {
        try {
            return fs.readdirSync(path.join(primary, k)).sort();
        }
        catch {
            return [];
        }
    }
    const prefix = `${k}/`;
    const r = git(["ls-tree", "-z", "--name-only", `origin/${run.target}`, "--", prefix], primary);
    if (r.status !== 0)
        return [];
    return r.stdout.split("\0").filter((l) => l.startsWith(prefix)).map((l) => l.slice(prefix.length))
        .filter((n) => n !== "" && !n.includes("/")).sort();
}
/** `read` over a temp workspace holding the run's config text, if any. */
function withRunConfig(primary, git, run, read) {
    const text = readConductorFile(primary, CONFIG_KEY, git, run);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agc-conductor-config-"));
    try {
        if (text !== undefined) {
            fs.mkdirSync(path.join(tmp, ".current"), { recursive: true });
            fs.writeFileSync(path.join(tmp, CONFIG_KEY), text);
        }
        return read(tmp);
    }
    finally {
        fs.rmSync(tmp, { recursive: true, force: true });
    }
}
/** `resolveWaveDoneAt` over the run's config; none there → the default. */
export function resolveConductorWaveDoneAt(primary, git, run) {
    return withRunConfig(primary, git, run, resolveWaveDoneAt);
}
/** `resolvePrHost` over the run's config; none there → origin decides. */
export function resolveConductorPrHost(primary, git, run) {
    const config = withRunConfig(primary, git, run, loadConfig);
    return resolvePrHost(primary, config, git);
}
// --- §C report parser and fact decision -------------------------------------------
const FIRST_ITEM_PREFIX = "- 做了什麼：";
const FIRST_ITEM_RE = /^- 做了什麼：wave (\d+) of (\S+), pull request #(\d+(?:, #\d+)*)\s*$/;
/** The first item's wave, manifest and pull requests: report order, a repeated number kept once. */
export function parseWaveDoneFirstItem(body) {
    const line = body.split(/\r?\n/).map((l) => l.trim()).find((l) => l.startsWith(FIRST_ITEM_PREFIX));
    const m = line === undefined ? null : FIRST_ITEM_RE.exec(line);
    if (!m)
        return undefined;
    const wave = Number(m[1]);
    const listed = m[3].split(", #").map(Number);
    if (!Number.isSafeInteger(wave) || !listed.every((pr) => Number.isSafeInteger(pr)))
        return undefined;
    return { wave, manifest: m[2], prs: [...new Set(listed)] };
}
const isWaveDone = (msg) => msg.headers.type?.trim() === "report" && (msg.headers.re ?? "").trim().startsWith("wave-done");
/** The newest wave-done report at index >= floor. */
export function findWaveDoneReport(messages, floor) {
    for (let i = messages.length - 1; i >= Math.max(0, floor); i--) {
        if (isWaveDone(messages[i]))
            return { index: i, msg: messages[i] };
    }
    return undefined;
}
/** Every `type: question` message at index >= floor, in file order, as the waiting-line fields. */
export function findQuestions(messages, floor) {
    const out = [];
    for (let i = Math.max(0, floor); i < messages.length; i++) {
        const msg = messages[i];
        if (msg.headers.type?.trim() !== "question")
            continue;
        const question = msg.body.replace(/\s+/g, " ").trim();
        out.push({ seq: msg.headers.seq?.trim() ?? String(i + 1), question: question === "" ? DASH : question });
    }
    return out;
}
export function hasWaveDoneReport(messages, floor) {
    return findWaveDoneReport(messages, floor) !== undefined;
}
export function prFactMet(state, waveDoneAt) {
    return state === "MERGED" || (waveDoneAt === "pr-open" && state === "OPEN");
}
/** Smallest 波次 above `wave` among the manifest's dispatchable lanes. */
export function nextWave(manifestText, wave) {
    const later = parseManifest(manifestText).dispatchable.map((l) => l.wave).filter((w) => w !== undefined && w > wave);
    return later.length === 0 ? undefined : Math.min(...later);
}
/** 波次 above `wave` among the manifest's dispatchable lanes, ascending, each with its lanes. */
export function laterWaves(manifestText, wave) {
    const byWave = new Map();
    for (const l of parseManifest(manifestText).dispatchable) {
        if (l.wave === undefined || l.wave <= wave)
            continue;
        byWave.set(l.wave, [...(byWave.get(l.wave) ?? []), l]);
    }
    return [...byWave.entries()].sort(([a], [b]) => a - b).map(([w, lanes]) => ({ wave: w, lanes }));
}
/** The lane id and the name `agc feature finish` derives from the branch slug, as the lane launcher names records. */
const recordNames = (lane) => [lane.lane, resolveLaneName(lane.branch.replace(/^feat\//, ""))];
/** Entry names across the run's `.current/history/<YYYY-MM>/` buckets, read on the side the run reads them. */
export function finishRecordNames(primary, git, run) {
    const names = new Set();
    for (const bucket of listConductorDir(primary, ".current/history", git, run).filter((b) => HISTORY_BUCKET_RE.test(b))) {
        for (const n of listConductorDir(primary, `.current/history/${bucket}`, git, run))
            names.add(n);
    }
    return names;
}
const formatUtcSecond = (d) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
/** Same block format as `mailbox-watch.mjs --send`, with `from: conductor`, `type: reply`, `hop: —`. */
export function appendConductorReply(file, input) {
    const existing = readText(file);
    let max = 0;
    for (const m of parseMailboxMessages(existing)) {
        const n = Number.parseInt(m.headers.seq ?? "", 10);
        if (Number.isInteger(n) && n > max)
            max = n;
    }
    const block = `--- msg\nseq: ${max + 1}\nfrom: conductor\ntype: reply\nre: ${input.re}\ntime: ${formatUtcSecond(input.time)}\nhop: ${DASH}\n---\n${input.body}\n`;
    const sep = existing === "" ? "" : existing.endsWith("\n") ? "\n" : "\n\n";
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, sep + block, "utf8");
}
function load(ctx, deps) {
    const paths = conductorPaths(ctx.gitCommonDir);
    const r = readConductorState(paths.state);
    if (!r.ok) {
        deps.err(CONDUCTOR_OUT.refused(r.error));
        return { ok: false };
    }
    return { ok: true, paths, state: r.state };
}
function save(paths, deps, state) {
    const full = { version: CONDUCTOR_STATE_VERSION, ...state, updatedAt: deps.now().toISOString() };
    writeConductorState(paths.state, full);
    return full;
}
const isOpenStep = (step) => step === "opening" || step === "integrator-open";
/**
 * A HostLookup that prints hint.not-set at most once per command, and only
 * for a detected host: `agc init --pr-host` cannot record `unknown`.
 */
function hostLookup(ctx, deps) {
    let hinted = false;
    return (run) => {
        const r = deps.prHost(ctx.primary, run);
        const detected = r.host === "github" || r.host === "azure-devops";
        if (!hinted && detected && r.source === "origin" && r.originHost !== undefined) {
            hinted = true;
            deps.err(prHostNotSetHint(r.host, r.originHost));
        }
        return r;
    };
}
/**
 * The target `open` knows before any fetch, for the host check.
 * The recorded run's, else the given `--target`, else the manifest's
 * `target:` line, else `main`.
 */
function preFetchTarget(target, state) {
    if (state !== undefined)
        return state.target;
    if ("record" in target)
        return target.branch ?? DEFAULT_TARGET;
    return parseManifest(readText(target.manifest)).target ?? DEFAULT_TARGET;
}
/**
 * The run's target branch for `open`: `open --record` chooses it (printed); `open --manifest` keeps a recorded
 * run's target silently, else takes the manifest's `target:` line, `main` without it (printed).
 */
function openTargetBranch(ctx, deps, target, state) {
    if ("record" in target) {
        const chosen = target.branch !== undefined
            ? { branch: target.branch, line: CONDUCTOR_OUT.targetGiven(target.branch) }
            : resolveOriginDefault(ctx.primary, deps.git);
        deps.out(chosen.line);
        return chosen.branch;
    }
    if (state !== undefined)
        return state.target;
    const branch = parseManifest(readText(target.manifest)).target ?? DEFAULT_TARGET;
    deps.out(CONDUCTOR_OUT.targetManifest(branch));
    return branch;
}
export async function conductorOpen(ctx, deps, target) {
    return openWith(ctx, deps, target, hostLookup(ctx, deps));
}
/**
 * `open` with the command's host lookup.
 * Host none is refused before the launcher pre-check and any fetch: R8
 * defers a workspace with no remote to the integrator route.
 */
async function openWith(ctx, deps, target, lookup) {
    const l = load(ctx, deps);
    if (!l.ok)
        return 1;
    const { paths, state } = l;
    if (state && isOpenStep(state.step) && state.windowId !== null && (await deps.driver.exists(state.windowId))) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedOpen(state.windowId)));
        return 1;
    }
    if (lookup(conductorRun(ctx.primary, preFetchTarget(target, state))).host === "none") {
        const record = "record" in target ? toPrimaryKey(ctx.primary, target.record) : state?.record ?? "<record>";
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedNoRemote(record)));
        return 1;
    }
    // Before the target, fetch, mailbox, window or state write: a run the launcher would refuse opens nothing.
    const launcherReasons = deps.launcherChecks(ctx.primary);
    if (launcherReasons.length > 0) {
        for (const reason of launcherReasons)
            deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedLauncher(reason)));
        return 1;
    }
    const branch = openTargetBranch(ctx, deps, target, state);
    const fetched = fetchOriginTarget(ctx.primary, deps.git, branch);
    if (!fetched.ok) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedFetch(branch, fetched.why)));
        return 1;
    }
    if ("manifest" in target) {
        const run = conductorRun(ctx.primary, branch);
        const key = toPrimaryKey(ctx.primary, target.manifest);
        if (readConductorFile(ctx.primary, key, deps.git, run) === undefined) {
            const why = conductorReadSide(key, run) === "primary" ? CONDUCTOR_OUT.refusedNotInPrimary(key) : CONDUCTOR_OUT.refusedNotOnTarget(key, branch);
            deps.err(CONDUCTOR_OUT.refused(why));
            return 1;
        }
    }
    ensureConductorMailbox(paths);
    const reportFloor = parseMailboxMessages(readText(paths.toLane)).length;
    const isRecord = "record" in target;
    const record = isRecord ? toPrimaryKey(ctx.primary, target.record) : state?.record ?? null;
    const manifest = isRecord ? null : toPrimaryKey(ctx.primary, target.manifest);
    const wave = isRecord ? 1 : target.wave;
    const id = await deps.driver.open(launchCommand(ctx.primary, "integrator"));
    const base = { record, manifest, wave, windowId: id, reportFloor, target: branch, ...conductorWindowFields(state) };
    save(paths, deps, { ...base, step: "opening" });
    const line = manifest === null ? fanoutLine(record ?? "") : takeoverLine(manifest, wave);
    const started = await startSession(deps.driver, deps.clock, id, line, "integrator");
    if (!started.ok) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedStart(id, started.why)));
        return 1;
    }
    save(paths, deps, { ...base, step: "integrator-open" });
    deps.out(CONDUCTOR_OUT.opened(wave, id));
    return 0;
}
/** Shared guard of close / wake: a recorded window that still exists. */
async function liveWindow(ctx, deps) {
    const l = load(ctx, deps);
    if (!l.ok)
        return undefined;
    const id = l.state?.windowId ?? null;
    if (l.state === undefined || id === null) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedNoWindow));
        return undefined;
    }
    if (!(await deps.driver.exists(id))) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedWindowGone(id)));
        return undefined;
    }
    return { paths: l.paths, state: l.state, id };
}
export async function conductorClose(ctx, deps) {
    const w = await liveWindow(ctx, deps);
    if (w === undefined)
        return 1;
    if ((await closeWindow(deps.driver, deps.clock, w.id)) !== "closed") {
        deps.err(CONDUCTOR_OUT.notClosed(w.id));
        return 1;
    }
    const { version: _v, updatedAt: _u, ...rest } = w.state;
    save(w.paths, deps, rest);
    deps.out(CONDUCTOR_OUT.closed(w.id));
    return 0;
}
export async function conductorWake(ctx, deps) {
    const w = await liveWindow(ctx, deps);
    if (w === undefined)
        return 1;
    await sendText(deps.driver, deps.clock, w.id, WAKE_LINE);
    deps.out(CONDUCTOR_OUT.woken(w.id));
    return 0;
}
export function conductorState(ctx, deps) {
    const l = load(ctx, deps);
    if (!l.ok)
        return 1;
    deps.out(stateLine(l.state, l.paths));
    return 0;
}
/** Key and text of a report's manifest when it names a file inside primary that the run can read. */
function manifestIn(primary, git, run, named) {
    if (path.isAbsolute(named))
        return undefined;
    const key = toPrimaryKey(primary, path.resolve(primary, named));
    const text = readConductorFile(primary, key, git, run);
    return text === undefined ? undefined : { key, text };
}
function judgePr(ctx, deps, lookup, run, pr, waveDoneAt) {
    const host = lookup(run);
    if (host.host === "none")
        return { unverifiable: CONDUCTOR_OUT.prHostNone };
    if (host.host === "unknown")
        return { unverifiable: CONDUCTOR_OUT.prHostUnknown(orDash(host.originHost)) };
    const r = deps.prState(pr, ctx.primary, host.host);
    if (!r.ok)
        return { unverifiable: r.why };
    return prFactMet(r.state, waveDoneAt) ? { met: true } : { met: false, fact: CONDUCTOR_OUT.factPr(pr, r.state, waveDoneAt) };
}
/**
 * Checks the wave-done report; closes the integrator when every fact holds.
 * A PR state it cannot read goes to the human, never to the integrator,
 * which cannot fix it: no reply for it, the integrator stays open.
 */
export async function conductorWaveDone(ctx, deps, options = {}) {
    const lookup = hostLookup(ctx, deps);
    const l = load(ctx, deps);
    if (!l.ok)
        return 1;
    const { paths } = l;
    const state = l.state;
    if (state === undefined || !(isOpenStep(state.step) || state.step === "wave-closed")) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedStep(state?.step ?? "none")));
        return 1;
    }
    const fetched = fetchOriginTarget(ctx.primary, deps.git, state.target);
    if (!fetched.ok) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedFetch(state.target, fetched.why)));
        return 1;
    }
    const run = conductorRun(ctx.primary, state.target);
    const n = state.wave;
    let manifest = state.manifest;
    let firstPlan;
    if (state.step !== "wave-closed") {
        const messages = parseMailboxMessages(readText(paths.toLane));
        const found = findWaveDoneReport(messages, state.reportFloor);
        const parsed = found === undefined ? undefined : parseWaveDoneFirstItem(found.msg.body);
        const re = found === undefined ? `wave-done ${n}` : `to-lane#${found.msg.headers.seq?.trim() ?? found.index + 1}`;
        const unmet = (facts) => {
            appendConductorReply(paths.toIntegrator, { re, body: CONDUCTOR_OUT.replyUnmet(n, facts), time: deps.now() });
            for (const f of facts)
                deps.err(CONDUCTOR_OUT.unmet(n, f));
            return 1;
        };
        const reportFact = CONDUCTOR_OUT.factReport(n, manifest ?? "<manifest>", "<number>");
        if (parsed === undefined)
            return unmet([reportFact]);
        const named = manifestIn(ctx.primary, deps.git, run, parsed.manifest);
        if (parsed.wave !== n || named === undefined || (manifest !== null && named.key !== manifest))
            return unmet([reportFact]);
        manifest = named.key;
        const manifestAbs = path.join(ctx.primary, manifest);
        const resolved = resolveConductorWaveDoneAt(ctx.primary, deps.git, run);
        if (resolved.rejected !== undefined)
            deps.err(LAUNCH_OUT.waveDoneInvalid(resolved.rejected));
        const facts = [];
        const manifestTarget = parseManifest(named.text).target ?? DEFAULT_TARGET;
        if (manifestTarget !== state.target)
            facts.push(CONDUCTOR_OUT.factTarget(manifestTarget, state.target));
        let unverifiable = false;
        for (const number of parsed.prs) {
            if (options.prConfirmed === true) {
                deps.out(CONDUCTOR_OUT.prConfirmed(number));
                continue;
            }
            const pr = judgePr(ctx, deps, lookup, run, number, resolved.waveDoneAt);
            if ("unverifiable" in pr) {
                unverifiable = true;
                deps.err(CONDUCTOR_OUT.prUnverifiable(number, pr.unverifiable));
            }
            else if (!pr.met) {
                facts.push(pr.fact);
            }
        }
        const code = deps.handoffCheck(manifestAbs, ctx.primary);
        if (code !== 0)
            facts.push(CONDUCTOR_OUT.factHandoff(manifest, code));
        if (facts.length > 0)
            return unmet(facts);
        if (unverifiable)
            return 1;
        if (state.windowId !== null) {
            if ((await closeWindow(deps.driver, deps.clock, state.windowId)) !== "closed") {
                deps.err(CONDUCTOR_OUT.notClosed(state.windowId));
                return 1;
            }
            deps.out(CONDUCTOR_OUT.closed(state.windowId));
        }
        const { version: _v, updatedAt: _u, ...rest } = state;
        const closed = save(paths, deps, { ...rest, manifest, step: "wave-closed" });
        // Only this move from integrator-open to wave-closed hands over, and only when an integrator would open after it.
        firstPlan = planAfterWave(ctx.primary, deps.git, run, manifest, n);
        if (firstPlan.open !== undefined)
            return handOver(ctx, deps, paths, closed, manifest, n);
    }
    else {
        await settlePreviousConductor(deps, paths);
    }
    if (manifest === null) {
        deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedStep(state.step)));
        return 1;
    }
    const manifestAbs = path.join(ctx.primary, manifest);
    await deps.closeFinished(manifestAbs);
    const plan = firstPlan ?? planAfterWave(ctx.primary, deps.git, run, manifest, n);
    if (plan.closedManifest)
        deps.out(CONDUCTOR_OUT.closedManifest(manifest));
    for (const w of plan.skipped)
        deps.out(CONDUCTOR_OUT.skipped(w));
    if (plan.open !== undefined)
        return openWith(ctx, deps, { manifest: manifestAbs, wave: plan.open }, lookup);
    const after = readConductorState(paths.state);
    const cur = after.ok && after.state ? after.state : state;
    const { version: _v, updatedAt: _u, ...rest } = cur;
    save(paths, deps, { ...rest, manifest, step: "done" });
    deps.out(CONDUCTOR_OUT.allDone(manifest));
    return 0;
}
/** The next-wave computation of `wave-done`, shared by the hand-over decision and the integrator open. */
function planAfterWave(primary, git, run, manifest, n) {
    const text = readConductorFile(primary, manifest, git, run) ?? "";
    const later = laterWaves(text, n);
    const plan = { closedManifest: false, skipped: [], open: undefined };
    if (later.length === 0)
        return plan;
    if (isManifestClosed(text))
        return { ...plan, closedManifest: true };
    const recorded = finishRecordNames(primary, git, run);
    for (const w of later) {
        if (!w.lanes.every((l) => recordNames(l).some((r) => recorded.has(r))))
            return { ...plan, open: w.wave };
        plan.skipped.push(w.wave);
    }
    return plan;
}
const errText = (e) => (e instanceof Error ? e.message : String(e)) || "the window call failed";
/**
 * Opens a fresh conductor session for the next wave and ends this one's part. The three conductor-window fields
 * are saved right after the window opens, before any line reaches it, so a successor that starts at once finds them.
 * A window that does not open, or a prompt that does not start, leaves the run at wave-closed for a conductor the
 * human opens.
 */
async function handOver(ctx, deps, paths, closed, manifest, n) {
    const { version: _v, updatedAt: _u, ...rest } = closed;
    const earlier = closed.conductorWindowId;
    const moved = { ...rest, previousConductorWindowId: earlier, conductorReminderDue: earlier === null };
    const fail = (why) => {
        save(paths, deps, { ...moved, conductorWindowId: null });
        deps.err(CONDUCTOR_OUT.conductorNotOpened(why));
        return 1;
    };
    let id;
    try {
        id = await deps.driver.open(launchCommand(ctx.primary, "conductor"));
    }
    catch (e) {
        return fail(errText(e));
    }
    if (typeof id !== "string" || id === "")
        return fail("the window driver returned no window");
    save(paths, deps, { ...moved, conductorWindowId: id });
    let why;
    try {
        const started = await startSession(deps.driver, deps.clock, id, conductorTakeoverLine(manifest, n), "conductor");
        if (!started.ok)
            why = `conductor window ${id}: ${started.why}`;
    }
    catch (e) {
        why = `conductor window ${id}: ${errText(e)}`;
    }
    if (why !== undefined) {
        try {
            await closeWindow(deps.driver, deps.clock, id);
        }
        catch { /* the failure line still goes to the human */ }
        return fail(why);
    }
    deps.out(CONDUCTOR_OUT.conductorOpened(id));
    return 0;
}
/**
 * A wave-done run that starts at wave-closed: close the conductor window the script opened before this session,
 * or remind the human once about one it did not open. Saved before close-finished and the integrator open, so a
 * retry after a refused open neither closes nor reminds again.
 */
async function settlePreviousConductor(deps, paths) {
    const r = readConductorState(paths.state);
    if (!r.ok || r.state === undefined)
        return;
    const { version: _v, updatedAt: _u, ...rest } = r.state;
    const prev = r.state.previousConductorWindowId;
    if (prev !== null) {
        if ((await closeWindow(deps.driver, deps.clock, prev)) === "closed")
            deps.out(CONDUCTOR_OUT.conductorClosed(prev));
        else
            deps.err(CONDUCTOR_OUT.conductorNotClosed(prev));
        save(paths, deps, { ...rest, previousConductorWindowId: null });
    }
    else if (r.state.conductorReminderDue) {
        deps.out(CONDUCTOR_OUT.conductorReminder);
        save(paths, deps, { ...rest, conductorReminderDue: false });
    }
}
/** The window probe of `check`: a timed-out call (`code` `ETIMEDOUT`) says nothing about the window, so it reads unknown; any other error propagates. */
async function probeWindow(deps, id) {
    try {
        return await deps.driver.exists(id);
    }
    catch (e) {
        if (e?.code === "ETIMEDOUT")
            return "unknown";
        throw e;
    }
}
export async function conductorCheck(ctx, deps) {
    const l = load(ctx, deps);
    if (!l.ok)
        return 1;
    const { paths, state } = l;
    if (state === undefined || !isOpenStep(state.step) || state.windowId === null) {
        deps.out(stateLine(state, paths));
        return 0;
    }
    const alive = await probeWindow(deps, state.windowId);
    if (alive === "unknown") {
        deps.out(CONDUCTOR_OUT.unknown(state.wave, state.windowId));
        return 0;
    }
    if (alive) {
        deps.out(CONDUCTOR_OUT.ok(state.wave, state.windowId));
        for (const q of findQuestions(parseMailboxMessages(readText(paths.toLane)), state.reportFloor)) {
            deps.out(CONDUCTOR_OUT.waiting(state.windowId, q.seq, q.question));
        }
        return 0;
    }
    if (hasWaveDoneReport(parseMailboxMessages(readText(paths.toLane)), state.reportFloor)) {
        deps.out(stateLine(state, paths));
        return 0;
    }
    deps.err(CONDUCTOR_OUT.gone(state.wave, state.manifest ?? state.record ?? DASH, state.windowId));
    const { version: _v, updatedAt: _u, ...rest } = state;
    save(paths, deps, { ...rest, step: "integrator-gone" });
    return 1;
}
const BARE = new Set(["state", "close", "wake", "wave-done", "check"]);
const WAVE_RE = /^[1-9]\d*$/;
const OPEN_FLAGS = new Set(["--record", "--target", "--manifest", "--wave"]);
export function parseConductorArgv(argv) {
    const [cmd, ...rest] = argv;
    if (cmd === undefined)
        return undefined;
    if (cmd === "wave-done" && rest.length === 1 && rest[0] === "--pr-confirmed")
        return { cmd, prConfirmed: true };
    if (BARE.has(cmd))
        return rest.length === 0 ? { cmd } : undefined;
    if (cmd !== "open" || rest.length === 0 || rest.length % 2 !== 0)
        return undefined;
    const flags = new Map();
    for (let i = 0; i < rest.length; i += 2) {
        if (!OPEN_FLAGS.has(rest[i]) || flags.has(rest[i]))
            return undefined;
        flags.set(rest[i], rest[i + 1]);
    }
    const record = flags.get("--record");
    if (record !== undefined) {
        const branch = flags.get("--target");
        // A target starting with `-` would reach `git fetch` as an option.
        if (flags.size !== (branch === undefined ? 1 : 2) || record === "" || branch === "" || branch?.startsWith("-"))
            return undefined;
        return { cmd: "open", target: branch === undefined ? { record } : { record, branch } };
    }
    const manifest = flags.get("--manifest");
    const wave = flags.get("--wave");
    if (flags.size !== 2 || manifest === undefined || manifest === "" || wave === undefined || !WAVE_RE.test(wave))
        return undefined;
    const n = Number(wave);
    return Number.isSafeInteger(n) ? { cmd: "open", target: { manifest, wave: n } } : undefined;
}
/** argv → exit code 0 / 1 / 2; exit-1 lines go to `deps.err`. */
export async function runConductorCli(argv, deps, cwd) {
    const parsed = parseConductorArgv(argv);
    if (parsed === undefined) {
        deps.err(CONDUCTOR_USAGE);
        return 2;
    }
    let command = parsed;
    if (command.cmd === "open") {
        const t = command.target;
        if ("record" in t) {
            const abs = path.resolve(cwd, t.record);
            try {
                fs.readFileSync(abs);
            }
            catch (e) {
                deps.err(`conductor: cannot read ${t.record}: ${firstLine(e.message)}`);
                deps.err(CONDUCTOR_USAGE);
                return 2;
            }
            command = { cmd: "open", target: { ...t, record: abs } };
        }
        else {
            // No pre-read: a missing manifest is refused by conductorOpen naming the side it was looked for on.
            command = { cmd: "open", target: { manifest: path.resolve(cwd, t.manifest), wave: t.wave } };
        }
    }
    const ctx = resolveConductorContext(cwd, deps.git);
    if ("error" in ctx) {
        deps.err(CONDUCTOR_OUT.refused(ctx.error));
        return 1;
    }
    switch (command.cmd) {
        case "state": return conductorState(ctx, deps);
        case "open": return conductorOpen(ctx, deps, command.target);
        case "close": return conductorClose(ctx, deps);
        case "wake": return conductorWake(ctx, deps);
        case "wave-done": return conductorWaveDone(ctx, deps, { prConfirmed: command.prConfirmed === true });
        case "check": return conductorCheck(ctx, deps);
    }
}
// --- §F host deps ---------------------------------------------------------------------
const INSTALL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
/** `az repos pr show` statuses as the `gh` states `waveDoneAt` is judged by. */
const AZ_STATE = new Map([["completed", "MERGED"], ["active", "OPEN"], ["abandoned", "CLOSED"]]);
const toolWhy = (r) => firstLine(String(r.stderr ?? "") || String(r.stdout ?? "") || String(r.error ?? `exit ${r.status}`));
/** `gh pr view <pr> --json state`; a failure → its first error line. */
function ghPrState(pr, cwd) {
    const r = spawnSync("gh", ["pr", "view", String(pr), "--json", "state"], { cwd, encoding: "utf8" });
    if (r.status === 0) {
        try {
            const state = JSON.parse(r.stdout).state;
            if (typeof state === "string")
                return { ok: true, state };
        }
        catch { /* falls through to the failure below */ }
    }
    return { ok: false, why: toolWhy(r) };
}
/**
 * `az repos pr show --id <pr> ... --output tsv`, mapped to a `gh` state.
 * Any other output is a state that cannot be read.
 */
function azPrState(pr, cwd) {
    const args = ["repos", "pr", "show", "--id", String(pr), "--detect", "true", "--query", "status", "--output", "tsv"];
    const r = spawnSync("az", args, { cwd, encoding: "utf8" });
    if (r.status !== 0)
        return { ok: false, why: toolWhy(r) };
    const status = firstLine(r.stdout);
    const state = AZ_STATE.get(status);
    return state !== undefined ? { ok: true, state } : { ok: false, why: status === "" ? "exit 0" : status };
}
/** Real seams: iTerm2, gh / az, fanout.mjs, the real launcher and checks. */
export function createConductorHostDeps() {
    const err = (line) => { process.stderr.write(`${line}\n`); };
    const git = (args, cwd) => {
        const r = spawnSync("git", args, { cwd, encoding: "utf8" });
        return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
    };
    return {
        driver: createItermDriver(),
        clock: { now: () => Date.now(), sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
        git,
        prState: (pr, cwd, host) => (host === "azure-devops" ? azPrState(pr, cwd) : ghPrState(pr, cwd)),
        prHost: (primary, run) => resolveConductorPrHost(primary, git, run),
        handoffCheck: (manifestAbs, primary) => spawnSync(process.execPath, [path.join(INSTALL_ROOT, "scripts", "fanout.mjs"), "handoff", "--check", manifestAbs], {
            cwd: primary, stdio: ["ignore", "inherit", "inherit"],
        }).status ?? 1,
        closeFinished: async (manifestAbs) => {
            const launch = createHostDeps();
            const ctx = resolveLaunchContext(manifestAbs, launch.git);
            if ("error" in ctx) {
                launch.err(`lane-launch: ${ctx.error}`);
                return 1;
            }
            return runLaneLaunch(ctx, launch, { closeFinished: true });
        },
        launcherChecks: (primary) => launcherRefusals(primary, createHostDeps()),
        out: (line) => { process.stdout.write(`${line}\n`); },
        err,
        now: () => new Date(),
    };
}
//# sourceMappingURL=conductor.js.map