import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_TICKET_DIR, getConfigError, loadConfig, resolveTicketDir } from "./config.js";
import { parseTicketFile, type TicketParseResult } from "./ticket-file.js";

export const LANES_HEADER = ["lane", "票", "branch", "worktree", "擁有", "禁止", "範圍切線", "相依"] as const;

export const APPROVAL_COLUMN = "approval" as const;

export const APPROVAL_VALUES = ["human", "—", ""] as const;

export const WAVE_COLUMN = "波次" as const;

const WAVE_RE = /^[1-9][0-9]*$/;

const LIST_SEPARATOR_RE = /\s*[,，、]\s*/;

const DEPS_NONE = "無";

export const CUT_HEADER = ["id", "desc", "depends_on", "est. files", "touches"] as const;

const CUT_HEADING_RE = /^ {0,3}##[ \t]+cut[ \t#]*$/i;

export const CUT_TOUCHES_NONE = "—";

export const DECISIONS_HEADER = ["日期", "裁決者", "內容", "出處"] as const;

export const AGENT_DECIDER = "代理";

export const DECIDERS = ["人類", AGENT_DECIDER, "整合者"] as const;

export type AgentDecisionPart = "依據" | "改回" | "起因" | "檢查" | "改前" | "改後" | "輸出";

export interface AgentDecision {
  kind?: "裁決" | "模擬驗收";
  subject?: string;
  scenarioIds?: string;
  outcome?: string;
  parts: Partial<Record<AgentDecisionPart, string>>;
  problems: string[];
}

const AGENT_ROW_KIND_RE = /^(裁決|模擬驗收)(?=[\s：]|$)/;
const AGENT_ROW_PARTS: Record<
  NonNullable<AgentDecision["kind"]>,
  { required: AgentDecisionPart[]; paired: AgentDecisionPart[] }
> = {
  裁決: { required: ["依據", "改回", "起因", "檢查"], paired: ["改前", "改後"] },
  模擬驗收: { required: ["依據", "輸出"], paired: [] },
};
const QUOTED_TEXT_RE = /「[^」]*」|『[^』]*』|“[^”]*”|"[^"]*"|`[^`]*`/g;
const QUOTED_FILLER = "x";

export const PIN_ROLES = [
  "pm",
  "architect",
  "sr-engineer",
  "code-reviewer",
  "qa-engineer",
] as const;

export const LANE_ID_RE = /^[A-Za-z0-9_.-]+$/;
const PATH_TOKEN_RE = /^[A-Za-z0-9_.\-*/{},]+$/;
const UNQUOTED_PATH_RE = /^[A-Za-z0-9_.\-]*\/[A-Za-z0-9_.\-*/{}]*$/;
const UNQUOTED_SPLIT_RE = /[\s,、，；;（）()]+/;
const TITLE_RE = /^# Fan-out: (.+)$/;
export const BASE_RE = /^base:\s*([0-9a-f]{7,40})\b/;
const MAILBOX_RE = /^mailbox:\s*(\S+)/;
const TARGET_RE = /^target:\s*(\S+)\s*$/;
const SHA_RE = /^[0-9a-f]{7,40}$/;
const PIN_SPAN_RE = /^([a-z-]+)=(\S+)$/;

export const PROMPT_TEMPLATE_3B = `開始做 <計劃或 feature>，你只負責 <lane> lane 的 <票>（<一句話>）。

先完整讀 docs/lane-protocol.md（共同規則，包括信箱與回報格式），再讀 <計劃的必讀章節> + <票面 row>。
\`feature start\` 建好 worktree 之後，呼叫 \`EnterWorktree\`（path = <worktree>）把這個 session 切進去；這個工具不能用時，每個 Bash 指令照舊自帶 \`cd <worktree> &&\`。
你只負責這張票走到裁判（code-reviewer）PASS；波次層級的核取項屬於整合者。

【你的欄位】
- primary: <primary 路徑>    base: <base>    ticket-slug: <ticket-slug>
- branch: <branch>    worktree: <worktree>    lane: <lane>
- 信箱: <lanes-root>/_mailbox/<lane>/（你寫 to-integrator.md，讀 to-lane.md）
- dispatch pins: <例如 sr-engineer=fable>

【你擁有的檔案】<擁有>，加上這張票新建的檔案與它自己的測試檔
【不准碰】<禁止>
【範圍切線（整合者已決定）】做：<…>　不做：<…>

需要跟整合者討論的事一律走信箱，不要請我轉貼。需要我核准的事，等我在這裡親手打字。
`;

export const LANE_PROTOCOL_POINTER = "先完整讀 docs/lane-protocol.md（共同規則，包括信箱與回報格式），";

export function replaceLanePointer(template: string, replacement: string): string | undefined {
  const at = template.indexOf(LANE_PROTOCOL_POINTER);
  if (at < 0 || template.indexOf(LANE_PROTOCOL_POINTER, at + 1) >= 0) return undefined;
  return template.slice(0, at) + replacement + template.slice(at + LANE_PROTOCOL_POINTER.length);
}

const HAND_FIRST_STEP_LINE =
  "`feature start` 建好 worktree 之後，呼叫 `EnterWorktree`（path = <worktree>）把這個 session 切進去；這個工具不能用時，每個 Bash 指令照舊自帶 `cd <worktree> &&`。";

const HAND_CLOSING_LINE = "需要我核准的事，等我在這裡親手打字。";

export const BATCH_FIRST_STEP_LINE =
  "worktree 已建好，這個 session 就開在裡面；先用兩次各自獨立的 Bash 呼叫跑 `pwd` 與 `git branch --show-current`，確認前者是 <worktree>、後者是 <branch>，不符就停下來回報。";

export const BATCH_CLOSING_LINE =
  "需要人類裁定的事一律停票：照 lane 規則的「批次 lane」把問題寫進票檔的 `## Open question`、回報整合者，不等打字核准。";

function replaceOnce(text: string, from: string, to: string): string | undefined {
  const at = text.indexOf(from);
  if (at < 0 || text.indexOf(from, at + 1) >= 0) return undefined;
  return text.slice(0, at) + to + text.slice(at + from.length);
}

function batchTemplate(template: string, errors: FanoutError[]): string {
  let out = template;
  for (const [from, to, label] of [
    [HAND_FIRST_STEP_LINE, BATCH_FIRST_STEP_LINE, "first-step line"],
    [HAND_CLOSING_LINE, BATCH_CLOSING_LINE, "closing line"],
  ] as const) {
    const replaced = replaceOnce(out, from, to);
    if (replaced === undefined) {
      errors.push(
        inputErr(
          FANOUT_CODES.templateBatchLineAbsent,
          `the dispatch-prompt template does not hold the ${label} exactly once, so batch render cannot replace it`,
        ),
      );
    } else {
      out = replaced;
    }
  }
  return out;
}

const LANE_PROTOCOL_POINTER_TWO_LAYER = "先完整讀 <generic>（agc 通用規則，包括信箱與回報格式）和 <addendum>（本 repo 的補充規則），";

const LANE_PROTOCOL_POINTER_INSTALL = "先完整讀 <generic>（共同規則，包括信箱與回報格式），";

const GENERIC_LANE_PROTOCOL = "docs/lane-protocol.md";

const DEFAULT_INSTALL_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export const FANOUT_CODES = {
  titleAbsent: "MANIFEST_TITLE_ABSENT",
  baseAbsent: "BASE_ABSENT",
  lanesSectionAbsent: "LANES_SECTION_ABSENT",
  lanesTableAbsent: "LANES_TABLE_ABSENT",
  scopeCutMarkersAbsent: "SCOPE_CUT_MARKERS_ABSENT",
  pinsSectionAbsent: "PINS_SECTION_ABSENT",
  pinsLaneAbsent: "PINS_LANE_ABSENT",
  decisionsSectionAbsent: "DECISIONS_SECTION_ABSENT",
  decisionsTableAbsent: "DECISIONS_TABLE_ABSENT",
  decisionsHeaderDiffers: "DECISIONS_HEADER_DIFFERS",
  summaryAbsent: "SUMMARY_ABSENT",
  readingAbsent: "READING_ABSENT",
  mailboxRootAbsent: "MAILBOX_ROOT_ABSENT",
  primaryNotFound: "PRIMARY_NOT_FOUND",
  worktreeEmpty: "WORKTREE_EMPTY",
  worktreeTilde: "WORKTREE_TILDE",
  mailboxTilde: "MAILBOX_TILDE",
  approvalValueUnknown: "APPROVAL_VALUE_UNKNOWN",
  waveNotInteger: "WAVE_NOT_INTEGER",
  depsNotLaneList: "DEPS_NOT_LANE_LIST",
  depsSelf: "DEPS_SELF",
  depsLaneUnknown: "DEPS_LANE_UNKNOWN",
  depsLaterWave: "DEPS_LATER_WAVE",
  depsSameWave: "DEPS_SAME_WAVE",
  ticketFileAbsent: "TICKET_FILE_ABSENT",
  ticketFileDuplicate: "TICKET_FILE_DUPLICATE",
  ticketFileInvalid: "TICKET_FILE_INVALID",
  ticketCellEmpty: "TICKET_CELL_EMPTY",
  templateBatchLineAbsent: "TEMPLATE_BATCH_LINE_ABSENT",
  approvalHuman: "APPROVAL_HUMAN",
  decisionsHumanRowAbsent: "DECISIONS_HUMAN_ROW_ABSENT",
  manifestChanged: "MANIFEST_CHANGED",
  cutSectionAbsent: "CUT_SECTION_ABSENT",
  cutSectionDuplicate: "CUT_SECTION_DUPLICATE",
  cutTableAbsent: "CUT_TABLE_ABSENT",
  cutHeaderDiffers: "CUT_HEADER_DIFFERS",
  cutRowMalformed: "CUT_ROW_MALFORMED",
  cutTouchesUnquotedPath: "CUT_TOUCHES_UNQUOTED_PATH",
  cutTouchesEmpty: "CUT_TOUCHES_EMPTY",
  cutTouchesMalformedPath: "CUT_TOUCHES_MALFORMED_PATH",
  specUnreadable: "SPEC_UNREADABLE",
  rangeInvalid: "RANGE_INVALID",
  pathsUnreadable: "PATHS_UNREADABLE",
  addendumInvalid: "ADDENDUM_INVALID",
  addendumAbsent: "ADDENDUM_ABSENT",
  laneProtocolAbsent: "LANE_PROTOCOL_ABSENT",
  templatePointerAbsent: "TEMPLATE_POINTER_ABSENT",
  gitDiffFailed: "GIT_DIFF_FAILED",
  rangeEmpty: "RANGE_EMPTY",
} as const;

export const WORKTREE_ABSOLUTE_WARN = (lane: string, line: number): string =>
  `WARN  lane ${lane} (line ${line}): worktree cell is an absolute path — write it relative to primary (e.g. ../<lanes-dir>/${lane}); render still accepts it`;

export const MAILBOX_ABSOLUTE_WARN = (line: number): string =>
  `WARN  mailbox header (line ${line}): mailbox: is an absolute path — write it relative to primary (e.g. ../<lanes-dir>/_mailbox); render still accepts it`;

export const PINS_NONE = "無";

export const OWNERS_USAGE = "usage: node scripts/fanout.mjs owners <manifest> (--range <a>...<b> [--repo <dir>] | --paths <file|->)";

export const HANDOFF_USAGE =
  "usage: node scripts/fanout.mjs handoff [--check] <manifest> [--target <branch>] [--repo <dir>] [--mailbox-root <dir>] [--closing]";

const BATCH_FLAG = "--batch";

const usageContinuation = (line: string): string => `       ${line.slice("usage: ".length)}`;

export const USAGE = [
  "usage: node scripts/fanout.mjs validate <manifest>",
  "       node scripts/fanout.mjs render <manifest> <lane> (--summary <text> --reading <text>... | --batch) [--mailbox-root <dir>] [--primary <path>] [--base <sha>]",
  "       node scripts/fanout.mjs check <manifest> <lane> [--base <ref>] [--repo <dir>]",
  "       node scripts/fanout.mjs check --cut <manifest> <lane> <spec>",
  "       node scripts/fanout.mjs waves <manifest> <wave-table> [--primary <path>]",
  usageContinuation(OWNERS_USAGE),
  usageContinuation(HANDOFF_USAGE),
].join("\n");

export const E158_NOTE = (base: string, branch: string): string =>
  `note: only committed changes were checked (git diff --no-renames --name-only ${base}...${branch}); uncommitted and untracked work in the worktree was NOT checked (E158).`;
export const PROSE_NOTE = "note: prose restrictions inside 擁有 (e.g. （只限 …）) are not machine-checked.";
export const CUT_GLOB_NOTE =
  "note: a glob in touches is in bounds only when byte-identical to an 擁有 token; glob-in-glob containment is never inferred.";

export type FanoutErrorScope = "title" | "base" | "lanes" | "row" | "pins" | "decisions" | "cut" | "input" | "handoff" | "external";

export interface FanoutError {
  code: string;
  message: string;
  scope: FanoutErrorScope;
  lanes?: string[];
}

export interface DispatchableLane {
  lane: string;
  ticket: string;
  branch: string;
  worktree: string;
  owned: string;
  forbidden: string;
  scopeCut: string;
  deps: string;
  ownedTokens: string[];
  forbiddenTokens: string[];
  heading: string;
  line: number;
  approval: "human" | undefined;
  wave?: number;
  depLanes?: string[];
}

export interface ProvisionalLane {
  lane: string;
  heading: string;
  line: number;
  missingColumns: string[];
  header: string[];
}

export interface PinBullet {
  lanes: string[];
  pins: { role: string; tier: string }[];
  explicitNone: boolean;
  line: number;
}

export interface Decision {
  date: string;
  decider: string;
  content: string;
  source: string;
  row: number;
  line: number;
}

export interface Manifest {
  title?: string;
  base?: string;
  mailbox?: string;
  mailboxLine?: number;
  target?: string;
  dispatchable: DispatchableLane[];
  provisional: ProvisionalLane[];
  pins: { present: boolean; bullets: PinBullet[] };
  decisions: { present: boolean; rows: Decision[] };
  errors: FanoutError[];
}

interface Section {
  heading: string;
  name: string;
  line: number;
  lines: { text: string; line: number }[];
}

function splitLines(text: string): string[] {
  return text.replace(/^﻿/, "").split(/\r?\n/);
}

function splitSections(lines: string[]): Section[] {
  const sections: Section[] = [];
  let cur: Section | null = null;
  lines.forEach((text, i) => {
    if (text.startsWith("## ")) {
      cur = { heading: text.trimEnd(), name: text.slice(3).trim(), line: i + 1, lines: [] };
      sections.push(cur);
    } else if (text.startsWith("# ")) {
      cur = null;
    } else if (cur) {
      cur.lines.push({ text, line: i + 1 });
    }
  });
  return sections;
}

