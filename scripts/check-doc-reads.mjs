#!/usr/bin/env node
// Coded by @sr-engineer
// Lists the test files that read a repository document (ticket E522, rule R11).
// Usage: node scripts/check-doc-reads.mjs <test file>...
// Exit 1: one stdout line per offending file, naming it and each document it reads.
// Exit 0: no named file reads a document. Exit 2: no file named, or one cannot be read.
//
// A document is a git-tracked `.md` file outside content/ and templates/; files under
// test/fixtures/ are not documents either (R28). The scan is static and never runs
// the file: it tokenizes the source, evaluates path expressions symbolically and
// reports reads whose target resolves to a document under the repository root.
// Read targets: readFileSync / readFile, helpers that reach one (expanded at each
// call site), `git show <rev>:<doc>` / `git archive ... <doc>` run in the repository,
// and readdirSync of a document folder filtered on `.md`. A path held only by
// existsSync, a copy, or a mkdtemp directory never reaches a read target.

import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as path from "node:path";

const USAGE = "usage: node scripts/check-doc-reads.mjs <test file>...";
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Path sentinels: each stands for one whole path segment in a symbolic path string.
const ROOT = "\0R"; // the repository root
const TMP = "\0T"; // a temporary directory
const ABS = "\0A"; // an absolute path outside the repository
const UNK = "\0U"; // an unknown value or segment
const BASES = new Set([ROOT, TMP, ABS]);

const READ_FNS = new Set(["readFileSync", "readFile"]);
const EXEC_FNS = new Set(["execFileSync", "execFile", "spawnSync", "spawn", "execSync", "exec"]);
const MAX_DEPTH = 4;

// ---------------------------------------------------------------- documents

function trackedDocs() {
  const out = execFileSync("git", ["ls-files", "-z", "--", "*.md"], { cwd: REPO_ROOT, encoding: "utf8" });
  const docs = new Set();
  for (const f of out.split("\0")) {
    if (f && !f.startsWith("content/") && !f.startsWith("templates/") && !f.startsWith("test/fixtures/")) docs.add(f);
  }
  return docs;
}

// ---------------------------------------------------------------- lexer

const MULTI_PUNCT = ["...", "===", "!==", "=>", "==", "!=", "<=", ">=", "&&", "||", "??", "?.", "++", "--", "+=", "-=", "*=", "**"];
const REGEX_KEYWORDS = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "instanceof", "yield", "await"]);

function regexAllowed(prev) {
  if (!prev) return true;
  if (prev.type === "punct") return ![")", "]", "}"].includes(prev.value);
  if (prev.type === "ident") return REGEX_KEYWORDS.has(prev.value);
  return false;
}

/** Cooks one escape sequence at src[i] (the char after the backslash); returns [text, next index]. */
function cookEscape(src, i) {
  const c = src[i];
  const simple = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", 0: "\0" };
  if (c in simple) return [simple[c], i + 1];
  if (c === "\n") return ["", i + 1];
  if (c === "x") return [String.fromCharCode(parseInt(src.slice(i + 1, i + 3), 16)), i + 3];
  if (c === "u") {
    if (src[i + 1] === "{") {
      const end = src.indexOf("}", i);
      return [String.fromCodePoint(parseInt(src.slice(i + 2, end), 16)), end + 1];
    }
    return [String.fromCharCode(parseInt(src.slice(i + 1, i + 5), 16)), i + 5];
  }
  return [c, i + 1];
}

/**
 * Tokenizes src from `start`; stops after an unmatched `}` when `inTemplate`.
 * Tokens: ident, str (cooked), tmpl ({parts, exprs: token arrays}), regex, num, punct.
 */
