import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts", "check-no-comments.mjs");

const tmpDirs = [];
after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});

function mkTmp(name) {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `e646-${name}-`)));
  tmpDirs.push(d);
  return d;
}

function write(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, Array.isArray(content) ? content.join("\n") + "\n" : content);
}

const home = mkTmp("home");
write(home, "plain.gitconfig", "");
write(home, "unusual.gitconfig", [
  "[diff]",
  "\texternal = true",
  "\tnoprefix = true",
  "\tmnemonicPrefix = true",
  "\trenames = copies",
  "[color]",
  "\tui = always",
  "\tdiff = always",
]);

const inherited = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !/^(GIT_.*|NODE_PATH|NODE_OPTIONS|XDG_CONFIG_HOME)$/.test(k)),
);
const envWith = (gitconfig) => ({
  ...inherited,
  HOME: home,
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_CONFIG_GLOBAL: path.join(home, gitconfig),
  GIT_CEILING_DIRECTORIES: fs.realpathSync(os.tmpdir()),
});
const PLAIN = envWith("plain.gitconfig");
const UNUSUAL = envWith("unusual.gitconfig");

function git(cwd, ...args) {
  const id = ["-c", "user.name=qa", "-c", "user.email=qa@example.invalid", "-c", "commit.gpgSign=false"];
  return execFileSync("git", [...id, ...args], { cwd, env: PLAIN, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function commit(repo, msg = "c") {
  git(repo, "add", "-A");
  git(repo, "commit", "-q", "-m", msg);
  return git(repo, "rev-parse", "HEAD");
}

function mkRepo(name, files, branch = "main") {
  const repo = mkTmp(name);
  git(repo, "init", "-q", "-b", branch);
  for (const [rel, content] of Object.entries(files)) write(repo, rel, content);
  return { repo, base: commit(repo, "base") };
}

function run(cwd, args, { script = SCRIPT, env = PLAIN } = {}) {
  assert.ok(fs.existsSync(script), "scripts/check-no-comments.mjs exists");
  const r = spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: "utf8", timeout: 60_000 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

function expectExit(r, status, why) {
  assert.equal(r.status, status, `${why}\n--- stdout\n${r.stdout}--- stderr\n${r.stderr}`);
}

function expectCannotRun(r, why) {
  expectExit(r, 2, why);
  assert.notEqual(r.stderr.trim(), "", `${why}: says so on stderr`);
}

const outLines = (text) => text.split("\n").filter((l) => l.trim() !== "");
const located = (r) => outLines(r.stdout).map((l) => /^(\S+?:\d+)(?!\d)/.exec(l)?.[1]).filter(Boolean).sort();
const at = (rel, ...lines) => lines.map((n) => `${rel}:${n}`);

function expectComments(r, expected, why) {
  assert.deepEqual(located(r), [...expected].sort(), `${why}\n--- stdout\n${r.stdout}--- stderr\n${r.stderr}`);
  expectExit(r, expected.length === 0 ? 0 : 1, why);
}

function expectNamed(r, rel, line) {
  const names = new RegExp(`${rel.replaceAll(".", "\\.")}\\D*${line}\\b`);
  assert.ok(outLines(r.stdout).some((l) => names.test(l)), `names ${rel} and line ${line}:\n${r.stdout}`);
}

const constants = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `export const v${from + i} = ${from + i};`);

test("E646 S1: a line, a block and a trailing comment are listed, a line-1 shebang and // inside a string, a template literal and a regular expression are not", () => {
  const dir = mkTmp("s1");
  const lookAlikes = [
    'export const url = "https://example.test/*x*/";',
    "export const tpl = `https://${url}/*y*/`;",
    "export const re = /^https?:\\/\\/[^/]+\\/\\*/;",
  ];
  write(dir, "tool.mjs", [
    "#!/usr/bin/env node",
    "// a line comment",
    "export const first = 1;",
    "/*",
    " * a block comment",
    " */",
    ...lookAlikes,
    "export const last = 2; // a trailing comment",
  ]);
  write(dir, "clean.mjs", ["#!/usr/bin/env node", "export const first = 1;", ...lookAlikes, "export const last = 2;"]);
  expectComments(run(dir, ["tool.mjs"]), at("tool.mjs", 2, 4, 10), "three comments, each at the line it starts on");
  expectComments(run(dir, ["clean.mjs"]), [], "a shebang and look-alikes alone are clean");
});

test("E646 S2: a part named by top-level declarations holds its own leading comments and no others, so a cleaned part passes while the rest of the file still fails", () => {
  const dir = mkTmp("s2");
  const before = ["// top", 'import * as fs from "node:fs";', "// before a", "export const a = fs; // after a"];
  const fromB = [
    "// before b",
    "export function b(): number {",
    "  // inside b",
    "  return 1;",
    "} // after b",
    "// before c",
    "export class c {}",
    "// end",
  ];
  write(dir, "f.ts", [...before, ...fromB]);
  write(dir, "kinds.ts", [
    "// before fn",
    "export function fn() {}",
    "// before Cls",
    "class Cls {}",
    "// before Iface",
    "export interface Iface { x: 1 }",
    "// before Alias",
    "type Alias = 1;",
    "// before Kind",
    "export enum Kind { A }",
    "// before value",
    "let value = 1;",
    "// end",
  ]);
  write(dir, "overloads.ts", [
    "export const start = 1;",
    "export function w(x: string): void;",
    "// between overloads",
    "export function w(x: number): void;",
    "export function w(x: unknown): void {}",
  ]);

  expectComments(run(dir, ["f.ts#..b"]), at("f.ts", 1, 3, 4), "top of the file up to b, the comment after a on its line included");
  expectComments(run(dir, ["f.ts#b.."]), at("f.ts", 5, 7, 9, 10, 12), "b with its leading comment, to the end of the file");
  expectComments(run(dir, ["f.ts#b..c"]), at("f.ts", 5, 7, 9), "b only: the comment after its closing brace is b's, the one leading c is not");
  expectComments(
    run(dir, ["kinds.ts#fn..Cls", "kinds.ts#Cls..Iface", "kinds.ts#Iface..Alias", "kinds.ts#Alias..Kind", "kinds.ts#Kind..value", "kinds.ts#value.."]),
    at("kinds.ts", 1, 3, 5, 7, 9, 11, 13),
    "a function, class, interface, type, enum and variable each name a part, and adjoining parts split the file",
  );
  expectComments(run(dir, ["overloads.ts#..w"]), [], "a part ends at the first of several declarations of a name");
  expectComments(run(dir, ["overloads.ts#w.."]), at("overloads.ts", 3), "a part starts at the first of several declarations of a name");
  expectComments(
    run(dir, ["f.ts#a..b", "overloads.ts", "f.ts#c.."]),
    [...at("f.ts", 3, 4, 10, 12), ...at("overloads.ts", 3)],
    "parts and whole files mix in one call",
  );

  write(dir, "f.ts", ['import * as fs from "node:fs";', "export const a = fs;", ...fromB]);
  expectComments(run(dir, ["f.ts#..b"]), [], "the part before b is clean once its comments are gone");
  expectExit(run(dir, ["f.ts#b.."]), 1, "the part from b on still has comments");
});

test("E646 S3: --same-code passes when only comments and whitespace changed since the commit and fails, naming the file and line, when a code token changed", () => {
  const file = [
    "export const first = 1;",
    "// gone",
    "export function add(left: number, right: number): number {",
    "  /* gone */",
    "  return left + right; // gone",
    "}",
    "export const text = `a // b`;",
  ];
  const stripped = [
    "export const first = 1;",
    "",
    "export function add(left: number,",
    "  right: number): number { return left + right;",
    "}",
    "export const text = `a // b`;",
  ];
  const edit = (from, to) => file.map((l) => l.replace(from, to));
  const { repo, base } = mkRepo("s3", { "f.ts": file, "other.ts": ["// kept", "export const other = 1;"] });
  const sameCode = (...args) => run(repo, ["--same-code", ...args]);

  write(repo, "f.ts", stripped);
  expectExit(sameCode(base, "f.ts", "other.ts"), 0, "only comments and whitespace changed");

  write(repo, "f.ts", edit("add(", "sum("));
  const renamed = sameCode(base, "f.ts", "other.ts");
  expectExit(renamed, 1, "an identifier was renamed");
  expectNamed(renamed, "f.ts", 3);
  assert.doesNotMatch(renamed.stdout, /other\.ts/, "a file with the same code is not named");

  write(repo, "f.ts", edit("`a // b`", "`a`"));
  expectExit(sameCode(base, "f.ts"), 1, "text cut from a template literal is a code change");
  expectExit(sameCode(base, "f.ts#..add"), 1, "a code change outside the named part is found too");

  commit(repo, "changes the code");
  expectExit(sameCode("HEAD", "f.ts"), 0, "same code as the new commit");
  expectExit(sameCode(base, "f.ts"), 1, "compared with the given commit, not with HEAD");
});

test("E646 S17: --same-code fails, naming the file and line 1, when the line-1 shebang was removed or changed, and passes when only the comments below it were removed", () => {
  const shebang = "#!/usr/bin/env node";
  const code = constants(3, 4);
  const { repo, base } = mkRepo("s17", { "tool.mjs": [shebang, "// gone", ...code] });
  const sameCode = (lines, target = "tool.mjs") => {
    write(repo, "tool.mjs", lines);
    return run(repo, ["--same-code", base, target]);
  };
  expectExit(sameCode([shebang, ...code]), 0, "the shebang stayed and the comment below it went");
  for (const [why, lines, target] of [
    ["the shebang went with the comment below it", code],
    ["the shebang names another interpreter", ["#!/bin/sh", ...code]],
    ["the shebang went and the target names a later part", code, "tool.mjs#v4.."],
  ]) {
    const r = sameCode(lines, target);
    expectExit(r, 1, why);
    expectNamed(r, "tool.mjs", 1);
  }
});

test("E646 S18: --same-code fails, naming the file and line, when removing a comment joins a return to the value on the next line, and passes when the line break stays", () => {
  const body = (...lines) => ["export function pick(value: number) {", ...lines, "}"];
  const { repo, base } = mkRepo("s18", { "f.ts": body("  return /* gone", "  */ value;") });
  write(repo, "f.ts", body("  return value;"));
  const joined = run(repo, ["--same-code", base, "f.ts"]);
  expectExit(joined, 1, "the function returned nothing before and returns the value now");
  expectNamed(joined, "f.ts", 2);
  write(repo, "f.ts", body("  return", "  value;"));
  expectExit(run(repo, ["--same-code", base, "f.ts"]), 0, "the function still returns nothing");
});

test("E646 S4: --cites passes when every citation of a changed file names its line's new number and fails when one was left behind", () => {
  const lines = [
    ...constants(1, 1),
    ...Array.from({ length: 5 }, () => "// gone"),
    ...constants(7, 11),
    "",
    ...constants(13, 24),
  ];
  const doc = (target, note, range, list) =>
    [`Target \`f.ts:${target}\`, note \`f.ts:${note}\`, range \`f.ts:${range}\`, list \`f.ts:${list}\`.`, "Other `same.ts:1`."];
  const { repo, base } = mkRepo("s4", {
    "f.ts": lines,
    "same.ts": constants(1, 3),
    "docs/map.md": doc("10", "3", "7-10", "3,10"),
    "docs/two.md": ["Second `f.ts:11`."],
  });
  write(repo, "f.ts", lines.filter((l) => l !== "// gone"));
  write(repo, "docs/two.md", ["Second `f.ts:6`."]);
  const cites = (body, env = PLAIN) => {
    write(repo, "docs/map.md", body);
    return run(repo, ["--cites", base, "docs/map.md"], { env });
  };

  for (const [label, env] of [["plain git settings", PLAIN], ["unusual git diff settings", UNUSUAL]]) {
    expectExit(cites(doc("5", "2", "2-5", "2,5"), env), 0, `${label}: every citation moved with its line`);
    const left = cites(doc("10", "2", "2-5", "2,5"), env);
    expectExit(left, 1, `${label}: f.ts:10 was left as it was`);
    assert.match(left.stdout, /f\.ts:10\b/, `${label}: the wrong citation is named`);
  }

  for (const [why, body] of [
    ["a code line's citation names the line after it", doc("6", "2", "2-5", "2,5")],
    ["a removed comment's citation names a blank line", doc("5", "7", "2-5", "2,5")],
    ["a range start is wrong", doc("5", "2", "3-5", "2,5")],
    ["a range end is wrong", doc("5", "2", "2-6", "2,5")],
    ["a list entry is wrong", doc("5", "2", "2-5", "2,6")],
    ["a list became a range", doc("5", "2", "2-5", "2-5")],
    ["a list gained an entry", doc("5", "2", "2-5", "2,5,6")],
  ]) {
    expectExit(cites(body), 1, why);
  }

  const moved = doc("5", "2", "2-5", "2,5");
  expectExit(cites([moved[0], "Other `same.ts:2` and `same.ts:3`."]), 0, "citations of an unchanged file are not checked");
  write(repo, "docs/map.md", moved);
  expectExit(run(repo, ["--cites", base, "docs/map.md", "docs/two.md"]), 0, "two docs, both right");
  write(repo, "docs/two.md", ["Second `f.ts:11`."]);
  expectExit(run(repo, ["--cites", base, "docs/map.md", "docs/two.md"]), 1, "two docs, the second one wrong");
});

test("E646 S4a: a range end may move onto lines added directly after the old end, and nowhere else", () => {
  const lines = Array.from({ length: 42 }, (_, i) => `key${i + 1}: ${i + 1}`);
  const cited = { "range.md": "3-42", "single.md": "42", "list.md": "3,42" };
  const docs = Object.fromEntries(Object.entries(cited).map(([doc, spec]) => [doc, [`Jobs \`g.yml:${spec}\`.`]]));
  const { repo, base } = mkRepo("s4a", { "g.yml": lines, ...docs });
  const expectCites = (where, doc, specs) => {
    for (const [spec, status] of specs) {
      write(repo, doc, [`Jobs \`g.yml:${spec}\`.`]);
      expectExit(run(repo, ["--cites", base, doc]), status, `g.yml:${cited[doc]} became g.yml:${spec} after two lines added ${where}`);
    }
  };

  write(repo, "g.yml", [...lines, "key43: 43", "key44: 44"]);
  expectCites("at the end", "range.md", [["3-44", 0], ["3-43", 0], ["3-42", 0], ["3-40", 1], ["3-45", 1], ["2-44", 1]]);
  expectCites("at the end", "single.md", [["42", 0], ["43", 1]]);
  expectCites("at the end", "list.md", [["3,42", 0], ["3,43", 1]]);

  write(repo, "g.yml", [...lines.slice(0, 3), "new1: 1", "new2: 2", ...lines.slice(3)]);
  expectCites("below line 3", "range.md", [["3-44", 0], ["4-44", 1]]);
});

test("E646 S4b: a changed file cited a different number of times than at the commit fails, naming the file and both counts", () => {
  const { repo, base } = mkRepo("s4b", {
    "f.ts": ["// gone", ...constants(2, 30)],
    "same.ts": constants(1, 3),
    "map.md": ["First `f.ts:20`, second `f.ts:25`."],
  });
  write(repo, "f.ts", constants(2, 30));
  write(repo, "fresh.ts", constants(1, 3));
  const expectCounts = (body, file, was, is) => {
    write(repo, "map.md", [body]);
    const r = run(repo, ["--cites", base, "map.md"]);
    expectExit(r, 1, `${file} went from ${was} to ${is} citations`);
    const names = (l) => l.includes(file) && new RegExp(`\\b${was}\\b`).test(l) && new RegExp(`\\b${is}\\b`).test(l);
    assert.ok(outLines(r.stdout).some(names), `one line names ${file}, ${was} and ${is}:\n${r.stdout}`);
  };
  expectCounts("First `f.ts:19`, second `f.ts:24`, third `f.ts:28`.", "f.ts", 2, 3);
  expectCounts("First `f.ts:19`.", "f.ts", 2, 1);
  expectCounts("First `f.ts:19`, second `f.ts:24`, new `fresh.ts:3`.", "fresh.ts", 0, 1);
  write(repo, "map.md", ["First `f.ts:19`, second `f.ts:24`, unchanged `same.ts:3`."]);
  expectExit(run(repo, ["--cites", base, "map.md"]), 0, "the count of an unchanged file does not matter");
});

test("E646 S5: a part whose name is no top-level declaration cannot be checked and exits 2", () => {
  const { repo } = mkRepo("s5", {
    "f.ts": ["export function outer() {", "  const nope = 1;", "  return { nope };", "}", "export const b = 1;"],
  });
  expectCannotRun(run(repo, ["f.ts#..nope"]), "the end of the part is not found");
  expectCannotRun(run(repo, ["f.ts#nope.."]), "the start of the part is not found");
  expectCannotRun(run(repo, ["--same-code", "HEAD", "f.ts#..nope"]), "--same-code checks the names too");
});

test("E646 S6: --ratchet names a file that was clean at the merge-base, or is new, and has a comment now, and leaves a file that already had comments alone", () => {
  const clean = constants(1, 2);
  const withComment = [...clean.slice(0, 1), "// added", ...clean.slice(1)];
  const tool = ["#!/usr/bin/env node", ...clean];
  const { repo, base } = mkRepo("s6", { "clean.ts": clean, "dirty.ts": ["// old", ...clean], "bin/tool.mjs": tool });
  git(repo, "checkout", "-q", "-b", "side");
  write(repo, "clean.ts", withComment);
  const side = commit(repo, "origin/main moves on");
  git(repo, "checkout", "-q", "-b", "feat", base);
  git(repo, "update-ref", "refs/remotes/origin/main", side);
  expectComments(run(repo, ["--ratchet"]), [], "nothing changed since the merge-base");

  write(repo, "clean.ts", withComment);
  write(repo, "dirty.ts", ["// old", ...withComment]);
  const added = commit(repo, "adds comments");
  git(repo, "update-ref", "refs/heads/main", added);
  write(repo, "bin/tool.mjs", [...tool, "// added"]);
  write(repo, "fresh.ts", withComment);
  write(repo, "fresh-clean.ts", clean);
  write(repo, "fresh.d.ts", withComment);
  write(repo, "test/fresh.ts", withComment);
  const r = run(repo, ["--ratchet"]);
  expectComments(
    r,
    ["bin/tool.mjs:4", "clean.ts:2", "fresh.ts:2"],
    "committed, uncommitted and untracked comments count from the merge-base with origin/main, which comes before main",
  );
  assert.doesNotMatch(r.stdout, /dirty\.ts/, "a file with comments at the merge-base is not named");

  git(repo, "update-ref", "refs/remotes/origin/feat", added);
  git(repo, "config", "remote.origin.url", ".");
  git(repo, "config", "remote.origin.fetch", "+refs/heads/*:refs/remotes/origin/*");
  git(repo, "config", "branch.feat.remote", "origin");
  git(repo, "config", "branch.feat.merge", "refs/heads/feat");
  expectComments(run(repo, ["--ratchet"]), ["bin/tool.mjs:4", "fresh.ts:2"], "the branch's upstream comes before origin/main");
});

test("E646 S10: every comment is listed once wherever it stands between two tokens, and comment-like text inside strings, templates and regular expressions never is", () => {
  const dir = mkTmp("s10");
  write(dir, "six.ts", [
    "export type U =",
    '  | "a"',
    "  // before the bar",
    '  | "b";',
    "export function f(",
    "  a: number,",
    "  // before the parenthesis",
    ") {",
    "  return a;",
    "  // before the brace",
    "}",
    "export const list = [",
    "  1,",
    "  // before the bracket",
    "];",
    "export const re = /[//]\\/\\/x/;",
    "export const tpl = `a // b ${ /* inside */ list.length } // c`;",
  ].join("\n") + "\n// before the end of the file");
  expectComments(run(dir, ["six.ts"]), at("six.ts", 3, 7, 10, 14, 17, 18), "the six comments, each once");

  const cases = [
    ["empty-bodies.ts", [1, 2, 3, 4], ["export function a(/* x */) {}", "export function b() { /* x */ }", "export const c = [/* x */];", "export const d = {/* x */};"]],
    ["types.ts", [1, 2, 4], ["export type A = /* x */ | 1 | 2;", "export type B = Array<number /* x */>;", "export interface C {", "  a: 1; /* x */", "}"]],
    ["punctuation.ts", [1, 2, 3, 5], ["export const a = (x: number /* x */, y = 1) => x + y;", "export const b = (x: number) /* x */ => x;", "export const c = 1 /* x */;", "export const d = [1]", "  // x", "  .length;"]],
    ["branches.ts", [2, 5], ["export function a(x: number) {", "  if (x) { x += 1; } // x", "  else x -= 1;", "  switch (x) {", "    // x", "    default: return x;", "  }", "}"]],
    ["doc.ts", [1, 6], ["/**", " * @param x // not a second comment", " * @returns {number}", " */", "export function a(x: number) { return x; }", "/** x */", "export enum E { A }"]],
    ["doc-types.mjs", [1, 3], ["/** @type {{ a: number, b: string }} */", 'export const a = { a: 1, b: "" };', "/** @typedef {import('node:fs').Stats} S */", "export const b = 1;"]],
    ["pair.ts", [1, 1, 2, 3], ["/* x */ /* y */ export const a = 1;", "// x /* not opened", "/* // */ export const b = 2;"]],
    ["directives.ts", [1, 2, 4], ['/// <reference types="node" />', "// @ts-expect-error", 'export const a: number = "x";', "// eslint-disable-next-line", "export const b = 1;"]],
    ["template-holes.ts", [3, 4, 7], ["export const a = 1;", "export const b = `// ${", "  // x", "  a /* x */", "} // ${`/* ${a} */ // ${a}`} //", "// text ${a}", "${a /* x */}`;"]],
    ["division.ts", [3], ["export const a = 4, b = 2;", "export const c = a / b / 1;", "export const d = a / b; // x"]],
    ["strings.ts", [], ['export const a = "// x";', "export const b = '/* x */';", 'export const c = "\\"// x";', 'export const d = "/*" + "*/";']],
    ["templates.ts", [], ["export const a = `// ${1} /* ${2} */ // ${`// ${3} /* */`} //`;", "export const b = String.raw`\\`// x`;", "export type P = `//${string}/*`;", "export const c = `", "// x", "/* x */", "`;"]],
    ["regexes.ts", [], ["export const a = /[//]/;", "export const b = /\\/\\/ x/g;", "export const c = /[/*]\\/\\*/.test(\"\");", "export function d(x: string) {", "  if (x) /[//]/.test(x);", "  return /[//]/.test(x);", "}"]],
  ];
  for (const [rel, , source] of cases) write(dir, rel, source);
  const r = run(dir, cases.map(([rel]) => rel));
  for (const [rel, lines] of cases) {
    assert.deepEqual(located(r).filter((f) => f.startsWith(`${rel}:`)), at(rel, ...lines).sort(), `${rel}\n${r.stdout}${r.stderr}`);
  }
  expectComments(r, cases.flatMap(([rel, lines]) => at(rel, ...lines)), "nothing else is listed");
});

test("E646 S11: with no target every file of the scope and nothing outside it is checked, also in a directory without .git", () => {
  const dir = mkTmp("s11");
  const elsewhere = mkTmp("s11-linked");
  const inScope = [
    "index.ts",
    "tools/deep/a.ts",
    "tools/test/a.ts",
    "bin/a.mjs",
    "scripts/a.mjs",
    ".claude/skills/agc-release-engineer/scripts/a.mjs",
  ];
  const outside = [
    "dist/a.ts",
    "test/a.ts",
    ".current/a.ts",
    "node_modules/p/a.ts",
    "tools/node_modules/p/a.ts",
    "types.d.ts",
    "tools/types.d.ts",
    "tools/a.mjs",
    "bin/deep/a.mjs",
    "scripts/deep/a.mjs",
    ".claude/skills/agc-release-engineer/scripts/deep/a.mjs",
    ".claude/skills/other/scripts/a.mjs",
    "clone/a.ts",
    "worktree/a.ts",
  ];
  const commented = ["// x", "export const a = 1;"];
  for (const rel of [...inScope, ...outside]) write(dir, rel, commented);
  write(dir, "clone/.git/HEAD", ["ref: refs/heads/main"]);
  write(dir, "worktree/.git", ["gitdir: /nowhere"]);
  write(elsewhere, "a.ts", commented);
  fs.symlinkSync(elsewhere, path.join(dir, "linked"), "dir");
  fs.symlinkSync(path.join(elsewhere, "a.ts"), path.join(dir, "linked.ts"), "file");

  expectComments(run(dir, []), inScope.map((rel) => `${rel}:1`), "exactly the files of the scope");
  for (const rel of inScope) write(dir, rel, commented.slice(1));
  expectComments(run(dir, []), [], "clean once the files of the scope are, whatever stands outside it");
});

test("E646 S12: whatever stops the script from running exits 2 with a message on stderr, never 1", () => {
  const { repo } = mkRepo("s12", { "f.ts": ["export const a = 1;", "export const b = 2;"], "map.md": ["`f.ts:1`"] });
  write(repo, "late.ts", constants(1, 1));
  write(repo, "late.md", ["`f.ts:1`"]);
  write(repo, "noisy.ts", ["// x", ...constants(1, 1)]);
  const badBases = [
    ["an empty base", ""],
    ["an unknown ref", "no-such-ref"],
    ["the id of an absent commit", "1".repeat(40)],
    ["a file instead of a commit", "HEAD:f.ts"],
    ["an option instead of a commit", "--output=leak"],
  ];
  for (const [why, args] of [
    ["a target that does not exist", ["gone.ts"]],
    ["an unknown option", ["--nope", "f.ts"]],
    ["two modes at once", ["--ratchet", "--same-code", "HEAD", "f.ts"]],
    ["--same-code with nothing after it", ["--same-code"]],
    ["--same-code without a target", ["--same-code", "HEAD"]],
    ["--cites without a doc", ["--cites", "HEAD"]],
    ...badBases.flatMap(([label, base]) => [
      [`--same-code with ${label}`, ["--same-code", base, "f.ts"]],
      [`--cites with ${label}`, ["--cites", base, "map.md"]],
    ]),
    ["a target the commit does not have", ["--same-code", "HEAD", "late.ts"]],
    ["a doc the commit does not have", ["--cites", "HEAD", "late.md"]],
    ["a doc that does not exist", ["--cites", "HEAD", "gone.md"]],
    ["a part without its two dots", ["f.ts#b"]],
    ["a part that ends before it starts", ["f.ts#b..a"]],
    ["a part from a declaration to itself, which holds nothing", ["f.ts#a..a"]],
    ["a part up to the file's first declaration, which holds nothing", ["f.ts#..a"]],
  ]) {
    expectCannotRun(run(repo, args), why);
  }

  const mixed = run(repo, ["gone.ts", "noisy.ts"]);
  expectCannotRun(mixed, "a missing target wins over a comment found");
  assert.deepEqual(located(mixed), ["noisy.ts:1"], "the target after the missing one is still checked");

  expectCannotRun(run(mkTmp("s12-empty"), []), "no file of the scope to check");
  expectCannotRun(run(mkRepo("s12-no-scope", { "README.md": ["x"] }).repo, ["--ratchet"]), "no file of the scope for the ratchet");

  const { repo: broken } = mkRepo("s12-broken", { "f.ts": constants(1, 2), "map.md": ["`f.ts:1`"] });
  write(broken, "f.ts", [...constants(1, 2), "export const open = `", "// inside a template that never ends"]);
  for (const args of [["f.ts"], ["--same-code", "HEAD", "f.ts"], ["--cites", "HEAD", "map.md"], ["--ratchet"]]) {
    expectCannotRun(run(broken, args), `a file TypeScript cannot parse: ${args.join(" ")}`);
  }

  const apart = mkTmp("s12-copy");
  assert.ok(fs.existsSync(SCRIPT), "scripts/check-no-comments.mjs exists");
  write(apart, "scripts/check-no-comments.mjs", fs.readFileSync(SCRIPT, "utf8"));
  const script = path.join(apart, "scripts", "check-no-comments.mjs");
  expectCannotRun(run(repo, ["f.ts"], { script }), "no TypeScript to load");
  expectCannotRun(run(repo, ["--ratchet"], { script }), "no TypeScript to load for the ratchet");
});

test("E646 S13: --cites accepts the new numbers of a comment that stayed and of a code line that lost its trailing comment, and fails when the code line's is one off", () => {
  const { repo, base } = mkRepo("s13", {
    "m.ts": ["// gone", "// gone", "// gone", ...constants(4, 4), "// kept", ...constants(6, 6), "export const v7 = 7; // gone", ...constants(8, 12)],
    "map.md": ["Note `m.ts:5`, code `m.ts:7`."],
  });
  write(repo, "m.ts", [...constants(4, 4), "// kept", ...constants(6, 12)]);
  for (const [code, status] of [[4, 0], [5, 1], [3, 1]]) {
    write(repo, "map.md", [`Note \`m.ts:2\`, code \`m.ts:${code}\`.`]);
    expectExit(run(repo, ["--cites", base, "map.md"]), status, `the code line is on line 4 now and the doc names ${code}`);
  }
});

test("E646 S14: without a base to compare with, --ratchet prints one warning line and exits 0", () => {
  const clean = constants(1, 2);
  const files = { "a.ts": clean };
  const commented = ["// x", ...clean];
  const expectWarning = (dir, why, opts) => {
    write(dir, "a.ts", commented);
    const r = run(dir, ["--ratchet"], opts);
    expectExit(r, 0, why);
    assert.equal(outLines(r.stdout + r.stderr).length, 1, `${why}: one warning line\n${r.stdout}${r.stderr}`);
  };

  expectWarning(mkTmp("s14-no-git"), "outside a git work tree");
  expectWarning(mkRepo("s14-no-ref", files, "work").repo, "none of the listed refs exists");

  const { repo: unrelated, base } = mkRepo("s14-unrelated", files, "work");
  const orphan = git(unrelated, "commit-tree", "-m", "unrelated", git(unrelated, "rev-parse", "HEAD^{tree}"));
  git(unrelated, "update-ref", "refs/remotes/origin/main", orphan);
  git(unrelated, "update-ref", "refs/heads/main", base);
  expectWarning(unrelated, "the first ref shares no commit with HEAD, and the next one is not tried");

  const unborn = mkTmp("s14-unborn");
  git(unborn, "init", "-q", "-b", "main");
  expectWarning(unborn, "no commit yet");
  expectWarning(mkRepo("s14-no-binary", files).repo, "git is not installed", { env: { ...PLAIN, PATH: mkTmp("s14-path") } });
});

test("E646 S16: --cites lists a citation of a changed line for the reviewer without failing, and still fails a wrong citation of an unchanged line of the same file", () => {
  const manifest = ["{", '  "a": 1,', '  "b": 2,', '  "c": 3', "}"];
  const { repo, base } = mkRepo("s16", {
    "f.ts": constants(1, 12),
    "package.json": manifest,
    "map.md": ["Code `f.ts:3`, setting `package.json:2`, more `f.ts:8` and `package.json:4`."],
    "early.md": ["Past the end `f.ts:40`, not there yet `later.ts:1`."],
  });
  write(repo, "f.ts", ["export const v0 = 0;", ...constants(1, 2), "export const v3 = 33;", ...constants(4, 12)]);
  write(repo, "package.json", [manifest[0], '  "a": 11,', ...manifest.slice(2)]);
  const cites = (body) => {
    write(repo, "map.md", [body]);
    return run(repo, ["--cites", base, "map.md"]);
  };
  const r = cites("Code `f.ts:4`, setting `package.json:2`, more `f.ts:9` and `package.json:4`.");
  expectExit(r, 0, "a citation of a changed line is not failed");
  assert.match(r.stdout + r.stderr, /f\.ts:4\b/, "the changed code line's citation is listed");
  assert.match(r.stdout + r.stderr, /package\.json:2\b/, "the citation of a changed line outside the scope is listed");
  expectExit(cites("Code `f.ts:4`, setting `package.json:2`, more `f.ts:8` and `package.json:4`."), 1, "an unchanged code line that moved");
  expectExit(cites("Code `f.ts:4`, setting `package.json:2`, more `f.ts:9` and `package.json:3`."), 1, "an unchanged line outside the scope");

  write(repo, "later.ts", constants(1, 1));
  const early = run(repo, ["--cites", base, "early.md"]);
  expectExit(early, 0, "a citation that named nothing at the commit is not failed");
  assert.match(early.stdout + early.stderr, /f\.ts:40\b/, "the citation past the end of the file is listed");
  assert.match(early.stdout + early.stderr, /later\.ts:1\b/, "the citation of a file the commit does not have is listed");
});