function firstTable(section: Section): { text: string; line: number }[] {
  const out: { text: string; line: number }[] = [];
  for (const l of section.lines) {
    if (l.text.startsWith("|")) out.push(l);
    else if (out.length > 0) break;
  }
  return out;
}

export function splitRow(row: string): string[] {
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < row.length; i++) {
    const ch = row[i];
    if (ch === "\\" && row[i + 1] === "|") {
      cur += "\\|";
      i++;
    } else if (ch === "|") {
      cells.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  if (cells.length > 0 && cells[0].trim() === "") cells.shift();
  if (cells.length > 0 && cells[cells.length - 1].trim() === "" && /\|\s*$/.test(row) && !/\\\|\s*$/.test(row)) cells.pop();
  return cells.map((c) => c.trim());
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every((c) => /^:?-+:?$/.test(c));
}

function tableRows(table: { text: string; line: number }[]): {
  header: string[];
  rows: { cells: string[]; line: number }[];
} {
  const header = splitRow(table[0].text);
  const rows: { cells: string[]; line: number }[] = [];
  table.slice(1).forEach((l, idx) => {
    const cells = splitRow(l.text);
    if (idx === 0 && isSeparatorRow(cells)) return;
    rows.push({ cells, line: l.line });
  });
  return { header, rows };
}

function backtickSpans(cell: string): string[] {
  const out: string[] = [];
  for (const m of cell.matchAll(/`([^`]+)`/g)) out.push(m[1].trim());
  return out;
}

export function isPathToken(span: string, rootFiles?: ReadonlySet<string>): boolean {
  const t = span.trim();
  if (!PATH_TOKEN_RE.test(t)) return false;
  if (t.startsWith(":") || t.startsWith("-")) return false;
  if (t.includes("/") || /\.[A-Za-z0-9]+$/.test(t)) return true;
  return t !== "." && t !== ".." && rootFiles?.has(t) === true;
}

function isBareRootCandidate(span: string): boolean {
  const t = span.trim();
  return !isPathToken(t) && isPathToken(t, new Set([t]));
}

export function pathTokens(cell: string, rootFiles?: ReadonlySet<string>): string[] {
  return backtickSpans(cell).filter((s) => isPathToken(s, rootFiles));
}

const OWNED_ITEM_SEPARATORS = new Set(["、", "，", ",", "；", ";"]);
const OPEN_PARENS = new Set(["(", "（"]);
const CLOSE_PARENS = new Set([")", "）"]);
const ROLE_LABEL_RE = /^[^\s：:]+[：:]/;
const NEW_FILE_MARKER = "新檔";

function isProseLead(lead: string): boolean {
  let t = lead.trim().replace(ROLE_LABEL_RE, "").trim();
  if (t.startsWith(NEW_FILE_MARKER)) t = t.slice(NEW_FILE_MARKER.length).trim();
  return t !== "";
}

export function ownedPathTokens(cell: string, rootFiles?: ReadonlySet<string>): string[] {
  interface Item {
    lead: string;
    leadDone: boolean;
    spans: { span: string; depth: number }[];
  }
  const items: Item[] = [];
  let item: Item = { lead: "", leadDone: false, spans: [] };
  items.push(item);
  let depth = 0;
  const scanText = (text: string): void => {
    for (const ch of text) {
      if (OPEN_PARENS.has(ch)) depth++;
      else if (CLOSE_PARENS.has(ch)) depth = Math.max(0, depth - 1);
      else if (depth === 0 && OWNED_ITEM_SEPARATORS.has(ch)) {
        item = { lead: "", leadDone: false, spans: [] };
        items.push(item);
        continue;
      }
      if (!item.leadDone) item.lead += ch;
    }
  };
  let pos = 0;
  for (const m of cell.matchAll(/`([^`]+)`/g)) {
    scanText(cell.slice(pos, m.index));
    item.spans.push({ span: m[1].trim(), depth });
    if (depth === 0) item.leadDone = true;
    else if (!item.leadDone) item.lead += m[0];
    pos = m.index + m[0].length;
  }
  const out: string[] = [];
  for (const it of items) {
    const prose = isProseLead(it.lead);
    for (const { span, depth: d } of it.spans) {
      if (!isPathToken(span, rootFiles)) continue;
      if (isGlobToken(span) && (d > 0 || prose)) continue;
      out.push(span);
    }
  }
  return out;
}

export function unquotedPaths(cell: string): string[] {
  const stripped = cell.replace(/`[^`]*`/g, " ");
  return stripped
    .split(UNQUOTED_SPLIT_RE)
    .filter((w) => w.length > 0 && UNQUOTED_PATH_RE.test(w) && /[A-Za-z]/.test(w));
}

function hasScopeCutMarkers(cell: string): boolean {
  return /(^|[^不])做[：:]/.test(cell) && /不做[：:]/.test(cell);
}

function isRealDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function parseManifest(text: string, rootFiles?: ReadonlySet<string>): Manifest {
  const lines = splitLines(text);
  const errors: FanoutError[] = [];
  const m: Manifest = {
    dispatchable: [],
    provisional: [],
    pins: { present: false, bullets: [] },
    decisions: { present: false, rows: [] },
    errors,
  };

  for (const [i, l] of lines.entries()) {
    if (m.title === undefined) {
      const t = TITLE_RE.exec(l);
      if (t) m.title = t[1].trim();
    }
    if (m.base === undefined) {
      const b = BASE_RE.exec(l);
      if (b) m.base = b[1];
    }
    if (m.mailbox === undefined) {
      const mb = MAILBOX_RE.exec(l);
      if (mb) {
        m.mailbox = mb[1];
        m.mailboxLine = i + 1;
      }
    }
    if (m.target === undefined) {
      const tg = TARGET_RE.exec(l);
      if (tg) m.target = tg[1];
    }
  }
  if (m.title === undefined) {
    errors.push({ code: FANOUT_CODES.titleAbsent, scope: "title", message: 'no title line matching "# Fan-out: <plan>" found' });
  }
  if (m.base === undefined) {
    errors.push({ code: FANOUT_CODES.baseAbsent, scope: "base", message: 'no "base: <sha>" line (7–40 lowercase hex) found in the manifest' });
  }

  const sections = splitSections(lines);
  const laneIds = parseLanes(sections, m, rootFiles);
  parsePins(sections, m, laneIds);
  parseDecisions(sections, m);
  return m;
}

function parseLanes(sections: Section[], m: Manifest, rootFiles?: ReadonlySet<string>): Set<string> {
  const errors = m.errors;
  const laneSections = sections.filter((s) => s.name.startsWith("Lanes"));
  if (laneSections.length === 0) {
    errors.push({ code: FANOUT_CODES.lanesSectionAbsent, scope: "lanes", message: 'no "## Lanes…" section found' });
    return new Set();
  }
  const seen = new Map<string, string>();
  const noteLane = (id: string, heading: string, line: number): void => {
    const prev = seen.get(id);
    if (prev !== undefined) {
      errors.push({
        code: "LANE_DUPLICATE",
        scope: "lanes",
        lanes: [id],
        message: `lane ${id} appears more than once (first in "${prev}", again in "${heading}" line ${line})`,
      });
    } else {
      seen.set(id, heading);
    }
  };
  const waveLanes = waveLaneIndex(laneSections);

  for (const s of laneSections) {
    const table = firstTable(s);
    if (table.length === 0) {
      errors.push({ code: FANOUT_CODES.lanesTableAbsent, scope: "lanes", message: `section "${s.heading}" (line ${s.line}) has no table` });
      continue;
    }
    const { header, rows } = tableRows(table);
    if (header[0] !== "lane") {
      errors.push({
        code: "LANES_HEADER_UNKNOWN",
        scope: "lanes",
        message: `section "${s.heading}" (line ${s.line}): table's first header cell is "${header[0] ?? ""}", not "lane" — table not read`,
      });
      continue;
    }
    const shape = lanesShape(header);
    if (shape === undefined) {
      const missing = LANES_HEADER.filter((c) => !header.includes(c));
      for (const r of rows) {
        const id = r.cells[0] ?? "";
        if (!LANE_ID_RE.test(id)) {
          errors.push({
            code: "LANE_ID_INVALID",
            scope: "lanes",
            message: `section "${s.heading}" line ${r.line}: lane id "${id}" is empty or not [A-Za-z0-9_.-]+`,
          });
          continue;
        }
        noteLane(id, s.heading, r.line);
        m.provisional.push({ lane: id, heading: s.heading, line: r.line, missingColumns: missing, header });
      }
      continue;
    }
    for (const r of rows) {
      const where = `section "${s.heading}" line ${r.line}`;
      const id = r.cells[0] ?? "";
      if (!LANE_ID_RE.test(id)) {
        errors.push({
          code: "LANE_ID_INVALID",
          scope: "lanes",
          message: `${where}: lane id "${id}" is empty or not [A-Za-z0-9_.-]+`,
        });
        continue;
      }
      noteLane(id, s.heading, r.line);
      const rowErr = (code: string, message: string): void => {
        errors.push({ code, scope: "row", lanes: [id], message: `lane ${id} (${where}): ${message}` });
      };
      if (r.cells.length !== header.length) {
        rowErr("ROW_CELL_COUNT", `row has ${r.cells.length} cell(s), expected ${header.length} (${header.join(" | ")})`);
        continue;
      }
      const [lane, ticket, branch, worktree, owned, forbidden, scopeCut, deps] = r.cells;
      const approvalCell = shape.approval === undefined ? "" : r.cells[shape.approval];
      let ok = true;
      if (branch === "") {
        rowErr("BRANCH_EMPTY", "branch cell is empty");
        ok = false;
      }
      const ownedTokens = ownedPathTokens(owned, rootFiles);
      if (ownedTokens.length === 0) {
        rowErr("OWNED_EMPTY", "擁有 cell has no backtick-quoted path token");
        ok = false;
      }
      for (const w of unquotedPaths(owned)) {
        rowErr("OWNED_UNQUOTED_PATH", `擁有 cell has unquoted path "${w}" — owned paths must be backtick-quoted`);
        ok = false;
      }
      if (!hasScopeCutMarkers(scopeCut)) {
        rowErr(FANOUT_CODES.scopeCutMarkersAbsent, "範圍切線 cell must contain both 做： and 不做：");
        ok = false;
      }
      if (!(APPROVAL_VALUES as readonly string[]).includes(approvalCell)) {
        rowErr(FANOUT_CODES.approvalValueUnknown, `approval cell is "${approvalCell}" — allowed: human, —, or empty`);
        ok = false;
      }
      let waveFields: { wave: number; depLanes: string[] } | undefined;
      if (shape.wave !== undefined) {
        const problems = waveRowErrors(id, r.cells[shape.wave], deps, waveLanes);
        for (const [code, message] of problems) rowErr(code, message);
        const sameWaveOnly = problems.every(([code]) => code === FANOUT_CODES.depsSameWave);
        if (!sameWaveOnly) ok = false;
        else waveFields = { wave: Number(r.cells[shape.wave]), depLanes: depsList(deps) };
      }
      if (!ok) continue;
      m.dispatchable.push({
        lane,
        ticket,
        branch,
        worktree,
        owned,
        forbidden,
        scopeCut,
        deps,
        ownedTokens,
        forbiddenTokens: pathTokens(forbidden, rootFiles),
        heading: s.heading,
        line: r.line,
        approval: approvalCell === "human" ? "human" : undefined,
        ...waveFields,
      });
    }
  }
  return new Set(seen.keys());
}

export function lanesSectionsWithoutWave(text: string): { heading: string; line: number }[] {
  return splitSections(splitLines(text))
    .filter((s) => s.name.startsWith("Lanes"))
    .filter((s) => {
      const table = firstTable(s);
      if (table.length === 0) return false;
      const { header } = tableRows(table);
      return header[0] === "lane" && lanesShape(header)?.wave === undefined;
    })
    .map((s) => ({ heading: s.heading, line: s.line }));
}

export function manifestHasBareCandidate(text: string): boolean {
  for (const s of splitSections(splitLines(text)).filter((sec) => sec.name.startsWith("Lanes"))) {
    const table = firstTable(s);
    if (table.length === 0) continue;
    const { header, rows } = tableRows(table);
    if (header[0] !== "lane" || lanesShape(header) === undefined) continue;
    for (const r of rows) {
      const [, , , , owned = "", forbidden = ""] = r.cells;
      if ([...backtickSpans(owned), ...backtickSpans(forbidden)].some(isBareRootCandidate)) return true;
    }
  }
  return false;
}

interface LanesShape {
  wave: number | undefined;
  approval: number | undefined;
}

function lanesShape(h: string[]): LanesShape | undefined {
  if (!LANES_HEADER.every((c, i) => h[i] === c)) return undefined;
  const extra = h.slice(LANES_HEADER.length);
  const n = LANES_HEADER.length;
  if (extra.length === 0) return { wave: undefined, approval: undefined };
  if (extra.length === 1 && extra[0] === APPROVAL_COLUMN) return { wave: undefined, approval: n };
  if (extra.length === 1 && extra[0] === WAVE_COLUMN) return { wave: n, approval: undefined };
  if (extra.length === 2 && extra[0] === WAVE_COLUMN && extra[1] === APPROVAL_COLUMN) return { wave: n, approval: n + 1 };
  return undefined;
}

function waveLaneIndex(laneSections: Section[]): Map<string, number | undefined> {
  const index = new Map<string, number | undefined>();
  for (const s of laneSections) {
    const table = firstTable(s);
    if (table.length === 0) continue;
    const { header, rows } = tableRows(table);
    const shape = lanesShape(header);
    if (shape?.wave === undefined) continue;
    for (const r of rows) {
      const id = r.cells[0] ?? "";
      if (!LANE_ID_RE.test(id) || index.has(id)) continue;
      const cell = r.cells.length === header.length ? r.cells[shape.wave] : "";
      index.set(id, WAVE_RE.test(cell) ? Number(cell) : undefined);
    }
  }
  return index;
}

function depsList(cell: string): string[] {
  return cell === DEPS_NONE ? [] : cell.split(LIST_SEPARATOR_RE);
}

