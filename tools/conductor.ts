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
import {
  loadConfig, resolveWaveDoneAt, type WaveDoneAt, type WorkspaceArtifactsMode, type WorkspaceConfig,
  type WorkspaceKnowledgeMode,
} from "./config.js";
import { isManifestClosed, parseManifest, type DispatchableLane } from "./fanout-manifest.js";
import {
  OUT as LAUNCH_OUT, WAKE_LINE, closeWindow, createHostDeps, createItermDriver, hostRefusals, launchCommand,
  oldSlashLine, parseMailboxMessages, resolveLaunchContext, runLaneLaunch, sendText, startSession, type Clock,
  type GitRunner, type LaunchDeps, type MailboxMessage, type WindowDriver,
} from "./lane-launch.js";
import { HISTORY_BUCKET_RE, resolveLaneName } from "./lane-paths.js";
import { prHostNotSetHint, resolvePrHost, type PrHostResolution } from "./pr-host.js";

// --- §A constants, output lines, state shape -----------------------------------

export const CONDUCTOR_STATE_FILE = "agc-conductor.json";
export const CONDUCTOR_MAILBOX_DIR = "agc-conductor";
export const CONDUCTOR_STATE_VERSION = 1;
export const INTEGRATOR_SLASH_LINE = oldSlashLine("integrator");
export const CONDUCTOR_SLASH_LINE = oldSlashLine("conductor");
export const CONDUCTOR_USAGE =
  "usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | close | wake | wave-done [--pr-confirmed] | check";
export const fanoutLine = (record: string): string => `fan-out ${record}`;
export const takeoverLine = (manifest: string, n: number): string => `接手 ${manifest}，開始第 ${n} 波次`;
/** Sent to a fresh conductor session after the `conductor` slash line; `n` is the wave just closed. */
export const conductorTakeoverLine = (manifest: string, n: number): string => `接手調節 ${manifest}，第 ${n} 波次已關閉`;

export const CONDUCTOR_STEPS = ["opening", "integrator-open", "wave-closed", "integrator-gone", "done"] as const;
export type ConductorStep = (typeof CONDUCTOR_STEPS)[number];

export interface ConductorState {
  version: 1;
  /** Discussion record of the first wave, primary-relative; null when the run started from `open --manifest`. */
  record: string | null;
  /** Fan-out manifest, primary-relative; null until the first met wave-done report names it. */
  manifest: string | null;
  wave: number;
  windowId: string | null;
  step: ConductorStep;
  /** `to-lane.md` message count when the current integrator opened; older messages never count as its report. */
  reportFloor: number;
  /** The run's target branch; a state file written before this field existed reads as `main`. */
  target: string;
  /** The conductor window the script opened most recently; null when the script did not open the current conductor. */
  conductorWindowId: string | null;
  /** The conductor window the next wave-done run at `wave-closed` closes; null when none. */
  previousConductorWindowId: string | null;
  /** True only while a reminder to close a conductor window the script did not open is still owed to the human. */
  conductorReminderDue: boolean;
  updatedAt: string;
}

/** The three conductor-window fields; a state file written before them reads as null, null, false. */
export type ConductorWindowFields = Pick<ConductorState, "conductorWindowId" | "previousConductorWindowId" | "conductorReminderDue">;

const DASH = "—";

/** Fixes for the two launcher reasons whose text names none; the other reasons already end with their own. */
const LAUNCHER_FIX: ReadonlyMap<string, string> = new Map([
  [LAUNCH_OUT.refusedTier, '; fix: the human sets "cutApprovalAutoTier": { "manifest": true } in .current/.config.json — the conductor never sets it'],
  [LAUNCH_OUT.refusedIterm, "; fix: install iTerm2 — the launcher opens lane windows only there"],
]);
const orDash = (v: string | null | undefined): string => v ?? DASH;

