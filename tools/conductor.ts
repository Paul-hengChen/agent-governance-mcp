import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { withFileLock } from "../guards/file-lock.js";
import {
  loadConfig, resolveLaunchOptions, resolveTicketDir, resolveWaveDoneAt, type LaunchWindowKind, type WaveDoneAt,
  type WindowLaunchOptions, type WorkspaceArtifactsMode, type WorkspaceConfig, type WorkspaceKnowledgeMode,
} from "./config.js";
import {
  EVENTS_OUT, formatUtcSecond, openConductorEvents, pathMarker, readQuestion, runStartedEvent, type ConductorEvent,
  type ConductorEventLog, type ListWaiting, type MailedQuestion, type QuestionSubject, type RefusedCommand, type ReplyAnswer,
} from "./conductor-events.js";
import { isManifestClosed, parseManifest, resolveWorktree, splitRow, type DispatchableLane } from "./fanout-manifest.js";
import { WAVE_TABLE_HEADER, parseWaveTable, type WaveTableRow } from "./fanout-waves.js";
import {
  OUT as LAUNCH_OUT, WAKE_LINE, WINDOW_DRIVER_SETTING, branchTip, closeWindow, createChosenDriver, createHostDeps, hasFinishRecord, heldLanes,
  hostRefusals, laneStoppedTickets, launchCommand, launchStatePaths, oldSlashLine, parseMailboxMessages, readLaunchState,
  readWindowFacts, resolveLaunchContext, runLaneLaunch, sendText, startSession, type Clock, type GitRunner, type LaunchDeps,
  type LaunchState, type MailboxMessage, type WindowDriver,
} from "./lane-launch.js";
import { HISTORY_BUCKET_RE, resolveLaneName } from "./lane-paths.js";
import { prHostNotSetHint, resolvePrHost, type PrHostResolution } from "./pr-host.js";
import { parseTicketFile } from "./ticket-file.js";
import {
  UNATTENDED_OUT, answerableQuestion, runUnattended, splitScenarioIds, storeFromOutside, type OutsideChoice, type ReplyRequest,
  type UnattendedCommand, type UnattendedContext,
} from "./unattended.js";

export const CONDUCTOR_STATE_FILE = "agc-conductor.json";
export const CONDUCTOR_MAILBOX_DIR = "agc-conductor";
export const CONDUCTOR_START_FILE = "agc-conductor-start.json";
export const CONDUCTOR_REPLIES_FILE = "agc-conductor-replies.json";
export const CONDUCTOR_STATE_VERSION = 1;
export const INTEGRATOR_SLASH_LINE = oldSlashLine("integrator");
export const CONDUCTOR_SLASH_LINE = oldSlashLine("conductor");
export const CONDUCTOR_USAGE =
  "usage: node scripts/conductor.mjs state | open (--record <record> [--target <branch>] | --manifest <manifest> --wave <n>) | precheck --record <record> [--target <branch>] | start --record <record> [--by <label>] | close | wake | wave-done [--pr-confirmed] | check | list [--ticket <id>] [--manifest <manifest>] | cap [--manifest <manifest>] | answer (--ratify | --overturn <n> --text <reply> | --ticket <id> --text <reply> | --accept <id> [--scenarios <ids>] --text <reply> | --topic <topic> --text <reply>) [--manifest <manifest>] | reply (--mail <n> (--recommended | --pick <token>) | (--ratify <n>[,<n>…] | --overturn <n> | --accept <id> [--scenarios <ids>]) [--manifest <manifest>]) [--by <label>] | take-answers [--manifest <manifest>] | record-of --ticket <id>";
export const fanoutLine = (record: string): string => `fan-out ${record}`;
export const takeoverLine = (manifest: string, n: number): string => `接手 ${manifest}，開始第 ${n} 波次`;
export const conductorTakeoverLine = (manifest: string, n: number): string => `接手調節 ${manifest}，第 ${n} 波次已關閉`;
export const conductorRepliesLine = (manifest: string): string => `接手調節 ${manifest}，有回覆待處理`;

export const CONDUCTOR_STEPS = ["opening", "integrator-open", "wave-closed", "integrator-gone", "done"] as const;
export type ConductorStep = (typeof CONDUCTOR_STEPS)[number];

export interface ConductorState {
  version: 1;
  record: string | null;
  manifest: string | null;
  wave: number;
  windowId: string | null;
  step: ConductorStep;
  reportFloor: number;
  target: string;
  conductorWindowId: string | null;
  previousConductorWindowId: string | null;
  conductorReminderDue: boolean;
  startedBy?: string;
  updatedAt: string;
}

export type ConductorWindowFields = Pick<ConductorState, "conductorWindowId" | "previousConductorWindowId" | "conductorReminderDue">;
type RunOrigin = ConductorWindowFields & Pick<ConductorState, "startedBy">;

const DASH = "—";
const CONFIG_KEY = ".current/.config.json";

const LAUNCHER_FIX: ReadonlyMap<string, string> = new Map([
  [LAUNCH_OUT.refusedTier, '; fix: the human sets "cutApprovalAutoTier": { "manifest": true } in .current/.config.json — the conductor never sets it'],
  [LAUNCH_OUT.refusedNoWindowProgram, "; fix: install iTerm2 or tmux"],
  [LAUNCH_OUT.refusedLinuxNoTmux, "; fix: install tmux"],
  [LAUNCH_OUT.refusedSetTmux, `; fix: install tmux, or run git config --unset ${WINDOW_DRIVER_SETTING}`],
  [LAUNCH_OUT.refusedSetIterm, `; fix: install iTerm2 on a Mac, or run git config --unset ${WINDOW_DRIVER_SETTING}`],
]);
const orDash = (v: string | null | undefined): string => v ?? DASH;

export const CONDUCTOR_OUT = {
  opened: (n: number, id: string) => `opened integrator — wave ${n}, window ${id}`,
  closed: (id: string) => `closed integrator — window ${id}`,
  notClosed: (id: string) => `not closed integrator — window ${id}`,
  woken: (id: string) => `woken integrator — window ${id}`,
  unmet: (n: number, fact: string) => `wave ${n} not done — ${fact}; integrator kept open`,
  allDone: (manifest: string) => `all waves done — ${manifest}`,
  noWaveOpen: (manifest: string, waiting: WaitingLane[]) =>
    `no wave can open — ${manifest}; waiting: ${waiting.map((w) => `${w.lane} (${w.why.join("; ")})`).join(", ")}`,
  whyStopped: (ticket: string, status: string) => `${ticket} ${status}`,
  whyHuman: "approval is human",
  whyDependency: (lane: string) => `depends on ${lane}`,
  conductorOpened: (id: string) => `opened conductor — window ${id}; this conductor stops now`,
  conductorClosed: (id: string) => `closed conductor — window ${id}`,
  conductorNotClosed: (id: string) => `not closed conductor — window ${id}; close it by hand`,
  conductorReminder: "close the earlier conductor's window by hand — the conductor script did not open it",
  conductorNotOpened: (why: string) => `conductor not opened — ${why}; open a conductor session by hand`,
  conductorTold: (id: string, manifest: string) => `told conductor — window ${id}, replies of ${manifest}`,
  conductorOpenedForReplies: (id: string, manifest: string) => `opened conductor — window ${id}, for the replies of ${manifest}`,
  conductorBeingOpened: "conductor being opened — it takes this reply too",
  stateNotWritten: (why: string) => `conductor: state not written — ${why}`,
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
  unattendedMinutes: (minutes: number) => `unattendedAfterMinutes: ${minutes}`,
  mergesWaitForAPerson: (reasons: string[]) =>
    `unattendedAfterMinutes is set but ${reasons.join(" and ")}: every pull request waits for a person to merge it`,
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
  notReady: (reason: string) => `not ready — ${reason}`,
  ready: (record: string) => `ready — start the conductor prompt, then send ${record} as the next message`,
  recordNotOnTarget: (key: string, branch: string) => `${key} is not on origin/${branch}; fix: merge the record into ${branch}`,
  recordDiffers: (key: string, branch: string) =>
    `origin/${branch} has another version of ${key}; fix: bring the checkout up to date with origin/${branch}, or merge the change into ${branch}`,
  recordNotInPrimary: (key: string) =>
    `${key} is not in the primary checkout; fix: name the copy of the record in the primary checkout`,
  startBadPath: 'conductor: start takes a record path of letters, digits, ".", "_", "-" and "/", relative to the repository root',
  startBadLabel: 'conductor: start takes a label of 1 to 64 letters, digits, ".", "_", "-", "@" and ":"',
  replyBadToken: "conductor: reply takes a token of 1 to 8 letters or digits",
  replyBadId: 'conductor: reply takes a ticket id and scenario ids of 1 to 64 letters, digits, ".", "_" and "-"',
  replyBadManifest: 'conductor: reply takes a manifest path of letters, digits, ".", "_", "-" and "/", relative to the repository root',
  replyBadLabel: 'conductor: reply takes a label of 1 to 64 letters, digits, ".", "_", "-", "@" and ":"',
  replyNeedsMode: (reasons: string[]) => `reply needs unattended mode — ${reasons.join(" and ")}`,
  replySwitchedOff: `reply is switched off — "conductorAnswers" is not true in ${CONFIG_KEY}`,
  replyNeedsEvents: `reply needs the event file — "conductorEvents" is not true in ${CONFIG_KEY}`,
  integratorNotMailed: (why: string) => `conductor: integrator not mailed — ${why}`,
  startNotRepo: "this directory is not inside a git repository",
  started: (id: string, record: string) => `started conductor — window ${id}, record ${record}`,
  runUnderWay: (record: string, wave: number, step: string) => `a run is under way — record ${record}, wave ${wave}, step ${step}`,
  earlierStart: (id: string | undefined, record: string) =>
    `an earlier start is not finished — ${id === undefined ? "" : `conductor window ${id}, `}record ${record}`,
  endedRecord: (record: string) => `${record} is the record of the run that ended last; a conductor does not open it a second time`,
  runBeforeNotClosed: (manifest: string) => `the run before is not closed — ${manifest}; something there still waits for the human`,
  laneStillWaits: (manifest: string, lane: string, tickets: string[]) =>
    `a lane of the run before still waits — ${manifest}, lane ${lane}: ${tickets.join("; ")}`,
  notFastForwarded: (branch: string, why: string) => `the checkout cannot be fast-forwarded to origin/${branch}: ${why}`,
  recordNotInCheckout: (record: string, branch: string) =>
    `${record} is not in this checkout; fix: bring the checkout up to date with origin/${branch}, or merge the record into ${branch}`,
  noApproval: (record: string) => `${record} holds no approval row decided by human`,
  noTicketFile: (id: string, ticketDir: string) => `ticket ${id} has no file in ${ticketDir}`,
  allTicketsDone: (record: string) => `every ticket of ${record} is done`,
  conductorWindow: (id: string, why: string) => `conductor window ${id}: ${why}`,
  conductorWindowNotOpened: (why: string) => `conductor window not opened: ${why}`,
  startNoteGone: "the note of this start is gone",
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

export type PrStateResult = { ok: true; state: string } | { ok: false; why: string };

export type PrToolHost = "github" | "azure-devops";

export interface ConductorDeps {
  driver: WindowDriver;
  clock: Clock;
  git: (args: string[], cwd: string, maxBuffer?: number) => ReturnType<GitRunner>;
  prState: (pr: number, cwd: string, host: PrToolHost) => PrStateResult;
  prHost: (primary: string, run: ConductorRun) => PrHostResolution;
  handoffCheck: (manifestAbs: string, primary: string) => number;
  closeFinished: (manifestAbs: string) => Promise<number>;
  launcherChecks: (primary: string) => string[];
  out: (line: string) => void;
  err: (line: string) => void;
  now: () => Date;
  events?: ConductorEventLog;
}

export interface ConductorPaths { state: string; startNote: string; openNote: string; mailboxDir: string; toLane: string; toIntegrator: string }
export interface ConductorContext { primary: string; gitCommonDir: string }

const realOr = (p: string): string => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const firstLine = (s: string): string => s.trim().split("\n")[0] ?? "";
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const strOrNull = (v: unknown): boolean => v === null || typeof v === "string";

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
    startNote: path.join(gitCommonDir, CONDUCTOR_START_FILE),
    openNote: path.join(gitCommonDir, CONDUCTOR_REPLIES_FILE),
    mailboxDir,
    toLane: path.join(mailboxDir, "to-lane.md"),
    toIntegrator: path.join(mailboxDir, "to-integrator.md"),
  };
}

