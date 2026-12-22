import * as fs from "fs";
import * as path from "path";
import { execFileSync } from "node:child_process";
import type { LangId, LangSpec, LexedLine } from "./comment-types.js";
import { jsLang, langForPath, scannedExtensions } from "./comment-langs.js";

export type { LineKind, LexedLine } from "./comment-types.js";
export { lexJs as lexLines } from "./comment-lang-js.js";

export const commentLimits = Object.freeze({
  maxListed: 50,
  maxContentBytes: 1048576,
  binarySniffBytes: 8192,
} as const);

export interface FileAnalysis {
  lines: LexedLine[];
  flagged: number[];
}

export type AddedLines = ReadonlySet<number> | "all";

export interface Finding {
  path: string;
  line: number;
}

export interface CommentScanOptions {
  write?: (line: string) => void;
}

const prefix = "agc check — comments";

export const commentCopy = Object.freeze({
  line: (p: string, line: number) => `${prefix}: ${p}:${line} added comment`,
  more: (n: number) => `${prefix}: … ${n} more warning(s) not listed`,
  summary: (n: number, m: number) =>
    `${prefix}: ${n} warning(s) in ${m} file(s) (only ${scannedExtensions().join("/")} are scanned) — advisory; ` +
    "code carries no comments except directives a tool reads, required license headers and doc comments of an API " +
    "published to outside consumers; a WHY the code cannot show goes in a test, else in the commit message " +
    "(see Comment discipline, constitution section 6)",
  error: (why: string) => `${prefix}: scan skipped (${why})`,
  whyLoad: "cannot load dist/tools/comment-scan.js — run `npm run build`",
  whyUnexpected: "unexpected error",
});

const directives: Partial<Record<LangId, RegExp>> = {
  js: /^(?:\/\/+|\/\*+)\s*(?:eslint-|@ts-|prettier-ignore|(?:istanbul|c8)\s)/,
  python: /^#+\s*(?:type:|pylint:|(?:noqa|pragma)\b)/,
  go: /^(?:\/\/go:|\/\/+nolint\b)/,
  swift: /^(?:\/\/+|\/\*+)\s*swiftlint:/,
};
const licenseWords = /SPDX-License-Identifier|Copyright|License/;
const shebang = /^#!(?!\[)/;

function directiveLines(source: string[], lines: LexedLine[], directive: RegExp): Set<number> {
  const out = new Set<number>();
  for (let i = 0; i < lines.length; i++) {
    const opening = source[i].trim();
    if (lines[i].kind !== "comment" || !directive.test(opening)) continue;
    out.add(i);
    if (!opening.startsWith("/*")) continue;
    while (!source[i].includes("*/") && lines[i + 1]?.kind === "comment") out.add(++i);
  }
  return out;
}

function licenseHeader(source: string[], lines: LexedLine[]): { start: number; end: number } {
  let start = shebang.test(source[0]) ? 1 : 0;
  while (lines[start]?.kind === "blank") start++;
  let end = start;
  while (lines[end]?.kind === "comment") end++;
  return source.slice(start, end).some((l) => licenseWords.test(l)) ? { start, end } : { start: 0, end: 0 };
}

export function analyzeText(text: string, lang: LangSpec = jsLang): FileAnalysis {
  const lines = lang.lex(text);
  const source = text.split(/\r?\n/);
  const directive = directives[lang.id];
  const exempt = directive === undefined ? new Set<number>() : directiveLines(source, lines, directive);
  const header = licenseHeader(source, lines);
  const flagged: number[] = [];
  lines.forEach((l, i) => {
    const inHeader = i >= header.start && i < header.end;
    if (l.kind === "comment" && !inHeader && !exempt.has(i)) flagged.push(i + 1);
  });
  return { lines, flagged };
}

export function findingsForFile(p: string, a: FileAnalysis, added: AddedLines): Finding[] {
  return a.flagged.filter((line) => added === "all" || added.has(line)).map((line) => ({ path: p, line }));
}

const cEscapes: Record<string, string> = {
  "\\": "\\", '"': '"', a: "\x07", b: "\b", t: "\t", n: "\n", v: "\v", f: "\f", r: "\r",
};

export function unquoteGitPath(s: string): string {
  if (!(s.length >= 2 && s.startsWith('"') && s.endsWith('"'))) return s;
  const inner = s.slice(1, -1);
  const bytes: number[] = [];
  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (c !== "\\") {
      bytes.push(...Buffer.from(c, "utf8"));
      continue;
    }
    const oct = /^[0-7]{3}/.exec(inner.slice(i + 1));
    if (oct) {
      bytes.push(parseInt(oct[0], 8));
      i += 3;
    } else {
      const next = inner[i + 1] ?? "";
      bytes.push(...Buffer.from(cEscapes[next] ?? next, "utf8"));
      i++;
    }
  }
  return Buffer.from(bytes).toString("utf8");
}

