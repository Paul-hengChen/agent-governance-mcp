import * as fs from "node:fs";
import * as path from "node:path";
import { withFileLock } from "../guards/file-lock.js";
import { resolveTicketDir } from "./config.js";
import type { ConductorStep } from "./conductor.js";
import type { ListWaiting, MailedQuestion } from "./conductor-events.js";
import {
  AGENT_DECIDER, DECIDERS, DECISIONS_HEADER, findHandoffSections, isNamedHeading, parseManifest, readAgentDecision, readsNone,
  resolveWorktree, splitRow, ticketIds, type AgentDecisionPart, type DispatchableLane,
} from "./fanout-manifest.js";
import { hasFinishRecord, launchStatePaths, readLaunchState, type LaneLaunchRecord } from "./lane-launch.js";
import { parseTicketFile } from "./ticket-file.js";

const [HUMAN, , INTEGRATOR] = DECIDERS;
const RULING_CAP = 10;
const DASH = "—";
const PENDING_SUBITEM = "待人類決定";
const RULING_PARTS: readonly AgentDecisionPart[] = ["依據", "改回", "起因", "檢查", "改前", "改後"];
const SIMULATED_PARTS: readonly AgentDecisionPart[] = ["依據", "輸出"];

export type ReplyRequest =
  | { kind: "ratify" }
  | { kind: "overturn"; ruling: number; text: string }
  | { kind: "ticket"; id: string; text: string }
  | { kind: "accept"; id: string; scenarios?: string[]; text: string }
  | { kind: "topic"; topic: string; text: string };

export type UnattendedCommand =
  | { cmd: "list"; ticket?: string }
  | { cmd: "cap" }
  | { cmd: "answer"; reply: ReplyRequest }
  | { cmd: "take-answers" };

export interface AnswerableQuestion { mail: number; text: string; asked: string; deadline?: string; subject: string; ticket?: string }

export type OutsideChoice =
  | { kind: "pick"; question: AnswerableQuestion; token: string }
  | { kind: "recommended"; question: AnswerableQuestion }
  | { kind: "ratify"; rulings: number[] }
  | { kind: "overturn"; ruling: number }
  | { kind: "accept"; id: string; scenarios?: string[] };

export interface StoredFromOutside { number: number; line: string; hint?: string }

export interface UnattendedContext {
  primary: string;
  gitCommonDir: string;
  mailboxDir: string;
  manifestKey: string;
  run?: { step: ConductorStep; wave: number };
  recordNames: (lane: DispatchableLane) => string[];
  integratorOpen: () => Promise<boolean>;
  mailIntegrator: (message: { re: string; body: string }) => void;
  out: (line: string) => void;
  refuse: (reason: string) => void;
  listed?: (waiting: ListWaiting) => void;
  now: () => Date;
}

export const UNATTENDED_OUT = {
  title: (manifest: string) => `無人值守清單 — ${manifest}`,
  empty: (manifest: string) => `無人值守清單 — ${manifest}：沒有等你的事`,
  warning: (k: number) => `⚠ 已連續代理 ${k} 次，到上限了：新的問題會停下來等你。切票或波次安排可能有問題。`,
  rulings: (count: number) => `一、代理的決定，還沒追認（${count}）`,
  waiting: (count: number) => `二、停著等你（${count}）`,
  pending: (count: number) => `三、不擋流程的待決事項（${count}）`,
  stored: (count: number) => `已記下、等整合者搬進清單（${count}）`,
  waitsForCut: (lane: string) => `${lane}：等你看 cut（approval 是 human）`,
  reason: (why: string) => ` — 原因：${why}`,
  notMoved: " — 還沒搬進清單",
  noHistory: "沒有裁決，也沒有回覆",
  cap: (k: number) => `agent rulings since the last human answer: ${k} of ${RULING_CAP}`,
  storedReply: (row: string) => `stored reply: ${row}`,
  recorded: (n: number, row: string) => `recorded as reply #${n}: ${row}`,
  appended: (row: string) => `appended: ${row}`,
  nothing: "nothing to ratify — every ruling the last list printed has an answer",
  openCommand: (manifest: string, wave: number) =>
    `no integrator is open — open one with: conductor.mjs open --manifest ${manifest} --wave ${wave}`,
  waveClosed: (wave: number) => `wave ${wave} is closed — conductor.mjs wave-done opens the next integrator, which takes the replies`,
  mail: (n: number, manifest: string) => `reply #${n} is stored — run conductor.mjs take-answers --manifest ${manifest}`,
  refusedNoManifest: "no manifest is recorded yet; name it with --manifest <manifest>",
  refusedUnreadable: (manifest: string) => `cannot read ${manifest} in the primary checkout`,
  refusedNoTable: (manifest: string) => `${manifest} has no readable ## Decisions table`,
  refusedStore: (file: string) => `the reply store ${file} does not parse; repair the line or move the file aside`,
  refusedRuling: (manifest: string, n: number) => `${manifest} has no agent ruling ${n}`,
  refusedText: "the reply has no text",
  refusedTicket: (manifest: string, id: string) => `no lane and no ruling row of ${manifest} names ${id}`,
  refusedScenario: (scenario: string, id: string) => `${scenario} is not a device-or-person scenario of ${id}`,
  refusedTopic: 'a topic is not empty and holds no "：" and no line break',
  refusedMail: (mail: number) => `mail ${mail} is no question of this run`,
  refusedMailTime: (mail: number) => `mail ${mail} has no readable time; answer it at the machine`,
  refusedMailText: (mail: number) => `mail ${mail} has no text; answer it at the machine`,
  refusedMailSubject: (mail: number) => `mail ${mail} names no ticket and no topic; answer it at the machine`,
  refusedMailManifest: (mail: number) => `mail ${mail} names no manifest and none is recorded; answer it at the machine`,
  refusedMailReplied: (mail: number, n: number) => `mail ${mail} has reply #${n} already`,
  refusedMailLate: (mail: number, deadline: string) =>
    `the time to answer mail ${mail} ended at ${deadline}; ratify or overturn the agent's ruling by its number`,
  refusedMailOutdated: (mail: number, subject: string) => `mail ${mail} is out of date — ${subject} has a later reply`,
  refusedRulingAnswered: (n: number) => `agent ruling ${n} has an answer already`,
  refusedRulingPart: (n: number) => `agent ruling ${n} has no 改回 part; overturn it at the machine`,
  refusedNoCheck: (id: string) => `${id} has no check that waits for a person`,
  refusedCheck: (scenario: string, id: string) => `${scenario} is no check of ${id} that waits for a person`,
};