type StoredState = Omit<ConductorState, "target" | keyof ConductorWindowFields> & { target?: string } & Partial<ConductorWindowFields>;

function isStoredState(v: unknown): v is StoredState {
  return isObj(v) && v.version === CONDUCTOR_STATE_VERSION && strOrNull(v.record) && strOrNull(v.manifest) &&
    Number.isInteger(v.wave) && strOrNull(v.windowId) && (CONDUCTOR_STEPS as readonly unknown[]).includes(v.step) &&
    Number.isInteger(v.reportFloor) && typeof v.updatedAt === "string" &&
    (v.target === undefined || (typeof v.target === "string" && v.target !== "")) &&
    (v.conductorWindowId === undefined || strOrNull(v.conductorWindowId)) &&
    (v.previousConductorWindowId === undefined || strOrNull(v.previousConductorWindowId)) &&
    (v.conductorReminderDue === undefined || typeof v.conductorReminderDue === "boolean") &&
    (v.startedBy === undefined || typeof v.startedBy === "string");
}

function conductorWindowFields(state: Partial<ConductorWindowFields> | undefined): ConductorWindowFields {
  return {
    conductorWindowId: state?.conductorWindowId ?? null,
    previousConductorWindowId: state?.previousConductorWindowId ?? null,
    conductorReminderDue: state?.conductorReminderDue ?? false,
  };
}

type StateRead = { ok: true; state: ConductorState | undefined } | { ok: false; error: string };

export function readConductorState(file: string): StateRead {
  if (!fs.existsSync(file)) return { ok: true, state: undefined };
  const bad = { ok: false as const, error: `the conductor state ${file} does not parse; move it aside` };
  let raw: unknown;
  try { raw = JSON.parse(fs.readFileSync(file, "utf8")); } catch { return bad; }
  return isStoredState(raw) ? { ok: true, state: { ...raw, target: raw.target ?? DEFAULT_TARGET, ...conductorWindowFields(raw) } } : bad;
}

const jsonText = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

function writeJsonFile(file: string, value: unknown): void {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, jsonText(value));
  fs.renameSync(tmp, file);
}

export function writeConductorState(file: string, state: ConductorState): void {
  writeJsonFile(file, state);
}

export function ensureConductorMailbox(paths: ConductorPaths): void {
  fs.mkdirSync(paths.mailboxDir, { recursive: true });
  for (const f of [paths.toLane, paths.toIntegrator]) fs.writeFileSync(f, "", { flag: "a" });
}

export function toPrimaryKey(primary: string, p: string): string {
  return path.relative(realOr(primary), realOr(p)).split(path.sep).join("/");
}

const readText = (file: string): string => { try { return fs.readFileSync(file, "utf8"); } catch { return ""; } };
const isFile = (file: string): boolean => { try { return fs.statSync(file).isFile(); } catch { return false; } };

interface StartNote { record: string; target: string; by?: string; startedAt: string; windowId?: string }

function isStartNote(v: unknown): v is StartNote {
  return isObj(v) && typeof v.record === "string" && typeof v.target === "string" && typeof v.startedAt === "string" &&
    (v.by === undefined || typeof v.by === "string") && (v.windowId === undefined || typeof v.windowId === "string");
}