export const CONDUCTOR_OUT = {
  opened: (n: number, id: string) => `opened integrator — wave ${n}, window ${id}`,
  closed: (id: string) => `closed integrator — window ${id}`,
  notClosed: (id: string) => `not closed integrator — window ${id}`,
  woken: (id: string) => `woken integrator — window ${id}`,
  unmet: (n: number, fact: string) => `wave ${n} not done — ${fact}; integrator kept open`,
  allDone: (manifest: string) => `all waves done — ${manifest}`,
  conductorOpened: (id: string) => `opened conductor — window ${id}; this conductor stops now`,
  conductorClosed: (id: string) => `closed conductor — window ${id}`,
  conductorNotClosed: (id: string) => `not closed conductor — window ${id}; close it by hand`,
  conductorReminder: "close the earlier conductor's window by hand — the conductor script did not open it",
  conductorNotOpened: (why: string) => `conductor not opened — ${why}; open a conductor session by hand`,
  skipped: (n: number) => `wave ${n} skipped — every lane has a finish record`,
  closedManifest: (manifest: string) => `manifest closed — ${manifest}; no later wave opened`,
  gone: (n: number, what: string, id: string) => `integrator gone — wave ${n} of ${what}, window ${id}; no new window opened`,
  ok: (n: number, id: string) => `integrator alive — wave ${n}, window ${id}`,
  unknown: (n: number, id: string) =>
    `integrator window unknown — wave ${n}, window ${id}; the window check timed out, checking again at the next watch`,
  waiting: (id: string, seq: string, question: string) => `integrator waiting for an answer — window ${id}, to-lane#${seq}: ${question}`,
  factPr: (pr: number, state: string, waveDoneAt: WaveDoneAt) =>
    `pull request #${pr} is ${state}, waveDoneAt ${waveDoneAt} needs ${waveDoneAt === "pr-open" ? "OPEN/MERGED" : "MERGED"}`,
  factHandoff: (manifest: string, code: number) => `fanout.mjs handoff --check ${manifest} exited ${code}`,
  factReport: (n: number | string, manifest: string, pr: number | string) =>
    `the wave-done report does not read "wave ${n} of ${manifest}, pull request #${pr}"`,
  replyUnmet: (n: number, facts: string[]) => `Wave ${n} is not done yet: ${facts.join("; ")}. Fix it and send the wave-done report again.`,
  stateLine,
  refused: (reason: string) => `conductor: refused — ${reason}`,
  refusedOpen: (id: string) => `an integrator is already open — window ${id}; close it first`,
  refusedNoWindow: "no integrator window is recorded",
  refusedWindowGone: (id: string) => `integrator window ${id} does not exist`,
  refusedStart: (id: string, why: string) => `integrator window ${id}: ${why}`,
  refusedStep: (step: string) => `wave-done needs step integrator-open or wave-closed, not ${step}`,
  refusedNotRepo: (dir: string) => `${dir} is not inside a git repository`,
  refusedNotOnTarget: (key: string, branch: string) => `${key} is not on origin/${branch}`,
  refusedNotInPrimary: (key: string) => `${key} is not in the primary checkout`,
  refusedFetch: (branch: string, why: string) => `git fetch origin ${branch} failed: ${why}`,
  refusedLauncher: (reason: string) => `the lane launcher would refuse: ${reason}${LAUNCHER_FIX.get(reason) ?? ""}`,
  targetGiven: (branch: string) => `target ${branch} (given)`,
  targetOriginDefault: (branch: string) => `target ${branch} (origin default branch)`,
  targetFallback: (why: string) => `target main (default ${DASH} origin default branch not found: ${why})`,
  targetManifest: (branch: string) => `target ${branch} (manifest)`,
  factTarget: (manifestTarget: string, runTarget: string) =>
    `manifest target ${manifestTarget} differs from the run's target ${runTarget}`,
  prUnverifiable: (pr: number, why: string) =>
    `pull request #${pr} state cannot be verified (${why}) ${DASH} ask the human; once they confirm it, run conductor.mjs wave-done --pr-confirmed`,
  prHostUnknown: (originHost: string) => `pull-request host unknown (origin ${originHost})`,
  prHostNone: "prHost none",
  prConfirmed: (pr: number) => `pull request #${pr} taken as confirmed by the human (--pr-confirmed)`,
  refusedNoRemote: (record: string) =>
    `no origin remote (prHost none): the conductor does not support this workspace yet; open a session with the integrator prompt and type fan-out ${record} ${DASH} the integrator runs the lane launcher itself`,
};

export function stateLine(state: ConductorState | undefined, paths: ConductorPaths): string {
  const s = state;
  return `conductor: manifest ${orDash(s?.manifest)} record ${orDash(s?.record)} wave ${s?.wave ?? 0} window ${orDash(s?.windowId)} ` +
    `step ${s?.step ?? "none"} mailbox ${paths.mailboxDir}`;
}

// --- §A seams ---------------------------------------------------------------------

export type PrStateResult = { ok: true; state: string } | { ok: false; why: string };

/** A pull-request host the conductor has a tool for. */
export type PrToolHost = "github" | "azure-devops";

export interface ConductorDeps {
  driver: WindowDriver;
  clock: Clock;
  git: GitRunner;
  /** The PR state in `cwd`, read with the host's tool (gh or az). */
  prState: (pr: number, cwd: string, host: PrToolHost) => PrStateResult;
  /** `resolvePrHost` over the run's config and the primary's origin. */
  prHost: (primary: string, run: ConductorRun) => PrHostResolution;
  /** `fanout.mjs handoff --check <manifestAbs>` in `primary`; its exit code. */
  handoffCheck: (manifestAbs: string, primary: string) => number;
  /** The launcher's close-finished run for the manifest; its exit code. */
  closeFinished: (manifestAbs: string) => Promise<number>;
  /** The lane launcher's config and host refusal reasons for `primary`, in its order and text; [] when all pass. */
  launcherChecks: (primary: string) => string[];
  out: (line: string) => void;
  err: (line: string) => void;
  now: () => Date;
}

// --- §B context, state file, mailbox ----------------------------------------------

export interface ConductorPaths { state: string; mailboxDir: string; toLane: string; toIntegrator: string }
export interface ConductorContext { primary: string; gitCommonDir: string }

const realOr = (p: string): string => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const firstLine = (s: string): string => s.trim().split("\n")[0] ?? "";
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strOrNull = (v: unknown): boolean => v === null || typeof v === "string";

/** Same two git calls as resolveLaunchContext, from `cwd`. */
export function resolveConductorContext(cwd: string, git: GitRunner): ConductorContext | { error: string } {
  const notRepo = { error: CONDUCTOR_OUT.refusedNotRepo(cwd) };
  const list = git(["worktree", "list", "--porcelain"], cwd);
  const line = list.status === 0 ? list.stdout.split("\n").find((l) => l.startsWith("worktree ")) : undefined;
  if (line === undefined) return notRepo;
  const primary = line.slice("worktree ".length);
  const common = git(["rev-parse", "--git-common-dir"], primary);
  if (common.status !== 0) return notRepo;
  return { primary, gitCommonDir: realOr(path.resolve(primary, common.stdout.trim())) };
}

