import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  analyzeText,
  findingsForFile,
  formatFindings,
  parseAddedLines,
  unquoteGitPath,
} from "../dist/tools/comment-scan.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC_INIT = path.join(ROOT, "bin", "agc-init.mjs");
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8")).version;
const PREFIX = "agc check — comments";
const FIX = path.join(ROOT, "test", "fixtures", "e258b");
const EXTS = ".bash/.c/.cc/.cjs/.cpp/.cs/.cts/.cxx/.go/.h/.hpp/.java/.js/.jsx/.kt/.kts/.mjs/.mts/.py/.rb/.rs/.sh/.swift/.ts/.tsx/.zsh";

const tmpDirs = [];
after(() => {
  for (const d of tmpDirs) fs.rmSync(d, { recursive: true, force: true });
});

function mkTmp(prefix) {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  tmpDirs.push(d);
  return d;
}

const emptyCfg = path.join(mkTmp("e258b-cfg-"), "empty.gitconfig");
fs.writeFileSync(emptyCfg, "");

function baseEnv() {
  return {
    ...process.env,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: emptyCfg,
    GIT_CEILING_DIRECTORIES: fs.realpathSync(os.tmpdir()),
  };
}

function git(cwd, args) {
  const id = ["-c", "user.email=qa@example.invalid", "-c", "user.name=qa"];
  return execFileSync("git", [...id, ...args], { cwd, env: baseEnv(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function write(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function commitAll(repo, msg = "c") {
  git(repo, ["add", "-A"]);
  git(repo, ["commit", "-q", "--allow-empty", "-m", msg]);
}

function mkRepo(prefix, branch = "main") {
  const repo = mkTmp(prefix);
  git(repo, ["init", "-q", "-b", branch]);
  write(repo, "seed.txt", "seed\n");
  commitAll(repo, "seed");
  return repo;
}

function runCheck(cwd, script = AGC_INIT) {
  const r = spawnSync(process.execPath, [script, "check"], { cwd, env: baseEnv(), encoding: "utf-8", maxBuffer: 64 * 1024 * 1024 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

const scanLines = (stderr) => stderr.split("\n").filter((l) => l.startsWith(PREFIX));
const summary = (n, m) =>
  `${PREFIX}: ${n} warning(s) in ${m} file(s) (only ${EXTS} are scanned) — advisory; ` +
  "code carries no comments except directives a tool reads, required license headers and doc comments of an API " +
  "published to outside consumers; a WHY the code cannot show goes in a test, else in the commit message " +
  "(see Comment discipline, constitution section 6)";

function warned(stderr) {
  const lines = scanLines(stderr);
  if (lines.length === 0) return [];
  assert.match(lines.at(-1), /^agc check — comments: \d+ warning\(s\) in \d+ file\(s\) /, "one summary line, last");
  return lines.slice(0, -1).map((l) => /^agc check — comments: (\S+:\d+) added comment$/.exec(l)?.[1] ?? l);
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const at = (rel, lines) => lines.map((n) => `${rel}:${n}`);

function stamp(ws, version) {
  fs.writeFileSync(path.join(ws, "CLAUDE.md"), `<!-- agc-version: ${version} -->\n# adapter\n`);
}

const slash = (n, tag = "note") => Array.from({ length: n }, (_, i) => `// ${tag} ${i + 1}`);
const code = (n, from = 0) => Array.from({ length: n }, (_, i) => `const v${from + i} = ${from + i};`);
const join = (lines) => lines.join("\n") + "\n";

test("E644 S1: an added one-line comment gets one warning naming its path and line, and the exit code does not change", () => {
  const repo = mkRepo("e644-s1-");
  stamp(repo, VERSION);
  write(repo, "a.ts", join(code(3)));
  commitAll(repo);
  const before = runCheck(repo);
  assert.deepEqual(scanLines(before.stderr), []);
  write(repo, "a.ts", join([...code(2), "// why", ...code(1, 2)]));
  const r = runCheck(repo);
  assert.deepEqual(scanLines(r.stderr), [`${PREFIX}: a.ts:3 added comment`, summary(1, 1)]);
  assert.equal(r.status, before.status, "the scan is advisory");
});

test("E644 S2: an added shebang, eslint directive, noqa line and SPDX header are not flagged, while a plain comment beside each one is", () => {
  const repo = mkRepo("e644-s2-");
  write(repo, "lic.ts", join(["/*", " * Example tool", " * SPDX-License-Identifier: MIT", " */", ...code(1), "// why"]));
  write(repo, "lint.py", join(["#!/usr/bin/env python3", "x = 1", "# noqa", "y = 2", "# why"]));
  write(repo, "tool.mjs", join(["#!/usr/bin/env node", ...code(1), "// eslint-disable-next-line no-console", "console.log(v0);", "// why"]));
  assert.deepEqual(warned(runCheck(repo).stderr), ["lic.ts:6", "lint.py:5", "tool.mjs:5"]);
});

test("E644 S3: every line of an added doc comment above an exported function is flagged, tag lines included", () => {
  const repo = mkRepo("e644-s3-");
  const doc = fs.readFileSync(path.join(FIX, "jsdoc-tags.fixture.txt"), "utf-8").split("\n").slice(0, 14);
  assert.deepEqual([doc[0], doc[13]], ["/**", " */"], "precondition: the fixture's doc comment");
  write(repo, "api.ts", join([...doc, "export function fnA(x) {", "  return x;", "}"]));
  assert.deepEqual(warned(runCheck(repo).stderr), at("api.ts", range(1, 14)));
});

test("E644 S4: a comment-heavy file with an unchanged 10-line block is silent on a code-only diff, and one added comment flags its own line only", () => {
  const repo = mkRepo("e644-s4-");
  const body = [...code(1), ...slash(10), ...code(25, 1), ...slash(10, "more"), ...code(14, 26)];
  assert.ok(body.filter((l) => l.startsWith("//")).length * 100 > 30 * body.length, "precondition: over 30% comments");
  write(repo, "debt.ts", join(body));
  commitAll(repo);
  write(repo, "debt.ts", join([...body, "const more = 1;"]));
  assert.deepEqual(scanLines(runCheck(repo).stderr), []);
  write(repo, "debt.ts", join([...body.slice(0, 6), "// why", ...body.slice(6)]));
  assert.deepEqual(warned(runCheck(repo).stderr), ["debt.ts:7"], "no warning for the block or the file as a whole");
});

test("E644 S7: a directive counts only in its own language and form, and a block directive ends at its closing delimiter", () => {
  const repo = mkRepo("e644-s7-");
  write(repo, "a.ts", join([...code(1), "/* eslint-disable no-console,", "   no-debugger", "*/", "// why", ...code(1, 1)]));
  write(repo, "build.go", join(["//go:build linux", "", "package main", "", "// go:build linux", "var x = 1"]));
  write(repo, "run.sh", join(["echo 1", "# noqa", "echo 2"]));
  assert.deepEqual(warned(runCheck(repo).stderr), ["a.ts:5", "build.go:5", "run.sh:2"]);
});

test("E644 S8: a license header is exempt only as the file's first comment block, under a shebang too, and the same words lower down are flagged", () => {
  const repo = mkRepo("e644-s8-");
  const block = ["/*", " * Example tool", " * Copyright 2026 Example", " */"];
  write(repo, "head.mjs", join(["#!/usr/bin/env node", ...block, ...code(1)]));
  write(repo, "head.py", join(["#!/usr/bin/env python3", "", "# Example tool", "# Copyright 2026 Example", "x = 1"]));
  write(repo, "late.ts", join([...code(1), ...block, ...code(1, 1)]));
  assert.deepEqual(warned(runCheck(repo).stderr), at("late.ts", range(2, 5)));
});

test("E644 S9: each line of an added block comment and docstring is flagged once, delimiter and blank lines included", () => {
  const repo = mkRepo("e644-s9-");
  write(repo, "a.ts", join([...code(1), "/*", " * one", "", " * two", " */", ...code(1, 1)]));
  write(repo, "b.py", join(["def f():", '    """', "    First.", "", "    Second.", '    """', "    return 1"]));
  assert.deepEqual(warned(runCheck(repo).stderr), [...at("a.ts", range(2, 6)), ...at("b.py", range(2, 6))]);
});

test("E644 S10: a trailing comment on a code line is not flagged, while the same comment on its own line is", () => {
  const repo = mkRepo("e644-s10-");
  write(repo, "a.ts", join(["foo(); // why"]));
  assert.deepEqual(scanLines(runCheck(repo).stderr), []);
  write(repo, "a.ts", join(["foo(); // why", "// why"]));
  assert.deepEqual(warned(runCheck(repo).stderr), ["a.ts:2"]);
});

test("E644 S11: 60 added comment lines list 50 warnings, one line counting the other 10 and one summary that gives the current rule", () => {
  const repo = mkRepo("e644-s11-");
  const names = range(0, 19).map((i) => `f${String(i).padStart(2, "0")}.ts`);
  for (const n of names) write(repo, n, join(["// a", ...code(1), "// b", "// c"]));
  const r = runCheck(repo);
  const lines = scanLines(r.stderr);
  const all = names.flatMap((n) => at(n, [1, 3, 4]));
  assert.deepEqual(lines.slice(0, 50), all.slice(0, 50).map((w) => `${PREFIX}: ${w} added comment`));
  assert.deepEqual(lines.slice(50), [`${PREFIX}: … 10 more warning(s) not listed`, summary(60, 20)]);
  assert.equal(r.stdout.includes(PREFIX), false, "stdout stays clean");
  const clean = mkRepo("e644-s11-clean-");
  write(clean, "ok.ts", join(code(5)));
  assert.deepEqual(scanLines(runCheck(clean).stderr), []);
});

test("E644 S12: every directive of the per-language list is exempt in its own language, and a near miss or another language's directive is flagged", () => {
  const files = {
    "a.ts": {
      exempt: [
        "// eslint-disable-line", "//eslint-disable-line", "/* eslint-env node */", "// @ts-expect-error legacy", "/** @ts-ignore */",
        "/// @ts-nocheck", "// prettier-ignore", "/* istanbul ignore next */", "// c8 ignore next",
      ],
      flagged: ["// see eslint-disable", "// ESLINT-disable", "// @tsx", "// istanbuls", "// c80 columns", "// noqa", "// swiftlint:disable x"],
    },
    "b.py": {
      exempt: ["# type: ignore", "#type:ignore", "# noqa: E501", "#noqa", "# pylint: disable=x", "# pragma: no cover"],
      flagged: ["# typed: x", "# noqas", "# pylint", "# pragmatic", "# see noqa", "# NOQA", "# eslint-disable"],
    },
    "c.go": {
      exempt: ["//go:generate stringer", "//nolint", "//nolint:errcheck"],
      flagged: ["// nolint", "//nolinter", "//gofmt", "// eslint-disable"],
    },
    "d.swift": {
      exempt: ["// swiftlint:disable x", "//swiftlint:enable x", "/* swiftlint:disable y */"],
      flagged: ["// swiftlint", "// noqa", "// eslint-disable"],
    },
    "e.c": { exempt: ["#pragma once"], flagged: ["// eslint-disable", "// NOLINT", "// pragma once"] },
    "f.java": { exempt: [], flagged: ["// eslint-disable", "//nolint"] },
    "g.rs": { exempt: [], flagged: ["// eslint-disable", "//go:build linux"] },
    "h.sh": { exempt: [], flagged: ["# shellcheck disable=SC2086", "# pylint: disable=x"] },
    "i.rb": { exempt: [], flagged: ["# rubocop:disable X", "# type: ignore"] },
  };
  const repo = mkRepo("e644-s12-");
  const want = [];
  for (const [rel, { exempt, flagged }] of Object.entries(files)) {
    write(repo, rel, join(["x = 1", ...exempt, ...flagged]));
    want.push(...at(rel, range(exempt.length + 2, exempt.length + flagged.length + 1)));
  }
  assert.deepEqual(warned(runCheck(repo).stderr), want);
});

test("E644 S13: an edited line of a committed license header is exempt, while a second block below it and a lower-case license word are flagged", () => {
  const repo = mkRepo("e644-s13-");
  const body = ["// Released under the MIT License", "// All rights reserved.", "", ...code(1)];
  write(repo, "a.ts", join(body));
  commitAll(repo);
  write(repo, "a.ts", join([body[0], "// Some rights reserved.", "", "// why", ...code(1)]));
  write(repo, "b.ts", join(["// see the license and copyright files", ...code(1)]));
  assert.deepEqual(warned(runCheck(repo).stderr), ["a.ts:4", "b.ts:1"]);
});

test("E644 S14: a directive behind a longer opener is exempt in Python and for nolint in Go, while ///go:build is flagged", () => {
  const repo = mkRepo("e644-s14-");
  write(repo, "a.py", join(["x = 1", "## noqa", "## type: ignore", "## why"]));
  write(repo, "b.go", join(["package main", "///nolint", "///go:build linux", "/// why"]));
  assert.deepEqual(warned(runCheck(repo).stderr), ["a.py:4", "b.go:3", "b.go:4"]);
});

test("E644 S15: a license comment under a Rust inner attribute on line 1 is flagged, while one above the attribute is exempt", () => {
  const repo = mkRepo("e644-s15-");
  const attribute = "#![allow(dead_code)]";
  const license = ["// Copyright 2026 Example", "// SPDX-License-Identifier: MIT"];
  write(repo, "above.rs", join([...license, attribute, "fn main() {}"]));
  write(repo, "under.rs", join([attribute, ...license, "fn main() {}"]));
  assert.deepEqual(warned(runCheck(repo).stderr), ["under.rs:2", "under.rs:3"]);
});

test("E644 S16: a file of 345000 added comment lines under the 1 MiB limit lists 50 warnings, the count of the rest and the summary", () => {
  const repo = mkRepo("e644-s16-");
  const count = 345000;
  const file = write(repo, "big.ts", "//\n".repeat(count));
  assert.ok(fs.statSync(file).size <= 1048576, "precondition: the scan reads a file of this size");
  assert.deepEqual(scanLines(runCheck(repo).stderr), [
    ...range(1, 50).map((n) => `${PREFIX}: big.ts:${n} added comment`),
    `${PREFIX}: … ${count - 50} more warning(s) not listed`,
    summary(count, 1),
  ]);
});

test("AC1: exit code is identical with and without warnings — 0 with current adapters, 1 with stale ones", () => {
  for (const [version, expected] of [[VERSION, 0], ["0.0.1", 1]]) {
    const dirty = mkRepo("e258b-ac1-dirty-");
    const clean = mkRepo("e258b-ac1-clean-");
    write(dirty, "blk.ts", join([...slash(8), ...code(1)]));
    write(clean, "ok.ts", join(code(3)));
    stamp(dirty, version);
    stamp(clean, version);
    const rd = runCheck(dirty);
    const rc = runCheck(clean);
    assert.equal(rc.status, expected, rc.stderr);
    assert.equal(rd.status, expected, rd.stderr);
    assert.deepEqual(warned(rd.stderr), at("blk.ts", range(1, 8)));
    assert.deepEqual(scanLines(rc.stderr), []);
  }
});

test("AC2: a one-line run and an 8-line run are flagged alike, one warning for each line", () => {
  const repo = mkRepo("e258b-ac2-");
  write(repo, "a.ts", join([...slash(1, "one"), ...code(1), ...slash(8, "eight"), ...code(1, 1)]));
  assert.deepEqual(warned(runCheck(repo).stderr), at("a.ts", [1, ...range(3, 10)]));
});

test("AC3: in a committed comment block only the lines the diff adds or edits are flagged", () => {
  const repo = mkRepo("e258b-ac3-");
  const body = [...code(2), ...slash(10), ...code(2, 2)];
  write(repo, "f.ts", join(body));
  commitAll(repo);
  const edit = (fn) => {
    git(repo, ["checkout", "-q", "--", "f.ts"]);
    write(repo, "f.ts", join(fn([...body])));
    return warned(runCheck(repo).stderr);
  };
  assert.deepEqual(edit((b) => ((b[b.length - 1] = "const last = 1;"), b)), [], "unrelated line");
  assert.deepEqual(edit((b) => (b.splice(5, 0, "// extra"), b)), ["f.ts:6"], "line added inside the block");
  assert.deepEqual(edit((b) => ((b[4] = "// edited"), b)), ["f.ts:5"], "line edited inside the block");
});

test("AC7: comment openers inside literals are not comments, trailing comments are code, and each line of a run or span is flagged", () => {
  const a = analyzeText(fs.readFileSync(path.join(FIX, "lexer-mix.fixture.txt"), "utf-8"));
  assert.deepEqual(a.lines.slice(0, 13).map((l) => l.kind), [
    "code", "code", "code", "code", "code", "code",
    "comment", "comment", "blank", "comment", "comment", "comment", "code",
  ]);
  assert.deepEqual(a.flagged, [7, 8, 10, 11, 12]);

  const repo = mkRepo("e258b-ac7-");
  write(repo, "quiet.ts", join(["const t = `", ...slash(10), "`;"]));
  assert.deepEqual(scanLines(runCheck(repo).stderr), []);
});

test("AC8: only .ts/.tsx/.js/.jsx/.mjs outside dist and node_modules are reported; symlink, >1 MiB and NUL files are skipped", () => {
  const repo = mkRepo("e258b-ac8-");
  const src = join(["// note", ...code(1)]);
  const names = ["a.ts", "b.tsx", "c.js", "d.jsx", "e.mjs", "x.d.ts", "dist/y.js", "node_modules/z/i.js", "w.md"];
  for (const n of names) write(repo, n, src);
  const outside = write(mkTmp("e258b-ac8-out-"), "target.ts", src);
  fs.symlinkSync(outside, path.join(repo, "link.ts"));
  write(repo, "big.ts", src + join(code(120000)));
  assert.ok(fs.statSync(path.join(repo, "big.ts")).size > 1048576);
  write(repo, "nul.ts", "\0" + src);
  assert.deepEqual(warned(runCheck(repo).stderr), ["a.ts:1", "b.tsx:1", "c.js:1", "d.jsx:1", "e.mjs:1"]);
});

test("AC9: a branch's own commit, staged, unstaged and untracked additions are reported; deleted files are not", () => {
  const src = (tag) => join([`// ${tag}`, ...code(1)]);
  const repo = mkRepo("e258b-ac9-");
  write(repo, "tracked.ts", join(code(2)));
  write(repo, "del.ts", src("gone"));
  commitAll(repo);
  git(repo, ["checkout", "-q", "-b", "feat"]);
  write(repo, "onbranch.ts", src("branch"));
  commitAll(repo, "branch work");
  write(repo, "tracked.ts", join([...code(2), "// unstaged"]));
  write(repo, "staged.ts", src("staged"));
  git(repo, ["add", "staged.ts"]);
  write(repo, "untracked.ts", src("loose"));
  fs.rmSync(path.join(repo, "del.ts"));
  assert.deepEqual(warned(runCheck(repo).stderr), ["onbranch.ts:1", "staged.ts:1", "tracked.ts:3", "untracked.ts:1"]);
});

test("AC9: a configured upstream moves the base to the merge-base with it", () => {
  const src = join(["// note", ...code(1)]);
  const repo = mkRepo("e258b-ac9-up-");
  git(repo, ["checkout", "-q", "-b", "feat"]);
  write(repo, "pushed.ts", src);
  commitAll(repo, "pushed work");
  assert.deepEqual(warned(runCheck(repo).stderr), ["pushed.ts:1"], "without upstream the base is main");
  git(repo, ["branch", "up"]);
  git(repo, ["branch", "-q", "--set-upstream-to=up"]);
  write(repo, "fresh.ts", src);
  assert.deepEqual(warned(runCheck(repo).stderr), ["fresh.ts:1"]);
});

test("AC9: with no main, master, upstream or remote ref only uncommitted and untracked work is reported", () => {
  const src = join(["// note", ...code(1)]);
  const repo = mkRepo("e258b-ac9-trunk-", "trunk");
  write(repo, "old.ts", src);
  commitAll(repo);
  write(repo, "new.ts", src);
  assert.deepEqual(warned(runCheck(repo).stderr), ["new.ts:1"]);
});

test("AC9: parseAddedLines reads new-side hunk ranges, quoted and tab-suffixed paths, and ignores content lines shaped like headers", () => {
  const patch = [
    "diff --git a/x.ts b/x.ts",
    "--- a/x.ts",
    "+++ b/x.ts",
    "@@ -1,0 +2,3 @@ fn()",
    "+a",
    "+++ looks like a header",
    "+c",
    "@@ -9 +12 @@",
    "+d",
    "@@ -20,2 +0,0 @@",
    "diff --git a/my file.ts b/my file.ts",
    "--- a/my file.ts\t",
    "+++ b/my file.ts\t",
    "@@ -1 +1 @@",
    "+z",
    'diff --git "a/\\303\\251.ts" "b/\\303\\251.ts"',
    '--- "a/\\303\\251.ts"',
    '+++ "b/\\303\\251.ts"',
    "@@ -0,0 +1,2 @@",
    "+e",
    "diff --git a/gone.ts b/gone.ts",
    "--- a/gone.ts",
    "+++ /dev/null",
    "@@ -1 +0,0 @@",
    "-x",
  ].join("\n");
  const m = parseAddedLines(patch);
  assert.deepEqual([...m.get("x.ts")].sort((p, q) => p - q), [2, 3, 4, 12]);
  assert.deepEqual([...m.get("my file.ts")], [1]);
  assert.deepEqual([...m.get("é.ts")], [1, 2]);
  assert.equal(m.has("gone.ts"), false);
  assert.equal(unquoteGitPath('"a\\tb\\\\c\\"d"'), 'a\tb\\c"d');
  assert.equal(unquoteGitPath("plain.ts"), "plain.ts");
});

test("AC10: outside git, and in a repo with no commit yet, nothing is printed and the exit code is unchanged", () => {
  const blk = join([...slash(9), ...code(1)]);
  const plain = mkTmp("e258b-ac10-plain-");
  const fresh = mkTmp("e258b-ac10-fresh-");
  git(fresh, ["init", "-q", "-b", "main"]);
  for (const ws of [plain, fresh]) {
    write(ws, "long.ts", blk);
    stamp(ws, VERSION);
    const r = runCheck(ws);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(scanLines(r.stderr), []);
    stamp(ws, "0.0.1");
    assert.equal(runCheck(ws).status, 1);
  }
});

test("AC11: formatFindings sorts by path then line number, escapes control characters in paths and returns [] for no findings", () => {
  assert.deepEqual(formatFindings([]), []);
  const out = formatFindings([{ path: "b.ts", line: 1 }, { path: "a\nb\x07.ts", line: 10 }, { path: "a\nb\x07.ts", line: 9 }]);
  assert.deepEqual(out, [
    `${PREFIX}: a\\x0ab\\x07.ts:9 added comment`,
    `${PREFIX}: a\\x0ab\\x07.ts:10 added comment`,
    `${PREFIX}: b.ts:1 added comment`,
    summary(3, 2),
  ]);
});

test("AC11: findingsForFile returns the flagged lines the diff added and treats 'all' as every line added", () => {
  const a = analyzeText(join(["// a", ...code(1), "// b", "// c"]));
  assert.deepEqual(findingsForFile("p.ts", a, "all"), [{ path: "p.ts", line: 1 }, { path: "p.ts", line: 3 }, { path: "p.ts", line: 4 }]);
  assert.deepEqual(findingsForFile("p.ts", a, new Set([2, 4])), [{ path: "p.ts", line: 4 }]);
  assert.deepEqual(findingsForFile("p.ts", a, new Set([2])), [], "code line only");
});

function mkPkgCopy(prefix, stub) {
  const pkg = mkTmp(prefix);
  fs.mkdirSync(path.join(pkg, "bin"));
  fs.copyFileSync(AGC_INIT, path.join(pkg, "bin", "agc-init.mjs"));
  fs.copyFileSync(path.join(ROOT, "package.json"), path.join(pkg, "package.json"));
  if (stub !== undefined) write(pkg, "dist/tools/comment-scan.js", stub);
  return { script: path.join(pkg, "bin", "agc-init.mjs"), dir: pkg };
}

test("AC12: an absent or throwing scan module prints one fixed comments.error line with no absolute path and keeps the exit code", () => {
  const ws = mkRepo("e258b-ac12-");
  write(ws, "long.ts", join([...slash(9), ...code(1)]));
  stamp(ws, VERSION);
  const baseline = runCheck(ws).status;
  const throwing = 'export function runCommentScan() { throw new Error("boom " + process.cwd()); }\n';
  const cases = [
    ["absent", mkPkgCopy("e258b-ac12-none-"), "cannot load dist/tools/comment-scan.js — run `npm run build`"],
    ["throwing", mkPkgCopy("e258b-ac12-throw-", throwing), "unexpected error"],
  ];
  for (const [label, pkg, why] of cases) {
    const r = runCheck(ws, pkg.script);
    assert.equal(r.status, baseline, label);
    const lines = scanLines(r.stderr);
    assert.deepEqual(lines, [`${PREFIX}: scan skipped (${why})`], label);
    assert.equal(lines[0].includes(pkg.dir) || lines[0].includes(ws), false, `${label}: no absolute path`);
  }
});

test("AC13: a plain adapter workspace prints no comments line, like the pinned-output cases in the existing suites", () => {
  const ws = mkTmp("e258b-ac13-");
  stamp(ws, VERSION);
  const r = runCheck(ws);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(scanLines(r.stderr), []);
});