function waveRowErrors(id: string, waveCell: string, deps: string, waveLanes: Map<string, number | undefined>): [string, string][] {
  const out: [string, string][] = [];
  if (!WAVE_RE.test(waveCell)) out.push([FANOUT_CODES.waveNotInteger, `波次 cell is "${waveCell}" — must be a positive integer`]);
  if (deps === DEPS_NONE) return out;
  const entries = deps.split(LIST_SEPARATOR_RE);
  if (entries.some((e) => !LANE_ID_RE.test(e))) {
    out.push([FANOUT_CODES.depsNotLaneList, `相依 cell "${deps}" is not 無 or a comma-separated list of lane names — notes go in 範圍切線`]);
    return out;
  }
  if (entries.includes(id)) out.push([FANOUT_CODES.depsSelf, "相依 cell names the lane itself"]);
  const others = entries.filter((e) => e !== id);
  for (const e of others.filter((x) => !waveLanes.has(x))) {
    out.push([FANOUT_CODES.depsLaneUnknown, `相依 cell names "${e}", which is not a lane of a Lanes table with 波次 in this manifest`]);
  }
  const own = WAVE_RE.test(waveCell) ? Number(waveCell) : undefined;
  for (const e of others) {
    const theirs = waveLanes.get(e);
    if (own !== undefined && theirs !== undefined && theirs > own) {
      out.push([FANOUT_CODES.depsLaterWave, `相依 cell names "${e}", which is in a later wave (${theirs} > ${own})`]);
    }
  }
  for (const e of others) {
    if (own !== undefined && waveLanes.get(e) === own) {
      out.push([FANOUT_CODES.depsSameWave, `相依 cell names "${e}", which is in the same wave (${own})`]);
    }
  }
  return out;
}

function parsePins(sections: Section[], m: Manifest, known: Set<string>): void {
  const errors = m.errors;
  const pinSections = sections.filter((s) => s.name.startsWith("Dispatch pins"));
  if (pinSections.length === 0) {
    errors.push({ code: FANOUT_CODES.pinsSectionAbsent, scope: "pins", message: 'no "## Dispatch pins…" section found' });
    return;
  }
  if (pinSections.length > 1) {
    errors.push({
      code: "PINS_SECTION_DUPLICATE",
      scope: "pins",
      message: `${pinSections.length} "## Dispatch pins…" sections found (lines ${pinSections.map((s) => s.line).join(", ")}); exactly one is allowed`,
    });
    return;
  }
  m.pins.present = true;
  const roles = new Set<string>(PIN_ROLES);
  const bulletOf = new Map<string, number>();

  for (const l of pinSections[0].lines) {
    const bm = /^\s*[-*]\s+(.*)$/.exec(l.text);
    if (!bm) continue;
    const body = bm[1];
    const ci = body.search(/[：:]/);
    if (ci < 0) {
      errors.push({
        code: "PINS_BULLET_MALFORMED",
        scope: "pins",
        message: `Dispatch pins line ${l.line}: bullet has no "<lane>[、<lane>…]：<text>" colon`,
      });
      continue;
    }
    const lanes = body
      .slice(0, ci)
      .split(/[、,，]/)
      .map((x) => x.trim())
      .filter((x) => x.length > 0);
    const rest = body.slice(ci + 1);
    if (lanes.length === 0) {
      errors.push({ code: "PINS_BULLET_MALFORMED", scope: "pins", message: `Dispatch pins line ${l.line}: bullet names no lane before the colon` });
      continue;
    }
    const pins: { role: string; tier: string }[] = [];
    for (const span of backtickSpans(rest)) {
      const pm = PIN_SPAN_RE.exec(span);
      if (!pm) continue;
      if (!roles.has(pm[1])) {
        errors.push({
          code: "PINS_ROLE_UNKNOWN",
          scope: "pins",
          lanes,
          message: `Dispatch pins line ${l.line}: role "${pm[1]}" in \`${span}\` is not one of ${PIN_ROLES.join(", ")}`,
        });
        continue;
      }
      pins.push({ role: pm[1], tier: pm[2] });
    }
    const explicitNone = rest.includes("無 pin") || /\bnone\b/i.test(rest);
    const hadRoleSpan = backtickSpans(rest).some((sp) => PIN_SPAN_RE.test(sp));
    if (pins.length === 0 && !explicitNone && !hadRoleSpan) {
      errors.push({
        code: "PINS_EMPTY_UNDECLARED",
        scope: "pins",
        lanes,
        message: `Dispatch pins line ${l.line}: bullet for ${lanes.join(", ")} has no \`role=tier\` pin and does not say 無 pin / none`,
      });
    }
    for (const lane of lanes) {
      if (!known.has(lane)) {
        errors.push({
          code: "PINS_LANE_UNKNOWN",
          scope: "pins",
          lanes: [lane],
          message: `Dispatch pins line ${l.line}: lane "${lane}" is in no ## Lanes table`,
        });
      }
      const prev = bulletOf.get(lane);
      if (prev !== undefined) {
        errors.push({
          code: "PINS_LANE_DUPLICATE",
          scope: "pins",
          lanes: [lane],
          message: `Dispatch pins: lane ${lane} is named in two bullets (lines ${prev} and ${l.line})`,
        });
      } else {
        bulletOf.set(lane, l.line);
      }
    }
    m.pins.bullets.push({ lanes, pins, explicitNone, line: l.line });
  }
  for (const d of m.dispatchable) {
    if (!bulletOf.has(d.lane)) {
      errors.push({
        code: FANOUT_CODES.pinsLaneAbsent,
        scope: "pins",
        lanes: [d.lane],
        message: `Dispatch pins: dispatchable lane ${d.lane} is in no bullet (write \`role=tier\` or 無 pin)`,
      });
    }
  }
}

export function readAgentDecision(content: string): AgentDecision {
  const kind = AGENT_ROW_KIND_RE.exec(content)?.[1] as AgentDecision["kind"];
  if (kind === undefined) {
    return { parts: {}, problems: [`a ${AGENT_DECIDER} row must begin with "裁決 " or "模擬驗收 "`] };
  }
  const problems: string[] = [];
  const decision: AgentDecision = { kind, parts: {}, problems };
  const textOf = (raw: string): string | undefined => (/^[\s；]*$/.test(raw) ? undefined : raw.trim());
  const { required, paired } = AGENT_ROW_PARTS[kind];
  const order = [...required, ...paired];

  const unquoted = content.replace(QUOTED_TEXT_RE, (quoted) => QUOTED_FILLER.repeat(quoted.length));
  const labels = [...unquoted.matchAll(new RegExp(`[；;]\\s*(${order.join("|")})\\s*[：:]`, "g"))];
  const found = labels.map((l) => l[1] as AgentDecisionPart);

  const head = content.slice(kind.length, labels[0]?.index);
  const colon = head.indexOf("：");
  const target = (colon === -1 ? head : head.slice(0, colon)).trim();
  const outcome = colon === -1 ? undefined : textOf(head.slice(colon + 1));
  if (kind === "裁決") {
    const subject = textOf(target);
    if (subject === undefined) problems.push("裁決 names no ticket id or topic");
    else decision.subject = subject;
    if (outcome === undefined) problems.push('the decision after "：" is missing or empty');
  } else {
    const ticketId = target.split(/\s/, 1)[0];
    const subject = textOf(ticketId);
    const scenarioIds = textOf(target.slice(ticketId.length));
    if (subject === undefined) problems.push("模擬驗收 names no ticket id");
    else decision.subject = subject;
    if (scenarioIds === undefined) problems.push("模擬驗收 names no scenario ids");
    else decision.scenarioIds = scenarioIds;
    if (outcome === undefined) problems.push('the result after "：" is missing or empty');
  }
  if (outcome !== undefined) decision.outcome = outcome;

  labels.forEach((label, i) => {
    const part = found[i];
    if (label[0] !== `；${part}：`) problems.push(`"${label[0]}" must be written "；${part}："`);
    if (found.indexOf(part) !== i) {
      problems.push(`"${part}：" appears more than once`);
      return;
    }
    const text = textOf(content.slice(label.index + label[0].length, labels[i + 1]?.index));
    if (text === undefined) problems.push(`"${part}：" is empty`);
    else decision.parts[part] = text;
  });

  const hasPaired = paired.some((part) => found.includes(part));
  for (const part of hasPaired ? order : required) {
    if (!found.includes(part)) problems.push(`"${part}：" is missing`);
  }

  const seen = [...new Set(found)];
  const expected = order.filter((part) => found.includes(part));
  const misplaced = seen.findIndex((part, i) => part !== expected[i]);
  if (misplaced !== -1) problems.push(`"${seen[misplaced]}：" is out of order: "${expected[misplaced]}：" must come before it`);
  return decision;
}

function parseDecisions(sections: Section[], m: Manifest): void {
  const errors = m.errors;
  const decSections = sections.filter((s) => s.name.startsWith("Decisions"));
  if (decSections.length === 0) {
    const legacy = sections.find((s) => /^(人類裁決|裁決|Decision)/i.test(s.name));
    const hint = legacy ? ` (found "${legacy.heading}" — not the ## Decisions table format)` : "";
    errors.push({ code: FANOUT_CODES.decisionsSectionAbsent, scope: "decisions", message: `no "## Decisions" section found${hint}` });
    return;
  }
  if (decSections.length > 1) {
    errors.push({
      code: "DECISIONS_SECTION_DUPLICATE",
      scope: "decisions",
      message: `${decSections.length} "## Decisions" sections found (lines ${decSections.map((s) => s.line).join(", ")}); exactly one is allowed`,
    });
    return;
  }
  const s = decSections[0];
  m.decisions.present = true;
  const table = firstTable(s);
  if (table.length === 0) {
    errors.push({ code: FANOUT_CODES.decisionsTableAbsent, scope: "decisions", message: `section "${s.heading}" (line ${s.line}) has no table` });
    return;
  }
  const { header, rows } = tableRows(table);
  const headerOk = header.length === DECISIONS_HEADER.length && header.every((c, i) => c === DECISIONS_HEADER[i]);
  if (!headerOk) {
    errors.push({
      code: FANOUT_CODES.decisionsHeaderDiffers,
      scope: "decisions",
      message: `section "${s.heading}" line ${table[0].line}: header is "${header.join(" | ")}", expected exactly "${DECISIONS_HEADER.join(" | ")}"`,
    });
    return;
  }
  rows.forEach((r, idx) => {
    const n = idx + 1;
    const where = `Decisions row ${n} (line ${r.line})`;
    if (r.cells.length !== DECISIONS_HEADER.length) {
      errors.push({
        code: "DECISION_ROW_CELL_COUNT",
        scope: "decisions",
        message: `${where}: ${r.cells.length} cell(s), expected ${DECISIONS_HEADER.length}`,
      });
      return;
    }
    const [date, decider, content, source] = r.cells;
    let ok = true;
    if (!isRealDate(date)) {
      errors.push({ code: "DECISION_DATE_INVALID", scope: "decisions", message: `${where}: 日期 "${date}" is not a real YYYY-MM-DD date` });
      ok = false;
    }
    if (!(DECIDERS as readonly string[]).includes(decider)) {
      errors.push({
        code: "DECISION_DECIDER_UNKNOWN",
        scope: "decisions",
        message: `${where}: 裁決者 "${decider}" is not one of ${DECIDERS.join(", ")}`,
      });
      ok = false;
    }
    if (content === "") {
      errors.push({ code: "DECISION_FIELD_EMPTY", scope: "decisions", message: `${where}: 內容 is empty` });
      ok = false;
    } else if (decider === AGENT_DECIDER) {
      for (const problem of readAgentDecision(content).problems) {
        errors.push({ code: "DECISION_AGENT_ROW_SHAPE", scope: "decisions", message: `${where}: ${problem}` });
        ok = false;
      }
    }
    if (source === "") {
      errors.push({ code: "DECISION_FIELD_EMPTY", scope: "decisions", message: `${where}: 出處 is empty` });
      ok = false;
    }
    if (ok) m.decisions.rows.push({ date, decider, content, source, row: n, line: r.line });
  });
}

const STATUS_LINE_RE = /^狀態[：:]/;
const STATUS_CLOSED_RE = /^狀態[：:]\s*已結案/;

export const HANDOFF_SECTION = "接手步驟";

export const HANDOFF_SUBITEMS = ["核對 primary", "已結案", "待人類決定", "進行中的背景工作"] as const;

export const HANDOFF_BACKGROUND = "進行中的背景工作";
export const HANDOFF_NONE = "無";

const PATH_BOUNDARY = "[\\s`'\"(\\[（「：，、=:,|]";

const PATH_START = `(?:^|${PATH_BOUNDARY})(?:(?<!\`)\\*\\*)?`;

const PATH_FORMS = [
  "[A-Za-z]:[\\\\/]",
  "~(?:[A-Za-z_][A-Za-z0-9._-]*)?\\/",
  "\\/[^\\s/]+\\/[^\\s/]",
  "file:\\/\\/\\/",
  "\\$(?:HOME|\\{HOME\\})\\/",
  "\\\\\\\\[^\\s\\\\/]+\\\\[^\\s\\\\/]",
];

const HANDOFF_ABSOLUTE_PATH_RE = new RegExp(`${PATH_START}(?:${PATH_FORMS.join("|")})`);

export const HANDOFF_CODES = {
  sectionAbsent: "HANDOFF_SECTION_ABSENT",
  sectionDuplicate: "HANDOFF_SECTION_DUPLICATE",
  subitemAbsent: "HANDOFF_SUBITEM_ABSENT",
  subitemDuplicate: "HANDOFF_SUBITEM_DUPLICATE",
  subitemEmpty: "HANDOFF_SUBITEM_EMPTY",
  backgroundNotNone: "HANDOFF_BACKGROUND_NOT_NONE",
  absolutePath: "HANDOFF_ABSOLUTE_PATH",
} as const;

export function isNamedHeading(heading: string, name: string): boolean {
  return heading === name || heading.startsWith(`${name}（`) || heading.startsWith(`${name}(`);
}

export function isManifestClosed(text: string): boolean {
  for (const line of splitLines(text)) {
    if (line.startsWith("## ")) return false;
    const plain = line.replaceAll("**", "");
    if (STATUS_LINE_RE.test(plain)) return STATUS_CLOSED_RE.test(plain);
  }
  return false;
}

function handoffErr(code: string, message: string): FanoutError {
  return { code, scope: "handoff", message };
}