export function conductorPaths(gitCommonDir: string): ConductorPaths {
  const mailboxDir = path.join(gitCommonDir, CONDUCTOR_MAILBOX_DIR);
  return {
    state: path.join(gitCommonDir, CONDUCTOR_STATE_FILE),
    mailboxDir,
    toLane: path.join(mailboxDir, "to-lane.md"),
    toIntegrator: path.join(mailboxDir, "to-integrator.md"),
  };
}

/** The state as stored: a file written before the target branch or the conductor-window fields existed lacks them. */
type StoredState = Omit<ConductorState, "target" | keyof ConductorWindowFields> & { target?: string } & Partial<ConductorWindowFields>;

function isStoredState(v: unknown): v is StoredState {
  return isObj(v) && v.version === CONDUCTOR_STATE_VERSION && strOrNull(v.record) && strOrNull(v.manifest) &&
    Number.isInteger(v.wave) && strOrNull(v.windowId) && (CONDUCTOR_STEPS as readonly unknown[]).includes(v.step) &&
    Number.isInteger(v.reportFloor) && typeof v.updatedAt === "string" &&
    (v.target === undefined || (typeof v.target === "string" && v.target !== "")) &&
    (v.conductorWindowId === undefined || strOrNull(v.conductorWindowId)) &&
    (v.previousConductorWindowId === undefined || strOrNull(v.previousConductorWindowId)) &&
    (v.conductorReminderDue === undefined || typeof v.conductorReminderDue === "boolean");
}

/** The conductor-window fields of a recorded run; none recorded → null, null, false. */
function conductorWindowFields(state: Partial<ConductorWindowFields> | undefined): ConductorWindowFields {
  return {
    conductorWindowId: state?.conductorWindowId ?? null,
    previousConductorWindowId: state?.previousConductorWindowId ?? null,
    conductorReminderDue: state?.conductorReminderDue ?? false,
  };
}

/** Absent file → no run recorded; anything unreadable is refused, never overwritten. */
export function readConductorState(file: string): { ok: true; state: ConductorState | undefined } | { ok: false; error: string } {
  if (!fs.existsSync(file)) return { ok: true, state: undefined };
  const bad = { ok: false as const, error: `the conductor state ${file} does not parse; move it aside` };
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(file, "utf8")); } catch { return bad; }
  return isStoredState(raw) ? { ok: true, state: { ...raw, target: raw.target ?? DEFAULT_TARGET, ...conductorWindowFields(raw) } } : bad;
}