function parseStartNote(text: string): StartNote | undefined {
  try {
    const parsed: unknown = JSON.parse(text);
    return isStartNote(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
}

const withStartNoteLock = <T>(paths: ConductorPaths, act: () => T): Promise<T> => withFileLock(`${paths.startNote}.lock`, act);

async function settleStartNote<J, T>(paths: ConductorPaths, judge: (note: StartNote | undefined) => Promise<J>, settle: (judged: J) => T): Promise<T> {
  for (;;) {
    const seen = readText(paths.startNote);
    const judged = await judge(parseStartNote(seen));
    const settled = await withStartNoteLock(paths, () => (readText(paths.startNote) === seen ? { value: settle(judged) } : undefined));
    if (settled !== undefined) return settled.value;
  }
}

export const DEFAULT_TARGET = "main";

export interface ConductorRun {
  target: string;
  config: { artifacts?: WorkspaceArtifactsMode; knowledge?: WorkspaceKnowledgeMode };
}

export type ConductorReadSide = "primary" | "target";

export function conductorRun(primary: string, target: string): ConductorRun {
  return { target, config: loadConfig(primary) };
}

export function launcherRefusals(primary: string, host: Pick<LaunchDeps, "windowFacts" | "host">): string[] {
  const tier = loadConfig(primary).cutApprovalAutoTier?.manifest !== true ? [LAUNCH_OUT.refusedTier] : [];
  return [...tier, ...hostRefusals({ primary, laneWorktrees: [] }, host)];
}

const gitWhy = (stderr: string, status: number): string => {
  const line = stderr.split("\n")[0] ?? "";
  return line.trim() === "" ? `exit ${status}` : line;
};

export function fetchOriginTarget(primary: string, git: GitRunner, branch: string): { ok: true } | { ok: false; why: string } {
  const r = git(["fetch", "-q", "--", "origin", branch], primary);
  if (r.status === 0) return { ok: true };
  return { ok: false, why: gitWhy(r.stderr, r.status) };
}

export function resolveOriginDefault(primary: string, git: GitRunner): { branch: string; line: string } {
  const r = git(["ls-remote", "--symref", "origin", "HEAD"], primary);
  if (r.status !== 0) return { branch: DEFAULT_TARGET, line: CONDUCTOR_OUT.targetFallback(gitWhy(r.stderr, r.status)) };
  const m = /^ref: refs\/heads\/(\S+)\tHEAD$/m.exec(r.stdout);
  return m ? { branch: m[1], line: CONDUCTOR_OUT.targetOriginDefault(m[1]) } : { branch: DEFAULT_TARGET, line: CONDUCTOR_OUT.targetFallback("origin names no HEAD") };
}

function insideKey(key: string): string | undefined {
  if (key === "" || path.isAbsolute(key) || path.posix.isAbsolute(key)) return undefined;
  const k = path.posix.normalize(key).replace(/\/+$/, "");
  return k === "" || k === "." || k === ".." || k.startsWith("../") ? undefined : k;
}

export function conductorReadSide(key: string, run: ConductorRun): ConductorReadSide {
  const underCurrent = key === ".current" || key.startsWith(".current/");
  const local = underCurrent ? run.config.artifacts === "local" : run.config.knowledge === "local";
  return local ? "primary" : "target";
}

export function readConductorFile(primary: string, key: string, git: GitRunner, run: ConductorRun): string | undefined {
  const k = insideKey(key);
  if (k === undefined) return undefined;
  if (conductorReadSide(k, run) === "primary") {
    const abs = path.join(primary, k);
    try { return fs.statSync(abs).isFile() ? fs.readFileSync(abs, "utf8") : undefined; } catch { return undefined; }
  }
  const r = git(["cat-file", "blob", `origin/${run.target}:${k}`], primary);
  return r.status === 0 ? r.stdout : undefined;
}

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

export function resolveConductorWaveDoneAt(primary: string, git: GitRunner, run: ConductorRun): { waveDoneAt: WaveDoneAt; rejected?: unknown } {
  return withRunConfig(primary, git, run, resolveWaveDoneAt);
}

export function resolveConductorLaunchOptions(primary: string, git: GitRunner, run: ConductorRun): { launchOptions: WindowLaunchOptions; unusable: string[] } {
  return withRunConfig(primary, git, run, resolveLaunchOptions);
}

function conductorLaunchCommand(ctx: ConductorContext, deps: ConductorDeps, kind: LaunchWindowKind, target: string): string {
  const { launchOptions, unusable } = resolveConductorLaunchOptions(ctx.primary, deps.git, conductorRun(ctx.primary, target));
  for (const name of unusable) deps.err(LAUNCH_OUT.launchOptionUnusable(name));
  return launchCommand(ctx.primary, kind, kind, launchOptions[kind]);
}

export function resolveConductorPrHost(primary: string, git: GitRunner, run: ConductorRun): PrHostResolution {
  const config: WorkspaceConfig = withRunConfig(primary, git, run, loadConfig);
  return resolvePrHost(primary, config, git);
}

const FIRST_ITEM_PREFIX = "- 做了什麼：";
const FIRST_ITEM_RE = /^- 做了什麼：wave (\d+) of (\S+), pull request #(\d+(?:, #\d+)*)\s*$/;

export interface WaveDoneReport { index: number; seq: string | undefined; wave: number; manifest: string; prs: number[] }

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

export function findWaveDoneReport(messages: MailboxMessage[], floor: number): { index: number; msg: MailboxMessage } | undefined {
  for (let i = messages.length - 1; i >= Math.max(0, floor); i--) {
    if (isWaveDone(messages[i])) return { index: i, msg: messages[i] };
  }
  return undefined;
}

function questionMails(messages: MailboxMessage[], floor: number): { msg: MailboxMessage; place: number }[] {
  return messages.map((msg, i) => ({ msg, place: i + 1 }))
    .filter(({ msg, place }) => place > floor && msg.headers.type?.trim() === "question");
}

export function findQuestions(messages: MailboxMessage[], floor: number): { seq: string; question: string }[] {
  return questionMails(messages, floor).map(({ msg, place }) => {
    const question = msg.body.replace(/\s+/g, " ").trim();
    return { seq: msg.headers.seq?.trim() ?? String(place), question: question === "" ? DASH : question };
  });
}

const MAIL_TIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

function mailTime(time: string): Date | undefined {
  const read = new Date(MAIL_TIME_RE.test(time) ? time : NaN);
  return Number.isNaN(read.getTime()) ? undefined : read;
}

function questionDeadline(asked: Date, minutes: number): string | undefined {
  const deadline = new Date(asked.getTime() + minutes * 60_000);
  return Number.isNaN(deadline.getTime()) ? undefined : formatUtcSecond(deadline);
}

function questionSubject(primary: string, re: string): { timed: boolean; fields: QuestionSubject } {
  const split = /(?:^|\s)topic=/.exec(re);
  const words = (split === null ? re : re.slice(0, split.index)).split(/\s+/);
  const valueOf = (name: string): string => words.find((w) => w.startsWith(name))?.slice(name.length) ?? "";
  const named = valueOf("manifest=");
  const manifest = named === "" ? undefined : insideKey(toPrimaryKey(primary, path.resolve(primary, named)));
  const ticket = valueOf("ticket=");
  const topic = split === null ? "" : re.slice(split.index + split[0].length).trim();
  return {
    timed: words.includes("timed"),
    fields: {
      ...(manifest === undefined ? {} : { manifest }),
      ...(ticket !== "" ? { ticket } : topic === "" || topic.includes("：") ? {} : { topic }),
    },
  };
}

function questionEvents(primary: string, messages: MailboxMessage[], floor: number, window: string, minutes: number | undefined): ConductorEvent[] {
  return questionMails(messages, floor).map(({ msg, place }) => {
    const seq = msg.headers.seq?.trim() ?? "";
    const asked = mailTime(msg.headers.time?.trim() ?? "");
    const { timed, fields } = questionSubject(primary, msg.headers.re ?? "");
    const question = {
      type: "question" as const,
      text: msg.body.trim() === "" ? "" : msg.body.replace(/^\s*\n/, "").replace(/\n\s*$/, ""),
      mail: /^\d{1,15}$/.test(seq) ? Number(seq) : place,
      window,
      ...(asked === undefined ? {} : { asked: formatUtcSecond(asked) }),
      ...fields,
    };
    if (minutes === undefined || !timed) return { ...question, kind: "human-only" };
    const deadline = asked === undefined ? undefined : questionDeadline(asked, minutes);
    return { ...question, kind: "timed-question", ...(deadline === undefined ? {} : { deadline }) };
  });
}

export function hasWaveDoneReport(messages: MailboxMessage[], floor: number): boolean {
  return findWaveDoneReport(messages, floor) !== undefined;
}

export function prFactMet(state: string, waveDoneAt: WaveDoneAt): boolean {
  return state === "MERGED" || (waveDoneAt === "pr-open" && state === "OPEN");
}

export function nextWave(manifestText: string, wave: number): number | undefined {
  const later = parseManifest(manifestText).dispatchable.map((l) => l.wave).filter((w): w is number => w !== undefined && w > wave);
  return later.length === 0 ? undefined : Math.min(...later);
}

export function laterWaves(manifestText: string, wave: number): { wave: number; lanes: DispatchableLane[] }[] {
  const byWave = new Map<number, DispatchableLane[]>();
  for (const l of parseManifest(manifestText).dispatchable) {
    if (l.wave === undefined || l.wave <= wave) continue;
    byWave.set(l.wave, [...(byWave.get(l.wave) ?? []), l]);
  }
  return [...byWave.entries()].sort(([a], [b]) => a - b).map(([w, lanes]) => ({ wave: w, lanes }));
}

const recordNames = (lane: DispatchableLane): string[] => [lane.lane, resolveLaneName(lane.branch.replace(/^feat\//, ""))];

export function finishRecordNames(primary: string, git: GitRunner, run: ConductorRun): Set<string> {
  const names = new Set<string>();
  for (const bucket of listConductorDir(primary, ".current/history", git, run).filter((b) => HISTORY_BUCKET_RE.test(b))) {
    for (const n of listConductorDir(primary, `.current/history/${bucket}`, git, run)) names.add(n);
  }
  return names;
}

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

export type RecordTarget = { record: string; branch?: string };
export type OpenTarget = RecordTarget | { manifest: string; wave: number };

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

type HostLookup = (run: ConductorRun) => PrHostResolution;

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

function preFetchTarget(target: OpenTarget, state: ConductorState | undefined): string {
  if (state !== undefined) return state.target;
  if ("record" in target) return target.branch ?? DEFAULT_TARGET;
  return parseManifest(readText(target.manifest)).target ?? DEFAULT_TARGET;
}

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
  const code = await openWith(ctx, deps, target, hostLookup(ctx, deps));
  const reasons = code === 0 ? mergesWaitForAPerson(ctx.primary) : [];
  if (reasons.length > 0) deps.err(CONDUCTOR_OUT.mergesWaitForAPerson(reasons));
  return code;
}

function mergesWaitForAPerson(primary: string): string[] {
  const config = loadConfig(primary);
  if (config.unattendedAfterMinutes === undefined) return [];
  return [
    ...(config.prAutoMerge === true ? [] : ["prAutoMerge is not true"]),
    ...(resolveWaveDoneAt(primary).waveDoneAt === "pr-open" ? ["waveDoneAt is pr-open"] : []),
  ];
}

function beginsRun(state: ConductorState | undefined, record: string): boolean {
  return state === undefined || state.step === "done" || state.record !== record;
}

async function takenStart(deps: ConductorDeps, note: StartNote | undefined, record: string): Promise<StartNote | undefined> {
  if (note?.windowId === undefined || note.record !== record) return undefined;
  return (await deps.driver.exists(note.windowId).catch(() => true)) ? note : undefined;
}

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
  const id = await deps.driver.open(conductorLaunchCommand(ctx, deps, "integrator", branch));
  const run = { record, manifest, wave, windowId: id, reportFloor, target: branch };
  const saveOpening = (origin: RunOrigin): RunOrigin => {
    save(paths, deps, { ...run, ...origin, step: "opening" });
    return origin;
  };
  let origin: RunOrigin;
  if (isRecord && record !== null && beginsRun(state, record)) {
    origin = await settleStartNote(paths, (note) => takenStart(deps, note, record), (start) => {
      const saved = saveOpening({ ...conductorWindowFields({ conductorWindowId: start?.windowId }), startedBy: start?.by });
      fs.rmSync(paths.startNote, { force: true });
      return saved;
    });
    if (origin.conductorWindowId === null) await deps.events?.begin(runStartedEvent(record, branch));
  } else {
    origin = saveOpening({ ...conductorWindowFields(state), startedBy: state?.startedBy });
  }
  const line = manifest === null ? fanoutLine(record ?? "") : takeoverLine(manifest, wave);
  const started = await startSession(deps.driver, deps.clock, id, line, "integrator");
  if (!started.ok) {
    deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.refusedStart(id, started.why)));
    return 1;
  }
  save(paths, deps, { ...run, ...origin, step: "integrator-open" });
  const opened = CONDUCTOR_OUT.opened(wave, id);
  deps.out(opened);
  await deps.events?.add({ type: "integrator-opened", kind: "progress", text: opened, wave, window: id, ...(manifest === null ? {} : { manifest }) });
  return 0;
}

async function openWindowReasons(deps: ConductorDeps, state: ConductorState | undefined): Promise<string[]> {
  if (state === undefined || !isOpenStep(state.step) || state.windowId === null) return [];
  try {
    return (await deps.driver.exists(state.windowId)) ? [CONDUCTOR_OUT.refusedOpen(state.windowId)] : [];
  } catch (e) {
    return [CONDUCTOR_OUT.refusedStart(state.windowId, errText(e))];
  }
}

function inAnotherWorktree(ctx: ConductorContext, git: GitRunner, file: string): boolean {
  const dir = path.dirname(realOr(file));
  const r = git(["rev-parse", "--show-toplevel", "--git-common-dir"], dir);
  if (r.status !== 0) return false;
  const [top = "", common = ""] = r.stdout.split("\n");
  return realOr(path.resolve(dir, common)) === ctx.gitCommonDir && realOr(top) !== realOr(ctx.primary);
}

function recordReasons(ctx: ConductorContext, deps: ConductorDeps, record: string, branch: string): string[] {
  const key = toPrimaryKey(ctx.primary, record);
  if (insideKey(key) === undefined || inAnotherWorktree(ctx, deps.git, record)) return [CONDUCTOR_OUT.recordNotInPrimary(key)];
  const text = readConductorFile(ctx.primary, key, deps.git, conductorRun(ctx.primary, branch));
  if (text === undefined) return [CONDUCTOR_OUT.recordNotOnTarget(key, branch)];
  return text === readText(record) ? [] : [CONDUCTOR_OUT.recordDiffers(key, branch)];
}

function targetReasons(ctx: ConductorContext, deps: ConductorDeps, target: RecordTarget, state: ConductorState | undefined): string[] {
  const branch = openTargetBranch(ctx, deps, target, state);
  const fetched = fetchOriginTarget(ctx.primary, deps.git, branch);
  return fetched.ok ? recordReasons(ctx, deps, target.record, branch) : [CONDUCTOR_OUT.refusedFetch(branch, fetched.why)];
}

export async function conductorPrecheck(ctx: ConductorContext, deps: ConductorDeps, target: RecordTarget): Promise<number> {
  const key = toPrimaryKey(ctx.primary, target.record);
  const read = readConductorState(conductorPaths(ctx.gitCommonDir).state);
  const state = read.ok ? read.state : undefined;
  const reasons = read.ok ? await openWindowReasons(deps, state) : [read.error];
  const hasOrigin = hostLookup(ctx, deps)(conductorRun(ctx.primary, preFetchTarget(target, state))).host !== "none";
  if (!hasOrigin) reasons.push(CONDUCTOR_OUT.refusedNoRemote(key));
  reasons.push(...deps.launcherChecks(ctx.primary).map(CONDUCTOR_OUT.refusedLauncher));
  if (hasOrigin) reasons.push(...targetReasons(ctx, deps, target, state));
  for (const reason of reasons) deps.err(CONDUCTOR_OUT.notReady(reason));
  if (reasons.length > 0) return 1;
  deps.out(CONDUCTOR_OUT.ready(key));
  return 0;
}

const START_NOTE_LIFE_MS = 5 * 60_000;

function runUnderWay(read: StateRead): string | undefined {
  if (!read.ok) return read.error;
  const { state } = read;
  return state === undefined || state.step === "done" ? undefined : CONDUCTOR_OUT.runUnderWay(orDash(state.record), state.wave, state.step);
}

async function earlierStart(deps: ConductorDeps, note: StartNote | undefined): Promise<string | undefined> {
  if (note === undefined) return undefined;
  const { record, windowId } = note;
  if (windowId === undefined) {
    const age = Math.abs(deps.now().getTime() - Date.parse(note.startedAt));
    return age < START_NOTE_LIFE_MS ? CONDUCTOR_OUT.earlierStart(undefined, record) : undefined;
  }
  try {
    return (await deps.driver.exists(windowId)) ? CONDUCTOR_OUT.earlierStart(windowId, record) : undefined;
  } catch (e) {
    return CONDUCTOR_OUT.conductorWindow(windowId, errText(e));
  }
}

function conductorTicketDir(primary: string, git: GitRunner, run: ConductorRun): string {
  return withRunConfig(primary, git, run, (workspace) => path.relative(workspace, resolveTicketDir(workspace)));
}

function goneFromOrigin(primary: string, git: GitRunner, branch: string): boolean {
  return git(["ls-remote", "--exit-code", "--heads", "origin", `refs/heads/${branch}`], primary).status === 2;
}

function runBeforeReasons(ctx: ConductorContext, deps: ConductorDeps, ended: ConductorState, start: ConductorRun, fetched: boolean): string[] {
  const { manifest, target } = ended;
  if (manifest === null) return [];
  let run = start;
  if (conductorReadSide(manifest, start) === "target") {
    if (target === start.target && !fetched) return [];
    if (target !== start.target) {
      const own = fetchOriginTarget(ctx.primary, deps.git, target);
      if (!own.ok) return goneFromOrigin(ctx.primary, deps.git, target) ? [] : [CONDUCTOR_OUT.refusedFetch(target, own.why)];
      run = { ...start, target };
    }
  }
  const text = readConductorFile(ctx.primary, manifest, deps.git, run);
  if (text === undefined) return [];
  const ticketDir = conductorTicketDir(ctx.primary, deps.git, run);
  const waiting = parseManifest(text).dispatchable.flatMap((lane) => {
    const tickets = laneStoppedTickets(ctx.primary, lane, ticketDir).map((t) => CONDUCTOR_OUT.whyStopped(t.id, t.status));
    return tickets.length === 0 ? [] : [CONDUCTOR_OUT.laneStillWaits(manifest, lane.lane, tickets)];
  });
  return [...(isManifestClosed(text) ? [] : [CONDUCTOR_OUT.runBeforeNotClosed(manifest)]), ...waiting];
}

async function startConditions(ctx: ConductorContext, deps: ConductorDeps, paths: ConductorPaths, record: string, target: string): Promise<string[]> {
  const read = readConductorState(paths.state);
  const ended = read.ok && read.state?.step === "done" ? read.state : undefined;
  const reasons = [runUnderWay(read), await earlierStart(deps, parseStartNote(readText(paths.startNote)))].filter((r) => r !== undefined);
  if (ended?.record === record) reasons.push(CONDUCTOR_OUT.endedRecord(record));
  const fetched = fetchOriginTarget(ctx.primary, deps.git, target);
  if (!fetched.ok) reasons.push(CONDUCTOR_OUT.refusedFetch(target, fetched.why));
  const run = conductorRun(ctx.primary, target);
  if (deps.prHost(ctx.primary, run).host === "none") reasons.push(CONDUCTOR_OUT.refusedNoRemote(record));
  reasons.push(...deps.launcherChecks(ctx.primary).map(CONDUCTOR_OUT.refusedLauncher));
  if (ended !== undefined) reasons.push(...runBeforeReasons(ctx, deps, ended, run, fetched.ok));
  return reasons;
}

function fastForwardReasons(primary: string, git: GitRunner, target: string): string[] {
  if (git(["symbolic-ref", "-q", "HEAD"], primary).stdout.trim() !== `refs/heads/${target}`) return [];
  const merge = ["merge", "-q", "--ff-only", "--no-autostash", `refs/remotes/origin/${target}`];
  const r = git(["-c", "advice.diverging=false", ...merge], primary);
  return r.status === 0 ? [] : [CONDUCTOR_OUT.notFastForwarded(target, gitWhy(r.stderr, r.status))];
}

const APPROVAL_HEADER = "date | decided by | content | source";

function approvedByHuman(text: string): boolean {
  let header: string | undefined;
  for (const line of text.split(/\r?\n/)) {
    if (!line.startsWith("|")) {
      header = undefined;
      continue;
    }
    const cells = splitRow(line);
    if (header === undefined) header = cells.join(" | ");
    else if (header === APPROVAL_HEADER && cells[1] === "human") return true;
  }
  return false;
}

function ticketStatuses(primary: string, ticketDir: string, git: GitRunner, run: ConductorRun): Map<string, string> {
  const statuses = new Map<string, string>();
  for (const name of listConductorDir(primary, ticketDir, git, run)) {
    if (!name.endsWith(".md") || name.toLowerCase() === "readme.md") continue;
    const { id, status } = parseTicketFile(readConductorFile(primary, `${ticketDir}/${name}`, git, run) ?? "").fields;
    if (typeof id === "string") statuses.set(id, typeof status === "string" ? status : "");
  }
  return statuses;
}

function startRecordReasons(ctx: ConductorContext, deps: ConductorDeps, record: string, target: string): string[] {
  const file = path.join(ctx.primary, record);
  if (!isFile(file)) return [CONDUCTOR_OUT.recordNotInCheckout(record, target)];
  const misplaced = recordReasons(ctx, deps, file, target);
  if (misplaced.length > 0) return misplaced;
  const text = readText(file);
  const table = parseWaveTable(text, record);
  const reasons = table.ok ? [] : table.errors.map((e) => e.message);
  if (!approvedByHuman(text)) reasons.push(CONDUCTOR_OUT.noApproval(record));
  if (!table.ok) return reasons;
  const run = conductorRun(ctx.primary, target);
  const ticketDir = conductorTicketDir(ctx.primary, deps.git, run);
  const statuses = ticketStatuses(ctx.primary, ticketDir, deps.git, run);
  const ids = table.rows.map((row) => row.ticket);
  reasons.push(...ids.filter((id) => !statuses.has(id)).map((id) => CONDUCTOR_OUT.noTicketFile(id, ticketDir)));
  if (ids.every((id) => statuses.get(id) === "done")) reasons.push(CONDUCTOR_OUT.allTicketsDone(record));
  return reasons;
}

async function openStart(deps: ConductorDeps, paths: ConductorPaths, note: StartNote, command: string, reasons: string[]): Promise<string | undefined> {
  const isMine = (): boolean => readText(paths.startNote) === jsonText(note);
  const nameWindow = (id: string): string | undefined => {
    const overtaken = runUnderWay(readConductorState(paths.state));
    if (overtaken !== undefined || !isMine()) return overtaken ?? CONDUCTOR_OUT.conductorWindow(id, CONDUCTOR_OUT.startNoteGone);
    writeJsonFile(paths.startNote, { ...note, windowId: id });
    return undefined;
  };
  let opened: OpenedConductor | undefined;
  try {
    opened = await openConductorWindow(deps, () => command, note.record);
    const { id, why } = opened;
    if (id === undefined) reasons.push(CONDUCTOR_OUT.conductorWindowNotOpened(why));
    else if (why !== undefined) reasons.push(CONDUCTOR_OUT.conductorWindow(id, why));
    else {
      const refused = await withStartNoteLock(paths, () => nameWindow(id));
      if (refused === undefined) return id;
      reasons.push(refused);
    }
  } catch (e) {
    reasons.push(errText(e));
  }
  try {
    const id = opened?.id;
    if (id !== undefined && (await closeWindow(deps.driver, deps.clock, id)) !== "closed") reasons.push(CONDUCTOR_OUT.conductorNotClosed(id));
  } finally {
    await withStartNoteLock(paths, () => { if (isMine()) fs.rmSync(paths.startNote, { force: true }); });
  }
  return undefined;
}

export interface StartRequest { record: string; by?: string }

async function startWith(ctx: ConductorContext, deps: ConductorDeps, { record, by }: StartRequest, reasons: string[]): Promise<void> {
  const { branch: target, line } = resolveOriginDefault(ctx.primary, deps.git);
  deps.out(line);
  const paths = conductorPaths(ctx.gitCommonDir);
  reasons.push(...(await startConditions(ctx, deps, paths, record, target)));
  if (reasons.length === 0) reasons.push(...fastForwardReasons(ctx.primary, deps.git, target));
  if (reasons.length === 0) reasons.push(...startRecordReasons(ctx, deps, record, target));
  if (reasons.length > 0) return;
  const events = openConductorEvents(ctx, deps);
  const command = conductorLaunchCommand(ctx, deps, "conductor", target);
  const note: StartNote = { record, target, by, startedAt: deps.now().toISOString() };
  const refused = await settleStartNote(paths, (earlier) => earlierStart(deps, earlier), (reason) => {
    const found = reason ?? runUnderWay(readConductorState(paths.state));
    if (found === undefined) writeJsonFile(paths.startNote, note);
    return found;
  });
  if (refused !== undefined) {
    reasons.push(refused);
    return;
  }
  const id = await openStart(deps, paths, note, command, reasons);
  if (id === undefined) return;
  deps.out(CONDUCTOR_OUT.started(id, record));
  await events?.begin(runStartedEvent(record, target, { window: id, by }));
}

export async function conductorStart(ctx: ConductorContext, deps: ConductorDeps, request: StartRequest): Promise<number> {
  const reasons: string[] = [];
  try {
    await startWith(ctx, deps, request, reasons);
  } catch (e) {
    reasons.push(errText(e));
  }
  for (const reason of reasons) deps.err(CONDUCTOR_OUT.notReady(oneLine(reason)));
  return reasons.length === 0 ? 0 : 1;
}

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

function windowNotClosed(text: string, window: string, of: "integrator" | "conductor"): ConductorEvent {
  return { type: "window-not-closed", kind: "problem", text, window, of };
}

export async function conductorClose(ctx: ConductorContext, deps: ConductorDeps): Promise<number> {
  const w = await liveWindow(ctx, deps);
  if (w === undefined) return 1;
  if ((await closeWindow(deps.driver, deps.clock, w.id)) !== "closed") {
    const notClosed = CONDUCTOR_OUT.notClosed(w.id);
    deps.err(notClosed);
    await deps.events?.add(windowNotClosed(notClosed, w.id, "integrator"));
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
  const minutes = loadConfig(ctx.primary).unattendedAfterMinutes;
  if (minutes !== undefined) deps.out(CONDUCTOR_OUT.unattendedMinutes(minutes));
  return 0;
}

function loadLaunchState(ctx: ConductorContext, deps: ConductorDeps): LaunchState | undefined {
  const r = readLaunchState(launchStatePaths(ctx.gitCommonDir).state);
  if (r.ok) return r.state;
  deps.err(CONDUCTOR_OUT.refused(r.error));
  return undefined;
}

function manifestIn(primary: string, git: GitRunner, run: ConductorRun, named: string): { key: string; text: string } | undefined {
  if (path.isAbsolute(named)) return undefined;
  const key = toPrimaryKey(primary, path.resolve(primary, named));
  const text = readConductorFile(primary, key, git, run);
  return text === undefined ? undefined : { key, text };
}

export interface WaveDoneOptions { prConfirmed?: boolean }

type PrFact = { met: true } | { met: false; fact: string } | { unverifiable: string };

function judgePr(ctx: ConductorContext, deps: ConductorDeps, lookup: HostLookup, run: ConductorRun, pr: number, waveDoneAt: WaveDoneAt): PrFact {
  const host = lookup(run);
  if (host.host === "none") return { unverifiable: CONDUCTOR_OUT.prHostNone };
  if (host.host === "unknown") return { unverifiable: CONDUCTOR_OUT.prHostUnknown(orDash(host.originHost)) };
  const r = deps.prState(pr, ctx.primary, host.host);
  if (!r.ok) return { unverifiable: r.why };
  return prFactMet(r.state, waveDoneAt) ? { met: true } : { met: false, fact: CONDUCTOR_OUT.factPr(pr, r.state, waveDoneAt) };
}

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
  let launch = loadLaunchState(ctx, deps);
  if (launch === undefined) return 1;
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
        const text = CONDUCTOR_OUT.prUnverifiable(number, pr.unverifiable);
        deps.err(text);
        await deps.events?.add({ type: "pr-unverifiable", kind: "problem", text, pr: number });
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
        const notClosed = CONDUCTOR_OUT.notClosed(state.windowId);
        deps.err(notClosed);
        await deps.events?.add(windowNotClosed(notClosed, state.windowId, "integrator"));
        return 1;
      }
      deps.out(CONDUCTOR_OUT.closed(state.windowId));
    }
    const { version: _v, updatedAt: _u, ...rest } = state;
    const closed = save(paths, deps, { ...rest, manifest, step: "wave-closed" });
    const { prs } = parsed;
    await deps.events?.add({ type: "wave-closed", kind: "progress", text: EVENTS_OUT.waveClosed(n, manifest, prs), wave: n, manifest, prs });
    firstPlan = planAfterWave(ctx.primary, deps.git, run, manifest, n, launch);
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
  if (firstPlan === undefined) launch = loadLaunchState(ctx, deps);
  if (launch === undefined) return 1;
  const plan = firstPlan ?? planAfterWave(ctx.primary, deps.git, run, manifest, n, launch);
  if (plan.closedManifest) deps.out(CONDUCTOR_OUT.closedManifest(manifest));
  for (const w of plan.skipped) deps.out(CONDUCTOR_OUT.skipped(w));
  if (plan.open !== undefined) return openWith(ctx, deps, { manifest: manifestAbs, wave: plan.open }, lookup);
  const after = readConductorState(paths.state);
  const cur = after.ok && after.state ? after.state : state;
  const { version: _v, updatedAt: _u, ...rest } = cur;
  save(paths, deps, { ...rest, manifest, step: "done" });
  const { waiting } = plan;
  const ended = waiting.length > 0 ? CONDUCTOR_OUT.noWaveOpen(manifest, waiting) : CONDUCTOR_OUT.allDone(manifest);
  deps.out(ended);
  await deps.events?.add({ type: "run-ended", kind: waiting.length > 0 ? "human-only" : "progress", text: ended, manifest, waiting });
  return 0;
}

