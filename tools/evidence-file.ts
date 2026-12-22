import * as fs from "fs";
import * as path from "path";
import { JUDGE_ROLE, type JudgeRole } from "./transitions.js";

export interface JudgeReport {
  readonly judge: JudgeRole;
  readonly dir: string;
}

const JUDGE_REPORT_DIRNAME = "qa_reports";

export function resolveJudgeReport(workspacePath: string): JudgeReport {
  return { judge: JUDGE_ROLE, dir: path.join(workspacePath, JUDGE_REPORT_DIRNAME) };
}

export const REPORT_SIGNERS: readonly string[] = [JUDGE_ROLE, "qa-engineer"];

export type ReportVerdict = "PASS" | "FAIL";

export interface ReportStanding {
  readonly verdict: ReportVerdict | null;
  readonly signer: string | null;
  readonly recordedAt: string | null;
}

const SERVER_VERDICT_HEADING_RE =
  /^## (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z) — (PASS|FAIL) — by (\S+)[ \t]*\r?$/gm;

export function judgeReportStanding(content: string): ReportStanding {
  let verdict: ReportVerdict | null = null;
  let signer: string | null = null;
  let recordedAt: string | null = null;
  const re = new RegExp(SERVER_VERDICT_HEADING_RE.source, "gm");
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    recordedAt = m[1];
    verdict = m[2] === "PASS" ? "PASS" : "FAIL";
    signer = m[3];
  }
  return { verdict, signer, recordedAt };
}

export function isPassStanding(standing: ReportStanding, signers?: readonly string[]): boolean {
  if (standing.verdict !== "PASS") return false;
  if (signers === undefined) return true;
  return standing.signer !== null && signers.includes(standing.signer);
}

export function encodeEvidenceId(taskId: string): string {
  let out = "";
  for (let i = 0; i < taskId.length; i++) {
    const unit = taskId.charCodeAt(i);
    const ch = taskId[i];
    if ((ch >= "A" && ch <= "Z") || (ch >= "0" && ch <= "9") || ch === "." || ch === "-") {
      out += ch;
    } else if (ch >= "a" && ch <= "z") {
      out += "_" + ch.toUpperCase();
    } else {
      out += "__" + unit.toString(16).toUpperCase().padStart(4, "0");
    }
  }
  return out;
}

export function decodeEvidenceId(stem: string): string | null {
  let out = "";
  let i = 0;
  while (i < stem.length) {
    const ch = stem[i];
    if ((ch >= "A" && ch <= "Z") || (ch >= "0" && ch <= "9") || ch === "." || ch === "-") {
      out += ch;
      i += 1;
    } else if (ch !== "_") {
      return null;
    } else {
      const next = stem[i + 1];
      if (next !== undefined && next >= "A" && next <= "Z") {
        out += next.toLowerCase();
        i += 2;
      } else if (next === "_") {
        const hex = stem.slice(i + 2, i + 6);
        if (!/^[0-9A-F]{4}$/.test(hex)) return null;
        const unit = parseInt(hex, 16);
        const decoded = String.fromCharCode(unit);
        if (/^[A-Za-z0-9.-]$/.test(decoded)) return null;
        out += decoded;
        i += 6;
      } else {
        return null;
      }
    }
  }
  return out;
}

export const COVERS_LINE_RE = /^[^\S\n]*(?:[-*][^\S\n]*)?(?:\*\*[^\S\n]*)?covers(?:[^\S\n]*\*\*)?[^\S\n]*[:—-][^\S\n]*([^\n]+?)[^\S\n]*$/im;

function coversTokens(value: string): string[] {
  return value
    .split(/[,\s]+/)
    .map((t) => t.replace(/^[`[\]()<>*_]+|[`[\]()<>*_]+$/g, "").trim())
    .filter((t) => t.length > 0);
}

export function parseCoversIds(content: string): string[] {
  if (!content) return [];
  const lineRe = new RegExp(COVERS_LINE_RE.source, "gim");
  let ids: string[] | null = null;
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(content)) !== null) {
    const tokens = coversTokens(m[1]);
    if (ids === null) {
      ids = tokens;
      continue;
    }
    for (const t of tokens) {
      if (!ids.includes(t)) ids.push(t);
    }
  }
  return ids ?? [];
}

export function buildCoverageIndex(dir: string): Map<string, string> {
  const index = new Map<string, string>();
  let entries: string[];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return index;
  }
  for (const name of [...entries].sort()) {
    if (!name.toLowerCase().endsWith(".md")) continue;
    let content: string;
    try {
      content = fs.readFileSync(path.join(dir, name), "utf-8");
    } catch {
      continue;
    }
    for (const id of parseCoversIds(content)) {
      if (!index.has(id)) index.set(id, name);
    }
  }
  return index;
}

function escapeRegex(s: string): string {
  return s.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&");
}

