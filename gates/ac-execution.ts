import * as fs from "fs";
import * as path from "path";
import {
  sliceH2SectionAt,
  buildCoverageIndex,
  encodeEvidenceId,
  resolveJudgeReport,
  normalizeHeadingText,
} from "../tools/evidence-file.js";
import { parseTicketFile } from "../tools/ticket-file.js";
import { resolveTicketDir } from "../tools/config.js";

const DISPOSITION_HEADING = "AC Execution Log";

export interface AcArmResult {
  armed: boolean;
  specPath: string;
}

export interface AcDispositionResult {
  present: boolean;
  checkedPaths: string[];
}

const PROOF_LINE_RE = /^[^\S\n]*proof[^\S\n]*:/im;

function judgeReportDir(workspacePath: string): string {
  return resolveJudgeReport(workspacePath).dir;
}

export function specFilePath(workspacePath: string, activeFeature: string): string {
  const safe = activeFeature
    .replace(/[^A-Za-z0-9._-]/g, "_")
    .replace(/\.\.+/g, "_");
  return path.join(workspacePath, "specs", `${safe}.md`);
}

function reviewPath(workspacePath: string, taskId: string): string {
  return path.join(judgeReportDir(workspacePath), `review_${encodeEvidenceId(taskId)}.md`);
}

export function hasProofAnnotatedAC(
  workspacePath: string,
  activeFeature: string,
): AcArmResult {
  const specPath = specFilePath(workspacePath, activeFeature);
  if (!activeFeature) return { armed: false, specPath };
  let content: string;
  try {
    content = fs.readFileSync(specPath, "utf-8");
  } catch {
    return { armed: false, specPath };
  }
  return { armed: PROOF_LINE_RE.test(content), specPath };
}

export function acExecutionLogArmed(
  workspacePath: string,
  activeFeature: string,
): AcArmResult {
  const proof = hasProofAnnotatedAC(workspacePath, activeFeature);
  if (proof.armed || !activeFeature) return proof;
  let spec: string;
  try {
    spec = fs.readFileSync(proof.specPath, "utf-8");
  } catch {
    return proof;
  }
  return { armed: findTicketCitations(workspacePath, spec).length > 0, specPath: proof.specPath };
}

export function hasAcExecutionLogDisposition(
  workspacePath: string,
  taskIds: string[],
  evidenceSchema?: number,
): AcDispositionResult {
  const located = locateAcExecutionLog(workspacePath, taskIds, evidenceSchema);
  return { present: located.content !== null, checkedPaths: located.checkedPaths };
}

interface LocatedLog {
  content: string | null;
  checkedPaths: string[];
}

function locateAcExecutionLog(
  workspacePath: string,
  taskIds: string[],
  evidenceSchema?: number,
): LocatedLog {
  const dir = judgeReportDir(workspacePath);
  let coverage: Map<string, string> | null = null;
  const checked = new Set<string>();
  const checkedPaths: string[] = [];
  const headingContent = (file: string): string | null => {
    if (checked.has(file)) return null;
    checked.add(file);
    checkedPaths.push(file);
    try {
      const content = fs.readFileSync(file, "utf-8");
      return sliceH2SectionAt(content, DISPOSITION_HEADING, evidenceSchema) !== null ? content : null;
    } catch {
      return null;
    }
  };
  for (const id of taskIds) {
    const direct = reviewPath(workspacePath, id);
    const directExists = fs.existsSync(direct);
    if (directExists) {
      const content = headingContent(direct);
      if (content !== null) return { content, checkedPaths };
    }
    if (coverage === null) coverage = buildCoverageIndex(dir);
    const covering = coverage.get(id);
    if (covering !== undefined) {
      const content = headingContent(path.join(dir, covering));
      if (content !== null) return { content, checkedPaths };
    } else if (!directExists && !checked.has(direct)) {
      checked.add(direct);
      checkedPaths.push(direct);
    }
  }
  return { content: null, checkedPaths };
}