interface WaitingLane { lane: string; why: string[] }
interface WavePlan { closedManifest: boolean; skipped: number[]; open: number | undefined; waiting: WaitingLane[] }

function planAfterWave(primary: string, git: GitRunner, run: ConductorRun, manifest: string, n: number, launch: LaunchState): WavePlan {
  const text = readConductorFile(primary, manifest, git, run) ?? "";
  const later = laterWaves(text, n);
  if (isManifestClosed(text)) return { closedManifest: later.length > 0, skipped: [], open: undefined, waiting: [] };

  const lanes = parseManifest(text).dispatchable.filter((l) => l.wave !== undefined);
  const records = launch.manifests[manifest]?.lanes ?? {};
  const { ticketDirRel, prOpen } = withRunConfig(primary, git, run, (ws) => ({
    ticketDirRel: path.relative(ws, resolveTicketDir(ws)), prOpen: resolveWaveDoneAt(ws).waveDoneAt === "pr-open",
  }));
  const recorded = finishRecordNames(primary, git, run);
  const onTarget = (l: DispatchableLane): boolean => recordNames(l).some((r) => recorded.has(r));
  const worktreeGone = (l: DispatchableLane): boolean => {
    const wt = resolveWorktree(l.worktree, primary);
    return wt.ok && !fs.existsSync(wt.path);
  };
  const finished = (l: DispatchableLane): boolean => onTarget(l) ||
    (prOpen && (hasFinishRecord(primary, recordNames(l)) || (records[l.lane]?.status === "finished" && worktreeGone(l))));
  const stopped = new Map(lanes.filter((l) => records[l.lane]?.status === "finished")
    .map((l) => [l.lane, laneStoppedTickets(primary, l, ticketDirRel)] as const).filter(([, tickets]) => tickets.length > 0));
  const held = heldLanes({
    lanes, launched: (l) => records[l.lane] !== undefined, finished, stopped: (l) => stopped.has(l.lane), merged: finished,
  });

  const neverStarted = (l: DispatchableLane): boolean =>
    (l.depLanes ?? []).length > 0 && records[l.lane] === undefined && branchTip(primary, l.branch, git) === undefined;
  const openable = lanes.filter((l) =>
    !stopped.has(l.lane) && !held.has(l.lane) && !finished(l) && ((l.wave as number) > n || neverStarted(l)));
  const open = openable.length === 0 ? undefined : Math.min(...openable.map((l) => l.wave as number));
  const waiting = lanes.filter((l) => held.has(l.lane) || (stopped.has(l.lane) && !finished(l))).map((l) => ({
    lane: l.lane,
    why: [
      ...(stopped.get(l.lane) ?? []).map((t) => CONDUCTOR_OUT.whyStopped(t.id, t.status)),
      ...(held.has(l.lane) && l.approval === "human" ? [CONDUCTOR_OUT.whyHuman] : []),
      ...(held.get(l.lane) ?? []).map(CONDUCTOR_OUT.whyDependency),
    ],
  }));
  const skipped = later.filter((w) => w.wave < (open ?? Infinity) && w.lanes.every(onTarget)).map((w) => w.wave);
  return { closedManifest: false, skipped, open, waiting };
}

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e)) || "the window call failed";
const oneLine = (text: string): string => text.trim().replace(/\s*[\r\n]+\s*/g, " ");

