#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const BACKLOG_REL_PATH = "docs/backlog.md";
const TICKET_TABLE_HEADER = ["id", "desc", "priority", "depends_on", "est. files", "design-link"];
const DECISIONS_HEADER = ["日期", "裁決者", "內容", "出處"];
const DECIDERS = new Set(["人類", "代理", "整合者"]);
const BASE_REF_FALLBACKS = ["origin/main", "main"];

const DONE_MARK_OPEN_RE = /\*\*(DONE|PARTIAL|VOID)\b/g;
const MARK_STAMP_RE = /v\d+(?:\.\d+){1,2}|\d{4}-\d{2}-\d{2}/;

function findCodeSpanRanges(text) {
  const runs = [];
  const backtickRe = /`+/g;
  let rm;
  while ((rm = backtickRe.exec(text))) {
    runs.push({ start: rm.index, end: rm.index + rm[0].length, len: rm[0].length });
  }
  const ranges = [];
  let i = 0;
  while (i < runs.length) {
    const open = runs[i];
    let closeIdx = -1;
    for (let j = i + 1; j < runs.length; j++) {
      if (runs[j].len === open.len) {
        closeIdx = j;
        break;
      }
    }
    if (closeIdx === -1) {
      i++;
      continue;
    }
    ranges.push([open.start, runs[closeIdx].end]);
    i = closeIdx + 1;
  }
  return ranges;
}

function findCitationQuoteRanges(text) {
  const ranges = [];
  const openRe = /(?<!\*)\*"(?!\*)/g;
  let om;
  while ((om = openRe.exec(text))) {
    const closeRe = /"\*(?!\*)/g;
    closeRe.lastIndex = om.index + om[0].length;
    const cm = closeRe.exec(text);
    if (cm === null) continue;
    ranges.push([om.index, cm.index + cm[0].length]);
    openRe.lastIndex = cm.index + cm[0].length;
  }
  return ranges;
}

function findGenuineDoneMark(cellTrimmed) {
  const codeSpans = findCodeSpanRanges(cellTrimmed);
  const citationQuotes = findCitationQuoteRanges(cellTrimmed);
  const insideCodeSpan = (idx) => codeSpans.some(([s, e]) => idx >= s && idx < e);
  const insideCitationQuote = (idx) => citationQuotes.some(([s, e]) => idx >= s && idx < e);

  for (const m of cellTrimmed.matchAll(DONE_MARK_OPEN_RE)) {
    const idx = m.index;
    if (insideCodeSpan(idx)) continue;
    if (insideCitationQuote(idx)) continue;
    const bodyStart = idx + m[0].length;
    const closeIdx = cellTrimmed.indexOf("**", bodyStart);
    if (closeIdx === -1) continue;
    const spanBody = cellTrimmed.slice(bodyStart, closeIdx);
    const selfCloses = spanBody === "";
    const hasStamp = MARK_STAMP_RE.test(spanBody);
    if (!selfCloses && !hasStamp) continue;
    return { index: idx, token: m[1] };
  }
  return null;
}

function splitRow(raw) {
  let s = raw.replace(/\r$/, "").trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/);
}

function isDelimiterRow(raw) {
  if (!/^\|/.test(raw)) return false;
  const cells = splitRow(raw).map((c) => c.trim());
  return cells.every((c) => /^:?-+:?$/.test(c));
}

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function parseTables(lines) {
  let fenceChar = null;
  let fenceLen = 0;
  let run = [];
  const runs = [];

  for (let i = 0; i < lines.length; i++) {
    const lineRaw = lines[i].replace(/\r$/, "");
    const trimmed = lineRaw.trim();
    const fenceMatch = /^(`{3,}|~{3,})(.*)$/.exec(trimmed);
    if (fenceMatch) {
      const char = fenceMatch[1][0];
      const len = fenceMatch[1].length;
      if (fenceChar === null) {
        fenceChar = char;
        fenceLen = len;
      } else if (char === fenceChar && len >= fenceLen && fenceMatch[2].trim() === "") {
        fenceChar = null;
        fenceLen = 0;
      }
      if (run.length) {
        runs.push(run);
        run = [];
      }
      continue;
    }
    if (fenceChar === null && /^\|/.test(lineRaw)) {
      run.push({ lineNo: i + 1, raw: lineRaw });
    } else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);

  const tables = [];
  for (const block of runs) {
    const headerCells = splitRow(block[0].raw).map((c) => c.trim());
    const hasDelimiter =
      block.length >= 2 &&
      isDelimiterRow(block[1].raw) &&
      splitRow(block[1].raw).length === headerCells.length;
    if (!hasDelimiter) continue;
    const rows = block.slice(2).map((r) => ({
      lineNo: r.lineNo,
      raw: r.raw,
      cells: splitRow(r.raw).map((c) => c.trim()),
    }));
    tables.push({ headerLineNo: block[0].lineNo, headerCells, rows });
  }
  return tables;
}

