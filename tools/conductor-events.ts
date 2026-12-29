import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { withFileLock } from "../guards/file-lock.js";
import type { ConductorContext, ConductorDeps } from "./conductor.js";
import { loadConfig } from "./config.js";

export const CONDUCTOR_EVENTS_FILE = "agc-conductor-events.jsonl";
export const CONDUCTOR_EVENTS_PREV_FILE = "agc-conductor-events.prev.jsonl";
const EVENTS_VERSION = 1;
const PRIMARY_MARK = "<primary>";
const HOME_MARK = "~";

export interface RunStart { window: string; by?: string }
export type RunStarted = { type: "run-started"; kind: "progress"; text: string; record: string; target: string } & Partial<RunStart>;
export interface QuestionSubject { manifest?: string; ticket?: string; topic?: string }
export interface MailedQuestion extends QuestionSubject { mail: number; text: string; asked?: string; deadline?: string }
export type ReplyAnswer =
  | { answer: "pick"; mail: number; token: string }
  | { answer: "recommended"; mail: number }
  | { answer: "ratify" | "overturn"; rulings: number[] }
  | { answer: "accept"; ticket: string; scenarios?: string[] };
export interface ListWaiting { rulings: number[]; checks: { ticket: string; scenarios: string[] }[] }

export type RefusedCommand = "state" | "open" | "close" | "wake" | "wave-done" | "check";

export type ConductorEvent =
  | RunStarted
  | { type: "integrator-opened"; kind: "progress"; text: string; wave: number; window: string; manifest?: string }
  | { type: "wave-closed"; kind: "progress"; text: string; wave: number; manifest: string; prs: number[] }
  | { type: "conductor-opened"; kind: "progress"; text: string; window: string }
  | { type: "conductor-told"; kind: "progress"; text: string; window: string; manifest: string }
  | { type: "run-ended"; kind: "progress" | "human-only"; text: string; manifest: string; waiting: { lane: string; why: string[] }[] }
  | ({ type: "question"; kind: "timed-question" | "human-only"; text: string; mail: number; window: string; asked?: string; deadline?: string } & QuestionSubject)
  | ({ type: "list"; kind: "human-only" | "progress"; text: string; manifest: string } & ListWaiting)
  | ({ type: "reply"; kind: "progress"; text: string; reply: number; manifest: string; by?: string } & ReplyAnswer)
  | { type: "close-window-by-hand"; kind: "human-only"; text: string }
  | { type: "integrator-gone"; kind: "problem"; text: string; wave: number; window: string }
  | { type: "window-not-closed"; kind: "problem"; text: string; window: string; of: "integrator" | "conductor" }
  | { type: "conductor-not-opened"; kind: "problem"; text: string }
  | { type: "pr-unverifiable"; kind: "problem"; text: string; pr: number }
  | { type: "refused"; kind: "problem"; text: string; command: RefusedCommand }
  | { type: "alive"; kind: "alive"; text: string; step: string; wave: number };

export interface ConductorEventLog {
  begin(first: RunStarted): Promise<void>;
  add(...events: ConductorEvent[]): Promise<void>;
}

export const EVENTS_OUT = {
  notWritten: (why: string): string => `conductor: event not written — ${why}`,
  runStarted: (record: string, target: string, by?: string): string =>
    `run started — record ${record}, target ${target}${by === undefined ? "" : `, by ${by}`}`,
  waveClosed: (wave: number, manifest: string, prs: number[]): string =>
    `wave ${wave} closed — ${manifest}, pull request ${prs.map((pr) => `#${pr}`).join(", ")}`,
  alive: (step: string, wave: number): string => `conductor alive — step ${step}, wave ${wave}`,
};

export const formatUtcSecond = (d: Date): string => d.toISOString().replace(/\.\d{3}Z$/, "Z");

export function runStartedEvent(record: string, target: string, start?: RunStart): RunStarted {
  return { type: "run-started", kind: "progress", text: EVENTS_OUT.runStarted(record, target, start?.by), record, target, ...start };
}

const isMissing = (e: unknown): boolean => (e as NodeJS.ErrnoException | null)?.code === "ENOENT";