type OpenedConductor = { id: string; why?: string } | { id?: undefined; why: string };

async function openConductorWindow(deps: ConductorDeps, command: () => string, prompt: string, onOpen?: (id: string) => void): Promise<OpenedConductor> {
  let id: string | undefined;
  try {
    id = await deps.driver.open(command());
  } catch (e) {
    return { why: errText(e) };
  }
  if (typeof id !== "string" || id === "") return { why: "the window driver returned no window" };
  onOpen?.(id);
  try {
    const started = await startSession(deps.driver, deps.clock, id, prompt, "conductor");
    return started.ok ? { id } : { id, why: started.why };
  } catch (e) {
    return { id, why: errText(e) };
  }
}

async function handOver(ctx: ConductorContext, deps: ConductorDeps, paths: ConductorPaths, closed: ConductorState, manifest: string, n: number): Promise<number> {
  const { version: _v, updatedAt: _u, ...rest } = closed;
  const earlier = closed.conductorWindowId;
  const moved = { ...rest, previousConductorWindowId: earlier, conductorReminderDue: earlier === null };
  const fail = async (why: string): Promise<number> => {
    save(paths, deps, { ...moved, conductorWindowId: null });
    const text = CONDUCTOR_OUT.conductorNotOpened(why);
    deps.err(text);
    await deps.events?.add({ type: "conductor-not-opened", kind: "problem", text });
    return 1;
  };
  const { id, why } = await openConductorWindow(
    deps,
    () => conductorLaunchCommand(ctx, deps, "conductor", closed.target),
    conductorTakeoverLine(manifest, n),
    (window) => save(paths, deps, { ...moved, conductorWindowId: window }),
  );
  if (id === undefined) return fail(why);
  if (why !== undefined) {
    try { await closeWindow(deps.driver, deps.clock, id); } catch {}
    return fail(CONDUCTOR_OUT.conductorWindow(id, why));
  }
  const opened = CONDUCTOR_OUT.conductorOpened(id);
  deps.out(opened);
  await deps.events?.add({ type: "conductor-opened", kind: "progress", text: opened, window: id });
  return 0;
}

async function settlePreviousConductor(deps: ConductorDeps, paths: ConductorPaths): Promise<void> {
  const r = readConductorState(paths.state);
  if (!r.ok || r.state === undefined) return;
  const { version: _v, updatedAt: _u, ...rest } = r.state;
  const prev = r.state.previousConductorWindowId;
  if (prev !== null) {
    const closed = (await closeWindow(deps.driver, deps.clock, prev)) === "closed";
    const notClosed = CONDUCTOR_OUT.conductorNotClosed(prev);
    if (closed) deps.out(CONDUCTOR_OUT.conductorClosed(prev));
    else deps.err(notClosed);
    save(paths, deps, { ...rest, previousConductorWindowId: null });
    if (!closed) await deps.events?.add(windowNotClosed(notClosed, prev, "conductor"));
  } else if (r.state.conductorReminderDue) {
    deps.out(CONDUCTOR_OUT.conductorReminder);
    save(paths, deps, { ...rest, conductorReminderDue: false });
    await deps.events?.add({ type: "close-window-by-hand", kind: "human-only", text: CONDUCTOR_OUT.conductorReminder });
  }
}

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
  const { step, wave } = state ?? { step: "none", wave: 0 };
  await deps.events?.add({ type: "alive", kind: "alive", text: EVENTS_OUT.alive(step, wave), step, wave });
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
    const messages = parseMailboxMessages(readText(paths.toLane));
    for (const q of findQuestions(messages, state.reportFloor)) {
      deps.out(CONDUCTOR_OUT.waiting(state.windowId, q.seq, q.question));
    }
    await deps.events?.add(...questionEvents(ctx.primary, messages, state.reportFloor, state.windowId, loadConfig(ctx.primary).unattendedAfterMinutes));
    return 0;
  }
  if (hasWaveDoneReport(parseMailboxMessages(readText(paths.toLane)), state.reportFloor)) {
    deps.out(stateLine(state, paths));
    return 0;
  }
  const gone = CONDUCTOR_OUT.gone(state.wave, state.manifest ?? state.record ?? DASH, state.windowId);
  deps.err(gone);
  const { version: _v, updatedAt: _u, ...rest } = state;
  save(paths, deps, { ...rest, step: "integrator-gone" });
  await deps.events?.add({ type: "integrator-gone", kind: "problem", text: gone, wave: state.wave, window: state.windowId });
  return 1;
}