function lex(src, start = 0, inTemplate = false) {
  const toks = [];
  let i = start;
  let depth = 0;
  let nl = false;
  const push = (tok) => {
    tok.nl = nl;
    nl = false;
    toks.push(tok);
  };
  while (i < src.length) {
    const c = src[i];
    if (c === "\n") { nl = true; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === "/" && src[i + 1] === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (c === "/" && src[i + 1] === "*") { const end = src.indexOf("*/", i + 2); i = end < 0 ? src.length : end + 2; continue; }
    if (c === '"' || c === "'") {
      let v = "";
      i++;
      while (i < src.length && src[i] !== c && src[i] !== "\n") {
        if (src[i] === "\\") { const [t, j] = cookEscape(src, i + 1); v += t; i = j; }
        else v += src[i++];
      }
      i++;
      push({ type: "str", value: v });
      continue;
    }
    if (c === "`") {
      const parts = [""];
      const exprs = [];
      i++;
      while (i < src.length && src[i] !== "`") {
        if (src[i] === "\\") { const [t, j] = cookEscape(src, i + 1); parts[parts.length - 1] += t; i = j; }
        else if (src[i] === "$" && src[i + 1] === "{") {
          const inner = lex(src, i + 2, true);
          exprs.push(inner.toks);
          parts.push("");
          i = inner.end;
        } else parts[parts.length - 1] += src[i++];
      }
      i++;
      push({ type: "tmpl", parts, exprs });
      continue;
    }
    if (c === "/" && regexAllowed(toks[toks.length - 1])) {
      let j = i + 1;
      let inClass = false;
      while (j < src.length && src[j] !== "\n") {
        if (src[j] === "\\") { j += 2; continue; }
        if (src[j] === "[") inClass = true;
        else if (src[j] === "]") inClass = false;
        else if (src[j] === "/" && !inClass) break;
        j++;
      }
      const body = src.slice(i + 1, j);
      j++;
      while (j < src.length && /[a-z]/.test(src[j])) j++;
      i = j;
      push({ type: "regex", value: body });
      continue;
    }
    if (/[\p{L}_$]/u.test(c)) {
      let j = i + 1;
      while (j < src.length && /[\p{L}\p{N}_$]/u.test(src[j])) j++;
      push({ type: "ident", value: src.slice(i, j) });
      i = j;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i + 1;
      while (j < src.length && /[0-9a-zA-Z_.]/.test(src[j])) j++;
      push({ type: "num", value: src.slice(i, j) });
      i = j;
      continue;
    }
    const multi = MULTI_PUNCT.find((p) => src.startsWith(p, i));
    const p = multi ?? c;
    i += p.length;
    if (inTemplate) {
      if (p === "{") depth++;
      else if (p === "}") {
        if (depth === 0) return { toks, end: i };
        depth--;
      }
    }
    push({ type: "punct", value: p });
  }
  return { toks, end: i };
}

/** A token array plus the index of each bracket's partner. */
function makeSeq(toks) {
  const match = new Array(toks.length).fill(-1);
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };
  toks.forEach((t, i) => {
    if (t.type !== "punct") return;
    if (t.value === "(" || t.value === "[" || t.value === "{") stack.push(i);
    else if (pairs[t.value]) {
      while (stack.length) {
        const o = stack.pop();
        if (toks[o].value === pairs[t.value]) { match[o] = i; match[i] = o; break; }
      }
    }
  });
  return { toks, match };
}

const isP = (t, v) => t !== undefined && t.type === "punct" && t.value === v;
const isId = (t, v) => t !== undefined && t.type === "ident" && (v === undefined || t.value === v);

// ---------------------------------------------------------------- environments

class Env {
  constructor(parent = null) { this.parent = parent; this.vars = new Map(); }
  get(name) {
    for (let e = this; e; e = e.parent) if (e.vars.has(name)) return e.vars.get(name);
    return undefined;
  }
  define(name, value) { this.vars.set(name, value); }
}

// ---------------------------------------------------------------- symbolic paths

/** Normalizes a symbolic path: resolves `.` / `..`, a base sentinel resets what precedes it. */
function norm(p) {
  if (typeof p !== "string") return UNK;
  const out = [];
  if (p.startsWith("/")) out.push(ABS);
  for (const s of p.split("/")) {
    if (s === "" || s === ".") continue;
    if (BASES.has(s)) { out.length = 0; out.push(s); continue; }
    if (s === "..") {
      const last = out[out.length - 1];
      if (last === undefined || last === "..") out.push("..");
      else if (BASES.has(last)) out[out.length - 1] = ABS;
      else out.pop();
      continue;
    }
    out.push(s);
  }
  return out.join("/");
}