export function writeConductorState(file: string, state: ConductorState): void {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`);
  fs.renameSync(tmp, file);
}

export function ensureConductorMailbox(paths: ConductorPaths): void {
  fs.mkdirSync(paths.mailboxDir, { recursive: true });
  for (const f of [paths.toLane, paths.toIntegrator]) fs.writeFileSync(f, "", { flag: "a" });
}

/** Primary-relative, `/`-separated key of `p` (realpath on both sides). */
export function toPrimaryKey(primary: string, p: string): string {
  return path.relative(realOr(primary), realOr(p)).split(path.sep).join("/");
}

const readText = (file: string): string => { try { return fs.readFileSync(file, "utf8"); } catch { return ""; } };

// --- §B2 target-branch and primary-checkout reads ----------------------------------
// The integrator switches the shared primary checkout between branches, so a tracked file is read from
// origin/<target> after a fetch, never from the working tree. A file git does not track in this workspace (the
// manifest under `"knowledge": "local"`, a file under `.current/` under `"artifacts": "local"`) exists only in the
// primary checkout, where branch switches never change it, so it is read there. Neither side falls back to the other.

export const DEFAULT_TARGET = "main";
const CONFIG_KEY = ".current/.config.json";

/** The run a read belongs to: its target branch and the primary checkout's working-tree config. */
export interface ConductorRun {
  target: string;
  config: { artifacts?: WorkspaceArtifactsMode; knowledge?: WorkspaceKnowledgeMode };
}

export type ConductorReadSide = "primary" | "target";

/** The run for `target`, with the config read the way the lane launcher reads it. */
export function conductorRun(primary: string, target: string): ConductorRun {
  return { target, config: loadConfig(primary) };
}

/**
 * The reasons the lane launcher would refuse a run from `primary` before reading any manifest: the tier, then the
 * host checks for the primary checkout alone. Reads only; it never changes a setting.
 */
export function launcherRefusals(primary: string, host: Pick<LaunchDeps, "itermInstalled" | "host">): string[] {
  // The launcher exports its tier text but not the predicate alone (that sits with the manifest checks), so the
  // one-line predicate is restated here over the same working-tree config read.
  const tier = loadConfig(primary).cutApprovalAutoTier?.manifest !== true ? [LAUNCH_OUT.refusedTier] : [];
  return [...tier, ...hostRefusals({ primary, laneWorktrees: [] }, host)];
}

const gitWhy = (stderr: string, status: number): string => {
  const line = stderr.split("\n")[0] ?? "";
  return line.trim() === "" ? `exit ${status}` : line;
};

/** `git fetch -q -- origin <branch>` in primary; the refusal reason when it fails. */
export function fetchOriginTarget(primary: string, git: GitRunner, branch: string): { ok: true } | { ok: false; why: string } {
  // `--` ends option parsing: a branch from a manifest, the state or the server may start with `-`.
  const r = git(["fetch", "-q", "--", "origin", branch], primary);
  if (r.status === 0) return { ok: true };
  return { ok: false, why: gitWhy(r.stderr, r.status) };
}

/** The branch `git ls-remote --symref origin HEAD` names, asked of the server; `main` with the reason otherwise. */
export function resolveOriginDefault(primary: string, git: GitRunner): { branch: string; line: string } {
  const r = git(["ls-remote", "--symref", "origin", "HEAD"], primary);
  if (r.status !== 0) return { branch: DEFAULT_TARGET, line: CONDUCTOR_OUT.targetFallback(gitWhy(r.stderr, r.status)) };
  const m = /^ref: refs\/heads\/(\S+)\tHEAD$/m.exec(r.stdout);
  return m ? { branch: m[1], line: CONDUCTOR_OUT.targetOriginDefault(m[1]) } : { branch: DEFAULT_TARGET, line: CONDUCTOR_OUT.targetFallback("origin names no HEAD") };
}

/** Normalised primary-relative key, or undefined when it is empty or leaves the primary. */
function insideKey(key: string): string | undefined {
  if (key === "" || path.isAbsolute(key) || path.posix.isAbsolute(key)) return undefined;
  const k = path.posix.normalize(key).replace(/\/+$/, "");
  return k === "" || k === "." || k === ".." || k.startsWith("../") ? undefined : k;
}

/** Where a key is read: the primary checkout when git does not track it under the run's config, else the target. */
export function conductorReadSide(key: string, run: ConductorRun): ConductorReadSide {
  const underCurrent = key === ".current" || key.startsWith(".current/");
  const local = underCurrent ? run.config.artifacts === "local" : run.config.knowledge === "local";
  return local ? "primary" : "target";
}

/** Text of a primary-relative file on its side; undefined when absent there, a directory, or outside the primary. */
export function readConductorFile(primary: string, key: string, git: GitRunner, run: ConductorRun): string | undefined {
  const k = insideKey(key);
  if (k === undefined) return undefined;
  if (conductorReadSide(k, run) === "primary") {
    const abs = path.join(primary, k);
    try { return fs.statSync(abs).isFile() ? fs.readFileSync(abs, "utf8") : undefined; } catch { return undefined; }
  }
  // `cat-file blob` fails on a tree, so a directory reads as absent.
  const r = git(["cat-file", "blob", `origin/${run.target}:${k}`], primary);
  return r.status === 0 ? r.stdout : undefined;
}

/** Sorted entry names (files and directories) of a primary-relative directory on its side; [] when absent. */
export function listConductorDir(primary: string, dir: string, git: GitRunner, run: ConductorRun): string[] {
  const k = insideKey(dir);
  if (k === undefined) return [];
  if (conductorReadSide(k, run) === "primary") {
    try { return fs.readdirSync(path.join(primary, k)).sort(); } catch { return []; }
  }
  const prefix = `${k}/`;
  const r = git(["ls-tree", "-z", "--name-only", `origin/${run.target}`, "--", prefix], primary);
  if (r.status !== 0) return [];
  return r.stdout.split("\0").filter((l) => l.startsWith(prefix)).map((l) => l.slice(prefix.length))
    .filter((n) => n !== "" && !n.includes("/")).sort();
}

/** `read` over a temp workspace holding the run's config text, if any. */
function withRunConfig<T>(primary: string, git: GitRunner, run: ConductorRun, read: (workspace: string) => T): T {
  const text = readConductorFile(primary, CONFIG_KEY, git, run);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "agc-conductor-config-"));
  try {
    if (text !== undefined) {
      fs.mkdirSync(path.join(tmp, ".current"), { recursive: true });
      fs.writeFileSync(path.join(tmp, CONFIG_KEY), text);
    }
    return read(tmp);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

/** `resolveWaveDoneAt` over the run's config; none there → the default. */
export function resolveConductorWaveDoneAt(primary: string, git: GitRunner, run: ConductorRun): { waveDoneAt: WaveDoneAt; rejected?: unknown } {
  return withRunConfig(primary, git, run, resolveWaveDoneAt);
}

/** `resolvePrHost` over the run's config; none there → origin decides. */
export function resolveConductorPrHost(primary: string, git: GitRunner, run: ConductorRun): PrHostResolution {
  const config: WorkspaceConfig = withRunConfig(primary, git, run, loadConfig);
  return resolvePrHost(primary, config, git);
}

// --- §C report parser and fact decision -------------------------------------------

const FIRST_ITEM_PREFIX = "- 做了什麼：";
const FIRST_ITEM_RE = /^- 做了什麼：wave (\d+) of (\S+), pull request #(\d+(?:, #\d+)*)\s*$/;

export interface WaveDoneReport { index: number; seq: string | undefined; wave: number; manifest: string; prs: number[] }

/** The first item's wave, manifest and pull requests: report order, a repeated number kept once. */
export function parseWaveDoneFirstItem(body: string): { wave: number; manifest: string; prs: number[] } | undefined {
  const line = body.split(/\r?\n/).map((l) => l.trim()).find((l) => l.startsWith(FIRST_ITEM_PREFIX));
  const m = line === undefined ? null : FIRST_ITEM_RE.exec(line);
  if (!m) return undefined;
  const wave = Number(m[1]);
  const listed = m[3].split(", #").map(Number);
  if (!Number.isSafeInteger(wave) || !listed.every((pr) => Number.isSafeInteger(pr))) return undefined;
  return { wave, manifest: m[2], prs: [...new Set(listed)] };
}

const isWaveDone = (msg: MailboxMessage): boolean =>
  msg.headers.type?.trim() === "report" && (msg.headers.re ?? "").trim().startsWith("wave-done");

/** The newest wave-done report at index >= floor. */
export function findWaveDoneReport(messages: MailboxMessage[], floor: number): { index: number; msg: MailboxMessage } | undefined {
  for (let i = messages.length - 1; i >= Math.max(0, floor); i--) {
    if (isWaveDone(messages[i])) return { index: i, msg: messages[i] };
  }
  return undefined;
}

/** Every `type: question` message at index >= floor, in file order, as the waiting-line fields. */
export function findQuestions(messages: MailboxMessage[], floor: number): { seq: string; question: string }[] {
  const out: { seq: string; question: string }[] = [];
  for (let i = Math.max(0, floor); i < messages.length; i++) {
    const msg = messages[i];
    if (msg.headers.type?.trim() !== "question") continue;
    const question = msg.body.replace(/\s+/g, " ").trim();
    out.push({ seq: msg.headers.seq?.trim() ?? String(i + 1), question: question === "" ? DASH : question });
  }
  return out;
}

export function hasWaveDoneReport(messages: MailboxMessage[], floor: number): boolean {
  return findWaveDoneReport(messages, floor) !== undefined;
}

export function prFactMet(state: string, waveDoneAt: WaveDoneAt): boolean {
  return state === "MERGED" || (waveDoneAt === "pr-open" && state === "OPEN");
}

/** Smallest 波次 above `wave` among the manifest's dispatchable lanes. */
export function nextWave(manifestText: string, wave: number): number | undefined {
  const later = parseManifest(manifestText).dispatchable.map((l) => l.wave).filter((w): w is number => w !== undefined && w > wave);
  return later.length === 0 ? undefined : Math.min(...later);
}

/** 波次 above `wave` among the manifest's dispatchable lanes, ascending, each with its lanes. */
export function laterWaves(manifestText: string, wave: number): { wave: number; lanes: DispatchableLane[] }[] {
  const byWave = new Map<number, DispatchableLane[]>();
  for (const l of parseManifest(manifestText).dispatchable) {
    if (l.wave === undefined || l.wave <= wave) continue;
    byWave.set(l.wave, [...(byWave.get(l.wave) ?? []), l]);
  }
  return [...byWave.entries()].sort(([a], [b]) => a - b).map(([w, lanes]) => ({ wave: w, lanes }));
}

/** The lane id and the name `agc feature finish` derives from the branch slug, as the lane launcher names records. */
const recordNames = (lane: DispatchableLane): string[] => [lane.lane, resolveLaneName(lane.branch.replace(/^feat\//, ""))];

/** Entry names across the run's `.current/history/<YYYY-MM>/` buckets, read on the side the run reads them. */
export function finishRecordNames(primary: string, git: GitRunner, run: ConductorRun): Set<string> {
  const names = new Set<string>();
  for (const bucket of listConductorDir(primary, ".current/history", git, run).filter((b) => HISTORY_BUCKET_RE.test(b))) {
    for (const n of listConductorDir(primary, `.current/history/${bucket}`, git, run)) names.add(n);
  }
  return names;
}

const formatUtcSecond = (d: Date): string => d.toISOString().replace(/\.\d{3}Z$/, "Z");

/** Same block format as `mailbox-watch.mjs --send`, with `from: conductor`, `type: reply`, `hop: —`. */
export function appendConductorReply(file: string, input: { re: string; body: string; time: Date }): void {
  const existing = readText(file);
  let max = 0;
  for (const m of parseMailboxMessages(existing)) {
    const n = Number.parseInt(m.headers.seq ?? "", 10);
    if (Number.isInteger(n) && n > max) max = n;
  }
  const block = `--- msg\nseq: ${max + 1}\nfrom: conductor\ntype: reply\nre: ${input.re}\ntime: ${formatUtcSecond(input.time)}\nhop: ${DASH}\n---\n${input.body}\n`;
  const sep = existing === "" ? "" : existing.endsWith("\n") ? "\n" : "\n\n";
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, sep + block, "utf8");
}

// --- §D commands --------------------------------------------------------------------

/** `branch` is the `--target` the human gave; absent → the origin's default branch, else `main`. */
export type OpenTarget = { record: string; branch?: string } | { manifest: string; wave: number };

type Loaded = { ok: true; paths: ConductorPaths; state: ConductorState | undefined } | { ok: false };

function load(ctx: ConductorContext, deps: ConductorDeps): Loaded {
  const paths = conductorPaths(ctx.gitCommonDir);
  const r = readConductorState(paths.state);
  if (!r.ok) {
    deps.err(CONDUCTOR_OUT.refused(r.error));
    return { ok: false };
  }
  return { ok: true, paths, state: r.state };
}

function save(paths: ConductorPaths, deps: ConductorDeps, state: Omit<ConductorState, "updatedAt" | "version">): ConductorState {
  const full: ConductorState = { version: CONDUCTOR_STATE_VERSION, ...state, updatedAt: deps.now().toISOString() };
  writeConductorState(paths.state, full);
  return full;
}

const isOpenStep = (step: ConductorStep): boolean => step === "opening" || step === "integrator-open";

/** One CLI command's host resolver over `deps.prHost`. */
type HostLookup = (run: ConductorRun) => PrHostResolution;

/**
 * A HostLookup that prints hint.not-set at most once per command, and only
 * for a detected host: `agc init --pr-host` cannot record `unknown`.
 */
function hostLookup(ctx: ConductorContext, deps: ConductorDeps): HostLookup {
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
function preFetchTarget(target: OpenTarget, state: ConductorState | undefined): string {
  if (state !== undefined) return state.target;
  if ("record" in target) return target.branch ?? DEFAULT_TARGET;
  return parseManifest(readText(target.manifest)).target ?? DEFAULT_TARGET;
}

/**
 * The run's target branch for `open`: `open --record` chooses it (printed); `open --manifest` keeps a recorded
 * run's target silently, else takes the manifest's `target:` line, `main` without it (printed).
 */
function openTargetBranch(ctx: ConductorContext, deps: ConductorDeps, target: OpenTarget, state: ConductorState | undefined): string {
  if ("record" in target) {
    const chosen = target.branch !== undefined
      ? { branch: target.branch, line: CONDUCTOR_OUT.targetGiven(target.branch) }
      : resolveOriginDefault(ctx.primary, deps.git);
    deps.out(chosen.line);
    return chosen.branch;
  }
  if (state !== undefined) return state.target;
  const branch = parseManifest(readText(target.manifest)).target ?? DEFAULT_TARGET;
  deps.out(CONDUCTOR_OUT.targetManifest(branch));
  return branch;
}

export async function conductorOpen(ctx: ConductorContext, deps: ConductorDeps, target: OpenTarget): Promise<number> {
  return openWith(ctx, deps, target, hostLookup(ctx, deps));
}

/**
 * `open` with the command's host lookup.
 * Host none is refused before the launcher pre-check and any fetch: R8
 * defers a workspace with no remote to the integrator route.
 */
async function openWith(ctx: ConductorContext, deps: ConductorDeps, target: OpenTarget, lookup: HostLookup): Promise<number> {
  const l = load(ctx, deps);
  if (!l.ok) return 1;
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
    for (const reason of launcherReasons) deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedLauncher(reason)));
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
async function liveWindow(ctx: ConductorContext, deps: ConductorDeps): Promise<{ paths: ConductorPaths; state: ConductorState; id: string } | undefined> {
  const l = load(ctx, deps);
  if (!l.ok) return undefined;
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

export async function conductorClose(ctx: ConductorContext, deps: ConductorDeps): Promise<number> {
  const w = await liveWindow(ctx, deps);
  if (w === undefined) return 1;
  if ((await closeWindow(deps.driver, deps.clock, w.id)) !== "closed") {
    deps.err(CONDUCTOR_OUT.notClosed(w.id));
    return 1;
  }
  const { version: _v, updatedAt: _u, ...rest } = w.state;
  save(w.paths, deps, rest);
  deps.out(CONDUCTOR_OUT.closed(w.id));
  return 0;
}

export async function conductorWake(ctx: ConductorContext, deps: ConductorDeps): Promise<number> {
  const w = await liveWindow(ctx, deps);
  if (w === undefined) return 1;
  await sendText(deps.driver, deps.clock, w.id, WAKE_LINE);
  deps.out(CONDUCTOR_OUT.woken(w.id));
  return 0;
}

export function conductorState(ctx: ConductorContext, deps: ConductorDeps): number {
  const l = load(ctx, deps);
  if (!l.ok) return 1;
  deps.out(stateLine(l.state, l.paths));
  return 0;
}

/** Key and text of a report's manifest when it names a file inside primary that the run can read. */
function manifestIn(primary: string, git: GitRunner, run: ConductorRun, named: string): { key: string; text: string } | undefined {
  if (path.isAbsolute(named)) return undefined;
  const key = toPrimaryKey(primary, path.resolve(primary, named));
  const text = readConductorFile(primary, key, git, run);
  return text === undefined ? undefined : { key, text };
}

/** `--pr-confirmed`: the human confirmed the wave's pull requests in this session. */
export interface WaveDoneOptions { prConfirmed?: boolean }

/** The PR fact: met, unmet (its fact line), or unverifiable (why). */
type PrFact = { met: true } | { met: false; fact: string } | { unverifiable: string };

function judgePr(ctx: ConductorContext, deps: ConductorDeps, lookup: HostLookup, run: ConductorRun, pr: number, waveDoneAt: WaveDoneAt): PrFact {
  const host = lookup(run);
  if (host.host === "none") return { unverifiable: CONDUCTOR_OUT.prHostNone };
  if (host.host === "unknown") return { unverifiable: CONDUCTOR_OUT.prHostUnknown(orDash(host.originHost)) };
  const r = deps.prState(pr, ctx.primary, host.host);
  if (!r.ok) return { unverifiable: r.why };
  return prFactMet(r.state, waveDoneAt) ? { met: true } : { met: false, fact: CONDUCTOR_OUT.factPr(pr, r.state, waveDoneAt) };
}

/**
 * Checks the wave-done report; closes the integrator when every fact holds.
 * A PR state it cannot read goes to the human, never to the integrator,
 * which cannot fix it: no reply for it, the integrator stays open.
 */
export async function conductorWaveDone(ctx: ConductorContext, deps: ConductorDeps, options: WaveDoneOptions = {}): Promise<number> {
  const lookup = hostLookup(ctx, deps);
  const l = load(ctx, deps);
  if (!l.ok) return 1;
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
  let firstPlan: WavePlan | undefined;
  if (state.step !== "wave-closed") {
    const messages = parseMailboxMessages(readText(paths.toLane));
    const found = findWaveDoneReport(messages, state.reportFloor);
    const parsed = found === undefined ? undefined : parseWaveDoneFirstItem(found.msg.body);
    const re = found === undefined ? `wave-done ${n}` : `to-lane#${found.msg.headers.seq?.trim() ?? found.index + 1}`;
    const unmet = (facts: string[]): number => {
      appendConductorReply(paths.toIntegrator, { re, body: CONDUCTOR_OUT.replyUnmet(n, facts), time: deps.now() });
      for (const f of facts) deps.err(CONDUCTOR_OUT.unmet(n, f));
      return 1;
    };
    const reportFact = CONDUCTOR_OUT.factReport(n, manifest ?? "<manifest>", "<number>");
    if (parsed === undefined) return unmet([reportFact]);
    const named = manifestIn(ctx.primary, deps.git, run, parsed.manifest);
    if (parsed.wave !== n || named === undefined || (manifest !== null && named.key !== manifest)) return unmet([reportFact]);
    manifest = named.key;
    const manifestAbs = path.join(ctx.primary, manifest);
    const resolved = resolveConductorWaveDoneAt(ctx.primary, deps.git, run);
    if (resolved.rejected !== undefined) deps.err(LAUNCH_OUT.waveDoneInvalid(resolved.rejected));
    const facts: string[] = [];
    const manifestTarget = parseManifest(named.text).target ?? DEFAULT_TARGET;
    if (manifestTarget !== state.target) facts.push(CONDUCTOR_OUT.factTarget(manifestTarget, state.target));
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
      } else if (!pr.met) {
        facts.push(pr.fact);
      }
    }
    const code = deps.handoffCheck(manifestAbs, ctx.primary);
    if (code !== 0) facts.push(CONDUCTOR_OUT.factHandoff(manifest, code));
    if (facts.length > 0) return unmet(facts);
    if (unverifiable) return 1;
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
    if (firstPlan.open !== undefined) return handOver(ctx, deps, paths, closed, manifest, n);
  } else {
    await settlePreviousConductor(deps, paths);
  }
  if (manifest === null) {
    deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedStep(state.step)));
    return 1;
  }
  const manifestAbs = path.join(ctx.primary, manifest);
  await deps.closeFinished(manifestAbs);
  const plan = firstPlan ?? planAfterWave(ctx.primary, deps.git, run, manifest, n);
  if (plan.closedManifest) deps.out(CONDUCTOR_OUT.closedManifest(manifest));
  for (const w of plan.skipped) deps.out(CONDUCTOR_OUT.skipped(w));
  if (plan.open !== undefined) return openWith(ctx, deps, { manifest: manifestAbs, wave: plan.open }, lookup);
  const after = readConductorState(paths.state);
  const cur = after.ok && after.state ? after.state : state;
  const { version: _v, updatedAt: _u, ...rest } = cur;
  save(paths, deps, { ...rest, manifest, step: "done" });
  deps.out(CONDUCTOR_OUT.allDone(manifest));
  return 0;
}