async function integratorOpen(deps: ConductorDeps, state: ConductorState | undefined, manifestKey: string): Promise<boolean> {
  if (state === undefined || !isOpenStep(state.step) || state.windowId === null) return false;
  if (state.manifest !== null && state.manifest !== manifestKey) return false;
  try { return await deps.driver.exists(state.windowId); } catch { return true; }
}

const manifestKeyOf = (primary: string, named: string): string | undefined =>
  insideKey(toPrimaryKey(primary, path.resolve(primary, named)));

function unattendedContext(
  ctx: ConductorContext, deps: ConductorDeps, paths: ConductorPaths, state: ConductorState | undefined, manifestKey: string,
): UnattendedContext {
  return {
    ...ctx,
    mailboxDir: paths.mailboxDir,
    manifestKey,
    run: state?.manifest === manifestKey ? { step: state.step, wave: state.wave } : undefined,
    recordNames,
    integratorOpen: () => integratorOpen(deps, state, manifestKey),
    mailIntegrator: (message) => appendConductorReply(paths.toIntegrator, { ...message, time: deps.now() }),
    out: deps.out,
    refuse: (reason) => deps.err(CONDUCTOR_OUT.refused(reason)),
    now: deps.now,
  };
}

async function conductorUnattended(ctx: ConductorContext, deps: ConductorDeps, command: UnattendedCommand, manifest: string | undefined): Promise<number> {
  const refuse = (reason: string): void => deps.err(CONDUCTOR_OUT.refused(reason));
  const l = load(ctx, deps);
  if (!l.ok) return command.cmd === "cap" ? 2 : 1;
  const { paths, state } = l;
  const named = manifest ?? state?.manifest ?? undefined;
  if (named === undefined) {
    refuse(UNATTENDED_OUT.refusedNoManifest);
    return 2;
  }
  const manifestKey = manifestKeyOf(ctx.primary, named);
  if (manifestKey === undefined) {
    refuse(UNATTENDED_OUT.refusedUnreadable(named));
    return 2;
  }
  const printed: string[] = [];
  let waiting: ListWaiting | undefined;
  const code = await runUnattended({
    ...unattendedContext(ctx, deps, paths, state, manifestKey),
    out: (line) => {
      deps.out(line);
      printed.push(line);
    },
    listed: (shown) => { waiting = shown; },
  }, command);
  if (waiting !== undefined) {
    const kind = printed[0] === UNATTENDED_OUT.empty(manifestKey) ? "progress" : "human-only";
    await deps.events?.add({ type: "list", kind, text: printed.join("\n"), manifest: manifestKey, ...waiting });
  }
  return code;
}

type OutsideAnswer =
  | { kind: "pick"; mail: number; token: string }
  | { kind: "recommended"; mail: number }
  | Extract<OutsideChoice, { kind: "ratify" | "overturn" | "accept" }>;
interface OutsideRequest { answer: OutsideAnswer; manifest?: string; by?: string }

function replySwitchReasons(primary: string): string[] {
  const config = loadConfig(primary);
  const mode = config.unattendedAfterMinutes === undefined ? ["unattendedAfterMinutes is not set"] : mergesWaitForAPerson(primary);
  return [
    ...(mode.length === 0 ? [] : [CONDUCTOR_OUT.replyNeedsMode(mode)]),
    ...(config.conductorAnswers === true ? [] : [CONDUCTOR_OUT.replySwitchedOff]),
    ...(config.conductorEvents === true ? [] : [CONDUCTOR_OUT.replyNeedsEvents]),
  ];
}

function replyAnswer(answer: OutsideAnswer): ReplyAnswer {
  switch (answer.kind) {
    case "pick": return { answer: "pick", mail: answer.mail, token: answer.token };
    case "recommended": return { answer: "recommended", mail: answer.mail };
    case "ratify": return { answer: "ratify", rulings: answer.rulings };
    case "overturn": return { answer: "overturn", rulings: [answer.ruling] };
    case "accept": return { answer: "accept", ticket: answer.id, scenarios: answer.scenarios };
  }
}

interface OpenNote { startedAt: string }
type DoneRun = ConductorState & { manifest: string };
interface OpenClaim { run: DoneRun; note: OpenNote }

const withOpenNoteLock = <T>(paths: ConductorPaths, act: () => T): Promise<T> => withFileLock(`${paths.openNote}.lock`, act);

function doneRun(paths: ConductorPaths, manifestKey: string): DoneRun | undefined {
  const read = readConductorState(paths.state);
  if (!read.ok || read.state?.step !== "done" || read.state.manifest !== manifestKey) return undefined;
  return { ...read.state, manifest: manifestKey };
}

function openUnderWay(paths: ConductorPaths, now: Date): boolean {
  let note: unknown;
  try { note = JSON.parse(readText(paths.openNote)); } catch { return false; }
  return isObj(note) && typeof note.startedAt === "string" && Math.abs(now.getTime() - Date.parse(note.startedAt)) < START_NOTE_LIFE_MS;
}

function claimOpen(
  paths: ConductorPaths, deps: ConductorDeps, manifestKey: string, gone: string | null,
): Promise<OpenClaim | "nobody" | "being opened" | "changed"> {
  return withOpenNoteLock(paths, () => {
    const run = doneRun(paths, manifestKey);
    if (run === undefined) return "nobody";
    const now = deps.now();
    if (openUnderWay(paths, now)) return "being opened";
    if (run.conductorWindowId !== gone) return "changed";
    const note: OpenNote = { startedAt: now.toISOString() };
    writeJsonFile(paths.openNote, note);
    return { run, note };
  });
}

function recordRepliesConductor(paths: ConductorPaths, deps: ConductorDeps, run: DoneRun, window: string): void {
  const current = doneRun(paths, run.manifest);
  if (current === undefined || current.record !== run.record || current.target !== run.target) return;
  const { version: _v, updatedAt: _u, ...rest } = current;
  save(paths, deps, { ...rest, conductorWindowId: window });
}

async function endOpen(paths: ConductorPaths, deps: ConductorDeps, { run, note }: OpenClaim, window?: string): Promise<void> {
  try {
    await withOpenNoteLock(paths, () => {
      try {
        if (window !== undefined) recordRepliesConductor(paths, deps, run, window);
      } finally {
        if (readText(paths.openNote) === jsonText(note)) fs.rmSync(paths.openNote, { force: true });
      }
    });
  } catch (e) {
    deps.err(CONDUCTOR_OUT.stateNotWritten(firstLine(errText(e))));
  }
}

async function repliesConductorFailed(deps: ConductorDeps, error: string, window?: string): Promise<void> {
  const why = firstLine(error);
  const text = CONDUCTOR_OUT.conductorNotOpened(window === undefined ? why : CONDUCTOR_OUT.conductorWindow(window, why));
  deps.err(text);
  await deps.events?.add({ type: "conductor-not-opened", kind: "problem", text });
}

async function tellWindow(deps: ConductorDeps, { manifest }: DoneRun, window: string): Promise<"gone" | "settled"> {
  try {
    if (!(await deps.driver.exists(window))) return "gone";
    await sendText(deps.driver, deps.clock, window, conductorRepliesLine(manifest));
  } catch (e) {
    await repliesConductorFailed(deps, errText(e), window);
    return "settled";
  }
  const text = CONDUCTOR_OUT.conductorTold(window, manifest);
  deps.out(text);
  await deps.events?.add({ type: "conductor-told", kind: "progress", text, window, manifest });
  return "settled";
}

async function openForReplies(ctx: ConductorContext, deps: ConductorDeps, paths: ConductorPaths, claim: OpenClaim): Promise<void> {
  const { manifest, target } = claim.run;
  const { id, why } = await openConductorWindow(deps, () => conductorLaunchCommand(ctx, deps, "conductor", target), conductorRepliesLine(manifest));
  if (id === undefined) {
    await endOpen(paths, deps, claim);
    return repliesConductorFailed(deps, why);
  }
  if (why !== undefined) {
    try { await closeWindow(deps.driver, deps.clock, id); } catch {}
    await endOpen(paths, deps, claim);
    return repliesConductorFailed(deps, why, id);
  }
  await endOpen(paths, deps, claim, id);
  const text = CONDUCTOR_OUT.conductorOpenedForReplies(id, manifest);
  deps.out(text);
  await deps.events?.add({ type: "conductor-opened", kind: "progress", text, window: id });
}

async function tellConductor(ctx: ConductorContext, deps: ConductorDeps, paths: ConductorPaths, manifestKey: string): Promise<boolean> {
  const beingOpened = (): true => {
    deps.out(CONDUCTOR_OUT.conductorBeingOpened);
    return true;
  };
  try {
    for (;;) {
      const run = doneRun(paths, manifestKey);
      if (run === undefined) return false;
      if (openUnderWay(paths, deps.now())) return beingOpened();
      const window = run.conductorWindowId;
      if (window !== null && (await tellWindow(deps, run, window)) === "settled") return true;
      const claim = await claimOpen(paths, deps, manifestKey, window);
      if (claim === "nobody") return false;
      if (claim === "being opened") return beingOpened();
      if (claim !== "changed") {
        await openForReplies(ctx, deps, paths, claim);
        return true;
      }
    }
  } catch (e) {
    await repliesConductorFailed(deps, errText(e));
    return true;
  }
}