const joinPaths = (args) => (args.every((a) => typeof a === "string") ? norm(args.join("/")) : UNK);

function resolvePaths(args) {
  if (!args.every((a) => typeof a === "string")) return UNK;
  let acc = ROOT; // process.cwd() is the repository root under npm test
  for (const a of args) {
    const n = norm(a);
    acc = n.startsWith("\0") || a.startsWith("/") ? n : norm(`${acc}/${a}`);
  }
  return acc;
}

/**
 * The symbolic path of a scanned file: its real place when inside the repository,
 * else test/<name>, since a test file computes the root as its own directory's parent.
 */
function selfPath(abs) {
  const rel = path.relative(REPO_ROOT, abs);
  if (rel && !rel.startsWith("..") && !path.isAbsolute(rel)) return `${ROOT}/${rel.split(path.sep).join("/")}`;
  return `${ROOT}/test/${path.basename(abs)}`;
}

const dirOf = (p) => (typeof p === "string" ? norm(`${norm(p)}/..`) : UNK);

/** The repository-relative path a symbolic value names, or null when it names none. */
function repoRelative(v) {
  if (typeof v !== "string") return null;
  const n = norm(v);
  let rel;
  if (n === ROOT) rel = "";
  else if (n.startsWith(`${ROOT}/`)) rel = n.slice(ROOT.length + 1);
  else if (n.startsWith("\0") || n.startsWith("..") || v.startsWith("/")) return null;
  else rel = n;
  return rel.includes("\0") ? null : rel;
}

// ---------------------------------------------------------------- analyzer

class Analyzer {
  constructor(docs, docDirs) {
    this.docs = docs;
    this.docDirs = docDirs;
    this.modules = new Map();
  }

  /** Scans one file; returns the sorted documents it reads. */
  analyzeFile(file) {
    const src = readFileSync(file, "utf8");
    this.found = new Set();
    this.expanding = new Set();
    this.modules.delete(path.resolve(file)); // rescan even when an earlier file imported it
    this.moduleEnv(file, src);
    return [...this.found].sort();
  }

  /** Scans a module's top level and returns its environment (cached per absolute path). */
  moduleEnv(file, src) {
    const abs = path.resolve(file);
    if (this.modules.has(abs)) return this.modules.get(abs);
    const env = new Env();
    this.modules.set(abs, env);
    const seq = makeSeq(lex(src).toks);
    seq.file = abs;
    seq.self = selfPath(abs);
    this.hoist(seq, 0, seq.toks.length, env);
    this.scan(seq, 0, seq.toks.length, env, 0);
    return env;
  }

  /** Binds names imported from a relative module to that module's top-level values. */
  bindImport(seq, i, env) {
    const { toks } = seq;
    let j = i + 1;
    const names = [];
    if (isP(toks[j], "{")) {
      const end = seq.match[j];
      for (let k = j + 1; k < end; k++) {
        if (!isId(toks[k])) continue;
        if (isId(toks[k + 1], "as") && isId(toks[k + 2])) { names.push([toks[k].value, toks[k + 2].value]); k += 2; }
        else names.push([toks[k].value, toks[k].value]);
      }
      j = end + 1;
    } else return;
    if (!isId(toks[j], "from") || toks[j + 1]?.type !== "str") return;
    const spec = toks[j + 1].value;
    if (!spec.startsWith(".")) return;
    const target = path.resolve(path.dirname(seq.file), spec);
    let modSrc;
    try { modSrc = readFileSync(target, "utf8"); } catch { return; }
    const saved = this.found;
    this.found = new Set(); // reads at a helper module's own top level belong to that module
    const modEnv = this.moduleEnv(target, modSrc);
    this.found = saved;
    for (const [from, to] of names) env.define(to, modEnv.get(from));
  }

  /** Pre-binds `function NAME` declarations of one block, so calls before them resolve. */
  hoist(seq, s, e, env) {
    const { toks, match } = seq;
    for (let i = s; i < e; i++) {
      if (isP(toks[i], "{")) { i = match[i] < 0 ? i : match[i]; continue; }
      if (isId(toks[i], "function") && isId(toks[i + 1]) && isP(toks[i + 2], "(")) {
        const fn = this.fnAt(seq, i, env);
        if (fn) env.define(toks[i + 1].value, fn.value);
      }
    }
  }