/** What follows wave `n`: a closed manifest, the later waves skipped for their finish records, the wave to open. */
interface WavePlan { closedManifest: boolean; skipped: number[]; open: number | undefined }

/** The next-wave computation of `wave-done`, shared by the hand-over decision and the integrator open. */
function planAfterWave(primary: string, git: GitRunner, run: ConductorRun, manifest: string, n: number): WavePlan {
  const text = readConductorFile(primary, manifest, git, run) ?? "";
  const later = laterWaves(text, n);
  const plan: WavePlan = { closedManifest: false, skipped: [], open: undefined };
  if (later.length === 0) return plan;
  if (isManifestClosed(text)) return { ...plan, closedManifest: true };
  const recorded = finishRecordNames(primary, git, run);
  for (const w of later) {
    if (!w.lanes.every((l) => recordNames(l).some((r) => recorded.has(r)))) return { ...plan, open: w.wave };
    plan.skipped.push(w.wave);
  }
  return plan;
}

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e)) || "the window call failed";

/**
 * Opens a fresh conductor session for the next wave and ends this one's part. The three conductor-window fields
 * are saved right after the window opens, before any line reaches it, so a successor that starts at once finds them.
 * A window that does not open, or a prompt that does not start, leaves the run at wave-closed for a conductor the
 * human opens.
 */