async function conductorReply(ctx: ConductorContext, deps: ConductorDeps, { answer, manifest, by }: OutsideRequest): Promise<number> {
  const refuse = (...reasons: string[]): number => {
    for (const reason of reasons) deps.err(CONDUCTOR_OUT.refused(reason));
    return 1;
  };
  const missing = replySwitchReasons(ctx.primary);
  if (missing.length > 0) return refuse(...missing);
  const l = load(ctx, deps);
  if (!l.ok) return 1;
  const { paths, state } = l;
  const recorded = state?.manifest ?? undefined;

  let choice: OutsideChoice;
  let named = manifest ?? recorded;
  if ("mail" in answer) {
    let line: MailedQuestion | undefined;
    try {
      line = readQuestion(ctx.gitCommonDir, answer.mail);
    } catch (e) {
      return refuse(firstLine(errText(e)));
    }
    const found = answerableQuestion(answer.mail, line, recorded);
    if (!found.ok) return refuse(found.reason);
    const { question } = found;
    choice = answer.kind === "pick" ? { kind: "pick", question, token: answer.token } : { kind: "recommended", question };
    named = found.manifest;
  } else {
    choice = answer;
  }
  if (named === undefined) return refuse(UNATTENDED_OUT.refusedNoManifest);
  const manifestKey = manifestKeyOf(ctx.primary, named);
  if (manifestKey === undefined) return refuse(UNATTENDED_OUT.refusedUnreadable(named));

  const outside = unattendedContext(ctx, deps, paths, state, manifestKey);
  const stored = await storeFromOutside({
    ...outside,
    mailIntegrator: (message) => {
      try {
        outside.mailIntegrator(message);
      } catch (e) {
        deps.err(CONDUCTOR_OUT.integratorNotMailed(firstLine(errText(e))));
      }
    },
  }, choice, by);
  if (stored === undefined) return 1;
  deps.out(stored.line);
  await deps.events?.add({
    type: "reply", kind: "progress", text: stored.line, reply: stored.number, manifest: manifestKey, ...replyAnswer(answer), by,
  });
  const settled = await tellConductor(ctx, deps, paths, manifestKey);
  if (!settled && stored.hint !== undefined) deps.out(stored.hint);
  return 0;
}

export type ConductorCommand =
  | { cmd: "state" } | { cmd: "close" } | { cmd: "wake" } | { cmd: "wave-done"; prConfirmed?: true } | { cmd: "check" }
  | { cmd: "open"; target: OpenTarget } | { cmd: "precheck"; target: RecordTarget } | { cmd: "start"; request: StartRequest }
  | { cmd: "unattended"; command: UnattendedCommand; manifest?: string } | { cmd: "reply"; request: OutsideRequest }
  | { cmd: "record-of"; id: string };

const BARE = new Set(["state", "close", "wake", "wave-done", "check"]);
const WAVE_RE = /^[1-9]\d*$/;

const OPEN_FLAGS = new Set(["--record", "--target", "--manifest", "--wave"]);
const START_FLAGS = new Set(["--record", "--by"]);

const REPLY_FLAGS = ["--ratify", "--overturn", "--ticket", "--accept", "--topic"] as const;
const UNATTENDED_FLAGS: ReadonlyMap<string, readonly string[]> = new Map([
  ["list", ["--ticket"]], ["cap", []], ["answer", [...REPLY_FLAGS, "--scenarios", "--text"]], ["take-answers", []],
]);

function parseReply(flags: Map<string, string>): ReplyRequest | undefined {
  const kinds = REPLY_FLAGS.filter((f) => flags.has(f));
  const [kind] = kinds;
  const text = flags.get("--text");
  const ids = flags.get("--scenarios");
  if (kinds.length !== 1 || (ids !== undefined && kind !== "--accept")) return undefined;
  if (kind === "--ratify") return text === undefined ? { kind: "ratify" } : undefined;
  if (text === undefined) return undefined;
  const value = flags.get(kind) ?? "";
  switch (kind) {
    case "--overturn": {
      const ruling = Number(value);
      return WAVE_RE.test(value) && Number.isSafeInteger(ruling) ? { kind: "overturn", ruling, text } : undefined;
    }
    case "--ticket": return { kind: "ticket", id: value, text };
    case "--topic": return { kind: "topic", topic: value, text };
    case "--accept": {
      if (ids === undefined) return { kind: "accept", id: value, text };
      const scenarios = [...new Set(splitScenarioIds(ids))];
      return scenarios.length === 0 ? undefined : { kind: "accept", id: value, scenarios, text };
    }
  }
}

function parseUnattendedArgv(cmd: string, rest: string[], allowed: readonly string[]): ConductorCommand | undefined {
  const flags = new Map<string, string>();
  for (let i = 0; i < rest.length; i++) {
    const flag = rest[i];
    if ((flag !== "--manifest" && !allowed.includes(flag)) || flags.has(flag)) return undefined;
    if (flag !== "--ratify" && ++i === rest.length) return undefined;
    flags.set(flag, flag === "--ratify" ? "" : rest[i]);
  }
  const manifest = flags.get("--manifest");
  if (manifest === "") return undefined;
  const wrap = (command: UnattendedCommand): ConductorCommand => ({ cmd: "unattended", command, manifest });
  if (cmd === "list") return wrap({ cmd, ticket: flags.get("--ticket") });
  if (cmd === "cap" || cmd === "take-answers") return wrap({ cmd });
  const reply = parseReply(flags);
  return reply === undefined ? undefined : wrap({ cmd: "answer", reply });
}

const OUTSIDE_KINDS = ["--mail", "--ratify", "--overturn", "--accept"] as const;
const OUTSIDE_FLAGS: ReadonlySet<string> = new Set([...OUTSIDE_KINDS, "--recommended", "--pick", "--scenarios", "--manifest", "--by"]);

const outsideNumber = (value: string): number | undefined => (/^[1-9]\d{0,14}$/.test(value) ? Number(value) : undefined);

function outsideAnswer(flags: Map<string, string>): OutsideAnswer | undefined {
  const kinds = OUTSIDE_KINDS.filter((f) => flags.has(f));
  const [kind] = kinds;
  const token = flags.get("--pick");
  const ids = flags.get("--scenarios");
  const choosesOption = Number(token !== undefined) + Number(flags.has("--recommended"));
  if (kinds.length !== 1 || choosesOption !== (kind === "--mail" ? 1 : 0)) return undefined;
  if ((ids !== undefined && kind !== "--accept") || (flags.has("--manifest") && kind === "--mail")) return undefined;
  const value = flags.get(kind) ?? "";
  switch (kind) {
    case "--mail": {
      const mail = outsideNumber(value);
      if (mail === undefined) return undefined;
      return token === undefined ? { kind: "recommended", mail } : { kind: "pick", mail, token };
    }
    case "--ratify": {
      const numbers = value.split(",");
      const rulings = [...new Set(numbers.map(outsideNumber).filter((n) => n !== undefined))];
      return rulings.length === numbers.length ? { kind: "ratify", rulings } : undefined;
    }
    case "--overturn": {
      const ruling = outsideNumber(value);
      return ruling === undefined ? undefined : { kind: "overturn", ruling };
    }
    case "--accept":
      return ids === undefined ? { kind: "accept", id: value } : { kind: "accept", id: value, scenarios: [...new Set(splitScenarioIds(ids))] };
  }
}

function parseOutside(rest: string[]): ConductorCommand | undefined {
  const flags = new Map<string, string>();
  for (let i = 0; i < rest.length; i++) {
    const flag = rest[i];
    if (!OUTSIDE_FLAGS.has(flag) || flags.has(flag)) return undefined;
    const value = flag === "--recommended" ? "" : rest[++i];
    if (value === undefined || OUTSIDE_FLAGS.has(value)) return undefined;
    flags.set(flag, value);
  }
  const answer = outsideAnswer(flags);
  return answer === undefined ? undefined : { cmd: "reply", request: { answer, manifest: flags.get("--manifest"), by: flags.get("--by") } };
}

function flagValues(rest: string[], allowed: ReadonlySet<string>): Map<string, string> | undefined {
  if (rest.length === 0 || rest.length % 2 !== 0) return undefined;
  const flags = new Map<string, string>();
  for (let i = 0; i < rest.length; i += 2) {
    if (!allowed.has(rest[i]) || flags.has(rest[i])) return undefined;
    flags.set(rest[i], rest[i + 1]);
  }
  return flags;
}

export function parseConductorArgv(argv: string[]): ConductorCommand | undefined {
  const [cmd, ...rest] = argv;
  if (cmd === undefined) return undefined;
  if (cmd === "wave-done" && rest.length === 1 && rest[0] === "--pr-confirmed") return { cmd, prConfirmed: true };
  if (BARE.has(cmd)) return rest.length === 0 ? ({ cmd } as ConductorCommand) : undefined;
  if (cmd === "reply") return parseOutside(rest);
  if (cmd === "record-of") return rest.length === 2 && rest[0] === "--ticket" ? { cmd, id: rest[1] } : undefined;
  const allowed = UNATTENDED_FLAGS.get(cmd);
  if (allowed !== undefined) return parseUnattendedArgv(cmd, rest, allowed);
  if (cmd !== "open" && cmd !== "precheck" && cmd !== "start") return undefined;
  const flags = flagValues(rest, cmd === "start" ? START_FLAGS : OPEN_FLAGS);
  if (flags === undefined) return undefined;
  const record = flags.get("--record");
  if (cmd === "start") return record === undefined ? undefined : { cmd, request: { record, by: flags.get("--by") } };
  if (record !== undefined) {
    const branch = flags.get("--target");
    if (flags.size !== (branch === undefined ? 1 : 2) || record === "" || branch === "" || branch?.startsWith("-")) return undefined;
    return { cmd, target: branch === undefined ? { record } : { record, branch } };
  }
  if (cmd === "precheck") return undefined;
  const manifest = flags.get("--manifest");
  const wave = flags.get("--wave");
  if (flags.size !== 2 || manifest === undefined || manifest === "" || wave === undefined || !WAVE_RE.test(wave)) return undefined;
  const n = Number(wave);
  return Number.isSafeInteger(n) ? { cmd: "open", target: { manifest, wave: n } } : undefined;
}

const REFUSED_COMMANDS: readonly RefusedCommand[] = ["state", "open", "close", "wake", "wave-done", "check"];
const writesRefusal = (cmd: string): cmd is RefusedCommand => (REFUSED_COMMANDS as readonly string[]).includes(cmd);

async function runCommand(command: Exclude<ConductorCommand, { cmd: "start" | "reply" | "record-of" }>, ctx: ConductorContext, deps: ConductorDeps): Promise<number> {
  switch (command.cmd) {
    case "state": return conductorState(ctx, deps);
    case "open": return conductorOpen(ctx, deps, command.target);
    case "precheck": return conductorPrecheck(ctx, deps, command.target);
    case "close": return conductorClose(ctx, deps);
    case "wake": return conductorWake(ctx, deps);
    case "wave-done": return conductorWaveDone(ctx, deps, { prConfirmed: command.prConfirmed === true });
    case "check": return conductorCheck(ctx, deps);
    case "unattended": return conductorUnattended(ctx, deps, command.command, command.manifest);
  }
}

const isStartPath = (p: string): boolean =>
  /^[\p{L}\p{M}\p{Nd}._/-]{1,240}$/u.test(p) && !/^[-/]/.test(p) && !p.split("/").some((part) => part === "." || part === "..");
const isStartLabel = (label: string): boolean => /^[\p{L}\p{M}\p{Nd}._@:-]{1,64}$/u.test(label);
const isTicketId = (id: string): boolean => /^[\p{L}\p{M}\p{Nd}._-]{1,64}$/u.test(id);