  /** Parses a function (declaration, expression or arrow) starting at i; returns {value, end} or null. */
  fnAt(seq, i, env) {
    const { toks, match } = seq;
    let j = i;
    if (isId(toks[j], "async")) j++;
    let params;
    if (isId(toks[j], "function")) {
      j++;
      if (isP(toks[j], "*")) j++;
      if (isId(toks[j])) j++;
      if (!isP(toks[j], "(")) return null;
      params = this.params(seq, j + 1, match[j]);
      j = match[j] + 1;
      if (!isP(toks[j], "{")) return null;
      return { value: { fn: true, params, seq, body: [j + 1, match[j]], expr: false, env }, end: match[j] };
    }
    if (isId(toks[j]) && isP(toks[j + 1], "=>")) {
      params = [{ name: toks[j].value, rest: false }];
      j += 2;
    } else if (isP(toks[j], "(") && match[j] > 0 && isP(toks[match[j] + 1], "=>")) {
      params = this.params(seq, j + 1, match[j]);
      j = match[j] + 2;
    } else return null;
    if (isP(toks[j], "{")) return { value: { fn: true, params, seq, body: [j + 1, match[j]], expr: false, env }, end: match[j] };
    const end = this.exprEnd(seq, j, toks.length);
    return { value: { fn: true, params, seq, body: [j, end], expr: true, env }, end: end - 1 };
  }

  /** Parameter names between s and e: plain identifiers, `...rest`, defaults kept as names. */
  params(seq, s, e) {
    const out = [];
    for (const [a, b] of this.splitCommas(seq, s, e)) {
      const rest = isP(seq.toks[a], "...");
      const t = seq.toks[rest ? a + 1 : a];
      if (isId(t) && a < b) out.push({ name: t.value, rest });
      else out.push({ name: null, rest: false });
    }
    return out;
  }

  splitCommas(seq, s, e) {
    const out = [];
    let start = s;
    for (let i = s; i < e; i++) {
      const t = seq.toks[i];
      if (seq.match[i] > i) { i = seq.match[i]; continue; }
      if (isP(t, ",")) { out.push([start, i]); start = i + 1; }
    }
    if (start < e) out.push([start, e]);
    return out;
  }

  /** End (exclusive) of the expression starting at s: a depth-0 `;` / `,` / closer, or an ASI line break. */
  exprEnd(seq, s, e) {
    const { toks, match } = seq;
    const contPrev = new Set(["=", "+", "-", "*", "/", "(", "[", "{", ",", "?", ":", "||", "&&", "??", "=>", ".", "?.", "!", "...", "==", "===", "!=", "!==", "<", ">", "<=", ">=", "|", "&"]);
    const contNext = new Set([".", "?.", "+", "-", "*", "/", "?", ":", "||", "&&", "??", "=>", "(", "[", "==", "===", "!=", "!==", "<", ">", "<=", ">=", "|", "&"]);
    for (let i = s; i < e; i++) {
      const t = toks[i];
      if (i > s && t.nl) {
        const prev = toks[i - 1];
        const prevCont = prev.type === "punct" && contPrev.has(prev.value);
        const nextCont = (t.type === "punct" && contNext.has(t.value)) || t.type === "tmpl";
        if (!prevCont && !nextCont) return i;
      }
      if (t.type === "punct") {
        if (match[i] > i) { i = match[i]; continue; }
        if (t.value === ";" || t.value === "," || t.value === ")" || t.value === "]" || t.value === "}") return i;
      }
    }
    return e;
  }

  // -------------------------------------------------------------- evaluation