export const AC_TICKET_HINT =
  "Pass ac_execution_log on the PASS: one entry { scenario_id, ran, outcome, result } per ticket scenario; the server writes each as a line under ## AC Execution Log in the judge report. " +
  "At evidence schema v4 the field is required; lines written by hand do not replace it. Below v4 the section may be written by hand instead, in a qa_reports/review_<id>.md for one of the PASS'd ids (covers: files count), " +
  "one line per scenario: \"- <scenario id> — <command or test> — <outcome or exit code> — pass\" (or \"— fail\"). Every scenario verified by a test or a command needs the result pass; " +
  "device-or-person scenarios are listed for manual verification and never block. The server reads the record " +
  "and the ticket file only and runs nothing; whether each outcome is true stays with the judge.";

export interface AcceptanceEntry {
  id: string;
  pass: boolean;
}

export type TicketAcceptanceProblem =
  | { kind: "many" }
  | { kind: "missing-file" }
  | { kind: "parse"; count: number; first: string };

export interface TicketAcceptanceResult {
  armed: boolean;
  specPath: string;
  ticketPaths: string[];
  problem: TicketAcceptanceProblem | null;
  missingIds: string[];
  notPassedIds: string[];
  manualIds: string[];
  checkedPaths: string[];
  rejected: boolean;
}

const TICKET_LINE_RE = /^[^\S\n]*ticket[^\S\n]*:[^\S\n]*(.*)$/i;
const ENTRY_SEPARATOR_RE = /[ \t]+—[ \t]+/;
const DRIVE_PREFIX_RE = /^[A-Za-z]:/;

function isFenceDelimiter(line: string): boolean {
  const t = line.trim();
  return t.startsWith("```") || t.startsWith("~~~");
}

function unfencedLines(text: string): string[] {
  const out: string[] = [];
  let inFence = false;
  for (const line of text.split("\n")) {
    if (isFenceDelimiter(line)) {
      inFence = !inFence;
      continue;
    }
    if (!inFence) out.push(line);
  }
  return out;
}

function citationToken(remainder: string): string {
  if (remainder.startsWith("`")) {
    const close = remainder.indexOf("`", 1);
    return close === -1 ? "" : remainder.slice(1, close);
  }
  const m = /^\S+/.exec(remainder);
  return m ? m[0] : "";
}

export function findTicketCitations(workspacePath: string, specContent: string): string[] {
  const ticketDir = resolveTicketDir(workspacePath);
  const out: string[] = [];
  for (const line of unfencedLines(specContent)) {
    const m = TICKET_LINE_RE.exec(line.replace(/\r$/, ""));
    if (!m) continue;
    const token = citationToken(m[1]);
    if (token === "" || path.isAbsolute(token) || DRIVE_PREFIX_RE.test(token) || !token.endsWith(".md")) continue;
    const resolved = path.resolve(workspacePath, token);
    const rel = path.relative(ticketDir, resolved);
    if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) continue;
    const cited = path.relative(workspacePath, resolved).replace(/\\/g, "/");
    if (!out.includes(cited)) out.push(cited);
  }
  return out;
}

export function sliceLastAcExecutionLog(content: string, evidenceSchema?: number): string | null {
  let bodyStart = -1;
  if (evidenceSchema === 1) {
    const re = /^##\s+AC Execution Log\b[^\n]*/gim;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) bodyStart = m.index + m[0].length;
  } else {
    const target = normalizeHeadingText(DISPOSITION_HEADING);
    const re = /^##[ \t]+(.+)$/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) {
      if (normalizeHeadingText(m[1]).includes(target)) bodyStart = m.index + m[0].length;
    }
  }
  if (bodyStart === -1) return null;
  const rest = content.slice(bodyStart);
  const nextIdx = rest.search(/\n##\s/);
  return nextIdx === -1 ? rest : rest.slice(0, nextIdx);
}

export function parseAcceptanceRecord(section: string, scenarioIds: readonly string[]): AcceptanceEntry[] {
  const out: AcceptanceEntry[] = [];
  for (const raw of unfencedLines(section)) {
    let line = raw.trim();
    if (line.startsWith("- ") || line.startsWith("* ")) line = line.slice(2);
    const fields = line.split(ENTRY_SEPARATOR_RE);
    if (fields.length < 2) continue;
    const id = fields[0].trim();
    if (!scenarioIds.includes(id)) continue;
    out.push({ id, pass: fields[fields.length - 1].trim() === "pass" });
  }
  return out;
}