const violations = [];
const notes = [];
const violation = (file, line, text) => violations.push(`${file}:${line} — ${text}`);

function cannotRun(reason) {
  console.error(`check:bookkeeping — cannot run: ${reason}`);
  process.exit(2);
}

function readRequired(relPath) {
  try {
    return readFileSync(path.join(root, relPath), "utf-8").split("\n");
  } catch (err) {
    return cannotRun(`${relPath} is unreadable (${err && err.code ? err.code : err})`);
  }
}

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 256 * 1024 * 1024 });
}

function parseArgs(argv) {
  let baseRef = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--base" && i + 1 < argv.length) baseRef = argv[++i];
    else if (a.startsWith("--base=")) baseRef = a.slice("--base=".length);
  }
  return { baseRef };
}

const TICKET_ID_RE = /^E(\d+)([A-Za-z]?)$/;

function isClosedMark(mark) {
  return mark !== null && mark.index === 0 && (mark.token === "DONE" || mark.token === "VOID");
}

function backlogModel(lines) {
  const ticketRows = [];
  for (const t of parseTables(lines)) {
    if (arraysEqual(t.headerCells, TICKET_TABLE_HEADER)) {
      for (const r of t.rows) {
        if (r.cells.length !== t.headerCells.length) continue;
        const mark = findGenuineDoneMark(r.cells[1]);
        ticketRows.push({ lineNo: r.lineNo, raw: r.raw, id: r.cells[0], mark, closed: isClosedMark(mark) });
      }
    }
  }
  return { ticketRows };
}

function resolveBase(baseRef) {
  if (baseRef) {
    try {
      git(["rev-parse", "--verify", "--quiet", `${baseRef}^{commit}`]);
    } catch {
      return cannotRun(`--base ${baseRef} does not resolve to a commit`);
    }
    try {
      return git(["merge-base", "HEAD", baseRef]).trim();
    } catch {
      return cannotRun(`--base ${baseRef} has no merge-base with HEAD`);
    }
  }
  for (const ref of BASE_REF_FALLBACKS) {
    try {
      git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
      return git(["merge-base", "HEAD", ref]).trim();
    } catch {
      continue;
    }
  }
  return cannotRun(
    `no base commit found for the id-ordering check (tried ${BASE_REF_FALLBACKS.join(", ")}; pass --base <ref>)`
  );
}