async function handOver(ctx: ConductorContext, deps: ConductorDeps, paths: ConductorPaths, closed: ConductorState, manifest: string, n: number): Promise<number> {
  const { version: _v, updatedAt: _u, ...rest } = closed;
  const earlier = closed.conductorWindowId;
  const moved = { ...rest, previousConductorWindowId: earlier, conductorReminderDue: earlier === null };
  const fail = (why: string): number => {
    save(paths, deps, { ...moved, conductorWindowId: null });
    deps.err(CONDUCTOR_OUT.conductorNotOpened(why));
    return 1;
  };
  let id: string | undefined;
  try {
    id = await deps.driver.open(launchCommand(ctx.primary, "conductor"));
  } catch (e) {
    return fail(errText(e));
  }
  if (typeof id !== "string" || id === "") return fail("the window driver returned no window");
  save(paths, deps, { ...moved, conductorWindowId: id });
  let why: string | undefined;
  try {
    const started = await startSession(deps.driver, deps.clock, id, conductorTakeoverLine(manifest, n), "conductor");
    if (!started.ok) why = `conductor window ${id}: ${started.why}`;
  } catch (e) {
    why = `conductor window ${id}: ${errText(e)}`;
  }
  if (why !== undefined) {
    try { await closeWindow(deps.driver, deps.clock, id); } catch { /* the failure line still goes to the human */ }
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
async function settlePreviousConductor(deps: ConductorDeps, paths: ConductorPaths): Promise<void> {
  const r = readConductorState(paths.state);
  if (!r.ok || r.state === undefined) return;
  const { version: _v, updatedAt: _u, ...rest } = r.state;
  const prev = r.state.previousConductorWindowId;
  if (prev !== null) {
    if ((await closeWindow(deps.driver, deps.clock, prev)) === "closed") deps.out(CONDUCTOR_OUT.conductorClosed(prev));
    else deps.err(CONDUCTOR_OUT.conductorNotClosed(prev));
    save(paths, deps, { ...rest, previousConductorWindowId: null });
  } else if (r.state.conductorReminderDue) {
    deps.out(CONDUCTOR_OUT.conductorReminder);
    save(paths, deps, { ...rest, conductorReminderDue: false });
  }
}

/** The window probe of `check`: a timed-out call (`code` `ETIMEDOUT`) says nothing about the window, so it reads unknown; any other error propagates. */
async function probeWindow(deps: ConductorDeps, id: string): Promise<boolean | "unknown"> {
  try {
    return await deps.driver.exists(id);
  } catch (e) {
    if ((e as { code?: unknown } | null)?.code === "ETIMEDOUT") return "unknown";
    throw e;
  }
}

export async function conductorCheck(ctx: ConductorContext, deps: ConductorDeps): Promise<number> {
  const l = load(ctx, deps);
  if (!l.ok) return 1;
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

// --- §E CLI -------------------------------------------------------------------------

export type ConductorCommand =
  | { cmd: "state" } | { cmd: "close" } | { cmd: "wake" } | { cmd: "wave-done"; prConfirmed?: true } | { cmd: "check" }
  | { cmd: "open"; target: OpenTarget };

const BARE = new Set(["state", "close", "wake", "wave-done", "check"]);
const WAVE_RE = /^[1-9]\d*$/;

const OPEN_FLAGS = new Set(["--record", "--target", "--manifest", "--wave"]);

export function parseConductorArgv(argv: string[]): ConductorCommand | undefined {
  const [cmd, ...rest] = argv;
  if (cmd === undefined) return undefined;
  if (cmd === "wave-done" && rest.length === 1 && rest[0] === "--pr-confirmed") return { cmd, prConfirmed: true };
  if (BARE.has(cmd)) return rest.length === 0 ? ({ cmd } as ConductorCommand) : undefined;
  if (cmd !== "open" || rest.length === 0 || rest.length % 2 !== 0) return undefined;
  const flags = new Map<string, string>();
  for (let i = 0; i < rest.length; i += 2) {
    if (!OPEN_FLAGS.has(rest[i]) || flags.has(rest[i])) return undefined;
    flags.set(rest[i], rest[i + 1]);
  }
  const record = flags.get("--record");
  if (record !== undefined) {
    const branch = flags.get("--target");
    // A target starting with `-` would reach `git fetch` as an option.
    if (flags.size !== (branch === undefined ? 1 : 2) || record === "" || branch === "" || branch?.startsWith("-")) return undefined;
    return { cmd: "open", target: branch === undefined ? { record } : { record, branch } };
  }
  const manifest = flags.get("--manifest");
  const wave = flags.get("--wave");
  if (flags.size !== 2 || manifest === undefined || manifest === "" || wave === undefined || !WAVE_RE.test(wave)) return undefined;
  const n = Number(wave);
  return Number.isSafeInteger(n) ? { cmd: "open", target: { manifest, wave: n } } : undefined;
}

/** argv → exit code 0 / 1 / 2; exit-1 lines go to `deps.err`. */
export async function runConductorCli(argv: string[], deps: ConductorDeps, cwd: string): Promise<number> {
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
      } catch (e) {
        deps.err(`conductor: cannot read ${t.record}: ${firstLine((e as Error).message)}`);
        deps.err(CONDUCTOR_USAGE);
        return 2;
      }
      command = { cmd: "open", target: { ...t, record: abs } };
    } else {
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
const AZ_STATE: ReadonlyMap<string, string> = new Map([["completed", "MERGED"], ["active", "OPEN"], ["abandoned", "CLOSED"]]);

type Spawned = ReturnType<typeof spawnSync>;
const toolWhy = (r: Spawned): string =>
  firstLine(String(r.stderr ?? "") || String(r.stdout ?? "") || String(r.error ?? `exit ${r.status}`));

/** `gh pr view <pr> --json state`; a failure → its first error line. */
function ghPrState(pr: number, cwd: string): PrStateResult {
  const r = spawnSync("gh", ["pr", "view", String(pr), "--json", "state"], { cwd, encoding: "utf8" });
  if (r.status === 0) {
    try {
      const state = (JSON.parse(r.stdout) as { state?: unknown }).state;
      if (typeof state === "string") return { ok: true, state };
    } catch { /* falls through to the failure below */ }
  }
  return { ok: false, why: toolWhy(r) };
}

/**
 * `az repos pr show --id <pr> ... --output tsv`, mapped to a `gh` state.
 * Any other output is a state that cannot be read.
 */
function azPrState(pr: number, cwd: string): PrStateResult {
  const args = ["repos", "pr", "show", "--id", String(pr), "--detect", "true", "--query", "status", "--output", "tsv"];
  const r = spawnSync("az", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) return { ok: false, why: toolWhy(r) };
  const status = firstLine(r.stdout);
  const state = AZ_STATE.get(status);
  return state !== undefined ? { ok: true, state } : { ok: false, why: status === "" ? "exit 0" : status };
}

/** Real seams: iTerm2, gh / az, fanout.mjs, the real launcher and checks. */
export function createConductorHostDeps(): ConductorDeps {
  const err = (line: string): void => { process.stderr.write(`${line}\n`); };
  const git: GitRunner = (args, cwd) => {
    const r = spawnSync("git", args, { cwd, encoding: "utf8" });
    return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
  };
  return {
    driver: createItermDriver(),
    clock: { now: () => Date.now(), sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)) },
    git,
    prState: (pr, cwd, host) => (host === "azure-devops" ? azPrState(pr, cwd) : ghPrState(pr, cwd)),
    prHost: (primary, run) => resolveConductorPrHost(primary, git, run),
    handoffCheck: (manifestAbs, primary) =>
      spawnSync(process.execPath, [path.join(INSTALL_ROOT, "scripts", "fanout.mjs"), "handoff", "--check", manifestAbs], {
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
