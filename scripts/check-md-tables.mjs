#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const EXCLUDED_DIR_PREFIXES = ["qa_reports/", "review_reports/"];

const BACKLOG_REL_PATH = "docs/backlog.md";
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
const TICKET_TABLE_HEADER = ["id", "desc", "priority", "depends_on", "est. files", "design-link"];
const ORDER_TABLE_HEADER = ["order", "ticket", "intake", "why here"];

function arraysEqual(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function backlogDoneMarkColumn(headerCells) {
  const norm = headerCells.map((c) => c.trim());
  if (arraysEqual(norm, TICKET_TABLE_HEADER)) {
    return { index: norm.indexOf("desc"), label: "desc" };
  }
  if (arraysEqual(norm, ORDER_TABLE_HEADER)) {
    return { index: norm.indexOf("why here"), label: "why here" };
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

function findTrackedMarkdownFiles() {
  const out = execFileSync("git", ["ls-files", "--", "*.md"], {
    cwd: root,
    encoding: "utf-8",
  });
  return out
    .split("\n")
    .filter(Boolean)
    .filter((relPath) => !EXCLUDED_DIR_PREFIXES.some((prefix) => relPath.startsWith(prefix)));
}

function checkFile(relPath) {
  let raw;
  try {
    raw = readFileSync(path.join(root, relPath), "utf-8");
  } catch (err) {
    if (err && err.code === "ENOENT") return { violations: [], doneMarkViolations: [] };
    throw err;
  }
  const lines = raw.split("\n");

  let fenceChar = null;
  let fenceLen = 0;
  let run = [];
  const runs = [];

  for (let i = 0; i < lines.length; i++) {
    const lineRaw = lines[i].replace(/\r$/, "");
    const lineNo = i + 1;
    const trimmed = lineRaw.trim();

    const fenceMatch = /^(`{3,}|~{3,})(.*)$/.exec(trimmed);
    if (fenceMatch) {
      const fenceRun = fenceMatch[1];
      const fenceInfo = fenceMatch[2];
      const char = fenceRun[0];
      const len = fenceRun.length;
      if (fenceChar === null) {
        fenceChar = char;
        fenceLen = len;
      } else if (char === fenceChar && len >= fenceLen && fenceInfo.trim() === "") {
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
      run.push({ lineNo, raw: lineRaw });
    } else if (run.length) {
      runs.push(run);
      run = [];
    }
  }
  if (run.length) runs.push(run);

  const violations = [];
  const doneMarkViolations = [];
  const isBacklogFile = relPath === BACKLOG_REL_PATH;

  for (const block of runs) {
    const header = block[0];
    const headerCellCount = splitRow(header.raw).length;

    const delimiterRowPresent = block.length >= 2 && isDelimiterRow(block[1].raw);
    const delimiterCellCount = delimiterRowPresent ? splitRow(block[1].raw).length : null;
    const hasDelimiter = delimiterRowPresent && delimiterCellCount === headerCellCount;

    if (!hasDelimiter) {
      const prevLineNo = header.lineNo - 1;
      const precededByBlankLine = prevLineNo >= 1 && lines[prevLineNo - 1].trim() === "";
      let priorNonBlankIsTableRow = false;
      let priorRunHeaderCellCount = null;
      if (precededByBlankLine) {
        let ln = prevLineNo - 1;
        while (ln >= 1 && lines[ln - 1].trim() === "") ln--;
        priorNonBlankIsTableRow = ln >= 1 && /^\|/.test(lines[ln - 1]);
        if (priorNonBlankIsTableRow) {
          const priorRun = runs.find((r) => r[r.length - 1].lineNo === ln);
          if (priorRun) priorRunHeaderCellCount = splitRow(priorRun[0].raw).length;
        }
      }
      const isGenuineContinuation =
        priorNonBlankIsTableRow &&
        priorRunHeaderCellCount !== null &&
        priorRunHeaderCellCount === headerCellCount;

      let cause;
      if (precededByBlankLine && isGenuineContinuation) {
        cause = "blank-split";
      } else if (delimiterRowPresent) {
        cause = "mis-sized-delimiter";
      } else {
        cause = "missing-delimiter";
      }

      violations.push({
        type: "no-delimiter",
        cause,
        file: relPath,
        line: header.lineNo,
        endLine: block[block.length - 1].lineNo,
        blankLineNo: cause === "blank-split" ? prevLineNo : null,
        headerCellCount,
        delimiterCellCount,
      });
      continue;
    }
    const doneMarkCol = isBacklogFile ? backlogDoneMarkColumn(splitRow(header.raw)) : null;

    for (let r = 2; r < block.length; r++) {
      const row = block[r];
      const cells = splitRow(row.raw);
      const cellCount = cells.length;
      if (cellCount !== headerCellCount) {
        violations.push({
          type: "cell-count",
          file: relPath,
          line: row.lineNo,
          expected: headerCellCount,
          actual: cellCount,
        });
        continue;
      }
      if (doneMarkCol && doneMarkCol.index >= 0) {
        const cellTrimmed = (cells[doneMarkCol.index] ?? "").trim();
        const marker = findGenuineDoneMark(cellTrimmed);
        if (marker && marker.index !== 0) {
          doneMarkViolations.push({
            file: relPath,
            line: row.lineNo,
            token: marker.token,
            column: doneMarkCol.label,
          });
        }
      }
    }
  }

  return { violations, doneMarkViolations };
}

const files = findTrackedMarkdownFiles();
const allViolations = [];
const allDoneMarkViolations = [];
for (const relPath of files) {
  const { violations, doneMarkViolations } = checkFile(relPath);
  allViolations.push(...violations);
  allDoneMarkViolations.push(...doneMarkViolations);
}

if (allViolations.length > 0) {
  console.error(`check:md-tables — ${allViolations.length} malformed table site(s) found:\n`);
  for (const v of allViolations) {
    if (v.type === "cell-count") {
      console.error(
        `  ${v.file}:${v.line} — row has ${v.actual} cell(s), header declares ${v.expected}`
      );
    } else {
      const trailer =
        "(rows inside this block are not cell-count-checked until it parses as a table — re-run after fixing)";
      if (v.cause === "blank-split") {
        console.error(
          `  ${v.file}:${v.line}-${v.endLine} — table block split from its header by the blank ` +
            `line at ${v.file}:${v.blankLineNo} — fix there ${trailer}`
        );
      } else if (v.cause === "mis-sized-delimiter") {
        console.error(
          `  ${v.file}:${v.line}-${v.endLine} — table block's delimiter row has ` +
            `${v.delimiterCellCount} cell(s), header declares ${v.headerCellCount} — fix the ` +
            `delimiter row's column count ${trailer}`
        );
      } else {
        console.error(
          `  ${v.file}:${v.line}-${v.endLine} — table block has no delimiter row (add one ` +
            `directly after the header) ${trailer}`
        );
      }
    }
  }
}

if (allDoneMarkViolations.length > 0) {
  console.error(
    `check:md-tables — ${allDoneMarkViolations.length} done-mark position violation(s) (docs/backlog.md E88):\n`
  );
  for (const a of allDoneMarkViolations) {
    console.error(
      `  ${a.file}:${a.line} — done-mark **${a.token}** is buried mid-cell in the ${a.column} ` +
        `column (should lead the cell) — see docs/backlog.md E88`
    );
  }
}

if (allViolations.length > 0 || allDoneMarkViolations.length > 0) {
  console.error("\ncheck:md-tables — FAILED");
  process.exit(1);
}

console.log(`check:md-tables — OK (${files.length} file(s) scanned, 0 malformed tables)`);