  /** Symbolically evaluates the expression in [s, e). */
  evalRange(seq, s, e, env, depth) {
    const { toks } = seq;
    if (s >= e) return UNK;
    const fn = this.fnAt(seq, s, env);
    if (fn && fn.end >= e - 1) return fn.value;
    const splits = this.topLevelOps(seq, s, e);
    if (splits.some((x) => x.op === "?")) return UNK;
    for (const op of ["||", "??"]) {
      const at = splits.filter((x) => x.op === op).map((x) => x.i);
      if (at.length) {
        const bounds = [s - 1, ...at, e];
        for (let k = 0; k + 1 < bounds.length; k++) {
          const v = this.evalRange(seq, bounds[k] + 1, bounds[k + 1], env, depth);
          if (v !== UNK) return v;
        }
        return UNK;
      }
    }
    if (splits.some((x) => x.op !== "+")) return UNK;
    const plus = splits.map((x) => x.i);
    if (plus.length) {
      const bounds = [s - 1, ...plus, e];
      let acc = "";
      for (let k = 0; k + 1 < bounds.length; k++) {
        const v = this.evalRange(seq, bounds[k] + 1, bounds[k + 1], env, depth);
        acc += typeof v === "string" ? v : UNK;
      }
      return acc;
    }
    let i = s;
    while (isId(toks[i], "await") || isId(toks[i], "new")) i++;
    return this.evalChain(seq, i, e, env, depth);
  }

  /** Depth-0 binary / ternary operators in [s, e). */
  topLevelOps(seq, s, e) {
    const { toks, match } = seq;
    const ops = new Set(["+", "-", "*", "/", "%", "**", "?", "||", "??", "&&", "==", "===", "!=", "!==", "<", ">", "<=", ">=", "|", "&", "=", "+=", "-=", "instanceof", "in"]);
    const out = [];
    for (let i = s; i < e; i++) {
      if (match[i] > i) { i = match[i]; continue; }
      const t = toks[i];
      const v = t.type === "punct" || (t.type === "ident" && (t.value === "instanceof" || t.value === "in")) ? t.value : null;
      if (v && ops.has(v) && i > s) {
        const prev = toks[i - 1];
        const unary = prev.type === "punct" && ![")", "]", "}"].includes(prev.value);
        if (!unary) out.push({ op: v, i });
      }
    }
    return out;
  }

  /** Evaluates a primary followed by `.name`, `?.name`, `(args)` and `[index]` links. */
  evalChain(seq, s, e, env, depth) {
    const { toks, match } = seq;
    const t = toks[s];
    let value;
    let name = null;
    let i = s + 1;
    if (t.type === "str") value = t.value;
    else if (t.type === "tmpl") value = this.evalTemplate(seq, t, env, depth);
    else if (t.type === "ident") {
      name = t.value;
      value = env.get(name);
      if (name === "__dirname") value = dirOf(seq.self);
      else if (name === "__filename") value = seq.self;
    } else if (isP(t, "(")) {
      value = this.evalRange(seq, s + 1, match[s], env, depth);
      i = match[s] + 1;
    } else if (isP(t, "[")) {
      value = { arr: this.evalArgs(seq, s + 1, match[s], env, depth) };
      i = match[s] + 1;
    } else if (isP(t, "{")) {
      value = this.evalObject(seq, s + 1, match[s], env, depth);
      i = match[s] + 1;
    } else return UNK;

    let obj;
    while (i < e) {
      const tk = toks[i];
      if ((isP(tk, ".") || isP(tk, "?.")) && isId(toks[i + 1])) {
        const prop = toks[i + 1].value;
        obj = value;
        name = name === null ? null : `${name}.${prop}`;
        if (name === "import.meta.url" || name === "import.meta.filename") value = seq.self;
        else if (name === "import.meta.dirname") value = dirOf(seq.self);
        else if (value && typeof value === "object" && value.obj) value = value.obj[prop];
        else if (!(typeof value === "string" && (prop === "pathname" || prop === "href"))) value = undefined;
        i += 2;
        if (isP(toks[i], "(")) {
          const args = this.evalArgs(seq, i + 1, match[i], env, depth);
          value = this.call(name ?? `.${prop}`, value, obj, args, depth);
          name = null;
          i = match[i] + 1;
        }
        continue;
      }
      if (isP(tk, "(")) {
        const args = this.evalArgs(seq, i + 1, match[i], env, depth);
        value = this.call(name ?? "", value, undefined, args, depth);
        name = null;
        i = match[i] + 1;
        continue;
      }
      if (isP(tk, "[")) { value = UNK; name = null; i = match[i] + 1; continue; }
      return UNK;
    }
    return value === undefined ? UNK : value;
  }

