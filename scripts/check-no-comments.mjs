#!/usr/bin/env node
import * as fs from "node:fs";
import * as path from "node:path";
import { spawnSync } from "node:child_process";

const USAGE = `usage: check-no-comments.mjs [<path>|<path>#<from>..<to> ...]
       check-no-comments.mjs --same-code <base> <target>...
       check-no-comments.mjs --cites <base> <doc>...
       check-no-comments.mjs --ratchet`;

const BASE_REFS = [
  "@{upstream}",
  "refs/remotes/origin/main",
  "refs/remotes/origin/master",
  "refs/heads/main",
  "refs/heads/master",
];

const CITATION = /`([A-Za-z0-9_./-]+):(\d+(?:-\d+|(?:,\d+)+)?)`/g;
const SCOPED_SCRIPT = /^(?:bin|scripts|\.claude\/skills\/agc-release-engineer\/scripts)\/[^/]+\.mjs$/;
const OUT_OF_SCOPE = /^(?:dist|test|\.current)\/|(?:^|\/)(?:node_modules|\.git)\//;

let ts;
let exitCode = 0;

function found(line) {
  exitCode = Math.max(exitCode, 1);
  console.log(line);
}

function cannotRun(message) {
  exitCode = 2;
  console.error(`check-no-comments: ${message}`);
}

function forEachOf(items, check) {
  for (const item of items) {
    try {
      check(item);
    } catch (err) {
      cannotRun(err.message);
    }
  }
}

function runGit(...args) {
  return spawnSync("git", args, { encoding: "utf8", maxBuffer: Infinity });
}