class Refusal extends Error {
  constructor(reason: string, readonly exitCode = 1) {
    super(reason);
  }
}

const LINE_BREAK_RE = /\r\n|\r|\n/g;
const oneLine = (content: string): string => content.replace(LINE_BREAK_RE, "<br>");
export const splitScenarioIds = (ids: string): string[] => ids.split(/[、,，\s]+/).filter((id) => id !== "");

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isCount = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;

function localDay(iso: string): string {
  const d = new Date(iso);
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

interface Entry {
  date: string;
  decider: string;
  content: string;
  source: string;
  stored: boolean;
  ruling?: number;
}

interface DecisionsTable { rows: Entry[]; firstLine: number; lastLine: number }

function readDecisionsTable(text: string): DecisionsTable | undefined {
  const lines = text.split("\n");
  const headings = lines.flatMap((l, i) => (l.startsWith("## ") && l.slice(3).trim().startsWith("Decisions") ? [i] : []));
  if (headings.length !== 1) return undefined;
  let first = headings[0] + 1;
  while (first < lines.length && !/^(\||##? )/.test(lines[first])) first++;
  if (!lines[first]?.startsWith("|")) return undefined;
  const header = splitRow(lines[first]);
  if (header.length !== DECISIONS_HEADER.length || !DECISIONS_HEADER.every((c, i) => header[i] === c)) return undefined;
  let last = first;
  while (lines[last + 1]?.startsWith("|")) last++;

  let rulings = 0;
  const rows: Entry[] = [];
  for (let i = first + 1; i <= last; i++) {
    const cells = splitRow(lines[i]);
    if (i === first + 1 && cells.every((c) => /^:?-+:?$/.test(c))) continue;
    const [date = "", decider = "", ...rest] = cells;
    const source = rest.length > 1 ? (rest.pop() as string) : "";
    const row: Entry = { date, decider, content: unescapePipes(rest.join(" | ")), source: unescapePipes(source), stored: false };
    rows.push(decider === AGENT_DECIDER ? { ...row, ruling: ++rulings } : row);
  }
  return { rows, firstLine: first, lastLine: last };
}

function unescapePipes(cell: string): string {
  return cell.replaceAll("\\|", "|");
}

interface StoredReply { number: number; at: string; rows: string[]; outside?: true; mail?: number; by?: string }

const isStoredReply = (v: unknown): v is StoredReply =>
  isObj(v) && isCount(v.number) && typeof v.at === "string" && !Number.isNaN(Date.parse(v.at)) &&
  Array.isArray(v.rows) && v.rows.length > 0 && v.rows.every((r) => typeof r === "string") &&
  (v.outside === undefined || v.outside === true) && (v.mail === undefined || isCount(v.mail)) &&
  (v.by === undefined || typeof v.by === "string");

const storeFile = (ctx: UnattendedContext): string =>
  path.join(ctx.mailboxDir, `replies-${encodeURIComponent(ctx.manifestKey)}.jsonl`);
const listedFile = (ctx: UnattendedContext): string =>
  path.join(ctx.mailboxDir, `listed-${encodeURIComponent(ctx.manifestKey)}.json`);

function parseJson(file: string, text: string): unknown {
  try { return JSON.parse(text); } catch { throw new Refusal(UNATTENDED_OUT.refusedStore(file)); }
}

function readStore(file: string): StoredReply[] {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter((l) => l.trim() !== "").map((line) => {
    const reply = parseJson(file, line);
    if (!isStoredReply(reply)) throw new Refusal(UNATTENDED_OUT.refusedStore(file));
    return reply;
  });
}

function readListed(file: string): Set<number> {
  if (!fs.existsSync(file)) return new Set();
  const listed = parseJson(file, fs.readFileSync(file, "utf8"));
  if (!isObj(listed) || !Array.isArray(listed.rulings) || !listed.rulings.every(isCount)) {
    throw new Refusal(UNATTENDED_OUT.refusedStore(file));
  }
  return new Set(listed.rulings);
}

function replaceFile(file: string, content: string | Buffer, mode?: number): void {
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, content, { mode });
  fs.renameSync(tmp, file);
}

const replySource = (reply: StoredReply): string => `reply #${reply.number}${reply.outside === true ? "，外部程式" : ""}`;

const replyNumber = (entry: Entry): number | undefined => {
  const m = entry.decider === HUMAN ? /^reply #(\d+)(?:，外部程式)?$/.exec(entry.source) : null;
  return m === null ? undefined : Number(m[1]);
};

interface Ledger {
  bytes: Buffer;
  text: string;
  table: DecisionsTable;
  replies: StoredReply[];
  waiting: StoredReply[];
  nextNumber: number;
  entries: Entry[];
  rulings: Entry[];
}

function readLedger(ctx: UnattendedContext): Ledger {
  let bytes: Buffer;
  try {
    bytes = fs.readFileSync(path.join(ctx.primary, ctx.manifestKey));
  } catch {
    throw new Refusal(UNATTENDED_OUT.refusedUnreadable(ctx.manifestKey), 2);
  }
  const text = bytes.toString("utf8");
  const table = readDecisionsTable(text);
  if (table === undefined) throw new Refusal(UNATTENDED_OUT.refusedNoTable(ctx.manifestKey), 2);
  const replies = readStore(storeFile(ctx));
  const moved = new Set(table.rows.map(replyNumber).filter((n) => n !== undefined));
  const waiting = replies.filter((r) => !moved.has(r.number)).sort((a, b) => a.number - b.number);
  const stored = waiting.flatMap((r) => r.rows.map((content): Entry =>
    ({ date: localDay(r.at), decider: HUMAN, content, source: replySource(r), stored: true })));
  return {
    bytes, text, table, replies, waiting,
    nextNumber: 1 + [...moved, ...replies.map((r) => r.number)].reduce((max, n) => Math.max(max, n), 0),
    entries: [...table.rows, ...stored],
    rulings: table.rows.filter((r) => r.ruling !== undefined),
  };
}

interface Answer { verb: "追認" | "推翻"; rulings: number[] }

function answerIn(entry: Entry): Answer | undefined {
  if (entry.decider !== HUMAN) return undefined;
  const ratified = /^追認 代理第 (\d+(?:、\d+)*) 項/.exec(entry.content);
  if (ratified !== null) return { verb: "追認", rulings: ratified[1].split("、").map(Number) };
  const overturned = /^推翻 代理第 (\d+) 項/.exec(entry.content);
  return overturned === null ? undefined : { verb: "推翻", rulings: [Number(overturned[1])] };
}

const answersTo = (ledger: Ledger, ruling: Entry): { verb: Answer["verb"]; source: string }[] =>
  ledger.entries.flatMap((e) => {
    const answer = answerIn(e);
    return answer?.rulings.includes(ruling.ruling as number) === true ? [{ verb: answer.verb, source: e.source }] : [];
  });

const unanswered = (ledger: Ledger): Entry[] => ledger.rulings.filter((r) => answersTo(ledger, r).length === 0);

const ruledSubject = (content: string): string | undefined => /^裁決\s+([^：]+)：/.exec(content)?.[1].trim();

function checkedScenarios(content: string, word: "模擬驗收" | "部分驗收"): { ticket: string; ids: string[] } | undefined {
  const m = new RegExp(`^${word}\\s+([^\\s：]+)\\s+([^：]+)：`).exec(content);
  return m === null ? undefined : { ticket: m[1], ids: splitScenarioIds(m[2]) };
}

function acceptsTicket(content: string, id: string): boolean {
  const prefix = `驗收 ${id}`;
  return id !== "" && content.startsWith(prefix) && ["：", " "].includes(content.charAt(prefix.length));
}

const isAgentEntryOn = (e: Entry, id: string): boolean => e.decider === AGENT_DECIDER &&
  (ruledSubject(e.content) === id || checkedScenarios(e.content, "模擬驗收")?.ticket === id);
const isReplyOn = (e: Entry, id: string): boolean => e.decider === HUMAN &&
  (ruledSubject(e.content) === id || acceptsTicket(e.content, id) || checkedScenarios(e.content, "部分驗收")?.ticket === id);

function agentRulingsInARow(ledger: Ledger): number {
  if (ledger.waiting.length > 0) return 0;
  const deciders = ledger.table.rows.map((r) => r.decider);
  const sinceHuman = ledger.table.rows.slice(deciders.lastIndexOf(HUMAN) + 1);
  return sinceHuman.filter((r) => r.decider === AGENT_DECIDER && r.content.startsWith("裁決")).length;
}

interface Ticket { status?: string; question?: string; checks: { id: string; what: string }[] }
type TicketLookup = (id: string, lane: DispatchableLane | undefined) => Ticket | undefined;

function openQuestion(text: string): string | undefined {
  let inFence = false;
  let inside = false;
  const found: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (/^(```|~~~)/.test(t)) inFence = !inFence;
    else if (!inFence && /^##?\s/.test(t)) {
      inside = /^##\s+Open question$/.test(t);
      continue;
    }
    if (inside) found.push(t);
  }
  const question = found.join(" ").replace(/\s+/g, " ").trim();
  return question === "" ? undefined : question;
}

function readTickets(dir: string): Map<string, Ticket> {
  const tickets = new Map<string, Ticket>();
  let names: string[] = [];
  try { names = fs.readdirSync(dir).filter((n) => n.endsWith(".md") && n.toLowerCase() !== "readme.md").sort(); } catch {}
  for (const name of names) {
    let text: string;
    try { text = fs.readFileSync(path.join(dir, name), "utf8"); } catch { continue; }
    const { fields, scenarios } = parseTicketFile(text);
    if (typeof fields.id !== "string") continue;
    tickets.set(fields.id, {
      status: typeof fields.status === "string" ? fields.status : undefined,
      question: openQuestion(text),
      checks: scenarios.flatMap((s) =>
        (s.verification?.kind === "device-or-person" ? [{ id: s.id, what: s.verification.check ?? s.title }] : [])),
    });
  }
  return tickets;
}

function ticketLookup(primary: string): TicketLookup {
  const ticketDir = path.relative(primary, resolveTicketDir(primary));
  const read = new Map<string, Map<string, Ticket>>();
  const inCheckout = (checkout: string): Map<string, Ticket> => {
    const known = read.get(checkout) ?? readTickets(path.join(checkout, ticketDir));
    read.set(checkout, known);
    return known;
  };
  return (id, lane) => {
    const wt = lane === undefined ? undefined : resolveWorktree(lane.worktree, primary);
    return (wt?.ok === true ? inCheckout(wt.path).get(id) : undefined) ?? inCheckout(primary).get(id);
  };
}

const laneOf = (lanes: DispatchableLane[], id: string): DispatchableLane | undefined =>
  lanes.find((l) => ticketIds(l.ticket).includes(id));

function requireNamed(ctx: UnattendedContext, ledger: Ledger, lanes: DispatchableLane[], id: string): void {
  const named = laneOf(lanes, id) !== undefined || ledger.table.rows.some((r) => isAgentEntryOn(r, id) || isReplyOn(r, id));
  if (!named) throw new Refusal(UNATTENDED_OUT.refusedTicket(ctx.manifestKey, id));
}

function launchRecords(ctx: UnattendedContext): Record<string, LaneLaunchRecord> {
  const r = readLaunchState(launchStatePaths(ctx.gitCommonDir).state);
  if (!r.ok) throw new Refusal(r.error);
  return r.state.manifests[ctx.manifestKey]?.lanes ?? {};
}

function noIntegratorLine(ctx: UnattendedContext): string {
  if (ctx.run?.step === "wave-closed") return UNATTENDED_OUT.waveClosed(ctx.run.wave);
  const wave = ctx.run?.wave ?? Object.values(launchRecords(ctx)).reduce((max, r) => Math.max(max, r.wave), 1);
  return UNATTENDED_OUT.openCommand(ctx.manifestKey, wave);
}

function rulingLines(ledger: Ledger, rulings: Entry[]): string[] {
  const read = rulings.map((entry) => ({ entry, decision: readAgentDecision(entry.content) }));
  const unchecked = read.filter(({ decision: d }) =>
    d.problems.length === 0 && d.kind === "裁決" && d.parts.檢查?.replace(/[；。\s]+$/, "") === "無");
  const others = read.filter((r) => !unchecked.includes(r));
  return [...unchecked, ...others].flatMap(({ entry, decision: d }) => {
    const head = `代理第 ${entry.ruling} 項（${entry.date}）`;
    if (d.problems.length > 0) return [`${head}：${entry.content}`];
    const simulated = d.kind === "模擬驗收";
    const what = simulated ? `模擬驗收 ${d.subject} ${d.scenarioIds}` : d.subject;
    const parts = (simulated ? SIMULATED_PARTS : RULING_PARTS).filter((p) => d.parts[p] !== undefined);
    return [`${head}${what}：${d.outcome}`, ...parts.map((p) => `  ${p}：${d.parts[p]}`)];
  });
}

function coveredScenarios(ledger: Ledger, ticket: string, all: string[]): Set<string> {
  const overturned = new Set(ledger.entries.map(answerIn).flatMap((a) => (a?.verb === "推翻" ? a.rulings : [])));
  const simulated = ledger.rulings.flatMap((r) => {
    const s = checkedScenarios(r.content, "模擬驗收");
    return s?.ticket === ticket ? [{ ruling: r.ruling as number, ids: s.ids }] : [];
  });
  const covered = new Set<string>();
  for (const entry of ledger.entries) {
    if (ruledSubject(entry.content) === ticket) {
      covered.clear();
    } else if (entry.ruling !== undefined) {
      for (const id of simulated.find((s) => s.ruling === entry.ruling)?.ids ?? []) covered.add(id);
    } else if (entry.decider === HUMAN) {
      const partial = checkedScenarios(entry.content, "部分驗收");
      if (partial?.ticket === ticket) for (const id of partial.ids) covered.add(id);
      if (acceptsTicket(entry.content, ticket)) for (const id of all) covered.add(id);
      const answer = answerIn(entry);
      const undone = answer?.verb === "推翻" ? simulated.find((s) => s.ruling === answer.rulings[0]) : undefined;
      if (undone === undefined) continue;
      const standing = simulated.filter((s) => s.ruling > undone.ruling && !overturned.has(s.ruling)).flatMap((s) => s.ids);
      for (const id of undone.ids) if (!standing.includes(id)) covered.delete(id);
    }
  }
  return covered;
}

interface LeftQuestion { subject: string; question: string; why?: string }

function questionsLeftToTheHuman(ledger: Ledger): LeftQuestion[] {
  const { rows } = ledger.table;
  return rows.flatMap((row, at) => {
    const m = row.decider === INTEGRATOR ? /^留給人類\s+([^：]+)：(.*)$/.exec(row.content) : null;
    if (m === null) return [];
    const subject = m[1].trim();
    const reply = /^reply #\d+$/.test(subject) ? new RegExp(`${subject}(?!\\d)`) : undefined;
    const closed = rows.slice(at + 1).some((r) => r.decider === HUMAN &&
      (ruledSubject(r.content) === subject || acceptsTicket(r.content, subject) || reply?.test(r.content) === true));
    if (closed) return [];
    const split = m[2].lastIndexOf("；原因：");
    return [split === -1 ? { subject, question: m[2] } : { subject, question: m[2].slice(0, split), why: m[2].slice(split + 4) }];
  });
}

function waitingLines(ctx: UnattendedContext, ledger: Ledger): { lines: string[]; checks: ListWaiting["checks"] } {
  const lanes = parseManifest(ledger.text).dispatchable;
  const findTicket = ticketLookup(ctx.primary);
  const launched = launchRecords(ctx);
  const left = questionsLeftToTheHuman(ledger);
  const stopped = lanes.flatMap((lane) => ticketIds(lane.ticket).flatMap((id) => {
    const ticket = findTicket(id, lane);
    const why = /^stopped\s+—\s+(\S.*)$/.exec(ticket?.status ?? "")?.[1];
    return ticket === undefined || why === undefined ? [] : [{ id, lane, ticket, why }];
  }));
  const awaitsPerson = (s: { why: string }): boolean => s.why === "awaiting manual verification";
  const questions = stopped.filter((s) => !awaitsPerson(s) && !/^(waiting on|abandoned by) /.test(s.why));
  const unchecked = stopped.filter(awaitsPerson).flatMap(({ id, ticket }) => {
    const covered = coveredScenarios(ledger, id, ticket.checks.map((c) => c.id));
    const open = ticket.checks.filter((c) => !covered.has(c.id));
    return open.length === 0 ? [] : [{ id, open }];
  });

  const lines = [
    ...questions.map(({ id, lane, ticket }) => {
      const reasons = left.flatMap((q) => (q.subject === id && q.why !== undefined ? [q.why] : []));
      return ticketLine(id, lane, ticket) + (reasons.length > 0 ? UNATTENDED_OUT.reason(reasons.join("；")) : "");
    }),
    ...lanes.filter((l) => l.approval === "human" && !Object.hasOwn(launched, l.lane) && !hasFinishRecord(ctx.primary, ctx.recordNames(l)))
      .map((l) => UNATTENDED_OUT.waitsForCut(l.lane)),
    ...left.filter((q) => !questions.some((s) => s.id === q.subject))
      .map((q) => `${q.subject}：${q.question}${q.why === undefined ? "" : UNATTENDED_OUT.reason(q.why)}`),
    ...unchecked.flatMap(({ id, open }) => open.map((c) => `${id} ${c.id}：${c.what}`)),
  ];
  return { lines, checks: unchecked.map(({ id, open }) => ({ ticket: id, scenarios: open.map((c) => c.id) })) };
}

function ticketLine(id: string, lane: DispatchableLane | undefined, ticket: Ticket | undefined): string {
  const question = ticket?.question === undefined ? "" : ` — ${ticket.question}`;
  return `${id}（${lane?.lane ?? DASH}）：${ticket?.status ?? DASH}${question}`;
}

function pendingItems(text: string): string[] {
  const items: string[] = [];
  let inside = false;
  let continues = false;
  for (const { text: line } of findHandoffSections(text).flatMap((s) => s.lines)) {
    if (line.startsWith("### ")) {
      inside = isNamedHeading(line.slice(4).trim(), PENDING_SUBITEM);
      continues = false;
    } else if (inside && line.trim() === "") {
      continues = false;
    } else if (inside) {
      const marker = /^(?:[-*+]|\d+\.)\s+/.exec(line);
      const joins = marker === null && items.length > 0 && (continues || /^\s/.test(line));
      if (joins) items[items.length - 1] += ` ${line.trim()}`;
      else items.push(line.slice(marker?.[0].length ?? 0).trim());
      continues = true;
    }
  }
  return items.filter((item) => !readsNone(item));
}

async function list(ctx: UnattendedContext): Promise<number> {
  const ledger = readLedger(ctx);
  const rulings = unanswered(ledger);
  const numbers = rulings.map((r) => r.ruling as number);
  const { lines: waiting, checks } = waitingLines(ctx, ledger);
  const pending = pendingItems(ledger.text);
  const stored = ledger.waiting.map((r) => oneLine(r.rows[0]));
  const hint = stored.length > 0 && !(await ctx.integratorOpen()) ? [noIntegratorLine(ctx)] : [];
  const inARow = agentRulingsInARow(ledger);

  const body = [
    ...(inARow >= RULING_CAP ? [UNATTENDED_OUT.warning(inARow)] : []),
    ...(rulings.length > 0 ? [UNATTENDED_OUT.rulings(rulings.length), ...rulingLines(ledger, rulings)] : []),
    ...(waiting.length > 0 ? [UNATTENDED_OUT.waiting(waiting.length), ...waiting] : []),
    ...(pending.length > 0 ? [UNATTENDED_OUT.pending(pending.length), ...pending] : []),
    ...(stored.length > 0 ? [UNATTENDED_OUT.stored(stored.length), ...stored, ...hint] : []),
  ];
  const lines = body.length === 0 ? [UNATTENDED_OUT.empty(ctx.manifestKey)] : [UNATTENDED_OUT.title(ctx.manifestKey), ...body];
  ctx.listed?.({ rulings: numbers, checks });
  for (const line of lines) ctx.out(line);
  fs.mkdirSync(ctx.mailboxDir, { recursive: true });
  replaceFile(listedFile(ctx), `${JSON.stringify({ rulings: numbers })}\n`);
  return 0;
}

function listTicket(ctx: UnattendedContext, id: string): number {
  const ledger = readLedger(ctx);
  const lanes = parseManifest(ledger.text).dispatchable;
  requireNamed(ctx, ledger, lanes, id);
  const lane = laneOf(lanes, id);
  const overturnsCheckOn = (e: Entry): boolean => {
    const answer = answerIn(e);
    const ruling = answer?.verb === "推翻" ? ledger.rulings.find((r) => r.ruling === answer.rulings[0]) : undefined;
    return ruling !== undefined && checkedScenarios(ruling.content, "模擬驗收")?.ticket === id;
  };
  const history = ledger.entries.flatMap((e) => {
    if (isAgentEntryOn(e, id)) {
      const answers = answersTo(ledger, e).map((a) => ` — ${a.source} ${a.verb}`);
      return [`代理第 ${e.ruling} 項（${e.date}）：${e.content}${answers.join("")}`];
    }
    if (!isReplyOn(e, id) && !overturnsCheckOn(e)) return [];
    return [`${e.source}（${e.date}）：${oneLine(e.content)}${e.stored ? UNATTENDED_OUT.notMoved : ""}`];
  });
  ctx.out(ticketLine(id, lane, ticketLookup(ctx.primary)(id, lane)));
  for (const line of history.length > 0 ? history : [UNATTENDED_OUT.noHistory]) ctx.out(line);
  return 0;
}

function cap(ctx: UnattendedContext): number {
  const ledger = readLedger(ctx);
  const inARow = agentRulingsInARow(ledger);
  ctx.out(UNATTENDED_OUT.cap(inARow));
  for (const r of ledger.waiting) ctx.out(UNATTENDED_OUT.storedReply(oneLine(r.rows[0])));
  return inARow >= RULING_CAP ? 1 : 0;
}

function rowsOf(ctx: UnattendedContext, ledger: Ledger, reply: ReplyRequest): string[] {
  if (reply.kind === "ratify") {
    const listed = readListed(listedFile(ctx));
    const numbers = unanswered(ledger).map((r) => r.ruling as number).filter((n) => listed.has(n));
    return numbers.length === 0 ? [] : [`追認 代理第 ${numbers.join("、")} 項`];
  }
  const { text } = reply;
  if (text.trim() === "") throw new Refusal(UNATTENDED_OUT.refusedText);
  if (reply.kind === "overturn") {
    const ruling = ledger.rulings.find((r) => r.ruling === reply.ruling);
    if (ruling === undefined) throw new Refusal(UNATTENDED_OUT.refusedRuling(ctx.manifestKey, reply.ruling));
    const subject = ruledSubject(ruling.content);
    return [`推翻 代理第 ${reply.ruling} 項：${text}`, ...(subject === undefined ? [] : [`裁決 ${subject}：${text}`])];
  }
  if (reply.kind === "topic") {
    const topic = reply.topic.trim();
    if (topic === "" || /[：\r\n]/.test(reply.topic)) throw new Refusal(UNATTENDED_OUT.refusedTopic);
    return [`裁決 ${topic}：${text}`];
  }
  const lanes = parseManifest(ledger.text).dispatchable;
  requireNamed(ctx, ledger, lanes, reply.id);
  if (reply.kind === "ticket") return [`裁決 ${reply.id}：${text}`];
  if (reply.scenarios === undefined) return [`驗收 ${reply.id}：${text}`];
  const checks = ticketLookup(ctx.primary)(reply.id, laneOf(lanes, reply.id))?.checks ?? [];
  const unknown = reply.scenarios.find((s) => !checks.some((c) => c.id === s));
  if (unknown !== undefined) throw new Refusal(UNATTENDED_OUT.refusedScenario(unknown, reply.id));
  return [`部分驗收 ${reply.id} ${reply.scenarios.join("、")}：${text}`];
}

async function answer(ctx: UnattendedContext, reply: ReplyRequest): Promise<number> {
  const hint = (await ctx.integratorOpen()) ? undefined : noIntegratorLine(ctx);
  const store = storeFile(ctx);
  return withFileLock(`${store}.lock`, () => {
    const ledger = readLedger(ctx);
    const rows = rowsOf(ctx, ledger, reply);
    if (rows.length === 0) {
      ctx.out(UNATTENDED_OUT.nothing);
      return 0;
    }
    const stored: StoredReply = { number: ledger.nextNumber, at: ctx.now().toISOString(), rows };
    fs.appendFileSync(store, `${JSON.stringify(stored)}\n`);
    ctx.out(UNATTENDED_OUT.recorded(stored.number, oneLine(rows[0])));
    if (hint === undefined) ctx.mailIntegrator({ re: "take-answers", body: UNATTENDED_OUT.mail(stored.number, ctx.manifestKey) });
    else ctx.out(hint);
    return 0;
  });
}

export function answerableQuestion(mail: number, line: MailedQuestion | undefined, recorded: string | undefined):
  { ok: true; question: AnswerableQuestion; manifest: string } | { ok: false; reason: string } {
  const no = (reason: string): { ok: false; reason: string } => ({ ok: false, reason });
  if (line === undefined) return no(UNATTENDED_OUT.refusedMail(mail));
  const { text, asked, deadline, ticket } = line;
  if (asked === undefined) return no(UNATTENDED_OUT.refusedMailTime(mail));
  if (text === "") return no(UNATTENDED_OUT.refusedMailText(mail));
  const subject = ticket ?? line.topic;
  if (subject === undefined) return no(UNATTENDED_OUT.refusedMailSubject(mail));
  const manifest = line.manifest ?? recorded;
  if (manifest === undefined) return no(UNATTENDED_OUT.refusedMailManifest(mail));
  return { ok: true, manifest, question: { mail, text, asked, deadline, subject, ticket } };
}

function hasLaterReply(ledger: Ledger, { asked, subject }: AnswerableQuestion): boolean {
  const askedOn = localDay(asked);
  return ledger.replies.some((r) => Date.parse(r.at) > Date.parse(asked) && r.rows.some((row) => ruledSubject(row) === subject)) ||
    ledger.table.rows.some((r) => r.decider === HUMAN && replyNumber(r) === undefined && ruledSubject(r.content) === subject &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.date) && r.date > askedOn);
}

function rulingsToAnswer(ctx: UnattendedContext, ledger: Ledger, numbers: number[]): Entry[] {
  const rulings = numbers.map((n) => {
    const ruling = ledger.rulings.find((r) => r.ruling === n);
    if (ruling === undefined) throw new Refusal(UNATTENDED_OUT.refusedRuling(ctx.manifestKey, n));
    return ruling;
  });
  const answered = rulings.find((r) => answersTo(ledger, r).length > 0);
  if (answered !== undefined) throw new Refusal(UNATTENDED_OUT.refusedRulingAnswered(answered.ruling as number));
  return rulings;
}

function rowsOfChoice(ctx: UnattendedContext, ledger: Ledger, choice: OutsideChoice): string[] {
  const mustName = (id: string): void => requireNamed(ctx, ledger, parseManifest(ledger.text).dispatchable, id);
  switch (choice.kind) {
    case "pick":
    case "recommended": {
      const { mail, text, deadline, subject, ticket } = choice.question;
      if (ticket !== undefined) mustName(ticket);
      const replied = ledger.replies.find((r) => r.mail === mail);
      if (replied !== undefined) throw new Refusal(UNATTENDED_OUT.refusedMailReplied(mail, replied.number));
      if (deadline !== undefined && ctx.now().getTime() > Date.parse(deadline)) {
        throw new Refusal(UNATTENDED_OUT.refusedMailLate(mail, deadline));
      }
      if (hasLaterReply(ledger, choice.question)) throw new Refusal(UNATTENDED_OUT.refusedMailOutdated(mail, subject));
      return [`裁決 ${subject}：問題「${text}」：${choice.kind === "pick" ? `選 ${choice.token}` : "照整合者的建議"}`];
    }
    case "ratify":
      rulingsToAnswer(ctx, ledger, choice.rulings);
      return [`追認 代理第 ${choice.rulings.join("、")} 項`];
    case "overturn": {
      const [ruling] = rulingsToAnswer(ctx, ledger, [choice.ruling]);
      const { kind, subject, outcome, parts, problems } = readAgentDecision(ruling.content);
      if (kind !== "裁決" || problems.length > 0 || parts.改回 === undefined) {
        throw new Refusal(UNATTENDED_OUT.refusedRulingPart(choice.ruling));
      }
      const text = `不採用代理第 ${choice.ruling} 項的決定「${outcome}」，照它的改回做：${parts.改回}`;
      return [`推翻 代理第 ${choice.ruling} 項：${text}`, `裁決 ${subject}：${text}`];
    }
    case "accept": {
      const { id, scenarios } = choice;
      mustName(id);
      const waiting = waitingLines(ctx, ledger).checks.filter((c) => c.ticket === id).flatMap((c) => c.scenarios);
      if (scenarios === undefined) {
        if (waiting.length === 0) throw new Refusal(UNATTENDED_OUT.refusedNoCheck(id));
        return [`驗收 ${id}：驗收通過`];
      }
      const unknown = scenarios.find((s) => !waiting.includes(s));
      if (unknown !== undefined) throw new Refusal(UNATTENDED_OUT.refusedCheck(unknown, id));
      return [`部分驗收 ${id} ${scenarios.join("、")}：驗收通過`];
    }
  }
}

export async function storeFromOutside(ctx: UnattendedContext, choice: OutsideChoice, by: string | undefined): Promise<StoredFromOutside | undefined> {
  try {
    const open = await ctx.integratorOpen();
    const store = storeFile(ctx);
    return await withFileLock(`${store}.lock`, () => {
      const ledger = readLedger(ctx);
      const rows = rowsOfChoice(ctx, ledger, choice);
      const hint = open ? undefined : noIntegratorLine(ctx);
      const number = ledger.nextNumber;
      const mail = "question" in choice ? choice.question.mail : undefined;
      const stored: StoredReply = { number, at: ctx.now().toISOString(), rows, outside: true, mail, by };
      fs.appendFileSync(store, `${JSON.stringify(stored)}\n`);
      if (open) ctx.mailIntegrator({ re: "take-answers", body: UNATTENDED_OUT.mail(number, ctx.manifestKey) });
      return { number, line: UNATTENDED_OUT.recorded(number, oneLine(rows[0])), hint };
    });
  } catch (e) {
    ctx.refuse(e instanceof Error ? e.message : String(e));
    return undefined;
  }
}

function insertAfterLine(bytes: Buffer, table: DecisionsTable, rows: string[]): Buffer {
  const lineEnd = (line: number): number => {
    let at = -1;
    for (let i = 0; i <= line; i++) {
      at = bytes.indexOf(0x0a, at + 1);
      if (at === -1) return -1;
    }
    return at;
  };
  const headerEnd = lineEnd(table.firstLine);
  const eol = headerEnd > 0 && bytes[headerEnd - 1] === 0x0d ? "\r\n" : "\n";
  const end = lineEnd(table.lastLine);
  if (end === -1) return Buffer.concat([bytes, Buffer.from(rows.map((r) => `${eol}${r}`).join(""))]);
  return Buffer.concat([bytes.subarray(0, end + 1), Buffer.from(rows.map((r) => `${r}${eol}`).join("")), bytes.subarray(end + 1)]);
}

async function takeAnswers(ctx: UnattendedContext): Promise<number> {
  return withFileLock(`${storeFile(ctx)}.lock`, () => {
    const ledger = readLedger(ctx);
    const moved = ledger.entries.filter((e) => e.stored).map((e) => ({ ...e, content: oneLine(e.content) }));
    if (moved.length === 0) return 0;
    const file = path.join(ctx.primary, ctx.manifestKey);
    const rows = moved.map((e) => `| ${e.date} | ${e.decider} | ${e.content.replaceAll("|", "\\|")} | ${e.source} |`);
    replaceFile(file, insertAfterLine(ledger.bytes, ledger.table, rows), fs.statSync(file).mode);
    for (const e of moved) ctx.out(UNATTENDED_OUT.appended(e.content));
    return 0;
  });
}

export async function runUnattended(ctx: UnattendedContext, command: UnattendedCommand): Promise<number> {
  try {
    switch (command.cmd) {
      case "list": return command.ticket === undefined ? await list(ctx) : listTicket(ctx, command.ticket);
      case "cap": return cap(ctx);
      case "answer": return await answer(ctx, command.reply);
      case "take-answers": return await takeAnswers(ctx);
    }
  } catch (e) {
    ctx.refuse(e instanceof Error ? e.message : String(e));
    if (command.cmd === "cap") return 2;
    return e instanceof Refusal ? e.exitCode : 1;
  }
}