export function parseAddedLines(patch: string): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  let inHeader = false;
  let current: string | null = null;
  for (const line of patch.split("\n")) {
    if (line.startsWith("diff --git ")) {
      inHeader = true;
      current = null;
    } else if (inHeader && line.startsWith("+++ ")) {
      let name = line.slice(4);
      if (name.endsWith("\t")) name = name.slice(0, -1);
      if (name.startsWith('"')) name = unquoteGitPath(name);
      current = name === "/dev/null" ? null : name.replace(/^b\//, "");
    } else if (line.startsWith("@@ ")) {
      inHeader = false;
      const m = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (!m || current === null) continue;
      const c = Number(m[1]);
      const d = m[2] === undefined ? 1 : Number(m[2]);
      if (d <= 0) continue;
      const set = out.get(current) ?? new Set<number>();
      for (let n = c; n < c + d; n++) set.add(n);
      out.set(current, set);
    }
  }
  return out;
}

function displayPath(p: string): string {
  return p.replace(/[\x00-\x1f\x7f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, "0")}`);
}

export function formatFindings(f: Finding[]): string[] {
  const sorted = [...f].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : a.line - b.line));
  const out = sorted.slice(0, commentLimits.maxListed).map((x) => commentCopy.line(displayPath(x.path), x.line));
  const extra = sorted.length - commentLimits.maxListed;
  if (extra > 0) out.push(commentCopy.more(extra));
  if (sorted.length > 0) out.push(commentCopy.summary(sorted.length, new Set(sorted.map((x) => x.path)).size));
  return out;
}

function git(cwd: string, argv: string[]): string {
  return execFileSync("git", argv, {
    cwd,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    stdio: ["ignore", "pipe", "ignore"],
    env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
  });
}

function tryGit(cwd: string, argv: string[]): string | null {
  try {
    return git(cwd, argv).trim();
  } catch {
    return null;
  }
}

const baseRefs = [
  "@{upstream}",
  "refs/remotes/origin/main",
  "refs/remotes/origin/master",
  "refs/heads/main",
  "refs/heads/master",
];

export function resolveBase(cwd: string): string | null {
  if (tryGit(cwd, ["rev-parse", "--verify", "-q", "HEAD^{commit}"]) === null) return null;
  for (const ref of baseRefs) {
    const sha = tryGit(cwd, ["rev-parse", "--verify", "-q", `${ref}^{commit}`]);
    if (sha === null || sha === "") continue;
    return tryGit(cwd, ["merge-base", "HEAD", sha]) || "HEAD";
  }
  return "HEAD";
}

export function collectAdded(cwd: string, base: string): Map<string, AddedLines> {
  const patch = git(cwd, [
    "-c", "core.quotePath=false", "diff", "-U0", "--no-color", "--no-ext-diff", "--no-textconv",
    "--ignore-submodules=all", "-M", "--diff-filter=d", "--src-prefix=a/", "--dst-prefix=b/",
    "--relative", base, "--",
  ]);
  const out = new Map<string, AddedLines>(parseAddedLines(patch));
  const untracked = git(cwd, ["ls-files", "-z", "--others", "--exclude-standard"]);
  for (const rel of untracked.split("\0")) {
    if (rel !== "") out.set(rel, "all");
  }
  return out;
}

export function readScannable(cwd: string, rel: string): string | null {
  try {
    const abs = path.join(cwd, rel);
    const st = fs.lstatSync(abs);
    if (!st.isFile() || st.size > commentLimits.maxContentBytes) return null;
    const buf = fs.readFileSync(abs);
    if (buf.subarray(0, commentLimits.binarySniffBytes).includes(0)) return null;
    return buf.toString("utf8");
  } catch {
    return null;
  }
}

export function runCommentScan(cwd: string, opts: CommentScanOptions = {}): Finding[] | null {
  const write = opts.write ?? ((l: string) => process.stderr.write(`${l}\n`));
  try {
    const base = resolveBase(cwd);
    if (base === null) return null;
    const findings: Finding[] = [];
    for (const [rel, added] of collectAdded(cwd, base)) {
      const lang = langForPath(rel);
      if (lang === null) continue;
      const text = readScannable(cwd, rel);
      if (text === null) continue;
      for (const finding of findingsForFile(rel, analyzeText(text, lang), added)) findings.push(finding);
    }
    for (const line of formatFindings(findings)) write(line);
    return findings;
  } catch {
    try {
      write(commentCopy.error(commentCopy.whyUnexpected));
    } catch {
      return null;
    }
    return null;
  }
}