function git(...args) {
  const run = runGit(...args);
  if (run.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${(run.error?.message ?? run.stderr).trim()}`);
  return run.stdout;
}

function commitOf(ref) {
  const run = runGit("rev-parse", "--verify", "-q", `${ref}^{commit}`);
  return run.status === 0 ? run.stdout.trim() : null;
}

function requireCommit(base) {
  const sha = base === "" ? null : commitOf(base);
  if (sha === null) throw new Error(`git cannot read the base "${base}" as a commit here`);
  return sha;
}

function readerAt(sha) {
  const names = new Set(git("ls-tree", "-r", "-z", "--name-only", sha).split("\0"));
  return (rel) => (names.has(rel) ? git("cat-file", "blob", `${sha}:./${rel}`) : null);
}

function fromRoot(file) {
  return path.relative(process.cwd(), path.resolve(file)).split(path.sep).join("/");
}

function readIfFile(rel) {
  return fs.statSync(rel, { throwIfNoEntry: false })?.isFile() ? fs.readFileSync(rel, "utf8") : null;
}

function inScope(rel) {
  if (OUT_OF_SCOPE.test(rel)) return false;
  return SCOPED_SCRIPT.test(rel) || (rel.endsWith(".ts") && !rel.endsWith(".d.ts"));
}

function scopeFiles() {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir || ".", { withFileTypes: true })) {
      const rel = dir + entry.name;
      if (entry.isFile() && inScope(rel)) files.push(rel);
      if (entry.isDirectory() && !OUT_OF_SCOPE.test(`${rel}/`) && !fs.existsSync(`${rel}/.git`)) walk(`${rel}/`);
    }
  };
  walk("");
  if (files.length === 0) throw new Error(`no file to check under ${process.cwd()}; run it at the root of the repository`);
  return files.sort();
}

function splitLines(text) {
  const lines = text.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

function lineCounter(text) {
  const starts = [0];
  for (let at = text.indexOf("\n"); at !== -1; at = text.indexOf("\n", at + 1)) starts.push(at + 1);
  return (position) => {
    let low = 0;
    let high = starts.length;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (starts[middle] <= position) low = middle;
      else high = middle;
    }
    return low + 1;
  };
}

function parseCode(name, text) {
  const { SyntaxKind } = ts;
  const lineAt = lineCounter(text);
  const file = ts.createSourceFile(name, text, {
    languageVersion: ts.ScriptTarget.Latest,
    jsDocParsingMode: ts.JSDocParsingMode.ParseNone,
  });
  const [problem] = file.parseDiagnostics;
  if (problem) {
    const why = ts.flattenDiagnosticMessageText(problem.messageText, " ");
    throw new Error(`${name}:${lineAt(problem.start)}: TypeScript cannot parse the file: ${why}`);
  }

  const tokens = [];
  let opened = "";
  const collect = (node) => {
    opened += `${node.kind} `;
    const children = node.getChildren(file);
    children.forEach(collect);
    const start = node.getStart(file);
    if (children.length > 0 || (start === node.end && node.kind !== SyntaxKind.EndOfFileToken)) return;
    tokens.push({ opened, text: text.slice(start, node.end), start, end: node.end });
    opened = "";
  };
  collect(file);

  const comments = [];
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false);
  let shebang = false;
  let at = 0;
  for (const { start, end } of tokens) {
    scanner.setText(text, at, start - at);
    for (let kind = scanner.scan(); kind !== SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
      const position = scanner.getTokenStart();
      if (kind === SyntaxKind.SingleLineCommentTrivia || kind === SyntaxKind.MultiLineCommentTrivia) {
        comments.push({ position, line: lineAt(position) });
      } else if (kind === SyntaxKind.ShebangTrivia) {
        shebang = true;
      } else if (kind !== SyntaxKind.WhitespaceTrivia && kind !== SyntaxKind.NewLineTrivia) {
        throw new Error(`${name}:${lineAt(position)}: text between two tokens is neither blank nor a comment`);
      }
    }
    at = end;
  }
  return { name, text, file, tokens, comments, shebang, lineAt };
}

function parseTarget(target) {
  const [, rel, part] = /^([^#]*)(?:#(.*))?$/s.exec(target);
  if (part === undefined) return { rel, part: null };
  const names = /^([^.]*)\.\.([^.]*)$/.exec(part);
  if (names === null) throw new Error(`"${target}": a part is written <path>#<from>..<to>`);
  return { rel, part: { from: names[1], to: names[2] } };
}

function declares(statement, name) {
  if (ts.isVariableStatement(statement)) return statement.declarationList.declarations.some((d) => d.name.text === name);
  const named =
    ts.isFunctionDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isInterfaceDeclaration(statement) ||
    ts.isTypeAliasDeclaration(statement) ||
    ts.isEnumDeclaration(statement);
  return named && statement.name?.text === name;
}

function partStart(code, name) {
  const { statements } = code.file;
  const index = statements.findIndex((statement) => declares(statement, name));
  if (index === -1) throw new Error(`${code.name}: no top-level declaration is named "${name}"`);
  if (index === 0) return 0;
  const lineEnd = code.text.indexOf("\n", statements[index - 1].end);
  const start = statements[index].getStart(code.file);
  return lineEnd === -1 ? start : Math.min(lineEnd, start);
}

function commentsIn(code, part) {
  if (part === null) return code.comments;
  const start = part.from === "" ? 0 : partStart(code, part.from);
  const end = part.to === "" ? Infinity : partStart(code, part.to);
  if (end <= start) throw new Error(`${code.name}#${part.from}..${part.to}: the part ends before it starts, or holds nothing`);
  return code.comments.filter(({ position }) => position >= start && position < end);
}

function findComments(targets) {
  forEachOf(targets.length > 0 ? targets : scopeFiles(), (target) => {
    const { rel, part } = parseTarget(target);
    for (const { line } of commentsIn(parseCode(rel, fs.readFileSync(rel, "utf8")), part)) found(`${rel}:${line}: comment`);
  });
}

function firstDifference(now, before) {
  const count = Math.max(now.tokens.length, before.tokens.length);
  for (let i = 0; i < count; i++) {
    const [here, there] = [now.tokens[i] ?? now.tokens.at(-1), before.tokens[i] ?? before.tokens.at(-1)];
    if (here.text === there.text && here.opened === there.opened) continue;
    let same = 0;
    while (same < here.text.length && here.text[same] === there.text[same]) same++;
    const from = Math.max(0, same - 30);
    const show = ({ text }) => (text === "" ? "the end of the file" : JSON.stringify(text.slice(from, same + 30)));
    const was = `${show(there)} on line ${before.lineAt(there.start + same)}`;
    return {
      line: now.lineAt(here.start + same),
      what: here.text === there.text ? `${show(here)} has another role than ${was}` : `${show(here)} was ${was}`,
    };
  }
  return null;
}

function sameCode([base, ...targets]) {
  const readBase = readerAt(requireCommit(base));
  const named = new Set();
  forEachOf(targets, (target) => {
    const { rel, part } = parseTarget(target);
    const now = parseCode(rel, fs.readFileSync(rel, "utf8"));
    const baseText = readBase(fromRoot(rel));
    if (baseText === null) throw new Error(`${rel} does not exist at ${base}`);
    const difference = firstDifference(now, parseCode(rel, baseText));
    if (difference !== null && !named.has(rel)) {
      named.add(rel);
      found(`${rel}:${difference.line}: the code differs from ${base}: ${difference.what}`);
    }
    commentsIn(now, part);
  });
}

function codeByLine(code) {
  const lines = splitLines(code.text);
  const pieces = new Map(code.shebang ? [[1, [lines[0]]]] : []);
  for (const { text, start } of code.tokens) {
    if (text === "") continue;
    const first = code.lineAt(start);
    splitLines(text).forEach((piece, i) => {
      if (!pieces.has(first + i)) pieces.set(first + i, []);
      pieces.get(first + i).push(piece);
    });
  }
  return pieces;
}

function describeLines(rel, text) {
  const lines = splitLines(text);
  if (!inScope(rel)) return { keys: lines, isCode: null };
  const pieces = codeByLine(parseCode(rel, text));
  return {
    keys: lines.map((line, i) => (pieces.has(i + 1) ? `code ${pieces.get(i + 1).join("\0")}` : `other ${line}`)),
    isCode: (line) => pieces.has(line),
  };
}

function pairLines(before, now) {
  const offset = before.length + now.length + 1;
  const reach = new Int32Array(2 * offset + 1);
  const runs = new Array(2 * offset + 1).fill(null);
  for (let edits = 0; ; edits++) {
    for (let shift = -edits; shift <= edits; shift += 2) {
      const at = shift + offset;
      const added = shift === -edits || (shift !== edits && reach[at - 1] < reach[at + 1]);
      let old = added ? reach[at + 1] : reach[at - 1] + 1;
      let run = added ? runs[at + 1] : runs[at - 1];
      const start = old;
      while (old < before.length && old - shift < now.length && before[old] === now[old - shift]) old++;
      if (old > start) run = { start, end: old, shift, previous: run };
      reach[at] = old;
      runs[at] = run;
      if (old < before.length || old - shift < now.length) continue;
      const pairs = new Map();
      for (; run !== null; run = run.previous) {
        for (let line = run.start; line < run.end; line++) pairs.set(line + 1, line + 1 - run.shift);
      }
      return pairs;
    }
  }
}

function compareFile(rel, baseText) {
  const nowText = readIfFile(rel);
  if (baseText === nowText) return null;
  const before = describeLines(rel, baseText ?? "");
  const now = describeLines(rel, nowText ?? "");
  const pairs = pairLines(before.keys, now.keys);
  const kept = new Set(pairs.values());
  const wrong = (oldLine, newLine, isRangeEnd) => {
    const target = pairs.get(oldLine);
    const namedNoCode = now.isCode !== null && oldLine <= before.keys.length && !before.isCode(oldLine);
    if (namedNoCode && now.isCode(newLine)) return null;
    if (target === undefined) return namedNoCode ? `line ${newLine} is not a code line` : null;
    if (newLine === target) return null;
    let last = target;
    while (isRangeEnd && last < now.keys.length && !kept.has(last + 1)) last++;
    if (newLine > target && newLine <= last) return null;
    return `line ${oldLine} is line ${target} now, not ${newLine}`;
  };
  const changed = (oldLine) => !pairs.has(oldLine) && (before.isCode === null || before.isCode(oldLine) || oldLine > before.keys.length);
  return { wrong, changed };
}

function citationsByFile(text) {
  const byFile = new Map();
  splitLines(text).forEach((line, i) => {
    for (const [, cited, spec] of line.matchAll(CITATION)) {
      const rel = fromRoot(cited);
      if (!byFile.has(rel)) byFile.set(rel, []);
      byFile.get(rel).push({
        line: i + 1,
        written: `${cited}:${spec}`,
        form: spec.replace(/\d+/g, "N"),
        isRange: spec.includes("-"),
        numbers: spec.split(/[-,]/).map(Number),
      });
    }
  });
  return byFile;
}

function checkCitations(base, docs) {
  const readBase = readerAt(requireCommit(base));
  const comparisons = new Map();
  forEachOf(docs, (doc) => {
    const now = citationsByFile(fs.readFileSync(doc, "utf8"));
    const baseText = readBase(fromRoot(doc));
    if (baseText === null) throw new Error(`${doc} does not exist at ${base}`);
    const before = citationsByFile(baseText);
    forEachOf(new Set([...before.keys(), ...now.keys()]), (rel) => {
      if (!comparisons.has(rel)) comparisons.set(rel, compareFile(rel, readBase(rel)));
      const comparison = comparisons.get(rel);
      if (comparison === null) return;
      const was = before.get(rel) ?? [];
      const is = now.get(rel) ?? [];
      if (was.length !== is.length) {
        found(`${doc}: ${rel} changed and is cited a different number of times: ${was.length} at ${base}, ${is.length} now`);
        return;
      }
      is.forEach((citation, k) => {
        const old = was[k];
        const where = `${doc}:${citation.line}: \`${citation.written}\` (\`${old.written}\` at ${base})`;
        if (citation.form !== old.form) {
          found(`${where}: not the same form`);
          return;
        }
        const problems = old.numbers
          .map((oldLine, i) => comparison.wrong(oldLine, citation.numbers[i], old.isRange && i === 1))
          .filter((problem) => problem !== null);
        if (problems.length > 0) found(`${where}: ${problems.join("; ")}`);
        const changed = old.numbers.filter(comparison.changed);
        if (changed.length > 0) console.log(`check by hand: ${where}: line ${changed.join(", ")} changed or went away`);
      });
    });
  });
}

function ratchet() {
  const skip = (why) => console.error(`check-no-comments: ratchet skipped: ${why}`);
  if (commitOf("HEAD") === null) {
    skip("there is no git, no git work tree or no commit here");
    return;
  }
  const tip = BASE_REFS.map(commitOf).find((sha) => sha !== null);
  if (tip === undefined) {
    skip("the branch has no upstream, and there is no main or master to compare with");
    return;
  }
  const mergeBase = runGit("merge-base", "HEAD", tip);
  if (mergeBase.status === 1) {
    skip(`HEAD and ${tip} have no common commit`);
    return;
  }
  const base = mergeBase.stdout.trim();
  const readBase = readerAt(requireCommit(base));
  forEachOf(scopeFiles(), (rel) => {
    const { comments } = parseCode(rel, fs.readFileSync(rel, "utf8"));
    if (comments.length === 0) return;
    const baseText = readBase(rel);
    if (baseText !== null && parseCode(rel, baseText).comments.length > 0) return;
    const why = baseText === null ? "a new file has no comments" : `the file had none at ${base.slice(0, 12)}`;
    for (const { line } of comments) found(`${rel}:${line}: comment; ${why}`);
  });
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0]?.startsWith("-") ? args.shift() : "";
  const accepted = {
    "": true,
    "--same-code": args.length >= 2,
    "--cites": args.length >= 2,
    "--ratchet": args.length === 0,
  };
  if (!Object.hasOwn(accepted, mode) || !accepted[mode] || args.some((arg) => arg.startsWith("-"))) throw new Error(`wrong arguments\n${USAGE}`);
  ts = (await import("typescript")).default;
  if (mode === "") findComments(args);
  if (mode === "--same-code") sameCode(args);
  if (mode === "--cites") checkCitations(args[0], args.slice(1));
  if (mode === "--ratchet") ratchet();
}

process.on("uncaughtException", (err) => {
  cannotRun(err.message);
  process.exit(exitCode);
});

try {
  await main();
} catch (err) {
  cannotRun(err.message);
}
process.exitCode = exitCode;