export function handoffSectionErrors(text: string): FanoutError[] {
  const sections = findHandoffSections(text);
  if (sections.length === 0) {
    return [handoffErr(HANDOFF_CODES.sectionAbsent, `manifest is closed (status 已結案) but has no "## ${HANDOFF_SECTION}" section`)];
  }
  if (sections.length > 1) {
    return [
      handoffErr(
        HANDOFF_CODES.sectionDuplicate,
        `${sections.length} "## ${HANDOFF_SECTION}" sections found (lines ${sections.map((s) => s.line).join(", ")}); exactly one is allowed`,
      ),
    ];
  }
  const s = sections[0];
  const errors: FanoutError[] = [];

  const subitems: { name: string; line: number; body: string[] }[] = [];
  for (const l of s.lines) {
    if (l.text.startsWith("### ")) subitems.push({ name: l.text.slice(4).trim(), line: l.line, body: [] });
    else subitems.at(-1)?.body.push(l.text);
  }
  for (const name of HANDOFF_SUBITEMS) {
    const found = subitems.filter((x) => isNamedHeading(x.name, name));
    if (found.length === 0) {
      errors.push(handoffErr(HANDOFF_CODES.subitemAbsent, `"## ${HANDOFF_SECTION}" (line ${s.line}) has no "### ${name}" sub-item`));
      continue;
    }
    if (found.length > 1) {
      errors.push(
        handoffErr(HANDOFF_CODES.subitemDuplicate, `"### ${name}" appears ${found.length} times (lines ${found.map((x) => x.line).join(", ")})`),
      );
      continue;
    }
    const filled = found[0].body.filter((b) => b.trim() !== "");
    if (filled.length === 0) {
      errors.push(handoffErr(HANDOFF_CODES.subitemEmpty, `"### ${name}" (line ${found[0].line}) is empty`));
      continue;
    }
    if (name === HANDOFF_BACKGROUND && (filled.length !== 1 || !readsNone(filled[0]))) {
      errors.push(
        handoffErr(HANDOFF_CODES.backgroundNotNone, `"### ${HANDOFF_BACKGROUND}" (line ${found[0].line}) must read 無 when the manifest is closed`),
      );
    }
  }

  for (const l of [{ text: s.heading, line: s.line }, ...s.lines]) {
    if (HANDOFF_ABSOLUTE_PATH_RE.test(l.text)) {
      errors.push(
        handoffErr(
          HANDOFF_CODES.absolutePath,
          `"## ${HANDOFF_SECTION}" line ${l.line} has a machine-local absolute path — write it relative to primary or as a placeholder`,
        ),
      );
    }
  }
  return errors;
}

export function findHandoffSections(text: string): { heading: string; line: number; lines: { text: string; line: number }[] }[] {
  return splitSections(splitLines(text))
    .filter((s) => isNamedHeading(s.name, HANDOFF_SECTION))
    .map((s) => ({ heading: s.heading, line: s.line, lines: s.lines }));
}

export function readsNone(line: string): boolean {
  let t = line.trim();
  if (t.startsWith("- ") || t.startsWith("* ")) t = t.slice(2).trim();
  if (t.endsWith("。")) t = t.slice(0, -1).trim();
  return t === HANDOFF_NONE;
}

export const EXTERNAL_DEPS_SECTION = "外部依賴";

export const EXTERNAL_DEPS_HEADER = ["repo", "票", "branch", "sha", "協定出處"] as const;

export const EXTERNAL_DEPS_CODES = {
  sectionDuplicate: "EXTERNAL_DEPS_SECTION_DUPLICATE",
  tableAbsent: "EXTERNAL_DEPS_TABLE_ABSENT",
  headerDiffers: "EXTERNAL_DEPS_HEADER_DIFFERS",
  rowInvalid: "EXTERNAL_DEPS_ROW_INVALID",
} as const;

export interface ExternalDep {
  repo: string;
  ticket: string;
  branch: string;
  sha: string;
  source: string;
  row: number;
  line: number;
}

export interface ExternalDepsRead {
  present: boolean;
  rows: ExternalDep[];
  errors: FanoutError[];
}

function externalErr(code: string, message: string): FanoutError {
  return { code, scope: "external", message };
}

function unBacktick(cell: string): string {
  return cell.length >= 2 && cell.startsWith("`") && cell.endsWith("`") ? cell.slice(1, -1) : cell;
}

function externalRowDefect(cells: string[]): string | undefined {
  if (cells.length !== EXTERNAL_DEPS_HEADER.length) return `${cells.length} cell(s), expected ${EXTERNAL_DEPS_HEADER.length}`;
  const [rawRepo, ticket, rawBranch, rawSha, source] = cells;
  const repo = unBacktick(rawRepo);
  const branch = unBacktick(rawBranch);
  const sha = unBacktick(rawSha);
  if (!LANE_ID_RE.test(repo) || repo === "." || repo === "..") return `repo "${repo}" is not a name of [A-Za-z0-9_.-]`;
  if (ticket === "") return "票 is empty";
  if (branch === "" || /\s/.test(branch) || branch.startsWith("-")) return `branch "${branch}" is not a single ref name`;
  if (!SHA_RE.test(sha)) return `sha "${sha}" is not 7–40 lowercase hex`;
  if (source === "") return "協定出處 is empty";
  return undefined;
}

export function readExternalDeps(text: string): ExternalDepsRead {
  const sections = splitSections(splitLines(text)).filter((s) => isNamedHeading(s.name, EXTERNAL_DEPS_SECTION));
  if (sections.length === 0) return { present: false, rows: [], errors: [] };
  if (sections.length > 1) {
    return {
      present: true,
      rows: [],
      errors: [
        externalErr(
          EXTERNAL_DEPS_CODES.sectionDuplicate,
          `${sections.length} "## ${EXTERNAL_DEPS_SECTION}" sections found (lines ${sections.map((s) => s.line).join(", ")}); exactly one is allowed`,
        ),
      ],
    };
  }
  const s = sections[0];
  const table = firstTable(s);
  const parsed = table.length > 0 ? tableRows(table) : undefined;
  if (parsed === undefined || parsed.rows.length === 0) {
    return {
      present: true,
      rows: [],
      errors: [externalErr(EXTERNAL_DEPS_CODES.tableAbsent, `section "${s.heading}" (line ${s.line}) has no table with a data row`)],
    };
  }
  const { header, rows } = parsed;
  const headerOk = header.length === EXTERNAL_DEPS_HEADER.length && header.every((c, i) => c === EXTERNAL_DEPS_HEADER[i]);
  if (!headerOk) {
    return {
      present: true,
      rows: [],
      errors: [
        externalErr(
          EXTERNAL_DEPS_CODES.headerDiffers,
          `section "${s.heading}" line ${table[0].line}: header is "${header.join(" | ")}", expected exactly "${EXTERNAL_DEPS_HEADER.join(" | ")}"`,
        ),
      ],
    };
  }
  const out: ExternalDep[] = [];
  const errors: FanoutError[] = [];
  rows.forEach((r, idx) => {
    const n = idx + 1;
    const defect = externalRowDefect(r.cells);
    if (defect !== undefined) {
      errors.push(externalErr(EXTERNAL_DEPS_CODES.rowInvalid, `${EXTERNAL_DEPS_SECTION} row ${n} (line ${r.line}): ${defect}`));
      return;
    }
    const [repo, ticket, branch, sha, source] = r.cells;
    out.push({ repo: unBacktick(repo), ticket, branch: unBacktick(branch), sha: unBacktick(sha), source, row: n, line: r.line });
  });
  return { present: true, rows: out, errors };
}

export function validateManifest(text: string, rootFiles?: ReadonlySet<string>): { manifest: Manifest; errors: FanoutError[] } {
  const manifest = parseManifest(text, rootFiles);
  const handoff = isManifestClosed(text) ? handoffSectionErrors(text) : [];
  return { manifest, errors: [...manifest.errors, ...handoff, ...readExternalDeps(text).errors] };
}

type LaneLookup = { ok: true; lane: DispatchableLane } | { ok: false; errors: FanoutError[] };

function lookupLane(m: Manifest, laneId: string): LaneLookup {
  const fatal = m.errors.filter(
    (e) => (e.scope === "lanes" && (e.lanes === undefined || e.lanes.includes(laneId))) || (e.scope === "row" && e.lanes?.includes(laneId)),
  );
  const prov = m.provisional.find((p) => p.lane === laneId);
  if (prov) {
    const cols = prov.missingColumns.length > 0 ? prov.missingColumns.join(", ") : `(none; header "${prov.header.join(" | ")}" differs in order or extra columns)`;
    fatal.push({
      code: "LANE_PROVISIONAL",
      scope: "lanes",
      lanes: [laneId],
      message: `lane ${laneId} is in a provisional table (${prov.heading}) missing column(s): ${cols} — redo the pre-dispatch premise check and promote it to the 8- or 9-column Lanes table`,
    });
  }
  const lane = m.dispatchable.find((d) => d.lane === laneId);
  if (!lane && !prov && !fatal.some((e) => e.scope === "row")) {
    fatal.push({ code: "LANE_NOT_FOUND", scope: "lanes", lanes: [laneId], message: `lane "${laneId}" is in no ## Lanes table` });
  }
  if (fatal.length > 0 || !lane) return { ok: false, errors: fatal };
  return { ok: true, lane };
}

export function ticketIds(cell: string): string[] {
  return cell
    .split(/[,，、]/)
    .map((t) => t.trim())
    .filter((t) => t !== "");
}

export interface TicketFileInfo {
  id: string;
  title: string;
  file: string;
  scenarioIds: string[];
  allowedPaths: string[];
}

export type TicketLookup = { ok: true; tickets: TicketFileInfo[] } | { ok: false; errors: FanoutError[] };

function relToPrimary(primary: string, abs: string): string {
  return path.relative(primary, abs).split(path.sep).join("/") || ".";
}

function ticketDirFiles(dir: string): string[] {
  try {
    return fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".md") && name.toLowerCase() !== "readme.md")
      .filter((name) => isRegularFile(path.join(dir, name)))
      .sort();
  } catch {
    return [];
  }
}

type TicketIdMatch =
  | { kind: "ok"; ticket: TicketFileInfo }
  | { kind: "absent" | "duplicate"; code: string; message: string }
  | { kind: "invalid"; code: string; message: string; file: string };

function matchTicketId(parsed: { file: string; result: TicketParseResult }[], id: string, shownDir: string): TicketIdMatch {
  const hits = parsed.filter((p) => p.result.fields.id === id);
  if (hits.length === 0) {
    return { kind: "absent", code: FANOUT_CODES.ticketFileAbsent, message: `ticket ${id}: no ticket file under ${shownDir} has id ${id}` };
  }
  if (hits.length > 1) {
    return {
      kind: "duplicate",
      code: FANOUT_CODES.ticketFileDuplicate,
      message: `ticket ${id}: more than one ticket file under ${shownDir} has id ${id} (${hits.map((h) => h.file).join(", ")})`,
    };
  }
  const hit = hits[0];
  if (hit.result.problems.length > 0) {
    return {
      kind: "invalid",
      code: FANOUT_CODES.ticketFileInvalid,
      message: `ticket ${id}: ticket file ${hit.file} does not parse: ${hit.result.problems[0]}`,
      file: hit.file,
    };
  }
  const { fields, scenarios } = hit.result;
  const title = fields.title;
  const allowed = fields["allowed paths"];
  return {
    kind: "ok",
    ticket: {
      id,
      title: typeof title === "string" ? title : "",
      file: hit.file,
      scenarioIds: scenarios.map((s) => s.id),
      allowedPaths: Array.isArray(allowed) ? allowed : [],
    },
  };
}

export function lookupTicketFiles(primary: string, ids: string[], ticketDir?: string): TicketLookup {
  const dir = ticketDir ?? resolveTicketDir(primary);
  const shownDir = relToPrimary(primary, dir);
  const parsed: { file: string; result: TicketParseResult }[] = [];
  for (const name of ticketDirFiles(dir)) {
    let text: string;
    try {
      text = fs.readFileSync(path.join(dir, name), "utf8");
    } catch {
      continue;
    }
    parsed.push({ file: relToPrimary(primary, path.join(dir, name)), result: parseTicketFile(text) });
  }
  const errors: FanoutError[] = [];
  const tickets: TicketFileInfo[] = [];
  for (const id of ids) {
    const match = matchTicketId(parsed, id, shownDir);
    if (match.kind === "ok") tickets.push(match.ticket);
    else errors.push(inputErr(match.code, match.message));
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, tickets };
}

export interface RenderOptions {
  summary?: string;
  reading?: string[];
  mailboxRoot?: string;
  primary?: string;
  base?: string;
  manifestDir?: string;
  installRoot?: string;
  template?: string;
  batch?: boolean;
  skipTickets?: string[];
}

export type RenderResult = { ok: true; prompt: string; warnings?: string[] } | { ok: false; errors: FanoutError[] };

export const CONFIG_UNREADABLE_WARN = (configError: string): string =>
  `WARN  CONFIG_UNREADABLE: laneProtocolAddendum could not be read (${configError}) — the prompt points only at docs/lane-protocol.md`;

const GIT_MAX_BUFFER = 64 * 1024 * 1024;

function gitOut(args: string[], cwd: string): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: GIT_MAX_BUFFER });
}

export function resolvePrimary(dir: string): string | undefined {
  try {
    const out = gitOut(["worktree", "list", "--porcelain"], dir);
    const first = out.split("\n").find((l) => l.startsWith("worktree "));
    return first ? first.slice("worktree ".length).trim() : undefined;
  } catch {
    return undefined;
  }
}

export function trackedRootFiles(dir: string): Set<string> {
  let out: string;
  try {
    out = gitOut(["ls-files", "--stage", "--full-name", "-z", "--", ":(top,glob)*"], dir);
  } catch {
    return new Set();
  }
  const names = new Set<string>();
  for (const rec of out.split("\0")) {
    const tab = rec.indexOf("\t");
    if (tab < 0 || rec.startsWith("160000 ")) continue;
    const name = rec.slice(tab + 1);
    if (!name.includes("/")) names.add(name);
  }
  return names;
}

export function isAbsoluteWorktree(cell: string): boolean {
  return path.isAbsolute(cell);
}

export type WorktreeResolution = { ok: true; path: string } | { ok: false; code: string; message: string };

export function resolveWorktree(cell: string, primary: string): WorktreeResolution {
  if (cell.trim() === "") {
    return { ok: false, code: FANOUT_CODES.worktreeEmpty, message: "worktree cell is empty — write it relative to primary (e.g. ../<lanes-dir>/<lane>)" };
  }
  if (cell.startsWith("~")) {
    return {
      ok: false,
      code: FANOUT_CODES.worktreeTilde,
      message: "worktree cell starts with \"~\" — home-directory expansion is not performed; write it relative to primary (e.g. ../<lanes-dir>/<lane>)",
    };
  }
  if (isAbsoluteWorktree(cell)) return { ok: true, path: cell };
  return { ok: true, path: path.resolve(primary, cell) };
}

export type MailboxResolution = { ok: true; path: string } | { ok: false; code: string; message: string };

export function resolveMailboxHeader(header: string, primary: string): MailboxResolution {
  if (header.startsWith("~")) {
    return {
      ok: false,
      code: FANOUT_CODES.mailboxTilde,
      message: "mailbox: header starts with \"~\" — home-directory expansion is not performed; write it relative to primary (e.g. ../<lanes-dir>/_mailbox)",
    };
  }
  if (path.isAbsolute(header)) return { ok: true, path: header };
  return { ok: true, path: path.resolve(primary, header) };
}

function inputErr(code: string, message: string): FanoutError {
  return { code, scope: "input", message };
}

function realOrResolved(p: string): string {
  try {
    return fs.realpathSync(p);
  } catch {
    return path.resolve(p);
  }
}