const errorLine = (e: unknown): string => (e instanceof Error ? e.message : String(e)).trim().split(/\r?\n/)[0];

function spellings(dir: string): string[] {
  if (!path.isAbsolute(dir)) return [];
  const plain = path.resolve(dir);
  let real = plain;
  try { real = fs.realpathSync(plain); } catch {}
  return [...new Set([plain, real])].filter((p) => p !== path.parse(p).root).sort((a, b) => b.length - a.length);
}

export function pathMarker(primary: string): (text: string) => string {
  const marks = [[primary, PRIMARY_MARK], [os.homedir(), HOME_MARK]].flatMap(([dir, mark]) => spellings(dir).map((spelling) => ({
    found: new RegExp(`${spelling.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&")}(?![A-Za-z0-9_-])`, "g"), mark,
  })));
  return (text) => marks.reduce((marked, { found, mark }) => marked.replace(found, mark), text);
}

function setAside(file: string, kept: string): void {
  try {
    fs.renameSync(file, kept);
  } catch (e) {
    if (!isMissing(e)) throw e;
  }
}

function readIfThere(file: string): string {
  try {
    return fs.readFileSync(file, "utf8");
  } catch (e) {
    if (isMissing(e)) return "";
    throw e;
  }
}

function writtenLines(text: string): Record<string, unknown>[] {
  return text.split("\n").flatMap((line) => {
    try {
      const parsed: unknown = JSON.parse(line);
      return typeof parsed === "object" && parsed !== null ? [parsed as Record<string, unknown>] : [];
    } catch {
      return [];
    }
  });
}

function appendEvents(file: string, events: ConductorEvent[], primary: string, now: () => Date): void {
  const text = readIfThere(file);
  const written = writtenLines(text);
  const asked = new Set(written.filter((line) => line.type === "question").map((line) => line.mail));
  const fresh = events.filter((event) => event.type !== "question" || !asked.has(event.mail));
  if (fresh.length === 0) return;
  const last = written.reduce((max, { seq }) => (Number.isSafeInteger(seq) ? Math.max(max, seq as number) : max), 0);
  const at = formatUtcSecond(now());
  const mark = pathMarker(primary);
  const lines = fresh.map((event, i) =>
    `${JSON.stringify({ v: EVENTS_VERSION, seq: last + 1 + i, at, ...event }, (_key, value: unknown) => (typeof value === "string" ? mark(value) : value))}\n`);
  fs.appendFileSync(file, (text === "" || text.endsWith("\n") ? "" : "\n") + lines.join(""));
}

export function readQuestion(gitCommonDir: string, mail: number): MailedQuestion | undefined {
  const line = writtenLines(readIfThere(path.join(gitCommonDir, CONDUCTOR_EVENTS_FILE)))
    .find((written) => written.type === "question" && written.mail === mail);
  if (line === undefined) return undefined;
  const filled = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);
  const time = (value: unknown): string | undefined => {
    const text = filled(value);
    return text === undefined || Number.isNaN(Date.parse(text)) ? undefined : text;
  };
  return {
    mail, text: filled(line.text) ?? "", asked: time(line.asked), deadline: time(line.deadline),
    manifest: filled(line.manifest), ticket: filled(line.ticket), topic: filled(line.topic),
  };
}

export function openConductorEvents(ctx: ConductorContext, deps: Pick<ConductorDeps, "now" | "err">): ConductorEventLog | undefined {
  if (loadConfig(ctx.primary).conductorEvents !== true) return undefined;
  const file = path.join(ctx.gitCommonDir, CONDUCTOR_EVENTS_FILE);
  const write = async (events: ConductorEvent[], startsFile: boolean): Promise<void> => {
    try {
      await withFileLock(`${file}.lock`, () => {
        if (startsFile) setAside(file, path.join(ctx.gitCommonDir, CONDUCTOR_EVENTS_PREV_FILE));
        appendEvents(file, events, ctx.primary, deps.now);
      });
    } catch (e) {
      deps.err(EVENTS_OUT.notWritten(errorLine(e)));
    }
  };
  return {
    begin: (first) => write([first], true),
    add: async (...events) => { if (events.length > 0) await write(events, false); },
  };
}