  evalTemplate(seq, t, env, depth) {
    let out = t.parts[0];
    t.exprs.forEach((toks, k) => {
      const sub = makeSeq(toks);
      sub.file = null;
      sub.self = seq.self;
      const v = this.evalRange(sub, 0, toks.length, env, depth);
      out += (typeof v === "string" ? v : UNK) + t.parts[k + 1];
    });
    return out;
  }

  /** Comma-separated values in [s, e); a spread of an array literal is flattened. */
  evalArgs(seq, s, e, env, depth) {
    const out = [];
    for (const [a, b] of this.splitCommas(seq, s, e)) {
      if (isP(seq.toks[a], "...")) {
        const v = this.evalRange(seq, a + 1, b, env, depth);
        if (v && typeof v === "object" && v.arr) out.push(...v.arr);
        else out.push(UNK);
      } else out.push(this.evalRange(seq, a, b, env, depth));
    }
    return out;
  }

  evalObject(seq, s, e, env, depth) {
    const obj = {};
    for (const [a, b] of this.splitCommas(seq, s, e)) {
      const k = seq.toks[a];
      if ((isId(k) || k.type === "str") && isP(seq.toks[a + 1], ":")) obj[k.value] = this.evalRange(seq, a + 2, b, env, depth);
      else if (isId(k) && b === a + 1) obj[k.value] = env.get(k.value) ?? UNK;
    }
    return { obj };
  }

  /** The value a call returns: path helpers are modelled, local functions are evaluated. */
  call(name, fnValue, obj, args, depth) {
    if (fnValue && typeof fnValue === "object" && fnValue.fn) return this.invoke(fnValue, args, depth);
    const last = name.split(".").pop();
    const head = name.split(".")[0];
    if (last === "join" && obj && typeof obj === "object" && obj.arr) {
      const sep = typeof args[0] === "string" ? args[0] : ",";
      return obj.arr.every((x) => typeof x === "string") ? obj.arr.join(sep) : UNK;
    }
    const pathCall = head === "path" || head === "posix" || head === last;
    if (pathCall && last === "join") return joinPaths(args);
    if (pathCall && last === "resolve") return resolvePaths(args);
    if (pathCall && last === "dirname") return dirOf(args[0]);
    if (last === "fileURLToPath" || last === "pathToFileURL" || last === "realpathSync" || last === "normalize" || last === "String") {
      return typeof args[0] === "string" ? args[0] : UNK;
    }
    if (last === "URL") {
      if (args.length === 1) return typeof args[0] === "string" ? args[0] : UNK;
      return typeof args[1] === "string" && typeof args[0] === "string" ? norm(`${dirOf(args[1])}/${args[0]}`) : UNK;
    }
    if (last === "mkdtempSync" || last === "tmpdir" || last === "mkdtemp") return TMP;
    if (name === "process.cwd") return ROOT;
    return UNK;
  }

  /** Evaluates a local function's returned expression with its parameters bound. */
  invoke(fn, args, depth) {
    if (depth >= MAX_DEPTH) return UNK;
    const env = this.bindParams(fn, args);
    if (fn.expr) return this.evalRange(fn.seq, fn.body[0], fn.body[1], env, depth + 1);
    const { toks } = fn.seq;
    for (let i = fn.body[0]; i < fn.body[1]; i++) {
      const inner = this.fnAt(fn.seq, i, env); // a nested function's return is not this one's
      if (inner) { i = inner.end; continue; }
      if (isId(toks[i], "return")) return this.evalRange(fn.seq, i + 1, this.exprEnd(fn.seq, i + 1, fn.body[1]), env, depth + 1);
    }
    return UNK;
  }

  bindParams(fn, args) {
    const env = new Env(fn.env);
    fn.params.forEach((p, k) => {
      if (!p.name) return;
      env.define(p.name, p.rest ? { arr: args.slice(k) } : (args[k] ?? UNK));
    });
    return env;
  }