function isRegularFile(p: string): boolean {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

export function isValidAddendumPath(value: string): boolean {
  if (path.isAbsolute(value) || path.win32.isAbsolute(value) || /^[A-Za-z]:/.test(value)) return false;
  if (value.startsWith("~")) return false;
  const norm = path.posix.normalize(value.replaceAll("\\", "/")).replace(/\/+$/, "") || ".";
  return norm !== "." && norm.split("/")[0] !== "..";
}

type LanePointer = { generic: string; addendum: string };

function resolveLanePointer(
  primary: string,
  installRoot: string,
  errors: FanoutError[],
  warnings: string[],
): LanePointer | undefined {
  const configError = getConfigError(primary);
  if (configError !== null) {
    warnings.push(CONFIG_UNREADABLE_WARN(configError.replace(/\s*[\r\n]+\s*/g, " ")));
    return undefined;
  }
  const addendum = loadConfig(primary).laneProtocolAddendum;
  if (addendum === undefined) return undefined;

  let ok = true;
  if (!isValidAddendumPath(addendum)) {
    errors.push(
      inputErr(
        FANOUT_CODES.addendumInvalid,
        'laneProtocolAddendum in .current/.config.json must be a path relative to the repo root and inside it — absolute, "~" and ".." paths are refused',
      ),
    );
    ok = false;
  } else if (!isRegularFile(path.resolve(primary, addendum))) {
    errors.push(inputErr(FANOUT_CODES.addendumAbsent, `laneProtocolAddendum "${addendum}" (.current/.config.json) is not a file under primary`));
    ok = false;
  }
  if (!isRegularFile(path.join(installRoot, GENERIC_LANE_PROTOCOL))) {
    errors.push(
      inputErr(
        FANOUT_CODES.laneProtocolAbsent,
        "laneProtocolAddendum is set, but the agc generic rules docs/lane-protocol.md were not found in the agc install",
      ),
    );
    ok = false;
  }
  if (!ok) return undefined;
  return { generic: path.join(installRoot, GENERIC_LANE_PROTOCOL), addendum };
}

function batchSummaryAndReading(
  lane: DispatchableLane,
  primary: string | undefined,
  errors: FanoutError[],
  skip: readonly string[] = [],
): { summary: string; reading: string[] } | undefined {
  const ids = ticketIds(lane.ticket);
  if (ids.length === 0) {
    errors.push(inputErr(FANOUT_CODES.ticketCellEmpty, `lane ${lane.lane}: 票 cell names no ticket`));
    return undefined;
  }
  if (primary === undefined) return undefined;
  const kept = ids.filter((id) => !skip.includes(id));
  const found = lookupTicketFiles(primary, kept.length > 0 ? kept : ids);
  if (!found.ok) {
    errors.push(...found.errors);
    return undefined;
  }
  return {
    summary: found.tickets.map((t) => t.title).join("；"),
    reading: found.tickets.map((t) => `${t.file}的 ## Scenarios（${t.scenarioIds.join("、")}）`),
  };
}

export function renderPrompt(m: Manifest, laneId: string, opts: RenderOptions): RenderResult {
  const found = lookupLane(m, laneId);
  if (!found.ok) return { ok: false, errors: found.errors };
  const lane = found.lane;
  const errors: FanoutError[] = [];

  errors.push(...m.errors.filter((e) => e.scope === "title"));
  let base: string | undefined;
  if (opts.base !== undefined) {
    if (SHA_RE.test(opts.base)) base = opts.base;
    else errors.push(inputErr("BASE_INVALID", `--base "${opts.base}" is not a 7–40 character lowercase hex sha`));
  } else if (m.base !== undefined) {
    base = m.base;
  } else {
    errors.push(...m.errors.filter((e) => e.scope === "base"));
  }

  errors.push(...m.errors.filter((e) => e.scope === "pins" && (e.lanes === undefined || e.lanes.includes(laneId))));

  let summary: string | undefined;
  let reading: string[] = [];
  if (!opts.batch) {
    summary = opts.summary?.trim() ? opts.summary : undefined;
    if (summary === undefined) errors.push(inputErr(FANOUT_CODES.summaryAbsent, "--summary \"<text>\" is required (the 3b <一句話>)"));
    reading = (opts.reading ?? []).filter((r) => r.trim() !== "");
    if (reading.length === 0) errors.push(inputErr(FANOUT_CODES.readingAbsent, "at least one --reading \"<text>\" is required (3b <計劃的必讀章節> + <票面 row>)"));
  }

  const flagRoot = opts.mailboxRoot !== undefined && opts.mailboxRoot.trim() !== "" ? opts.mailboxRoot : undefined;
  const header = flagRoot === undefined && m.mailbox !== undefined && m.mailbox.trim() !== "" ? m.mailbox : undefined;
  let mailboxRoot: string | undefined = flagRoot;
  if (flagRoot === undefined && header === undefined) {
    errors.push(inputErr(FANOUT_CODES.mailboxRootAbsent, "no mailbox root: pass --mailbox-root <dir> or add a \"mailbox: <dir>\" line to the manifest"));
  }

  let primary = opts.primary;
  if (primary === undefined || primary.trim() === "") {
    primary = opts.manifestDir ? resolvePrimary(opts.manifestDir) : undefined;
    if (primary === undefined) {
      errors.push(inputErr(FANOUT_CODES.primaryNotFound, "no --primary and the manifest's directory is not inside a git repo (git worktree list --porcelain failed)"));
    }
  }

  let slug: string | undefined;
  if (lane.branch.startsWith("feat/") && lane.branch.length > "feat/".length) slug = lane.branch.slice("feat/".length);
  else {
    errors.push({
      code: "BRANCH_NOT_FEAT",
      scope: "row",
      lanes: [lane.lane],
      message: `lane ${lane.lane}: branch "${lane.branch}" does not start with feat/ — ticket-slug cannot be derived`,
    });
  }

  let worktree: string | undefined;
  if (primary !== undefined) {
    const wt = resolveWorktree(lane.worktree, primary);
    if (wt.ok) worktree = wt.path;
    else errors.push({ code: wt.code, scope: "row", lanes: [lane.lane], message: `lane ${lane.lane}: ${wt.message}` });
  }

  if (header !== undefined && primary !== undefined) {
    const mb = resolveMailboxHeader(header, primary);
    if (mb.ok) mailboxRoot = mb.path;
    else errors.push(inputErr(mb.code, mb.message));
  }

  const warnings: string[] = [];
  const installRoot = opts.installRoot ?? DEFAULT_INSTALL_ROOT;
  let pointer: LanePointer | undefined;
  if (primary !== undefined) {
    pointer = resolveLanePointer(primary, installRoot, errors, warnings);
  }
  let template = opts.template ?? PROMPT_TEMPLATE_3B;
  if (opts.batch) {
    template = batchTemplate(template, errors);
    const fromTickets = batchSummaryAndReading(lane, primary, errors, opts.skipTickets);
    summary = fromTickets?.summary;
    reading = fromTickets?.reading ?? [];
  }
  if (pointer !== undefined) {
    const replaced = replaceLanePointer(template, LANE_PROTOCOL_POINTER_TWO_LAYER);
    if (replaced === undefined) {
      errors.push(
        inputErr(
          FANOUT_CODES.templatePointerAbsent,
          "the dispatch-prompt template does not hold the lane-rules pointer exactly once, so the two-layer pointer cannot replace it — fix PROMPT_TEMPLATE_3B or LANE_PROTOCOL_POINTER in tools/fanout-manifest.ts",
        ),
      );
    } else {
      template = replaced;
    }
  } else {
    template = replaceLanePointer(template, LANE_PROTOCOL_POINTER_INSTALL) ?? template;
  }

  if (errors.length > 0) return { ok: false, errors };

  let pinsText = PINS_NONE;
  const bullet = m.pins.bullets.find((b) => b.lanes.includes(lane.lane));
  if (bullet && bullet.pins.length > 0) pinsText = bullet.pins.map((p) => `${p.role}=${p.tier}`).join(", ");

  const root = mailboxRoot!.length > 1 ? mailboxRoot!.replace(/\/+$/, "") : mailboxRoot!;
  const values: Record<string, string> = {
    "<lanes-root>/_mailbox/<lane>/": `${root}/${lane.lane}/`,
    "<計劃的必讀章節> + <票面 row>": reading.join(" + "),
    "做：<…>　不做：<…>": lane.scopeCut,
    "<計劃或 feature>": m.title!,
    "<例如 sr-engineer=fable>": pinsText,
    "<primary 路徑>": primary!,
    "<ticket-slug>": slug!,
    "<一句話>": summary!,
    "<worktree>": worktree!,
    "<branch>": lane.branch,
    "<base>": base!,
    "<lane>": lane.lane,
    "<擁有>": lane.owned,
    "<禁止>": lane.forbidden,
    "<票>": lane.ticket,
  };
  values["<generic>"] = pointer?.generic ?? path.join(installRoot, GENERIC_LANE_PROTOCOL);
  if (pointer !== undefined) values["<addendum>"] = pointer.addendum;
  const keys = Object.keys(values).sort((a, b) => b.length - a.length);
  const re = new RegExp(keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "g");
  const prompt = template.replace(re, (k) => values[k]);
  return warnings.length > 0 ? { ok: true, prompt, warnings } : { ok: true, prompt };
}

export function expandBraces(glob: string): string[] {
  const m = /\{([^{}]*)\}/.exec(glob);
  if (!m) return [glob];
  const pre = glob.slice(0, m.index);
  const post = glob.slice(m.index + m[0].length);
  return m[1].split(",").flatMap((alt) => expandBraces(pre + alt + post));
}

function segmentToRe(seg: string): string {
  return seg
    .split("*")
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("[^/]*");
}

export function globToRegExps(token: string): RegExp[] {
  const glob = token.endsWith("/") ? `${token}**` : token;
  return expandBraces(glob).map((g) => {
    const segs = g.split("/");
    let re = "^";
    let needSep = false;
    segs.forEach((seg, i) => {
      const last = i === segs.length - 1;
      if (seg === "**") {
        if (last) re += i === 0 ? ".*" : "(?:/[^/]+)*";
        else {
          re += (needSep ? "/" : "") + "(?:[^/]+/)*";
          needSep = false;
        }
        return;
      }
      re += (needSep ? "/" : "") + segmentToRe(seg);
      needSep = true;
    });
    return new RegExp(re + "$");
  });
}

export function matchesGlob(filePath: string, token: string): boolean {
  return globToRegExps(token).some((r) => r.test(filePath));
}

export function isImplicitBookkeeping(filePath: string, lane: string): boolean {
  if (filePath.startsWith(`.current/${lane}/`)) return true;
  if (matchesGlob(filePath, `specs/${lane}-*.md`)) return true;
  if (filePath.startsWith("qa_reports/") || filePath.startsWith("review_reports/")) {
    return path.posix.basename(filePath).toLowerCase().includes(lane.toLowerCase());
  }
  return false;
}

export type CheckBaseSource = "flag" | "target-line" | "manifest" | "default";

export interface CheckOptions {
  base?: string;
  baseSource?: CheckBaseSource;
  repo?: string;
  manifestFile?: string;
}

export interface CheckReport {
  lane: string;
  branch: string;
  base: string;
  changed: string[];
  out: { path: string; forbidden?: string; reason?: string }[];
  rebaseline?: string[];
  unmatchedOwned: string[];
  unmatchedCheckError?: string;
  output: string;
  exitCode: 0 | 1;
}

export type CheckResult = { ok: true; report: CheckReport } | { ok: false; errors: FanoutError[] };

export const UNMATCHED_OWNED_WARN = (token: string, base: string, branch: string): string =>
  `WARN  ${token}  (擁有 token matches no path at ${base} and is not a glob or a file added on ${branch})`;

export function isGlobToken(token: string): boolean {
  return token.includes("*") || token.includes("{") || token.endsWith("/");
}

export function unmatchedOwnedTokens(ownedTokens: string[], basePaths: string[], addedPaths: string[]): string[] {
  const out: string[] = [];
  for (const t of new Set(ownedTokens)) {
    if (isGlobToken(t)) continue;
    if (basePaths.some((p) => matchesGlob(p, t))) continue;
    if (addedPaths.some((p) => matchesGlob(p, t))) continue;
    out.push(t);
  }
  return out;
}

function nulList(raw: string): string[] {
  return raw.split("\0").filter((p) => p.length > 0);
}

export function gitErrorLine(err: unknown): string {
  const stderr = (err as { stderr?: unknown }).stderr;
  const fromStderr = typeof stderr === "string" ? stderr.split(/\r?\n/).find((l) => l.trim() !== "") : undefined;
  if (fromStderr !== undefined) return fromStderr.trim();
  return ((err as Error)?.message ?? String(err)).split(/\r?\n/)[0];
}

function diffNames(a: string, b: string, repo: string): { raw: string } | { error: FanoutError } {
  try {
    return { raw: gitOut(["diff", "--no-renames", "--name-only", "-z", `${a}...${b}`, "--"], repo) };
  } catch (err) {
    return { error: inputErr(FANOUT_CODES.gitDiffFailed, `git diff ${a}...${b} failed in ${repo}: ${gitErrorLine(err)}`) };
  }
}

function baseNotFoundMessage(base: string, source: CheckBaseSource, repo: string): string {
  if (source === "target-line") {
    return `base "${base}" is the target branch named by the manifest's target: line and does not resolve (git rev-parse --verify) in ${repo} — pass --base <ref> to check against another ref`;
  }
  if (source === "manifest") {
    return `base "${base}" is the target branch recorded in the manifest (目標分支 under ### 核對 primary) and does not resolve (git rev-parse --verify) in ${repo} — pass --base <ref> to check against another ref`;
  }
  if (source === "default") {
    return `default base "${base}" does not resolve (git rev-parse --verify) in ${repo} and the manifest records no target branch (目標分支 under ### 核對 primary) — pass --base <ref>`;
  }
  return `base ref "${base}" does not resolve (git rev-parse --verify) in ${repo}`;
}

const RECORDED_TARGET_RE = /^(.+) @ ([0-9a-f]{7,40})$/;

function recordedTargetBranch(text: string): string | undefined {
  const sections = findHandoffSections(text);
  if (sections.length !== 1) return undefined;
  const values: string[] = [];
  for (const l of sections[0].lines) {
    const fm = /^- ([^：]+)：(.*)$/.exec(l.text);
    if (fm && fm[1].trim() === "目標分支") values.push(fm[2].trim());
  }
  if (values.length !== 1) return undefined;
  return RECORDED_TARGET_RE.exec(values[0])?.[1];
}

function refOk(ref: string, cwd: string): boolean {
  try {
    gitOut(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], cwd);
    return true;
  } catch {
    return false;
  }
}

