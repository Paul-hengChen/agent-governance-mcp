import * as fs from "node:fs";
import * as path from "node:path";
import * as yaml from "js-yaml";
import { resolveTicketDir } from "./config.js";

export type TicketFieldKind = "text" | "id-list" | "path-list" | "yes-no" | "status" | "source" | "design";

export interface TicketFieldDef {
  name: string;
  required: boolean;
  kind: TicketFieldKind;
}

export const TICKET_FIELDS: readonly TicketFieldDef[] = [
  { name: "id", required: true, kind: "text" },
  { name: "title", required: true, kind: "text" },
  { name: "priority", required: true, kind: "text" },
  { name: "depends on", required: true, kind: "id-list" },
  { name: "allowed paths", required: true, kind: "path-list" },
  { name: "needs device or person", required: true, kind: "yes-no" },
  { name: "status", required: true, kind: "status" },
  { name: "source", required: false, kind: "source" },
  { name: "design", required: false, kind: "design" },
];

export const FORBIDDEN_FIELD_NAMES: readonly string[] = [
  "next_role", "agent_id", "handoff", "lane", "round", "evidence", "dispatch",
];

export type TicketVerification =
  | { kind: "automated-test" }
  | { kind: "test"; file: string; title: string }
  | { kind: "command"; command: string }
  | { kind: "device-or-person"; check?: string };

export interface TicketScenario {
  id: string;
  title: string;
  verification: TicketVerification | null;
  addedDuringBuild: boolean;
}

export interface TicketParseResult {
  fields: Record<string, string | string[]>;
  scenarios: TicketScenario[];
  problems: string[];
}

export interface CheckTicketsResult {
  output: string;
  exitCode: number;
  stream: "stdout" | "stderr";
}

