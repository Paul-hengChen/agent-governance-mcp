// Coded by @qa-engineer
// Tests for specs/e259-comment-scan-languages.md AC1-AC15 and AC25: the
// comment scan on brace-family languages, the JS identity proof and the
// extension set. Samples are test/fixtures/e259/*.fixture.txt, written into
// temp repos under their real names at run time.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import { analyzeText } from "../dist/tools/comment-scan.js";
import { langRegistry, langForPath, scannedExtensions } from "../dist/tools/comment-langs.js";
import { PREFIX, check, cleanup, fixture, analyze, kinds, flagged, join, range, run } from "./e259-lib.mjs";

after(cleanup);

const d8 = ".bash/.c/.cc/.cjs/.cpp/.cs/.cts/.cxx/.go/.h/.hpp/.java/.js/.jsx/.kt/.kts/.mjs/.mts/.py/.rb/.rs/.sh/.swift/.ts/.tsx/.zsh";
const slashExts = [".c", ".h", ".cc", ".cpp", ".cxx", ".hpp", ".java", ".cs", ".go", ".kt", ".kts", ".swift", ".rs", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"];

function assertFlagged(names, text, want) {
  for (const rel of names) assert.deepEqual(flagged(rel, text), want, rel);
  assert.deepEqual(check(Object.fromEntries(names.map((n) => [n, text]))).flagged, Object.fromEntries(names.map((n) => [n, want])));
}

test("AC1: langForPath resolves every D2 extension (also in subdirectories) and rejects the rest", () => {
  const yes = d8.split("/");
  for (const e of yes) {
    assert.equal(langForPath(`f${e}`) !== null, true, e);
    assert.equal(langForPath(`src/deep/f${e}`) !== null, true, e);
  }
  for (const no of ["x.d.ts", "x.d.mts", "x.d.cts", "dist/a.ts", "a/dist/b.py", "node_modules/a.js", "a/node_modules/b/c.rs", "A.PY", "a.Ts",
    "a.yaml", "a.yml", "a.toml", "a.json", "a.md", "a.txt", "Makefile", ".bashrc", "noext"]) {
    assert.equal(langForPath(no) !== null, false, no);
  }
});

test("AC2: the summary lists exactly D8, equal to the sorted registry extensions", () => {
  const r = check({ "a.ts": join([...run(8, "//"), "x = 1"]) });
  const summary = r.lines.find((l) => l.includes("warning(s) in"));
  const m = /\(only (\S+) are scanned\) — advisory; /.exec(summary);
  assert.ok(m, summary);
  assert.equal(m[1], d8);
  assert.equal(m[1], langRegistry.flatMap((l) => l.exts).sort().join("/"));
  assert.equal(m[1], scannedExtensions().join("/"));
});

test("AC4: .cjs/.mts/.cts reuse the JS lexer — regex and template contents are not comments, only the comment lines are flagged", () => {
  const src = join([
    "const re = /a\\/\\/b/g; const t = `/* open`;",
    "const u = `still // code`;",
    ...run(8, "//", "eight"),
    "x = 1",
    ...run(7, "//", "seven"),
    "y = 2",
  ]);
  assertFlagged(["a.cjs", "a.mts", "a.cts"], src, [...range(3, 10), ...range(12, 18)]);
});

test("AC4: the JS path reproduces the frozen base-commit lexer output on the JS corpus (differential baseline)", () => {
  const baseline = JSON.parse(fixture("js-baseline"));
  const corpora = { "js-corpus": fixture("js-corpus"), "lexer-mix": fixture("lexer-mix-copy"), "jsdoc-tags": fixture("jsdoc-tags-copy") };
  for (const [id, text] of Object.entries(corpora)) {
    for (const rel of ["c.ts", "c.cjs", "c.mts", "c.cts", "c.jsx"]) {
      const got = analyze(rel, text).lines.map((l) => ({ blank: "b", code: "c", comment: "m" })[l.kind] + (l.delimiterOnly ? "d" : "")).join(",");
      assert.equal(got, baseline[id].kinds, `${id} ${rel} kinds`);
    }
    assert.deepEqual(analyzeText(text).lines, analyze("z.ts", text).lines, `${id}: default argument is the JS table`);
  }
});

test("AC5: each // line is flagged in every // family and the code between them is not", () => {
  assertFlagged(slashExts.map((e) => `f${e}`), join(["// a", "x = 1", "// b", "y = 2"]), [1, 3]);
});

test("AC6: each line of a /* */ span and of // runs is flagged, a trailing // is a code line, a blank line is not a comment (java, go, cs)", () => {
  const span = ["int a = 1;", "/*", ...run(2, " *", "span"), " */"];
  const trailing = ["int b = 2; // trailing note", "// after", "int z = 0;"];
  const split = ["// top", "", "// bottom", "int c = 3;"];
  const src = join([...span, ...trailing, ...split]);
  assertFlagged(["f.java", "f.go", "f.cs"], src, [2, 3, 4, 5, 7, 9, 11]);
  const k = kinds("f.java", src);
  assert.equal(k[5], "code", "trailing comment makes its line code");
  assert.equal(k[9], "blank");
});

test("AC7: Rust r#\"..\"#, r##\"..\"##, b\"..\" and multi-line strings hide their // text", () => {
  assertFlagged(["a.rs"], fixture("rust-strings"), [43]);
});

test("AC8: Rust lifetimes and char literals are not strings; the comment lines after them stay visible", () => {
  assertFlagged(["a.rs"], fixture("rust-lifetimes"), range(4, 11));
});

test("AC9: nested block comments in rs/swift/kt, first */ closes in java/go/c/cs/ts", () => {
  const span = ["/* a /* b */", "still comment", "*/ code"];
  const unclosed = ["/* a /* b */", ...run(8, "text", "line")];
  const oneLine = ["/* a /* b */ code"];
  for (const ext of [".rs", ".swift", ".kt"]) {
    assert.deepEqual(kinds(`a${ext}`, span.join("\n")), ["comment", "comment", "code"], ext);
    assert.deepEqual(kinds(`a${ext}`, unclosed.join("\n")), Array(9).fill("comment"), ext);
    assert.deepEqual(kinds(`a${ext}`, oneLine.join("\n")), ["comment"], ext);
  }
  for (const ext of [".java", ".go", ".c", ".cs", ".ts"]) {
    assert.deepEqual(kinds(`a${ext}`, span.join("\n")), ["comment", "code", "code"], ext);
    assert.deepEqual(kinds(`a${ext}`, unclosed.join("\n")), ["comment", ...Array(8).fill("code")], ext);
    assert.deepEqual(kinds(`a${ext}`, oneLine.join("\n")), ["code"], ext);
  }
});

test("AC10: C++ raw strings (plain, delimiter, u8 prefix) hide // and /* text in .cpp, .h, .cc", () => {
  assertFlagged(["a.cpp", "a.h", "a.cc"], fixture("cpp-raw"), [33]);
});

test("AC11: C# verbatim, interpolated-verbatim and raw strings (3 and 4 quotes) hide their // text", () => {
  assertFlagged(["a.cs"], fixture("csharp-strings"), [44]);
});

test("AC12: Go backtick strings hide // and /*; the // lines after the closing backtick are flagged", () => {
  assertFlagged(["a.go"], fixture("go-backtick"), range(13, 20));
});

test("AC13: Kotlin triple-quoted strings with ${} templates hide their // text (.kt and .kts)", () => {
  assertFlagged(["a.kt", "a.kts"], fixture("kotlin-strings"), [13]);
});

test("AC14: Swift triple-quoted and extended-delimiter strings hide their // text", () => {
  assertFlagged(["a.swift"], fixture("swift-strings"), [24]);
});

test("AC15: Java text blocks hide their // text", () => {
  assertFlagged(["a.java"], fixture("java-textblock"), [11]);
});

test("AC25: unknown extensions, .d.mts, dist/ and wrong-case names print no hit", () => {
  const blk = join([...run(8, "#", "note"), "x = 1"]);
  const names = ["a.yaml", "b.toml", "c.md", "d.json", "e.txt", "Makefile", "f.PY", "g.d.mts", "dist/h.py"];
  const r = check(Object.fromEntries(names.map((n) => [n, blk])));
  assert.deepEqual(r.lines.filter((l) => l.startsWith(PREFIX)), []);
  for (const n of names) assert.equal(langForPath(n), null, n);
});