export interface ResolvedTarget {
  name: string;
  sha: string;
  ref: string;
  viaOrigin: boolean;
}

function commitOf(ref: string, cwd: string): string | undefined {
  try {
    return gitOut(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], cwd).trim() || undefined;
  } catch {
    return undefined;
  }
}

export function resolveTargetRef(written: string, cwd: string): ResolvedTarget | undefined {
  if (written.startsWith("origin/")) {
    const name = written.slice("origin/".length);
    const sha = name === "" ? undefined : commitOf(`refs/remotes/origin/${name}`, cwd);
    return sha === undefined ? undefined : { name, sha, ref: written, viaOrigin: true };
  }
  const direct = commitOf(written, cwd);
  if (direct !== undefined) return { name: written, sha: direct, ref: written, viaOrigin: false };
  const remote = commitOf(`refs/remotes/origin/${written}`, cwd);
  return remote === undefined ? undefined : { name: written, sha: remote, ref: `origin/${written}`, viaOrigin: true };
}

export function checkLane(m: Manifest, laneId: string, opts: CheckOptions = {}): CheckResult {
  const found = lookupLane(m, laneId);
  if (!found.ok) return { ok: false, errors: found.errors };
  const lane = found.lane;
  const writtenBase = opts.base ?? "main";
  const baseSource = opts.baseSource ?? (opts.base !== undefined ? "flag" : "default");
  const repo = opts.repo ?? process.cwd();
  const errors: FanoutError[] = [];

  try {
    gitOut(["rev-parse", "--git-dir"], repo);
  } catch {
    return { ok: false, errors: [inputErr("REPO_NOT_GIT", `--repo "${repo}" is not inside a git repository`)] };
  }
  let base = writtenBase;
  for (const [what, ref] of [
    ["base", writtenBase],
    ["branch", lane.branch],
  ] as const) {
    if (ref.startsWith("-") || /\s/.test(ref)) {
      errors.push(inputErr("REF_INVALID", `${what} ref "${ref}" is not a valid git ref`));
    } else if (what === "base") {
      const resolved = resolveTargetRef(ref, repo);
      if (resolved === undefined) errors.push(inputErr("REF_NOT_FOUND", baseNotFoundMessage(ref, baseSource, repo)));
      else base = resolved.ref;
    } else if (!refOk(ref, repo)) {
      errors.push(inputErr("REF_NOT_FOUND", `${what} ref "${ref}" does not resolve (git rev-parse --verify) in ${repo}`));
    }
  }
  if (errors.length > 0) return { ok: false, errors };

  const diff = diffNames(base, lane.branch, repo);
  if ("error" in diff) return { ok: false, errors: [diff.error] };
  const changed = [...new Set(diff.raw.split("\0").filter((p) => p.length > 0))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  if (changed.length === 0) {
    return {
      ok: false,
      errors: [
        inputErr(
          FANOUT_CODES.rangeEmpty,
          `git diff ${base}...${lane.branch} lists no committed change in ${repo} — nothing was checked; commit the lane's work first (uncommitted and untracked work is never checked) (E158)`,
        ),
      ],
    };
  }

  const { files: ownTickets, unparsed, texts: branchTexts } = ownTicketFiles(lane, repo);
  const outsideOwned = (p: string): boolean => !lane.ownedTokens.some((t) => matchesGlob(p, t)) && !isImplicitBookkeeping(p, lane.lane);
  const compared = changed.filter((p) => outsideOwned(p) && !unparsed.has(p) && ownTickets.includes(p));
  const mergeBaseTexts = compared.length > 0 ? filesAt(mergeBaseOf(base, lane.branch, repo), compared, repo) : new Map<string, string | undefined>();
  const out: { path: string; forbidden?: string; reason?: string }[] = [];
  const rebaseline: string[] = [];
  let rebaselineCtx: RebaselineContext | undefined;
  for (const p of changed) {
    if (!outsideOwned(p)) continue;
    const reason = unparsed.get(p);
    if (reason !== undefined) {
      out.push({ path: p, reason, forbidden: lane.forbiddenTokens.find((t) => matchesGlob(p, t)) });
      continue;
    }
    if (ownTickets.includes(p) && ticketChangeIsBookkeeping(mergeBaseTexts.get(p), branchTexts.get(p))) continue;
    rebaselineCtx ??= branchRebaselineContext(ownTickets, branchTexts, repo, opts.manifestFile);
    if (isRebaseline(p, m, lane, rebaselineCtx)) {
      rebaseline.push(p);
      continue;
    }
    out.push({ path: p, forbidden: lane.forbiddenTokens.find((t) => matchesGlob(p, t)) });
  }

  let unmatchedOwned: string[] = [];
  let unmatchedCheckError: string | undefined;
  try {
    const basePaths = nulList(gitOut(["ls-tree", "--full-tree", "-r", "--name-only", "-z", base], repo));
    const added = nulList(
      gitOut(["diff", "--no-renames", "--name-only", "--diff-filter=A", "-z", `${base}...${lane.branch}`, "--"], repo),
    );
    unmatchedOwned = unmatchedOwnedTokens(lane.ownedTokens, basePaths, added);
  } catch (err) {
    unmatchedCheckError = ((err as Error).message ?? String(err)).split(/\r?\n/)[0];
  }

  const lines = [
    ownedLine(lane),
    implicitBookkeepingLine(lane),
    ...(ownTickets.length > 0 ? [ticketBookkeepingLine(ownTickets)] : []),
    ...rebaseline.map(rebaselineLine),
    ...out.map((o) => `OUT  ${o.path}${o.reason ? `  ${o.reason}` : ""}${o.forbidden ? `  (禁止: ${o.forbidden})` : ""}`),
    `fanout check: ${lane.lane} — ${changed.length} file(s) changed, ${out.length} out of bounds`,
    E158_NOTE(base, lane.branch),
    PROSE_NOTE,
    ...unmatchedOwned.map((t) => UNMATCHED_OWNED_WARN(t, base, lane.branch)),
    ...(unmatchedCheckError !== undefined
      ? [`note: 擁有 token existence check skipped — git ls-tree ${base} failed: ${unmatchedCheckError}`]
      : []),
  ];
  return {
    ok: true,
    report: {
      lane: lane.lane,
      branch: lane.branch,
      base,
      changed,
      out,
      ...(rebaseline.length > 0 && { rebaseline }),
      unmatchedOwned,
      ...(unmatchedCheckError !== undefined && { unmatchedCheckError }),
      output: lines.join("\n") + "\n",
      exitCode: out.length > 0 ? 1 : 0,
    },
  };
}

function ownedLine(lane: DispatchableLane): string {
  return `owned (from 擁有): ${lane.ownedTokens.join(", ")}`;
}

function implicitBookkeepingLine(lane: DispatchableLane): string {
  return `implicit lane bookkeeping: .current/${lane.lane}/**, specs/${lane.lane}-*.md, qa_reports|review_reports/*${lane.lane}* (case-insensitive)`;
}

function ticketBookkeepingLine(files: string[]): string {
  return `implicit ticket-file bookkeeping: ${files.join(", ")} (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)`;
}

interface OwnTickets {
  files: string[];
  unparsed: Map<string, string>;
  texts: Map<string, string | undefined>;
}

function ownTicketFiles(lane: DispatchableLane, repo: string): OwnTickets {
  const none: OwnTickets = { files: [], unparsed: new Map(), texts: new Map() };
  let top: string;
  let dir: string;
  try {
    top = gitOut(["rev-parse", "--show-toplevel"], repo).trim();
    dir = resolveTicketDir(top);
  } catch {
    return none;
  }
  const rel = path.relative(top, dir);
  if (rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) return none;
  const prefix = rel === "" ? "" : rel.split(path.sep).join("/") + "/";
  let listing: string;
  try {
    listing = gitOut(["ls-tree", "-z", "--full-tree", lane.branch, ...(prefix === "" ? [] : ["--", prefix])], repo);
  } catch {
    return none;
  }
  const parsed: { file: string; result: TicketParseResult }[] = [];
  const texts = filesAt(lane.branch, branchTicketDirFiles(listing, prefix), repo);
  for (const [file, text] of texts) {
    if (text !== undefined) parsed.push({ file, result: parseTicketFile(text) });
  }
  const shownDir = relToPrimary(top, dir);
  const own: OwnTickets = { files: [], unparsed: new Map(), texts };
  for (const id of ticketIds(lane.ticket)) {
    const match = matchTicketId(parsed, id, shownDir);
    if (match.kind === "ok" && !own.files.includes(match.ticket.file)) own.files.push(match.ticket.file);
    else if (match.kind === "invalid") own.unparsed.set(match.file, match.message);
  }
  return own;
}

function branchTicketDirFiles(listing: string, prefix: string): string[] {
  const files: string[] = [];
  for (const entry of nulList(listing)) {
    const tab = entry.indexOf("\t");
    if (tab < 0) continue;
    const mode = entry.slice(0, entry.indexOf(" "));
    const file = entry.slice(tab + 1);
    const name = file.slice(prefix.length);
    if (mode !== "100644" && mode !== "100755") continue;
    if (!file.startsWith(prefix) || name.includes("/")) continue;
    if (name.endsWith(".md") && name.toLowerCase() !== "readme.md") files.push(file);
  }
  return files.sort();
}

function fileAt(rev: string, file: string, repo: string): string | undefined {
  try {
    return gitOut(["show", `${rev}:${file}`], repo);
  } catch {
    return undefined;
  }
}

const BATCH_HEADER_RE = /^[0-9a-f]+ (\S+) (\d+)$/;

function filesAt(rev: string, files: string[], repo: string): Map<string, string | undefined> {
  const texts = new Map<string, string | undefined>(files.map((f) => [f, undefined]));
  const batched = files.filter((f) => !f.includes("\n"));
  for (const f of files) if (f.includes("\n")) texts.set(f, fileAt(rev, f, repo));
  if (batched.length === 0) return texts;
  let stdout: Buffer;
  try {
    stdout = execFileSync("git", ["cat-file", "--batch"], {
      cwd: repo,
      input: batched.map((f) => `${rev}:${f}\n`).join(""),
      stdio: ["pipe", "pipe", "pipe"],
      maxBuffer: GIT_MAX_BUFFER,
    });
  } catch {
    return texts;
  }
  let pos = 0;
  for (const f of batched) {
    const eol = stdout.indexOf(0x0a, pos);
    if (eol < 0) break;
    const header = BATCH_HEADER_RE.exec(stdout.subarray(pos, eol).toString("utf8"));
    pos = eol + 1;
    if (header === null) continue;
    const size = Number(header[2]);
    if (header[1] === "blob") texts.set(f, stdout.subarray(pos, pos + size).toString("utf8"));
    else texts.set(f, fileAt(rev, f, repo));
    pos += size + 1;
  }
  return texts;
}

function mergeBaseOf(base: string, branch: string, repo: string): string {
  try {
    return gitOut(["merge-base", base, branch], repo).trim();
  } catch {
    return base;
  }
}

function ticketWithoutBookkeeping(text: string): string {
  const lines = text.split(/\r?\n/);
  const kept: string[] = [];
  let inFields = lines[0]?.trim() === "---";
  let inWritableSection = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const heading = line.trimEnd();
    if (inFields && i > 0 && line.trim() === "---") inFields = false;
    else if (inFields && /^status\s*:/.test(line)) continue;
    if (heading === "## Added during build") break;
    if (heading === "## Open question" || heading === "## Decisions made during the work") {
      inWritableSection = true;
      continue;
    }
    if (inWritableSection) {
      if (!line.startsWith("## ")) continue;
      inWritableSection = false;
    }
    if (/^\s*(-\s+)?Verification:/.test(line)) continue;
    if (line.trim() === "" && kept.length > 0 && kept[kept.length - 1].trim() === "") continue;
    kept.push(line);
  }
  while (kept.length > 0 && kept[kept.length - 1].trim() === "") kept.pop();
  return kept.join("\n");
}

function ticketChangeIsBookkeeping(before: string | undefined, after: string | undefined): boolean {
  if (before === undefined || after === undefined) return false;
  return ticketWithoutBookkeeping(before) === ticketWithoutBookkeeping(after);
}

function rebaselineLine(p: string): string {
  return `re-baseline (named by an added scenario): ${p}`;
}

export interface RebaselineContext {
  scenarios: string[][];
  ticketDir?: string;
  manifest?: string;
}

const NO_REBASELINE: RebaselineContext = { scenarios: [] };
const ADDED_DURING_BUILD = "## Added during build";
const ADDED_SCENARIO_LINE_RE = /^(?:(?:Given|When|Then|And)(?:\s|$)|Added:|Verification:)/;