const STOPPED_RE = /^stopped\s+—\s+\S/;
const SOURCE_ENTRY_RE = /^[0-9]+ rev [0-9]+$/;
const DESIGN_PATH_RE = /^design\/[^/]+\.md$/;
const DESIGN_IGNORED = "ignored";
const ADDED_RE = /^Added:\s*(\S[^,]*),\s*(\d{4}-\d{2}-\d{2}),\s*(\S.*)$/;
const KEYWORD_RE = /^(Given|When|Then|And)(\s|$)/;
const SCENARIO_ID_RE = /^[A-Za-z][A-Za-z0-9-]*$/;
const FENCE_RE = /^(```|~~~)/;
const SCENARIO_SECTION = "## Scenarios";
const ADDED_SECTION = "## Added during build";

function words(name: string): string {
  return ` ${name.toLowerCase().split(/[\s_-]+/).filter((w) => w.length > 0).join(" ")} `;
}

function isForbiddenName(name: string): boolean {
  return FORBIDDEN_FIELD_NAMES.some((listed) => words(name).includes(words(listed)));
}

function isKnownStatus(text: string): boolean {
  return text === "not started" || text === "done" || STOPPED_RE.test(text);
}

function checkListEntries(name: string, list: readonly unknown[], problems: string[]): string[] | null {
  const before = problems.length;
  list.forEach((entry, i) => {
    if (typeof entry !== "string") problems.push(`field "${name}" entry ${i + 1} is not text`);
    else if (entry.trim() === "") problems.push(`field "${name}" entry ${i + 1} is empty`);
  });
  return problems.length === before ? (list as string[]) : null;
}

function checkFields(block: Record<string, unknown>, problems: string[]): Record<string, string | string[]> {
  const fields: Record<string, string | string[]> = {};
  for (const name of Object.keys(block)) {
    if (isForbiddenName(name)) problems.push(`forbidden field name "${name}"`);
    else if (!TICKET_FIELDS.some((f) => f.name === name)) problems.push(`unknown field "${name}"`);
  }
  for (const def of TICKET_FIELDS) {
    const value = block[def.name];
    const blank = value === null || value === undefined || (typeof value === "string" && value.trim() === "");
    if (blank || (def.kind === "path-list" && Array.isArray(value) && value.length === 0)) {
      if (def.required) problems.push(`missing field "${def.name}"`);
    } else if (def.kind === "id-list" || def.kind === "path-list" || def.kind === "source") {
      const isList = Array.isArray(value);
      const list = isList
        ? checkListEntries(def.name, value, problems)
        : def.kind === "source" && typeof value === "string" ? [value] : null;
      const bad = def.kind === "source" && list !== null ? list.filter((e) => !SOURCE_ENTRY_RE.test(e.trim())) : [];
      for (const e of bad) problems.push(`source entry "${e}" is not "<number> rev <revision>"`);
      if (list === null && !isList) problems.push(`field "${def.name}" must be a list`);
      else if (list !== null && bad.length === 0) fields[def.name] = list;
    } else if (typeof value !== "string") {
      problems.push(`field "${def.name}" must be text`);
    } else if (def.kind === "status" && !isKnownStatus(value.trim())) {
      problems.push(`unknown status "${value.trim()}" (expected not started, done, or stopped — <reason>)`);
    } else if (def.kind === "design" && value.trim() !== DESIGN_IGNORED && !DESIGN_PATH_RE.test(value.trim())) {
      problems.push(`design "${value.trim()}" is not empty, ${DESIGN_IGNORED} or design/<name>.md`);
    } else if (def.kind === "yes-no" && value.trim() !== "yes" && value.trim() !== "no") {
      problems.push(`field "${def.name}" must be yes or no, not "${value.trim()}"`);
    } else {
      fields[def.name] = value.trim();
    }
  }
  return fields;
}

const SHELL_RM_RE = /(^|[\s;&|('"])(rm|rmdir)(\s|$)/;

function parseVerification(text: string): TicketVerification | null {
  if (text === "automated test") return { kind: "automated-test" };
  let m = /^test (\S+) — (\S.*)$/.exec(text);
  if (m) return { kind: "test", file: m[1], title: m[2] };
  m = /^command (\S.*)$/.exec(text);
  if (m) return { kind: "command", command: m[1] };
  m = /^device-or-person(?::\s*(\S.*))?$/.exec(text);
  if (m) return m[1] === undefined ? { kind: "device-or-person" } : { kind: "device-or-person", check: m[1] };
  return null;
}

interface RawScenario {
  heading: string;
  added: boolean;
  lines: string[];
}

function collectScenarios(body: string[], problems: string[]): { raw: RawScenario[]; hasSection: boolean } {
  const raw: RawScenario[] = [];
  let section: "scenarios" | "added" | "after-added" | null = null;
  let hasSection = false;
  let inFence = false;
  let current: RawScenario | null = null;
  for (const original of body) {
    const line = original.trim();
    const fence = FENCE_RE.test(line);
    if (fence) inFence = !inFence;
    if (fence || inFence) continue;
    if (/^##\s/.test(line)) {
      current = null;
      if (section === "added" || section === "after-added") {
        problems.push(`section "${line}" comes after "${ADDED_SECTION}", which must be the last section`);
        section = "after-added";
      } else {
        section = line === SCENARIO_SECTION ? "scenarios" : line === ADDED_SECTION ? "added" : null;
      }
      if (section === "scenarios") hasSection = true;
    } else if (/^###\s/.test(line) && section === "after-added") {
      current = null;
      problems.push(`heading "${line}" is not read as a scenario: it is under a section after "${ADDED_SECTION}"`);
    } else if (/^###\s/.test(line) && section !== null) {
      current = { heading: line.replace(/^###\s+/, ""), added: section === "added", lines: [] };
      raw.push(current);
    } else if (/^#{1,3}\s/.test(line)) {
      current = null;
    } else if (current !== null && line.length > 0) {
      current.lines.push(line.replace(/^[-*]\s+/, ""));
    }
  }
  return { raw, hasSection };
}

function isCalendarDate(text: string): boolean {
  const [year, month, day] = text.split("-").map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  return days !== undefined && day >= 1 && day <= days;
}

function checkScenario(raw: RawScenario, problems: string[]): TicketScenario {
  const split = raw.heading.indexOf(" — ");
  const id = (split >= 0 ? raw.heading.slice(0, split) : raw.heading).trim();
  const title = split >= 0 ? raw.heading.slice(split + 3).trim() : "";
  if (split < 0) {
    problems.push(`scenario heading "${raw.heading}" has no " — " between the id and the title, so its title is empty`);
  } else if (!SCENARIO_ID_RE.test(id)) {
    problems.push(`scenario id "${id}" must start with a letter and hold only letters, digits or -`);
  }
  const verifications = raw.lines.filter((l) => l.startsWith("Verification:"));
  let verification: TicketVerification | null = null;
  if (verifications.length === 0) problems.push(`scenario ${id} has no verification`);
  else if (verifications.length > 1) problems.push(`scenario ${id} has more than one verification`);
  else {
    const text = verifications[0].slice("Verification:".length).trim();
    verification = parseVerification(text);
    if (verification === null) problems.push(`scenario ${id} has an unknown verification "${text}"`);
    else if (verification.kind === "command" && SHELL_RM_RE.test(verification.command)) {
      problems.push(`scenario ${id} has a command verification that runs rm or rmdir; use agc trial for a check on an edited scratch copy`);
    }
  }
  const keywords = new Set(raw.lines.map((l) => KEYWORD_RE.exec(l)?.[1]).filter((k) => k !== undefined));
  for (const keyword of ["Given", "When", "Then"]) {
    if (!keywords.has(keyword)) problems.push(`scenario ${id} has no ${keyword} line`);
  }
  const addedDates = raw.added ? raw.lines.map((l) => ADDED_RE.exec(l)?.[2]).filter((d) => d !== undefined) : [];
  if (raw.added && addedDates.length === 0) {
    problems.push(`scenario ${id} added during build has no "Added: <who>, <YYYY-MM-DD>, <reason>" line`);
  }
  for (const date of addedDates.filter((d) => !isCalendarDate(d))) {
    problems.push(`scenario ${id} has an Added date "${date}" that is not a real calendar date`);
  }
  return { id, title, verification, addedDuringBuild: raw.added };
}

const UNQUOTED_STOP_RE = /^(status:[ \t]+)(stopped(?:[ \t].*)?)$/;

function quoteStopReasons(block: readonly string[]): string[] {
  return block.map((line, i) => {
    const m = UNQUOTED_STOP_RE.exec(line);
    const next = block.slice(i + 1).find((l) => l.trim() !== "");
    if (m === null || (next !== undefined && /^[ \t]/.test(next))) return line;
    return `${m[1]}'${m[2].trimEnd().replace(/'/g, "''")}'`;
  });
}