  // -------------------------------------------------------------- scanning

  /** Walks [s, e) for bindings and read targets. */
  scan(seq, s, e, env, depth) {
    const { toks, match } = seq;
    for (let i = s; i < e; i++) {
      const t = toks[i];
      if (isId(t, "import") && depth === 0 && isP(toks[i + 1], "{") && seq.file) { this.bindImport(seq, i, env); continue; }
      const prevDot = isP(toks[i - 1], ".") || isP(toks[i - 1], "?.");
      if (!prevDot && (isId(t, "function") || isId(t, "async") || isP(t, "(") || isId(t))) {
        const fn = this.fnAt(seq, i, env);
        if (fn) {
          const unbound = new Env(env);
          for (const p of fn.value.params) if (p.name) unbound.define(p.name, UNK);
          if (fn.value.expr) this.scan(seq, fn.value.body[0], fn.value.body[1], unbound, depth);
          else {
            this.hoist(seq, fn.value.body[0], fn.value.body[1], unbound);
            this.scan(seq, fn.value.body[0], fn.value.body[1], unbound, depth);
          }
          i = fn.end;
          continue;
        }
      }
      if (isId(t, "for") && isP(toks[i + 1], "(")) {
        const end = this.forOfLiteral(seq, i, env, depth);
        if (end > 0) { i = end; continue; }
      }
      if (isId(t, "const") || isId(t, "let") || isId(t, "var")) {
        const n = toks[i + 1];
        if (isId(n) && isP(toks[i + 2], "=")) {
          const end = this.exprEnd(seq, i + 3, e);
          env.define(n.value, this.evalRange(seq, i + 3, end, env, depth));
        } else if (isId(n)) env.define(n.value, UNK);
        else if ((isP(n, "{") || isP(n, "[")) && match[i + 1] > 0) {
          for (let k = i + 2; k < match[i + 1]; k++) if (isId(toks[k])) env.define(toks[k].value, UNK);
        }
        continue;
      }
      if (isP(t, "{") && match[i] > i) {
        const inner = new Env(env);
        this.hoist(seq, i + 1, match[i], inner);
        this.scan(seq, i + 1, match[i], inner, depth);
        i = match[i];
        continue;
      }
      if (isId(t) && !prevDot && !isId(toks[i - 1], "function")) this.maybeCall(seq, i, e, env, depth);
    }
  }

  /**
   * `for (const x of <array>)` over a known array: scans the body once per element with x bound.
   * Returns the index of the body's last token, or -1 when the loop is not of that form.
   */
  forOfLiteral(seq, i, env, depth) {
    const { toks, match } = seq;
    const close = match[i + 1];
    const decl = toks[i + 2];
    if (close < 0 || !(isId(decl, "const") || isId(decl, "let") || isId(decl, "var"))) return -1;
    if (!isId(toks[i + 3]) || !isId(toks[i + 4], "of")) return -1;
    const items = this.evalRange(seq, i + 5, close, env, depth);
    if (!items || typeof items !== "object" || !items.arr) return -1;
    const s = close + 1;
    const block = isP(toks[s], "{");
    const [a, b] = block ? [s + 1, match[s]] : [s, this.exprEnd(seq, s, toks.length)];
    for (const item of items.arr) {
      const inner = new Env(env);
      inner.define(toks[i + 3].value, item);
      this.hoist(seq, a, b, inner);
      this.scan(seq, a, b, inner, depth);
    }
    return block ? b : b - 1;
  }