function addedScenarioLines(text: string): string[][] {
  const out: string[][] = [];
  let inAdded = false;
  let inFence = false;
  let current: string[] | undefined;
  for (const original of text.replace(/^\uFEFF/, "").split(/\r?\n/)) {
    const line = original.trim();
    const fence = /^(```|~~~)/.test(line);
    if (fence) inFence = !inFence;
    if (fence || inFence) continue;
    if (/^##\s/.test(line)) {
      current = undefined;
      inAdded = line === ADDED_DURING_BUILD;
    } else if (/^###\s/.test(line) && inAdded) {
      current = [line.replace(/^###\s+/, "")];
      out.push(current);
    } else if (/^#{1,3}\s/.test(line)) {
      current = undefined;
    } else if (current !== undefined && line.length > 0) {
      const body = line.replace(/^[-*]\s+/, "");
      if (ADDED_SCENARIO_LINE_RE.test(body)) current.push(body);
    }
  }
  return out;
}

function lineNames(line: string, p: string): boolean {
  if (backtickSpans(line).includes(p)) return true;
  return line.split(/\s+/).some((w) => w.replace(/^`+/, "").replace(/`+$/, "") === p);
}

function relInside(root: string, abs: string): string | undefined {
  const rel = path.relative(root, abs);
  if (rel === "" || rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) return undefined;
  return rel.split(path.sep).join("/");
}

function rawTicketDir(root: string): string {
  let value: unknown;
  try {
    value = (JSON.parse(fs.readFileSync(path.join(root, ".current", ".config.json"), "utf8")) as { ticketDir?: unknown })?.ticketDir;
  } catch {
    value = undefined;
  }
  if (typeof value === "string" && value.trim() !== "" && !value.startsWith("~") && !path.isAbsolute(value)) {
    const normalized = path.posix.normalize(value.replace(/\\/g, "/")).replace(/\/$/, "");
    if (normalized !== "." && normalized.split("/")[0] !== ".." && !path.posix.isAbsolute(normalized)) return normalized;
  }
  return DEFAULT_TICKET_DIR;
}

function branchRebaselineContext(
  ownTickets: string[],
  branchTexts: Map<string, string | undefined>,
  repo: string,
  manifestFile?: string,
): RebaselineContext {
  let top: string;
  try {
    top = gitOut(["rev-parse", "--show-toplevel"], repo).trim();
  } catch {
    return NO_REBASELINE;
  }
  const scenarios: string[][] = [];
  for (const file of ownTickets) {
    const text = branchTexts.get(file);
    if (text === undefined || parseTicketFile(text).problems.length > 0) continue;
    scenarios.push(...addedScenarioLines(text));
  }
  const ticketDir = relInside(top, resolveTicketDir(top));
  const manifest = manifestFile === undefined ? undefined : relInside(realOrResolved(top), realOrResolved(path.resolve(manifestFile)));
  return { scenarios, ...(ticketDir !== undefined && { ticketDir }), ...(manifest !== undefined && { manifest }) };
}

function workingTreeRebaselineContext(m: Manifest, laneId: string, specFile: string, manifestFile: string): RebaselineContext {
  const lane = m.dispatchable.find((l) => l.lane === laneId);
  if (lane === undefined) return NO_REBASELINE;
  const entry = findGitEntry(path.dirname(path.resolve(specFile)));
  if (entry === undefined) return NO_REBASELINE;
  const ticketDir = rawTicketDir(entry.root);
  const scenarios: string[][] = [];
  for (const id of ticketIds(lane.ticket)) {
    let found: TicketLookup;
    try {
      found = lookupTicketFiles(entry.root, [id], path.join(entry.root, ticketDir));
    } catch {
      continue;
    }
    if (!found.ok) continue;
    let text: string;
    try {
      text = fs.readFileSync(path.join(entry.root, found.tickets[0].file), "utf8");
    } catch {
      continue;
    }
    scenarios.push(...addedScenarioLines(text));
  }
  const manifest = relInside(realOrResolved(entry.root), realOrResolved(path.resolve(manifestFile)));
  return { scenarios, ticketDir, ...(manifest !== undefined && { manifest }) };
}

function isRebaseline(p: string, m: Manifest, lane: DispatchableLane, ctx: RebaselineContext): boolean {
  if (ctx.scenarios.length === 0) return false;
  if (ctx.ticketDir !== undefined && p.startsWith(`${ctx.ticketDir}/`)) return false;
  if (p === ctx.manifest || matchesGlob(p, "specs/fanout-*.md")) return false;
  if (!ctx.scenarios.some((lines) => lines.some((l) => lineNames(l, p)))) return false;
  const otherOwner = m.dispatchable.some(
    (o) =>
      o.lane !== lane.lane &&
      (o.wave === undefined || lane.wave === undefined || o.wave === lane.wave) &&
      o.ownedTokens.some((t) => matchesGlob(p, t)),
  );
  if (otherOwner) return false;
  return !lane.forbiddenTokens.includes(p);
}

export interface CutTicket {
  id: string;
  touches: string[];
  line: number;
}

export type CutSectionResult = { ok: true; tickets: CutTicket[] } | { ok: false; errors: FanoutError[] };

export interface CutOut {
  token: string;
  ticket: string;
  forbidden?: string;
}

export interface CutCheckReport {
  lane: string;
  tickets: number;
  tokens: number;
  out: CutOut[];
  rebaseline?: string[];
  approval: "human" | undefined;
  humanDecisions: { count: number; latest?: string };
  failures: FanoutError[];
  output: string;
  exitCode: 0 | 1;
}

export type CutCheckResult = { ok: true; report: CutCheckReport } | { ok: false; errors: FanoutError[] };

function cutErr(code: string, message: string): FanoutError {
  return { code, scope: "cut", message };
}

export function parseCutSection(specText: string, rootFiles?: ReadonlySet<string>): CutSectionResult {
  const lines = splitLines(specText);
  const bareCrLines = lines.flatMap((l, i) => (/\r(?!\n)/.test(l) ? [i + 1] : []));
  if (bareCrLines.length > 0) {
    return {
      ok: false,
      errors: [
        cutErr(
          FANOUT_CODES.cutRowMalformed,
          `line(s) ${bareCrLines.join(", ")}: a carriage return without a line feed (Markdown renders it as a line break) — use LF or CRLF line endings only`,
        ),
      ],
    };
  }
  const cut = splitSections(lines).filter((s) => s.name === "Cut");
  const headingLines = new Set(lines.flatMap((l, i) => (CUT_HEADING_RE.test(l) ? [i + 1] : [])));
  for (const s of cut) headingLines.add(s.line);
  if (headingLines.size > 1) {
    const at = [...headingLines].sort((a, b) => a - b);
    return {
      ok: false,
      errors: [
        cutErr(FANOUT_CODES.cutSectionDuplicate, `${at.length} "## Cut" sections found (lines ${at.join(", ")}); exactly one is allowed`),
      ],
    };
  }
  if (cut.length === 0) {
    return {
      ok: false,
      errors: [cutErr(FANOUT_CODES.cutSectionAbsent, 'no "## Cut" section found — write the inline cut table under a "## Cut" heading (skill-pm Spec Schema)')],
    };
  }
  const s = cut[0];
  const table = cutTableLines(s);
  const errors: FanoutError[] = cutSectionGrammarErrors(s, table);
  if (table.length === 0) {
    errors.push(cutErr(FANOUT_CODES.cutTableAbsent, `section "${s.heading}" (line ${s.line}) has no table`));
    return { ok: false, errors };
  }
  const header = splitRow(table[0].text);
  const headerOk = header.length === CUT_HEADER.length && header.every((c, i) => c === CUT_HEADER[i]);
  if (!headerOk) {
    errors.push(
      cutErr(
        FANOUT_CODES.cutHeaderDiffers,
        `section "${s.heading}" line ${table[0].line}: header is "${header.join(" | ")}", expected exactly "${CUT_HEADER.join(" | ")}"`,
      ),
    );
    return { ok: false, errors };
  }
  const separator = table.length > 1 ? splitRow(table[1].text) : [];
  if (separator.length !== CUT_HEADER.length || !isSeparatorRow(separator)) {
    const where = table.length > 1 ? `line ${table[1].line}` : `after line ${table[0].line}`;
    errors.push(
      cutErr(
        FANOUT_CODES.cutRowMalformed,
        `section "${s.heading}" ${where}: expected the separator row (${CUT_HEADER.length} cells of ---) right after the header`,
      ),
    );
    return { ok: false, errors };
  }
  const rows = table.slice(2).map((l) => ({ cells: splitRow(l.text), line: l.line }));
  if (rows.length === 0) {
    errors.push(cutErr(FANOUT_CODES.cutTableAbsent, `section "${s.heading}" (line ${s.line}) has a header but no ticket row`));
    return { ok: false, errors };
  }

  const tickets: CutTicket[] = [];
  for (const r of rows) {
    if (isSeparatorRow(r.cells)) {
      errors.push(cutErr(FANOUT_CODES.cutRowMalformed, `Cut row (line ${r.line}): a second separator row — the table has one header, one separator row, then ticket rows`));
      continue;
    }
    if (r.cells.length !== CUT_HEADER.length || r.cells[0] === "") {
      errors.push(
        cutErr(
          FANOUT_CODES.cutRowMalformed,
          `Cut row (line ${r.line}): ${r.cells.length} cell(s) with id "${r.cells[0] ?? ""}" — expected ${CUT_HEADER.length} cells and a non-empty id`,
        ),
      );
      continue;
    }
    const id = r.cells[0];
    const touches = r.cells[4];
    let ok = true;
    const leftover = cutTouchesLeftover(touches);
    if (leftover !== "") {
      errors.push(
        cutErr(
          FANOUT_CODES.cutTouchesUnquotedPath,
          `Cut row ${id} (line ${r.line}): touches has text outside backtick spans ("${leftover}") — write exactly —, or backtick-quoted paths joined only by 、 , or spaces`,
        ),
      );
      ok = false;
    }
    for (const span of backtickSpans(touches)) {
      const why = malformedCutSpan(span, rootFiles);
      if (why === undefined) continue;
      errors.push(cutErr(FANOUT_CODES.cutTouchesMalformedPath, `Cut row ${id} (line ${r.line}): touches span "${span}" ${why}`));
      ok = false;
    }
    const toks = [...new Set(pathTokens(touches, rootFiles))];
    if (toks.length === 0 && touches !== CUT_TOUCHES_NONE) {
      errors.push(
        cutErr(
          FANOUT_CODES.cutTouchesEmpty,
          `Cut row ${id} (line ${r.line}): touches names no backtick-quoted path — list the paths, or write — for a bookkeeping-only ticket`,
        ),
      );
      ok = false;
    }
    if (ok) tickets.push({ id, touches: toks, line: r.line });
  }
  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, tickets };
}

function cutHasBareCandidate(specText: string): boolean {
  return splitSections(splitLines(specText))
    .filter((s) => s.name === "Cut")
    .some((s) => cutTableLines(s).slice(2).some((l) => backtickSpans(splitRow(l.text)[4] ?? "").some(isBareRootCandidate)));
}

function cutTableLines(section: Section): { text: string; line: number }[] {
  const lines = section.lines;
  const start = lines.findIndex((l) => l.text.startsWith("|"));
  if (start < 0) return [];
  let end = start;
  while (end < lines.length && lines[end].text.startsWith("|")) end++;
  return lines.slice(start, end);
}

function cutSectionGrammarErrors(section: Section, table: { text: string; line: number }[]): FanoutError[] {
  const inTable = new Set(table.map((l) => l.line));
  return section.lines
    .filter((l) => l.text.trim() !== "" && !inTable.has(l.line))
    .map((l) =>
      cutErr(
        FANOUT_CODES.cutRowMalformed,
        `section "${section.heading}" line ${l.line}: only blank lines and one table (header, separator row, ticket rows, each starting with |) are allowed — found "${l.text.trim()}"`,
      ),
    );
}

function cutTouchesLeftover(touches: string): string {
  if (touches === CUT_TOUCHES_NONE) return "";
  return touches.replace(/`[^`]+`/g, " ").replace(/[、,\s]+/g, " ").trim();
}

const CUT_PLAIN_PATH_RE = /^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/;

function malformedCutSpan(span: string, rootFiles?: ReadonlySet<string>): string | undefined {
  if (!isPathToken(span, rootFiles)) {
    return "is not a repo path token (a path with a / or a file extension, or the name of a file tracked at the repository root; no :line, #anchor, spaces, backslashes or non-ASCII) — write the file path alone, or move prose to desc";
  }
  if (span.startsWith("/") || span.split("/").some((seg) => seg === "." || seg === "..")) {
    return "has a leading / or a . or .. segment — write the normalised repo-relative path";
  }
  if (isGlobToken(span)) return undefined;
  if (span.includes(",")) return "lists more than one path — give each path its own backtick span";
  if (!CUT_PLAIN_PATH_RE.test(span)) {
    return "is not a plain repo path (letters, digits, _ - . and / only; no empty segment) — write the normalised repo-relative path";
  }
  return undefined;
}

export function isCutTokenInBounds(token: string, lane: DispatchableLane): boolean {
  if (isGlobToken(token)) return lane.ownedTokens.includes(token);
  return lane.ownedTokens.some((t) => matchesGlob(token, t)) || isImplicitBookkeeping(token, lane.lane);
}

export function checkCut(
  m: Manifest,
  laneId: string,
  specText: string,
  extraFailures: FanoutError[] = [],
  rebaselineCtx: RebaselineContext = NO_REBASELINE,
  rootFiles?: ReadonlySet<string>,
): CutCheckResult {
  const found = lookupLane(m, laneId);
  if (!found.ok) return { ok: false, errors: found.errors };
  const lane = found.lane;
  const decisionErrors = m.errors.filter((e) => e.scope === "decisions");
  if (decisionErrors.length > 0) return { ok: false, errors: decisionErrors };
  const parsed = parseCutSection(specText, rootFiles);
  if (!parsed.ok) return { ok: false, errors: parsed.errors };

  const out: CutOut[] = [];
  const rebaseline: string[] = [];
  let tokens = 0;
  for (const t of parsed.tickets) {
    tokens += t.touches.length;
    for (const token of t.touches) {
      if (isCutTokenInBounds(token, lane)) continue;
      if (!isGlobToken(token) && isRebaseline(token, m, lane, rebaselineCtx)) {
        if (!rebaseline.includes(token)) rebaseline.push(token);
        continue;
      }
      const forbidden = isGlobToken(token)
        ? lane.forbiddenTokens.find((f) => f === token)
        : lane.forbiddenTokens.find((f) => matchesGlob(token, f));
      out.push({ token, ticket: t.id, ...(forbidden !== undefined && { forbidden }) });
    }
  }

  const human = m.decisions.rows.filter((d) => d.decider === "人類");
  const latest = human.map((d) => d.date).sort().at(-1);
  const failures: FanoutError[] = [];
  if (lane.approval === "human") {
    failures.push({
      code: FANOUT_CODES.approvalHuman,
      scope: "row",
      lanes: [lane.lane],
      message: `lane ${lane.lane}'s approval cell is human — present this cut to the human in the lane session`,
    });
  }
  if (human.length === 0) {
    failures.push({
      code: FANOUT_CODES.decisionsHumanRowAbsent,
      scope: "decisions",
      message: "the ## Decisions table has no 人類 row — the manifest is not human-approved",
    });
  }
  failures.push(...extraFailures);

  const lines = [
    ownedLine(lane),
    implicitBookkeepingLine(lane),
    ...out.map((o) => `OUT  \`${o.token}\`  (${o.ticket})${o.forbidden ? `  (禁止: ${o.forbidden})` : ""}`),
    `approval: ${lane.approval ?? "—"}`,
    `human-decisions: ${human.length} row(s); latest ${latest ?? "—"}`,
    ...failures.map((f) => `FAIL  ${f.code}: ${f.message}`),
    `fanout check --cut: ${lane.lane} — ${parsed.tickets.length} ticket(s), ${tokens} token(s), ${out.length} out of bounds`,
    CUT_GLOB_NOTE,
    PROSE_NOTE,
    ...rebaseline.map(rebaselineLine),
  ];
  return {
    ok: true,
    report: {
      lane: lane.lane,
      tickets: parsed.tickets.length,
      tokens,
      out,
      ...(rebaseline.length > 0 && { rebaseline }),
      approval: lane.approval,
      humanDecisions: { count: human.length, ...(latest !== undefined && { latest }) },
      failures,
      output: lines.join("\n") + "\n",
      exitCode: out.length === 0 && failures.length === 0 ? 0 : 1,
    },
  };
}

export interface OwnersHit {
  path: string;
  owners: { lane: string; token?: string }[];
}

export interface OwnersReport {
  paths: string[];
  hits: OwnersHit[];
  output: string;
  exitCode: 0 | 1;
}

export type OwnersResult = { ok: true; report: OwnersReport } | { ok: false; errors: FanoutError[] };

export const OWNERS_RANGE_NOTE = (range: string): string =>
  `note: paths from git diff --no-renames --name-only ${range} (committed changes only).`;

export const OWNERS_PATHS_NOTE = (file: string): string => `note: paths from the list ${file} (taken verbatim, not normalised).`;

function ownersFatalErrors(m: Manifest): FanoutError[] {
  return m.errors.filter((e) => e.scope === "lanes" || e.scope === "row");
}

export function ownersOf(m: Manifest, paths: string[], sourceNote: string): OwnersResult {
  const fatal = ownersFatalErrors(m);
  if (fatal.length > 0) return { ok: false, errors: fatal };
  const unique = [...new Set(paths)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const hits: OwnersHit[] = [];
  for (const p of unique) {
    const owners: OwnersHit["owners"] = [];
    for (const lane of m.dispatchable) {
      const token = lane.ownedTokens.find((t) => matchesGlob(p, t));
      if (token !== undefined) owners.push({ lane: lane.lane, token });
      else if (isImplicitBookkeeping(p, lane.lane)) owners.push({ lane: lane.lane });
    }
    if (owners.length > 0) hits.push({ path: p, owners });
  }
  const provisional = m.provisional.map((x) => x.lane);
  const lines = [
    ...hits.map((h) => `HIT  ${h.path}  (${h.owners.map((o) => `${o.lane}: ${o.token ?? "implicit bookkeeping"}`).join("; ")})`),
    `fanout owners: ${unique.length} path(s), ${hits.length} hit(s), ${m.dispatchable.length} dispatchable lane(s)`,
    sourceNote,
    PROSE_NOTE,
    ...(provisional.length > 0 ? [`note: ${provisional.length} provisional lane(s) not checked: ${provisional.join(", ")}`] : []),
  ];
  return { ok: true, report: { paths: unique, hits, output: lines.join("\n") + "\n", exitCode: hits.length > 0 ? 1 : 0 } };
}

export function parseOwnersRange(range: string): [string, string] | undefined {
  if (/\s/.test(range)) return undefined;
  const sides = range.split("...");
  if (sides.length !== 2) return undefined;
  const ok = sides.every((s) => s !== "" && !s.startsWith("-") && !s.includes("..") && !s.startsWith(".") && !s.endsWith("."));
  return ok ? [sides[0], sides[1]] : undefined;
}

export function rangePaths(sides: [string, string], repo: string): { paths: string[] } | { errors: FanoutError[] } {
  try {
    gitOut(["rev-parse", "--git-dir"], repo);
  } catch {
    return { errors: [inputErr("REPO_NOT_GIT", `--repo "${repo}" is not inside a git repository`)] };
  }
  const errors = sides
    .filter((ref) => !refOk(ref, repo))
    .map((ref) => inputErr("REF_NOT_FOUND", `range ref "${ref}" does not resolve (git rev-parse --verify) in ${repo}`));
  if (errors.length > 0) return { errors };
  const diff = diffNames(sides[0], sides[1], repo);
  if ("error" in diff) return { errors: [diff.error] };
  const paths = nulList(diff.raw);
  if (paths.length === 0) {
    return {
      errors: [
        inputErr(
          FANOUT_CODES.rangeEmpty,
          `git diff ${sides[0]}...${sides[1]} lists no committed change in ${repo} — an empty range proves nothing about ownership (E158)`,
        ),
      ],
    };
  }
  return { paths };
}

export function parsePathList(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l !== "");
}

export interface CliResult {
  stdout: string;
  stderr: string;
  exitCode: 0 | 1 | 2;
}

export function formatError(e: Pick<FanoutError, "code" | "message">): string {
  return `fanout: error: ${e.code}: ${e.message}`;
}

function fail(errors: Pick<FanoutError, "code" | "message">[]): CliResult {
  return { stdout: "", stderr: errors.map(formatError).join("\n") + "\n", exitCode: 2 };
}

export function usageResult(message?: string): CliResult {
  const lines = message ? [formatError({ code: "USAGE", message }), USAGE] : [USAGE];
  return { stdout: "", stderr: lines.join("\n") + "\n", exitCode: 2 };
}

interface ParsedArgs {
  positional: string[];
  flags: Map<string, string[]>;
}

function parseArgs(args: string[], allowed: readonly string[]): ParsedArgs | string {
  const positional: string[] = [];
  const flags = new Map<string, string[]>();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--")) {
      if (!allowed.includes(a)) return `unknown flag ${a}`;
      if (i + 1 >= args.length) return `flag ${a} needs a value`;
      const v = args[++i];
      flags.set(a, [...(flags.get(a) ?? []), v]);
    } else {
      positional.push(a);
    }
  }
  return { positional, flags };
}