interface ParsedTicket {
  result: TicketParseResult;
  raw: RawScenario[];
}

function parseTicket(text: string): ParsedTicket {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const problems: string[] = [];
  const close = lines.findIndex((l, i) => i > 0 && l.trimEnd() === "---");
  if (lines[0]?.trimEnd() !== "---" || close < 0) {
    return { result: { fields: {}, scenarios: [], problems: ["no field block (the first line must be ---)"] }, raw: [] };
  }
  let block: unknown;
  try {
    block = yaml.load(quoteStopReasons(lines.slice(1, close)).join("\n"), { schema: yaml.FAILSAFE_SCHEMA }) ?? {};
  } catch (err) {
    problems.push(`field block is not valid YAML: ${(err as Error).message.split("\n")[0]}`);
  }
  let fields: Record<string, string | string[]> = {};
  if (block !== undefined && (typeof block !== "object" || block === null || Array.isArray(block))) {
    problems.push("field block is not valid YAML: expected \"name: value\" lines");
  } else if (block !== undefined) {
    fields = checkFields(block as Record<string, unknown>, problems);
  }
  const { raw, hasSection } = collectScenarios(lines.slice(close + 1), problems);
  const scenarios = raw.map((r) => checkScenario(r, problems));
  if (!hasSection || !raw.some((r) => !r.added)) problems.push("no scenarios");
  const seen = new Set<string>();
  for (const s of scenarios) {
    if (seen.has(s.id)) problems.push(`duplicate scenario id ${s.id}`);
    seen.add(s.id);
  }
  const value = fields["needs device or person"];
  if (typeof value === "string") {
    const k = scenarios.filter((s) => s.verification?.kind === "device-or-person").length;
    if (!((value === "yes" && k > 0) || (value === "no" && k === 0))) {
      problems.push(`"needs device or person" is "${value}" but ${k} scenario(s) use device-or-person`);
    }
  }
  return { result: { fields, scenarios, problems }, raw };
}

export function parseTicketFile(text: string): TicketParseResult {
  return parseTicket(text).result;
}

