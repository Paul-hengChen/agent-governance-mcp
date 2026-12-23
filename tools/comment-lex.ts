import type { LexedLine, LineKind } from "./comment-types.js";

export interface Interp {
  open: string;
  openCh: string;
  closeCh: string;
}

export interface Closer {
  end: string;
  escape: "backslash" | "doubled" | "none";
  multiline: boolean;
  interp?: Interp;
  docCandidate?: boolean;
}

export interface StringForm {
  first: string;
  re: RegExp;
  wordStart?: boolean;
  close?: (m: RegExpExecArray) => Closer;
}

export interface DocstringTracker {
  code(s: string, i: number): void;
  string(docCandidate: boolean): boolean;
  lineEnd(continued: boolean): void;
}

export interface LexTable {
  line: "//" | "#";
  block?: { nested: boolean };
  hashWordStart?: boolean;
  beginEnd?: boolean;
  shebang?: boolean;
  strings: readonly StringForm[];
  docstrings?: () => DocstringTracker;
}

type Mode = "code" | "block" | "str" | "beginEnd";

interface Frame {
  closer: Closer;
  depth: number;
}

export function dq(multiline: boolean, interp?: Interp): StringForm {
  const closer: Closer = { end: '"', escape: "backslash", multiline, interp };
  return { first: '"', re: /"/y, close: () => closer };
}

export const charLit: StringForm = Object.freeze({ first: "'", re: /'(?:\\.|[^\\'\n])*'/y });

const shellBreaks = new Set([" ", "\t", ";", "&", "|", "(", ")", "<", ">"]);

function isWordChar(c: string | undefined): boolean {
  return c !== undefined && /[A-Za-z0-9_]/.test(c);
}

function opensLineComment(t: LexTable, s: string, i: number): boolean {
  if (t.line === "//") return s.startsWith("//", i);
  return s[i] === "#" && (!t.hashWordStart || i === 0 || shellBreaks.has(s[i - 1]));
}

function leavesHole(top: Frame | undefined, c: string): boolean {
  const hole = top?.closer.interp;
  if (top === undefined || hole === undefined) return false;
  if (c === hole.openCh) top.depth++;
  else if (c === hole.closeCh) {
    if (top.depth === 0) return true;
    top.depth--;
  }
  return false;
}

export function lexTable(text: string, t: LexTable): LexedLine[] {
  const raw = text.split(/\r?\n/);
  const hasCode = raw.map(() => false);
  const hasComment = raw.map(() => false);
  const tracker = t.docstrings?.();
  let mode: Mode = "code";
  let closer: Closer | null = null;
  let asComment = false;
  let depth = 0;
  const frames: Frame[] = [];
  for (let ln = 0; ln < raw.length; ln++) {
    const s = raw[ln];
    if (ln === 0 && t.shebang && s.startsWith("#!")) {
      hasCode[0] = true;
      continue;
    }
    if (mode === "beginEnd" || (mode === "code" && t.beginEnd && /^=begin(?:\s|$)/.test(s))) {
      hasComment[ln] = true;
      if (mode === "code") mode = "beginEnd";
      else if (/^=end(?:\s|$)/.test(s)) mode = "code";
      continue;
    }
    if (mode === "block" || (mode === "str" && asComment)) hasComment[ln] = true;
    else if (mode === "str") hasCode[ln] = true;
    let escapedNewline = false;
    let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (mode === "block") {
        if (s.startsWith("*/", i)) {
          i += 2;
          if (--depth === 0) mode = "code";
        } else if (t.block?.nested && s.startsWith("/*", i)) {
          i += 2;
          depth++;
        } else i++;
        continue;
      }
      if (mode === "str" && closer !== null) {
        const end = closer.end;
        if (closer.interp && s.startsWith(closer.interp.open, i)) {
          frames.push({ closer, depth: 0 });
          i += closer.interp.open.length;
          mode = "code";
        } else if (closer.escape === "backslash" && c === "\\") {
          if (i === s.length - 1) escapedNewline = true;
          i += 2;
        } else if (closer.escape === "doubled" && s.startsWith(end + end, i)) {
          i += 2 * end.length;
        } else if (s.startsWith(end, i)) {
          i += end.length;
          mode = "code";
        } else i++;
        continue;
      }
      if (/\s/.test(c)) {
        i++;
        continue;
      }
      if (opensLineComment(t, s, i)) {
        hasComment[ln] = true;
        break;
      }
      if (t.block && s.startsWith("/*", i)) {
        hasComment[ln] = true;
        [mode, depth] = ["block", 1];
        i += 2;
        continue;
      }
      if (leavesHole(frames[frames.length - 1], c)) {
        hasCode[ln] = true;
        [mode, closer] = ["str", frames.pop()?.closer ?? null];
        i++;
        continue;
      }
      const hit = matchString(t, s, i);
      if (hit === null) {
        hasCode[ln] = true;
        tracker?.code(s, i);
        i++;
        continue;
      }
      i += hit.len;
      if (hit.closer === null) {
        hasCode[ln] = true;
        continue;
      }
      [mode, closer] = ["str", hit.closer];
      asComment = tracker !== undefined && tracker.string(hit.closer.docCandidate === true);
      if (asComment) hasComment[ln] = true;
      else hasCode[ln] = true;
    }
    if (mode === "str" && closer !== null && !closer.multiline && !escapedNewline) mode = "code";
    if (mode === "code") tracker?.lineEnd(s.endsWith("\\"));
  }
  return raw.map((_, i) => {
    const kind: LineKind = hasCode[i] ? "code" : hasComment[i] ? "comment" : "blank";
    return { kind };
  });
}

function matchString(t: LexTable, s: string, i: number): { len: number; closer: Closer | null } | null {
  for (const f of t.strings) {
    if (!f.first.includes(s[i]) || (f.wordStart && isWordChar(s[i - 1]))) continue;
    f.re.lastIndex = i;
    const m = f.re.exec(s);
    if (m !== null) return { len: m[0].length, closer: f.close ? f.close(m) : null };
  }
  return null;
}