function single(p: ParsedArgs, flag: string): string | undefined | { error: string } {
  const v = p.flags.get(flag);
  if (!v) return undefined;
  if (v.length > 1) return { error: `flag ${flag} given more than once` };
  return v[0];
}

function readManifest(file: string): { text: string } | { error: FanoutError } {
  try {
    return { text: fs.readFileSync(file, "utf8") };
  } catch (err) {
    return {
      error: { code: "MANIFEST_UNREADABLE", scope: "input", message: `cannot read manifest "${file}": ${(err as Error).message}` },
    };
  }
}

function readSpec(file: string): { text: string } | { error: FanoutError } {
  try {
    return { text: fs.readFileSync(file, "utf8") };
  } catch (err) {
    return { error: inputErr(FANOUT_CODES.specUnreadable, `cannot read spec "${file}": ${(err as Error).message}`) };
  }
}

export function runValidate(args: string[]): CliResult {
  const p = parseArgs(args, []);
  if (typeof p === "string") return usageResult(p);
  if (p.positional.length !== 1) return usageResult("validate takes exactly one <manifest>");
  const r = readManifest(p.positional[0]);
  if ("error" in r) return fail([r.error]);
  const { manifest, errors } = validateManifest(r.text);
  if (errors.length > 0) return fail(errors);
  let warns = manifest.dispatchable
    .filter((l) => isAbsoluteWorktree(l.worktree))
    .map((l) => `${WORKTREE_ABSOLUTE_WARN(l.lane, l.line)}\n`)
    .join("");
  if (manifest.mailbox !== undefined && manifest.mailboxLine !== undefined && path.isAbsolute(manifest.mailbox)) {
    warns += `${MAILBOX_ABSOLUTE_WARN(manifest.mailboxLine)}\n`;
  }
  return {
    stdout: `fanout: ok — ${manifest.dispatchable.length} dispatchable lane(s), ${manifest.provisional.length} provisional, ${manifest.decisions.rows.length} decision(s)\n${warns}`,
    stderr: "",
    exitCode: 0,
  };
}

export function runRender(args: string[]): CliResult {
  const batchCount = args.filter((a) => a === BATCH_FLAG).length;
  if (batchCount > 1) return usageResult(`flag ${BATCH_FLAG} given more than once`);
  const p = parseArgs(
    args.filter((a) => a !== BATCH_FLAG),
    ["--summary", "--reading", "--mailbox-root", "--primary", "--base"],
  );
  if (typeof p === "string") return usageResult(p);
  if (p.positional.length !== 2) return usageResult("render takes <manifest> <lane>");
  if (batchCount === 1 && (p.flags.has("--summary") || p.flags.has("--reading"))) {
    return usageResult("render --batch takes no --summary or --reading (both come from the lane's ticket files)");
  }
  const opts: RenderOptions = { reading: p.flags.get("--reading") ?? [] };
  if (batchCount === 1) opts.batch = true;
  for (const [flag, key] of [
    ["--summary", "summary"],
    ["--mailbox-root", "mailboxRoot"],
    ["--primary", "primary"],
    ["--base", "base"],
  ] as const) {
    const v = single(p, flag);
    if (typeof v === "object") return usageResult(v.error);
    if (v !== undefined) opts[key] = v;
  }
  const [file, lane] = p.positional;
  const r = readManifest(file);
  if ("error" in r) return fail([r.error]);
  opts.manifestDir = path.dirname(path.resolve(file));
  const res = renderPrompt(parseManifest(r.text), lane, opts);
  if (!res.ok) return fail(res.errors);
  const stderr = (res.warnings ?? []).map((w) => `${w}\n`).join("");
  return { stdout: res.prompt, stderr, exitCode: 0 };
}

export function runCheck(args: string[]): CliResult {
  if (args[0] === "--cut") return runCheckCut(args.slice(1));
  const p = parseArgs(args, ["--base", "--repo"]);
  if (typeof p === "string") return usageResult(p);
  if (p.positional.length !== 2) return usageResult("check takes <manifest> <lane>");
  const base = single(p, "--base");
  const repo = single(p, "--repo");
  if (typeof base === "object") return usageResult(base.error);
  if (typeof repo === "object") return usageResult(repo.error);
  const [file, lane] = p.positional;
  const r = readManifest(file);
  if ("error" in r) return fail([r.error]);
  const repoDir = repo ?? path.dirname(path.resolve(file));
  const m = parseManifest(r.text, manifestHasBareCandidate(r.text) ? trackedRootFiles(repoDir) : undefined);
  const fromLine = base === undefined ? m.target : undefined;
  const recorded = base === undefined && fromLine === undefined ? recordedTargetBranch(r.text) : undefined;
  const baseSource: CheckBaseSource =
    base !== undefined ? "flag" : fromLine !== undefined ? "target-line" : recorded !== undefined ? "manifest" : "default";
  const res = checkLane(m, lane, {
    base: base ?? fromLine ?? recorded,
    baseSource,
    repo: repoDir,
    manifestFile: file,
  });
  if (!res.ok) return fail(res.errors);
  return { stdout: res.report.output, stderr: "", exitCode: res.report.exitCode };
}

function ownersUsage(message: string): CliResult {
  return { stdout: "", stderr: `${formatError({ code: "USAGE", message })}\n${OWNERS_USAGE}\n`, exitCode: 2 };
}

export function runOwners(args: string[]): CliResult {
  const p = parseArgs(args, ["--range", "--paths", "--repo"]);
  if (typeof p === "string") return ownersUsage(p);
  if (p.positional.length !== 1) return ownersUsage("owners takes exactly one <manifest>");
  const range = single(p, "--range");
  if (typeof range === "object") return ownersUsage(range.error);
  const list = single(p, "--paths");
  if (typeof list === "object") return ownersUsage(list.error);
  const repo = single(p, "--repo");
  if (typeof repo === "object") return ownersUsage(repo.error);
  if ((range === undefined) === (list === undefined)) return ownersUsage("owners takes exactly one of --range or --paths");
  if (repo !== undefined && range === undefined) return ownersUsage("--repo is only valid with --range");

  let sides: [string, string] | undefined;
  if (range !== undefined) {
    sides = parseOwnersRange(range);
    if (sides === undefined) {
      return fail([inputErr(FANOUT_CODES.rangeInvalid, `--range "${range}" is not <a>...<b> (one ..., both sides non-empty, no whitespace, no side starting with -)`)]);
    }
  }
  const file = p.positional[0];
  const r = readManifest(file);
  if ("error" in r) return fail([r.error]);
  const m = parseManifest(r.text);
  const fatal = ownersFatalErrors(m);
  if (fatal.length > 0) return fail(fatal);

  let paths: string[];
  let note: string;
  if (sides !== undefined) {
    const got = rangePaths(sides, repo ?? path.dirname(path.resolve(file)));
    if ("errors" in got) return fail(got.errors);
    paths = got.paths;
    note = OWNERS_RANGE_NOTE(`${sides[0]}...${sides[1]}`);
  } else {
    const src = list!;
    try {
      paths = parsePathList(fs.readFileSync(src === "-" ? 0 : src, "utf8"));
    } catch (err) {
      return fail([inputErr(FANOUT_CODES.pathsUnreadable, `cannot read path list "${src}": ${(err as Error).message}`)]);
    }
    note = OWNERS_PATHS_NOTE(src);
  }
  const res = ownersOf(m, paths, note);
  if (!res.ok) return fail(res.errors);
  return { stdout: res.report.output, stderr: "", exitCode: res.report.exitCode };
}

function findGitEntry(dir: string): { root: string; isFile: boolean } | undefined {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    try {
      return { root: d, isFile: fs.statSync(path.join(d, ".git")).isFile() };
    } catch {
    }
    if (path.dirname(d) === d) return undefined;
  }
}

function knowledgeLocalIn(checkout: string): boolean {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(path.join(checkout, ".current", ".config.json"), "utf8"));
    return typeof parsed === "object" && parsed !== null && (parsed as { knowledge?: unknown }).knowledge === "local";
  } catch {
    return false;
  }
}

export function manifestChangedFailure(manifestFile: string, cwd: string = process.cwd()): FanoutError | undefined {
  const entry = findGitEntry(cwd);
  if (entry === undefined || !entry.isFile) return undefined;
  const primary = resolvePrimary(cwd);
  if (primary === undefined) return undefined;
  const laneRoot = realOrResolved(entry.root);
  const primaryRoot = realOrResolved(primary);
  if (laneRoot === primaryRoot || !knowledgeLocalIn(primaryRoot)) return undefined;
  const abs = path.resolve(cwd, manifestFile);
  const rel = path.relative(laneRoot, path.join(realOrResolved(path.dirname(abs)), path.basename(abs)));
  if (rel === "" || rel === ".." || rel.startsWith(".." + path.sep) || path.isAbsolute(rel)) return undefined;
  let same: boolean;
  try {
    same = fs.readFileSync(abs).equals(fs.readFileSync(path.join(primaryRoot, rel)));
  } catch {
    same = false;
  }
  if (same) return undefined;
  return { code: FANOUT_CODES.manifestChanged, scope: "input", message: "manifest changed since lane start — re-seed" };
}

export function runCheckCut(args: string[]): CliResult {
  const p = parseArgs(args, []);
  if (typeof p === "string") return usageResult(p);
  if (p.positional.length !== 3) return usageResult("check --cut takes <manifest> <lane> <spec>");
  const [file, lane, specFile] = p.positional;
  const r = readManifest(file);
  if ("error" in r) return fail([r.error]);
  const spec = readSpec(specFile);
  if ("error" in spec) return fail([spec.error]);
  const changed = manifestChangedFailure(file);
  const tree = findGitEntry(path.dirname(path.resolve(specFile)));
  const rootFiles =
    tree !== undefined && (manifestHasBareCandidate(r.text) || cutHasBareCandidate(spec.text)) ? trackedRootFiles(tree.root) : undefined;
  const m = parseManifest(r.text, rootFiles);
  const res = checkCut(m, lane, spec.text, changed ? [changed] : [], workingTreeRebaselineContext(m, lane, specFile, file), rootFiles);
  if (!res.ok) return fail(res.errors);
  return { stdout: res.report.output, stderr: "", exitCode: res.report.exitCode };
}