  /** At an identifier chain `a.b.c(`: checks the call as a read target or expands a local helper. */
  maybeCall(seq, i, e, env, depth) {
    const { toks, match } = seq;
    let j = i;
    const parts = [toks[i].value];
    while ((isP(toks[j + 1], ".") || isP(toks[j + 1], "?.")) && isId(toks[j + 2])) { parts.push(toks[j + 2].value); j += 2; }
    if (!isP(toks[j + 1], "(") || match[j + 1] < 0) return;
    const open = j + 1;
    const close = match[open];
    const last = parts[parts.length - 1];
    const callee = parts.length === 1 ? env.get(parts[0]) : undefined;
    const args = () => this.evalArgs(seq, open + 1, close, env, depth);

    if (callee && typeof callee === "object" && callee.fn) {
      if (depth >= MAX_DEPTH || this.expanding.has(callee)) return;
      this.expanding.add(callee);
      const bound = this.bindParams(callee, args());
      this.hoist(callee.seq, callee.body[0], callee.body[1], bound);
      this.scan(callee.seq, callee.body[0], callee.body[1], bound, depth + 1);
      this.expanding.delete(callee);
      return;
    }
    if (READ_FNS.has(last)) {
      const [target] = args();
      const rel = repoRelative(target);
      if (rel !== null && this.docs.has(rel)) this.found.add(rel);
      return;
    }
    if (last === "readdirSync") {
      const [target] = args();
      const rel = repoRelative(target);
      if (rel !== null && this.docDirs.has(rel) && this.mdFilterFollows(seq, close + 1, e)) this.found.add(`${rel}/*.md`);
      return;
    }
    if (EXEC_FNS.has(last)) this.gitRead(args(), last === "execSync" || last === "exec");
  }

  /** True when the statement after a readdirSync call filters its entries on the `.md` extension. */
  mdFilterFollows(seq, s, e) {
    const end = this.exprEnd(seq, s, e);
    for (let i = s; i < end; i++) {
      const t = seq.toks[i];
      if ((t.type === "str" || t.type === "regex") && /\\?\.md\b/.test(t.value)) return true;
      if (t.type === "tmpl" && t.parts.some((p) => p.includes(".md"))) return true;
      if (seq.match[i] > i && isP(t, "(")) {
        for (let k = i; k < seq.match[i]; k++) {
          const u = seq.toks[k];
          if ((u.type === "str" || u.type === "regex") && /\\?\.md\b/.test(u.value)) return true;
        }
      }
    }
    return false;
  }

  /** Records `git show <rev>:<doc>` and `git archive ... <doc>` run in the repository. */
  gitRead(args, shell) {
    let words;
    let opts;
    if (shell) {
      if (typeof args[0] !== "string") return;
      words = args[0].split(/\s+/);
      opts = args[1];
    } else {
      if (args[0] !== "git" || !args[1] || typeof args[1] !== "object" || !args[1].arr) return;
      words = ["git", ...args[1].arr];
      opts = args[2];
    }
    if (words[0] !== "git" || !words.every((w) => typeof w === "string")) return;
    let cwd = opts && typeof opts === "object" && opts.obj && "cwd" in opts.obj ? opts.obj.cwd : ROOT;
    const dashC = words.indexOf("-C");
    if (dashC > 0) cwd = words[dashC + 1];
    if (typeof cwd !== "string" || norm(cwd) !== ROOT) return;
    const sub = words.find((w, k) => k > 0 && !w.startsWith("-") && words[k - 1] !== "-C");
    if (sub === "show") {
      for (const w of words) {
        const m = /^[^:\s]*:(.+)$/.exec(w);
        if (m && this.docs.has(m[1])) this.found.add(m[1]);
      }
    } else if (sub === "archive") {
      for (const w of words.slice(words.indexOf("archive") + 1)) if (this.docs.has(w)) this.found.add(w);
    }
  }
}

// ---------------------------------------------------------------- CLI

function main(argv) {
  if (argv.length === 0) {
    console.error(USAGE);
    return 2;
  }
  for (const f of argv) {
    try {
      readFileSync(f, "utf8");
    } catch {
      console.error(`check-doc-reads: cannot read ${f}\n${USAGE}`);
      return 2;
    }
  }
  const docs = trackedDocs();
  const docDirs = new Set();
  for (const d of docs) if (d.includes("/")) docDirs.add(d.slice(0, d.lastIndexOf("/")));
  const analyzer = new Analyzer(docs, docDirs);
  let offenders = 0;
  for (const f of argv) {
    const found = analyzer.analyzeFile(f);
    if (found.length === 0) continue;
    offenders++;
    console.log(`${f}: ${found.join(", ")}`);
  }
  return offenders > 0 ? 1 : 0;
}

process.exitCode = main(process.argv.slice(2));