function checkIds(ticketRows, baseRef) {
  const firstLineById = new Map();
  for (const r of ticketRows) {
    const first = firstLineById.get(r.id);
    if (first !== undefined) {
      violation(BACKLOG_REL_PATH, r.lineNo, `ticket id ${r.id} appears twice (first at line ${first})`);
    } else {
      firstLineById.set(r.id, r.lineNo);
    }
  }

  const base = resolveBase(baseRef);
  let baseLines = null;
  try {
    baseLines = git(["show", `${base}:${BACKLOG_REL_PATH}`]).split("\n");
  } catch {
    baseLines = null;
  }
  if (baseLines === null) {
    notes.push(`${BACKLOG_REL_PATH} — id ordering not checked: no base commit found (pass --base <ref>)`);
    return;
  }

  const baseIds = new Set(backlogModel(baseLines).ticketRows.map((r) => r.id));
  let baseMax = 0;
  for (const id of baseIds) {
    const m = TICKET_ID_RE.exec(id);
    if (m) baseMax = Math.max(baseMax, Number(m[1]));
  }
  const sha7 = base.slice(0, 7);
  for (const r of ticketRows) {
    if (baseIds.has(r.id)) continue;
    const m = TICKET_ID_RE.exec(r.id);
    if (!m) continue;
    const n = Number(m[1]);
    if (m[2] !== "" && baseIds.has(`E${m[1]}`)) continue;
    if (n <= baseMax) {
      violation(
        BACKLOG_REL_PATH,
        r.lineNo,
        `new ticket id ${r.id} is not above the previous maximum E${baseMax} (base ${sha7})`
      );
    }
  }
}

function listFanoutManifests() {
  try {
    return git(["ls-files", "--", "specs/fanout-*.md"]).split("\n").filter(Boolean);
  } catch (err) {
    return cannotRun(`git ls-files failed (${err && err.message ? err.message.split("\n")[0] : err})`);
  }
}

function checkDecisions(relPath) {
  let lines;
  try {
    lines = readFileSync(path.join(root, relPath), "utf-8").split("\n");
  } catch (err) {
    if (err && err.code === "ENOENT") return 0;
    throw err;
  }
  const headingIdx = lines.findIndex((l) => /^## Decisions\s*$/.test(l.replace(/\r$/, "")));
  if (headingIdx === -1) return 0;
  let sectionEnd = lines.length;
  for (let i = headingIdx + 1; i < lines.length; i++) {
    if (/^## /.test(lines[i])) {
      sectionEnd = i;
      break;
    }
  }
  const table = parseTables(lines).find((t) => t.headerLineNo > headingIdx + 1 && t.headerLineNo <= sectionEnd);
  if (!table) {
    violation(relPath, headingIdx + 1, "Decisions section has no table");
    return 0;
  }
  if (!arraysEqual(table.headerCells, DECISIONS_HEADER)) {
    violation(relPath, table.headerLineNo, `Decisions table header must be "${DECISIONS_HEADER.join(" | ")}"`);
    return 0;
  }
  for (const r of table.rows) {
    const [date = "", decider = "", content = "", source = ""] = r.cells;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      violation(relPath, r.lineNo, `decision row: date cell "${date}" is not YYYY-MM-DD`);
    }
    if (decider === "") {
      violation(relPath, r.lineNo, "decision row: decider cell is empty");
    } else if (!DECIDERS.has(decider)) {
      violation(relPath, r.lineNo, `decision row: decider cell "${decider}" must name who decided (人類, 代理 or 整合者); who executed belongs in the content cell`);
    }
    if (content === "" || content === "—") violation(relPath, r.lineNo, "decision row: content cell is empty");
    if (source === "" || source === "—") violation(relPath, r.lineNo, "decision row: source cell is empty");
  }
  return table.rows.length;
}

const { baseRef } = parseArgs(process.argv.slice(2));
const backlogLines = readRequired(BACKLOG_REL_PATH);
const manifests = listFanoutManifests();

const { ticketRows } = backlogModel(backlogLines);
checkIds(ticketRows, baseRef);
let decisionRows = 0;
for (const m of manifests) decisionRows += checkDecisions(m);

if (violations.length > 0) {
  console.error(`check:bookkeeping — ${violations.length} violation(s):\n`);
  for (const v of violations) console.error(`  ${v}`);
  console.error("\ncheck:bookkeeping — FAILED");
}
if (notes.length > 0) {
  console.log(`check:bookkeeping — ${notes.length} note(s) (non-blocking):\n`);
  for (const n of notes) console.log(`  ${n}`);
  console.log("");
}
if (violations.length > 0) process.exit(1);

console.log(
  `check:bookkeeping — OK (${ticketRows.length} ticket row(s), ${decisionRows} decision row(s) checked)`
);