async function runStart(request: StartRequest, deps: ConductorDeps, cwd: string): Promise<number> {
  const wrong = (line: string): number => {
    deps.err(line);
    return 2;
  };
  if (!isStartPath(request.record)) return wrong(CONDUCTOR_OUT.startBadPath);
  if (request.by !== undefined && !isStartLabel(request.by)) return wrong(CONDUCTOR_OUT.startBadLabel);
  const ctx = resolveConductorContext(cwd, deps.git);
  if ("error" in ctx) {
    deps.err(CONDUCTOR_OUT.notReady(CONDUCTOR_OUT.startNotRepo));
    return 1;
  }
  const record = toPrimaryKey(ctx.primary, path.resolve(cwd, request.record));
  if (!isStartPath(record)) return wrong(CONDUCTOR_OUT.startBadPath);
  return conductorStart(ctx, markedDeps(deps, ctx.primary), { ...request, record });
}

function replyFormProblem({ answer, manifest, by }: OutsideRequest): string | undefined {
  if (answer.kind === "pick" && !/^[\p{L}\p{M}\p{Nd}]{1,8}$/u.test(answer.token)) return CONDUCTOR_OUT.replyBadToken;
  if (answer.kind === "accept" && !(isTicketId(answer.id) && answer.scenarios?.length !== 0 && (answer.scenarios ?? []).every(isTicketId))) {
    return CONDUCTOR_OUT.replyBadId;
  }
  if (manifest !== undefined && !isStartPath(manifest)) return CONDUCTOR_OUT.replyBadManifest;
  return by === undefined || isStartLabel(by) ? undefined : CONDUCTOR_OUT.replyBadLabel;
}

const markedDeps = (deps: ConductorDeps, primary: string): ConductorDeps => {
  const mark = pathMarker(primary);
  return { ...deps, out: (line) => deps.out(mark(line)), err: (line) => deps.err(mark(line)) };
};

async function runReply(request: OutsideRequest, deps: ConductorDeps, cwd: string): Promise<number> {
  const problem = replyFormProblem(request);
  if (problem !== undefined) {
    deps.err(problem);
    return 2;
  }
  const ctx = resolveConductorContext(cwd, deps.git);
  if ("error" in ctx) {
    deps.err(CONDUCTOR_OUT.refused(CONDUCTOR_OUT.startNotRepo));
    return 1;
  }
  const marked = markedDeps(deps, ctx.primary);
  return conductorReply(ctx, { ...marked, events: openConductorEvents(ctx, marked) }, request);
}

const RECORD_OF_OUT = {
  badId: 'conductor: record-of takes a ticket id of 1 to 64 letters, digits, ".", "_" and "-"',
  record: (key: string) => `record ${key}`,
  ticket: (id: string, wave: number, status: string) => `ticket ${id} ${DASH} wave ${wave}, ${status}`,
  noFile: "no file",
  noStatus: "no status",
  notToStart: (id: string, status: string) =>
    `ticket ${id} has ${status === "" ? RECORD_OF_OUT.noStatus : `status ${status}`}; a run is started only for a ticket that is not started`,
  noRecord: (id: string) => `no approved record holds ticket ${id}`,
  severalRecords: (id: string, n: number) => `ticket ${id} is in ${n} approved records; name one of them`,
};

const MAY_HOLD_WAVES = WAVE_TABLE_HEADER.flatMap((name, i) => [...(i === 0 ? [] : ["--and"]), "-e", name]);

function recordCandidates(primary: string, git: ConductorDeps["git"], run: ConductorRun): string[] {
  const local = run.config.knowledge === "local";
  const ref = `origin/${run.target}`;
  const args = local
    ? ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "*.md"]
    : ["grep", "--no-color", "--no-recurse-submodules", "-l", "-z", "-F", ...MAY_HOLD_WAVES, ref, "--", "*.md"];
  const r = git(args, primary, Infinity);
  const nothingFound = !local && r.status === 1 && r.stdout === "";
  if (r.status !== 0 && !nothingFound) throw new Error(gitWhy(r.stderr, r.status));
  const keys = r.stdout.split("\0").map((name) => (local ? name : name.slice(`${ref}:`.length)));
  return [...new Set(keys)].filter((key) => key.endsWith(".md") && isStartPath(key)).sort();
}

interface ApprovedRecord { key: string; rows: WaveTableRow[] }

function approvedRecordsOf(primary: string, git: ConductorDeps["git"], run: ConductorRun, id: string): ApprovedRecord[] {
  const { knowledge } = run.config;
  const recordRun: ConductorRun = { ...run, config: { artifacts: knowledge, knowledge } };
  return recordCandidates(primary, git, run).flatMap((key) => {
    const text = readConductorFile(primary, key, git, recordRun) ?? "";
    const table = parseWaveTable(text, key);
    return table.ok && table.rows.some((row) => row.ticket === id) && approvedByHuman(text) ? [{ key, rows: table.rows }] : [];
  });
}

function lookUpRecord(primary: string, deps: ConductorDeps, id: string): { lines: string[]; reason?: string } {
  const { branch, line } = resolveOriginDefault(primary, deps.git);
  deps.out(line);
  const fetched = fetchOriginTarget(primary, deps.git, branch);
  if (!fetched.ok) return { lines: [], reason: CONDUCTOR_OUT.refusedFetch(branch, fetched.why) };
  const run = conductorRun(primary, branch);
  const ticketDir = conductorTicketDir(primary, deps.git, run);
  const statuses = ticketStatuses(primary, ticketDir, deps.git, run);
  const status = statuses.get(id);
  if (status === undefined) return { lines: [], reason: CONDUCTOR_OUT.noTicketFile(id, ticketDir) };
  if (status !== "not started") return { lines: [], reason: RECORD_OF_OUT.notToStart(id, status) };
  const records = approvedRecordsOf(primary, deps.git, run, id);
  const shown = (ticket: string): string => {
    const has = statuses.get(ticket);
    return has === undefined ? RECORD_OF_OUT.noFile : has || RECORD_OF_OUT.noStatus;
  };
  const lines = records.flatMap(({ key, rows }) => [
    RECORD_OF_OUT.record(key), ...rows.map(({ ticket, wave }) => RECORD_OF_OUT.ticket(ticket, wave, shown(ticket))),
  ]);
  if (records.length === 0) return { lines, reason: RECORD_OF_OUT.noRecord(id) };
  return records.length === 1 ? { lines } : { lines, reason: RECORD_OF_OUT.severalRecords(id, records.length) };
}

function runRecordOf(id: string, deps: ConductorDeps, cwd: string): number {
  if (!isTicketId(id)) {
    deps.err(RECORD_OF_OUT.badId);
    return 2;
  }
  let marked = markedDeps(deps, cwd);
  try {
    const ctx = resolveConductorContext(cwd, deps.git);
    if ("error" in ctx) {
      marked.err(CONDUCTOR_OUT.notReady(CONDUCTOR_OUT.startNotRepo));
      return 1;
    }
    marked = markedDeps(deps, ctx.primary);
    const { lines, reason } = lookUpRecord(ctx.primary, marked, id);
    for (const line of lines) marked.out(oneLine(line));
    if (reason === undefined) return 0;
    marked.err(CONDUCTOR_OUT.notReady(oneLine(reason)));
  } catch (e) {
    marked.err(CONDUCTOR_OUT.notReady(oneLine(errText(e))));
  }
  return 1;
}

export async function runConductorCli(argv: string[], deps: ConductorDeps, cwd: string): Promise<number> {
  const parsed = parseConductorArgv(argv);
  if (parsed === undefined) {
    deps.err(CONDUCTOR_USAGE);
    return 2;
  }
  if (parsed.cmd === "start") return runStart(parsed.request, deps, cwd);
  if (parsed.cmd === "reply") return runReply(parsed.request, deps, cwd);
  if (parsed.cmd === "record-of") return runRecordOf(parsed.id, deps, cwd);
  let command = parsed;
  if (command.cmd === "open" || command.cmd === "precheck") {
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
      command = { cmd: command.cmd, target: { ...t, record: abs } };
    } else {
      command = { cmd: "open", target: { manifest: path.resolve(cwd, t.manifest), wave: t.wave } };
    }
  }
  const ctx = resolveConductorContext(cwd, deps.git);
  if ("error" in ctx) {
    deps.err(CONDUCTOR_OUT.refused(ctx.error));
    return command.cmd === "unattended" && command.command.cmd === "cap" ? 2 : 1;
  }
  const events = openConductorEvents(ctx, deps);
  if (events === undefined) return runCommand(command, ctx, deps);
  const refusals: string[] = [];
  const err = (line: string): void => {
    deps.err(line);
    if (line.startsWith(CONDUCTOR_OUT.refused(""))) refusals.push(line);
  };
  const code = await runCommand(command, ctx, { ...deps, events, err });
  if (refusals.length > 0 && writesRefusal(command.cmd)) {
    await events.add({ type: "refused", kind: "problem", text: refusals.join("\n"), command: command.cmd });
  }
  return code;
}

const INSTALL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const AZ_STATE: ReadonlyMap<string, string> = new Map([["completed", "MERGED"], ["active", "OPEN"], ["abandoned", "CLOSED"]]);

type Spawned = ReturnType<typeof spawnSync>;
const toolWhy = (r: Spawned): string =>
  firstLine(String(r.stderr ?? "") || String(r.stdout ?? "") || String(r.error ?? `exit ${r.status}`));

function ghPrState(pr: number, cwd: string): PrStateResult {
  const r = spawnSync("gh", ["pr", "view", String(pr), "--json", "state"], { cwd, encoding: "utf8" });
  if (r.status === 0) {
    try {
      const state = (JSON.parse(r.stdout) as { state?: unknown }).state;
      if (typeof state === "string") return { ok: true, state };
    } catch {}
  }
  return { ok: false, why: toolWhy(r) };
}

function azPrState(pr: number, cwd: string): PrStateResult {
  const args = ["repos", "pr", "show", "--id", String(pr), "--detect", "true", "--query", "status", "--output", "tsv"];
  const r = spawnSync("az", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) return { ok: false, why: toolWhy(r) };
  const status = firstLine(r.stdout);
  const state = AZ_STATE.get(status);
  return state !== undefined ? { ok: true, state } : { ok: false, why: status === "" ? "exit 0" : status };
}

export function createConductorHostDeps(): ConductorDeps {
  const err = (line: string): void => { process.stderr.write(`${line}\n`); };
  const git: ConductorDeps["git"] = (args, cwd, maxBuffer = 1024 * 1024) => {
    const r = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer });
    return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
  };
  return {
    driver: createChosenDriver(() => {
      const ctx = resolveConductorContext(process.cwd(), git);
      return readWindowFacts("error" in ctx ? process.cwd() : ctx.primary);
    }),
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