function notArmed(specPath: string): TicketAcceptanceResult {
  return {
    armed: false, specPath, ticketPaths: [], problem: null,
    missingIds: [], notPassedIds: [], manualIds: [], checkedPaths: [], rejected: false,
  };
}

export function evaluateTicketAcceptance(
  workspacePath: string,
  activeFeature: string,
  taskIds: string[],
  evidenceSchema?: number,
): TicketAcceptanceResult {
  const specPath = specFilePath(workspacePath, activeFeature);
  if (!activeFeature) return notArmed(specPath);
  let spec: string;
  try {
    spec = fs.readFileSync(specPath, "utf-8");
  } catch {
    return notArmed(specPath);
  }
  const ticketPaths = findTicketCitations(workspacePath, spec);
  if (ticketPaths.length === 0) return notArmed(specPath);

  const located = locateAcExecutionLog(workspacePath, taskIds, evidenceSchema);
  const base = { armed: true, specPath, ticketPaths, checkedPaths: located.checkedPaths };
  const withProblem = (problem: TicketAcceptanceProblem): TicketAcceptanceResult => ({
    ...base, problem, missingIds: [], notPassedIds: [], manualIds: [], rejected: true,
  });

  if (ticketPaths.length >= 2) return withProblem({ kind: "many" });
  let ticketText: string;
  try {
    ticketText = fs.readFileSync(path.join(workspacePath, ticketPaths[0]), "utf-8");
  } catch {
    return withProblem({ kind: "missing-file" });
  }
  const ticket = parseTicketFile(ticketText);
  if (ticket.problems.length > 0) {
    return withProblem({ kind: "parse", count: ticket.problems.length, first: ticket.problems[0] });
  }

  const blockingIds: string[] = [];
  const manualIds: string[] = [];
  for (const s of ticket.scenarios) {
    const kind = s.verification?.kind;
    if (kind === "test" || kind === "command" || kind === "automated-test") blockingIds.push(s.id);
    else if (kind === "device-or-person") manualIds.push(s.id);
  }
  const missingIds: string[] = [];
  const notPassedIds: string[] = [];
  if (blockingIds.length > 0) {
    const section = located.content === null ? null : sliceLastAcExecutionLog(located.content, evidenceSchema);
    const entries = parseAcceptanceRecord(section ?? "", blockingIds);
    for (const id of blockingIds) {
      const mine = entries.filter((e) => e.id === id);
      if (mine.length === 0) missingIds.push(id);
      else if (mine.some((e) => !e.pass)) notPassedIds.push(id);
    }
  }
  return {
    ...base, problem: null, missingIds, notPassedIds, manualIds,
    rejected: missingIds.length > 0 || notPassedIds.length > 0,
  };
}

export function renderTicketAcceptanceRejection(
  result: TicketAcceptanceResult,
  evidenceSchemaLabel: string,
): string {
  const ticketPath = result.ticketPaths[0] ?? "";
  let text =
    `Spec ${result.specPath} cites ticket file ${ticketPath}; the acceptance record must hold a passing entry for ` +
    "every scenario verified by a test or a command. ";
  const problem = result.problem;
  if (problem !== null) {
    if (problem.kind === "many") {
      text += `The spec cites more than one ticket file (${result.ticketPaths.join(", ")}); cite exactly one. `;
    } else if (problem.kind === "missing-file") {
      text += `The cited ticket file could not be read: ${ticketPath}. `;
    } else {
      text += `The cited ticket file has ${problem.count} format problem(s); first: ${problem.first}. `;
    }
  } else {
    if (result.missingIds.length > 0) text += `No entry for scenario(s): ${result.missingIds.join(", ")}. `;
    if (result.notPassedIds.length > 0) {
      text += `Entry not marked pass for scenario(s): ${result.notPassedIds.join(", ")}. `;
    }
    if (result.manualIds.length > 0) {
      text += `Awaiting manual verification (does not block PASS): ${result.manualIds.join(", ")}. `;
    }
  }
  const inspected =
    result.checkedPaths.length > 0
      ? result.checkedPaths.join(", ")
      : "(none — no review file resolved for the listed task(s))";
  return text + `Inspected: ${inspected}. ` + `Evidence schema: ${evidenceSchemaLabel}. ` + AC_TICKET_HINT;
}