const READ_RE = /(?<![\w-])(?:is|are)\s+read(?![\w-])/;
const PATH_SEPARATORS_RE = /[\s`"'’“”(),;:|]+/;
const PATTERN_OR_PLACEHOLDER_RE = /[*?<>{}]/;
const NOT_DOCUMENTS_RE = /^(?:content|templates|test\/fixtures)\//;

function documentPaths(line: string): string[] {
  return line.split(PATH_SEPARATORS_RE)
    .map((word) => word.replace(/[.!?]+$/, ""))
    .filter((word) => word.endsWith(".md") && !PATTERN_OR_PLACEHOLDER_RE.test(word))
    .map((word) => path.posix.normalize(word))
    .filter((file) => !file.startsWith("/") && !file.startsWith("../") && !NOT_DOCUMENTS_RE.test(file));
}

function isFile(abs: string): boolean {
  return fs.existsSync(abs) && fs.statSync(abs).isFile();
}

function checkDocumentReads({ result, raw }: ParsedTicket, cwd: string): string[] {
  if (result.fields.status !== "not started") return [];
  const allowed = result.fields["allowed paths"] ?? [];
  const problems: string[] = [];
  result.scenarios.forEach(({ id, verification }, i) => {
    if (verification?.kind !== "automated-test" && verification?.kind !== "test") return;
    const keywords = raw[i].lines.map((l) => KEYWORD_RE.exec(l)?.[1]);
    const when = keywords.indexOf("When");
    const then = keywords.indexOf("Then");
    if (when < 0 || then < when) return;
    if (!raw[i].lines.slice(when, then).some((l) => READ_RE.test(l))) return;
    const named = new Set(raw[i].lines.slice(0, then).flatMap(documentPaths));
    const documents = [...named].filter((file) => allowed.includes(file) || isFile(path.resolve(cwd, file)));
    if (documents.length === 0) return;
    problems.push(`scenario ${id} is verified by a test but reads ${documents.join(", ")}; a test never reads a document, verify it by a command`);
  });
  return problems;
}

function tableCells(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

function sectionColumn(lines: readonly string[], section: string, column: string): string[] {
  const start = lines.findIndex((l) => l.trimEnd() === `## ${section}`);
  if (start < 0) return [];
  let i = start + 1;
  while (i < lines.length && !/^#{1,2} /.test(lines[i]) && !lines[i].trim().startsWith("|")) i++;
  if (i >= lines.length || !lines[i].trim().startsWith("|")) return [];
  const at = tableCells(lines[i]).indexOf(column);
  if (at < 0) return [];
  const cells: string[] = [];
  for (i++; i < lines.length && lines[i].trim().startsWith("|"); i++) {
    const row = tableCells(lines[i]);
    if (row.every((c) => /^:?-+:?$/.test(c))) continue;
    cells.push((row[at] ?? "").replace(/^`(.*)`$/, "$1"));
  }
  return cells;
}

function checkDesignFile(design: string, cwd: string): string[] {
  const abs = path.resolve(cwd, design);
  if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) return [`design file ${design} does not exist`];
  const lines = fs.readFileSync(abs, "utf-8").split(/\r?\n/);
  const problems: string[] = [];
  for (const [section, column] of [["Visual Baselines", "baseline path"], ["Asset manifest", "exported file path"]]) {
    for (const listed of sectionColumn(lines, section, column)) {
      if (listed === "" || !fs.existsSync(path.resolve(cwd, listed))) {
        problems.push(`design file ${design}: ${column} ${listed} does not exist`);
      }
    }
  }
  return problems;
}

function display(cwd: string, abs: string, given: string): string {
  const rel = path.relative(cwd, abs);
  return rel.length > 0 && !rel.startsWith("..") && !path.isAbsolute(rel) ? rel : given;
}

function reason(err: unknown): string {
  return ((err as Error).message ?? String(err)).split(", ")[0];
}

function ticketFilesIn(dir: string): string[] {
  return fs.readdirSync(dir)
    .filter((name) => name.endsWith(".md") && name.toLowerCase() !== "readme.md")
    .filter((name) => fs.statSync(path.join(dir, name)).isFile())
    .sort();
}

export function runCheckTicketsCli(argv: readonly string[], cwd: string): CheckTicketsResult {
  const fail = (line: string): CheckTicketsResult => ({ output: line, exitCode: 2, stream: "stderr" });
  const option = argv.find((a) => a.startsWith("-"));
  if (option !== undefined) return fail(`check-tickets: unknown option ${option}`);
  if (argv.length === 0) {
    const dir = resolveTicketDir(cwd);
    if (!fs.existsSync(dir)) {
      const line = `check-tickets: no ticket directory at ${display(cwd, dir, dir)}; 0 file(s), 0 scenario(s), 0 problem(s)`;
      return { output: line, exitCode: 0, stream: "stdout" };
    }
    argv = [dir];
  }
  const files: { shown: string; text: string }[] = [];
  for (const arg of argv) {
    const abs = path.resolve(cwd, arg);
    try {
      const names = fs.statSync(abs).isDirectory() ? ticketFilesIn(abs) : [""];
      for (const name of names) {
        const text = fs.readFileSync(path.join(abs, name), "utf-8");
        files.push({ shown: display(cwd, path.join(abs, name), path.join(arg, name)), text });
      }
    } catch (err) {
      return fail(`check-tickets: cannot read ${display(cwd, abs, arg)}: ${reason(err)}`);
    }
  }
  const out: string[] = [];
  let scenarioCount = 0;
  let problemCount = 0;
  for (const { shown, text } of files) {
    const ticket = parseTicket(text);
    const { result } = ticket;
    const design = result.fields.design;
    if (typeof design === "string" && design !== DESIGN_IGNORED) result.problems.push(...checkDesignFile(design, cwd));
    result.problems.push(...checkDocumentReads(ticket, cwd));
    scenarioCount += result.scenarios.length;
    problemCount += result.problems.length;
    if (result.problems.length === 0) out.push(`check-tickets: ok ${shown} (${result.scenarios.length} scenarios)`);
    for (const p of result.problems) out.push(`check-tickets: ${shown}: ${p}`);
  }
  out.push(`check-tickets: ${files.length} file(s), ${scenarioCount} scenario(s), ${problemCount} problem(s)`);
  return { output: out.join("\n"), exitCode: problemCount > 0 ? 1 : 0, stream: "stdout" };
}