export function sliceH2Section(content: string, heading: string): string | null {
  const headRe = new RegExp(`^##\\s+${escapeRegex(heading)}\\b[^\\n]*`, "im");
  const m = headRe.exec(content);
  if (!m || m.index === undefined) return null;
  const start = m.index + m[0].length;
  const rest = content.slice(start);
  const nextIdx = rest.search(/\n##\s/);
  return nextIdx === -1 ? rest : rest.slice(0, nextIdx);
}

export function normalizeHeadingText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

const H2_LINE_RE = /^##[ \t]+(.+)$/gm;

function findH2At(
  content: string,
  heading: string,
  evidenceSchema?: number,
): { line: string; bodyStart: number } | null {
  if (evidenceSchema === 1) {
    const headRe = new RegExp(`^##\\s+${escapeRegex(heading)}\\b[^\\n]*`, "im");
    const m = headRe.exec(content);
    if (!m || m.index === undefined) return null;
    return { line: m[0], bodyStart: m.index + m[0].length };
  }
  const target = normalizeHeadingText(heading);
  const re = new RegExp(H2_LINE_RE.source, "gm");
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    if (normalizeHeadingText(m[1]).includes(target)) {
      return { line: m[0], bodyStart: m.index + m[0].length };
    }
  }
  return null;
}

export function sliceH2SectionAt(
  content: string,
  heading: string,
  evidenceSchema?: number,
): string | null {
  const found = findH2At(content, heading, evidenceSchema);
  if (!found) return null;
  const rest = content.slice(found.bodyStart);
  const nextIdx = rest.search(/\n##\s/);
  return nextIdx === -1 ? rest : rest.slice(0, nextIdx);
}

export function findH2LineAt(
  content: string,
  heading: string,
  evidenceSchema?: number,
): string | null {
  const found = findH2At(content, heading, evidenceSchema);
  return found ? found.line : null;
}

export function parseUncheckedLabels(section: string): string[] {
  const lineRe = /^-\s+\[(.)\]\s+(.+)$/gm;
  const unchecked: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = lineRe.exec(section)) !== null) {
    if (m[1] === "x" || m[1] === "X") continue;
    const rest = m[2];
    const splitIdx = rest.search(/\s+—\s+|\s+-\s+/);
    unchecked.push((splitIdx === -1 ? rest : rest.slice(0, splitIdx)).trim());
  }
  return unchecked;
}

export function parseAssertionFailures(section: string): string[] {
  const failures: string[] = [];
  for (const line of section.split("\n")) {
    const t = line.trim();
    if (!t.startsWith("|")) continue;
    if (/^\|[\s:|-]+\|?$/.test(t)) continue;
    const parts = t.split("|");
    if (parts.length && parts[0].trim() === "") parts.shift();
    if (parts.length && parts[parts.length - 1].trim() === "") parts.pop();
    const cells = parts.map((c) => c.trim());
    if (cells.length < 2) continue;
    const id = cells[0];
    if (id === "" || /^assertion(\s*id)?$/i.test(id)) continue;
    const result = cells[cells.length - 1].toLowerCase();
    if (result !== "pass") failures.push(id);
  }
  return failures;
}

export interface RegionDiffRow {
  readonly id: string;
  readonly result: string;
}

export function parseRegionDiffRows(section: string): RegionDiffRow[] {
  const rows: RegionDiffRow[] = [];
  for (const line of section.split("\n")) {
    const t = line.trim();
    if (!t.startsWith("|")) continue;
    if (/^\|[\s:|-]+\|?$/.test(t)) continue;
    const parts = t.split("|");
    if (parts.length && parts[0].trim() === "") parts.shift();
    if (parts.length && parts[parts.length - 1].trim() === "") parts.pop();
    const cells = parts.map((c) => c.trim());
    if (cells.length < 2) continue;
    const id = cells[0];
    if (id === "" || /^surface(\s*id)?$/i.test(id)) continue;
    rows.push({ id, result: cells[cells.length - 1].toLowerCase() });
  }
  return rows;
}

export function parseRegionDiffFailures(section: string): string[] {
  return parseRegionDiffRows(section)
    .filter((r) => r.result !== "pass" && r.result !== "accepted")
    .map((r) => r.id);
}

export function splitTableCells(line: string): string[] {
  const parts = line.split("|");
  if (parts.length && parts[0].trim() === "") parts.shift();
  if (parts.length && parts[parts.length - 1].trim() === "") parts.pop();
  return parts.map((c) => c.trim());
}

export function normalizeStatus(rawCell: string): string {
  const lc = rawCell.toLowerCase().replace(/`/g, "").trim();
  if (lc === "") return "unknown";
  if (lc.includes("audited")) return "audited";
  if (lc.includes("defer")) return "deferred";
  if (lc.includes("out-of-scope") || lc.includes("out of scope")) return "out-of-scope";
  return lc;
}
