import { test, after } from "node:test";
import assert from "node:assert/strict";
import { PREFIX, check, cleanup, fixture, analyze, kinds, flagged, join, range, run } from "./e259-lib.mjs";

after(cleanup);

const hashExts = [".py", ".sh", ".bash", ".zsh", ".rb"];
const hits = (rel, text) => check({ [rel]: text }).flagged[rel];

test("AC5: each # line is flagged in py, sh, bash, zsh and rb and the code between them is not", () => {
  const src = join([...run(2, "#", "two"), "x = 1", ...run(1, "#", "one"), "y = 2"]);
  const names = hashExts.map((e) => `f${e}`);
  assert.deepEqual(check(Object.fromEntries(names.map((n) => [n, src]))).flagged, Object.fromEntries(names.map((n) => [n, [1, 2, 4]])));
});

test("AC16: Python triple-quoted strings outside docstring position hide their # lines", () => {
  const src = fixture("python-strings");
  assert.deepEqual(flagged("a.py", src), [45]);
  assert.deepEqual(check({ "a.py": src }).flagged, { "a.py": [45] });
});

test("AC17: Python docstrings (module, class, def, async def, multi-line signature, r-prefix) are flagged line by line, delimiters included", () => {
  const headers = {
    def: ["def f():"],
    async: ["async def f():"],
    cls: ["class C:"],
    multi: ["def f(a,", "      b=(1, 2)) -> int:"],
  };
  for (const [id, h] of Object.entries(headers)) {
    const src = join([...h, '    """', "    text 1", "    text 2", '    """', "    return 1"]);
    const want = range(h.length + 1, h.length + 4);
    assert.deepEqual(flagged("a.py", src), want, id);
    assert.deepEqual(hits("a.py", src), want, id);
  }
  assert.deepEqual(flagged("m.py", join(['r"""', "text 1", '"""', "x = 1"])), [1, 2, 3], "module docstring");
  assert.deepEqual(flagged("a.py", 'def f():\n    """x"""\n'), [2], "one-line docstring");
});

test("AC17: a string that is not the first statement is code, and a single-quoted doc is code", () => {
  assert.deepEqual(flagged("a.py", 'def f():\n    x = 1\n    """not doc\n    # inside\n    """\n'), []);
  assert.deepEqual(kinds("a.py", 'def f():\n    "doc"\n'), ["code", "code", "blank"]);
});

test("AC18: a shebang on line 1 is code in sh, py and rb; a #! on line 2 is an ordinary comment", () => {
  for (const ext of [".sh", ".py", ".rb"]) {
    const rel = `f${ext}`;
    assert.deepEqual(hits(rel, join(["#!/usr/bin/env x", "# note", "x = 1"])), [2], `${ext}: only the comment under the shebang`);
    assert.deepEqual(hits(rel, join(["x = 1", "#! ordinary", "# note", "y = 2"])), [2, 3], `${ext}: #! on line 2`);
    assert.equal(kinds(rel, "#!/usr/bin/env x\n# c\n")[0], "code");
  }
});

test("AC19: shell # is a comment only at word start ($#, ${#a}, a#b, quoted # are code)", () => {
  const src = fixture("shell-word");
  for (const ext of [".sh", ".bash", ".zsh"]) {
    assert.deepEqual(flagged(`a${ext}`, src), range(52, 59), ext);
    assert.deepEqual(hits(`a${ext}`, src), range(52, 59), ext);
  }
  assert.deepEqual(kinds("a.sh", "# note\nls # note\n"), ["comment", "code", "blank"]);
});

test("AC20: Ruby =begin/=end is flagged with both delimiter lines; indented/mid-line =begin and # in strings are code", () => {
  const src = fixture("ruby-begin");
  assert.deepEqual(flagged("a.rb", src), range(1, 11));
  assert.deepEqual(hits("a.rb", src), range(1, 11));
  assert.deepEqual(kinds("a.rb", src).slice(11, 17), ["code", "code", "code", "code", "code", "code"]);
});

test("AC26: unterminated strings, raw strings, block comments, docstrings and a 5000-line file never crash the scan or change the exit code", () => {
  const tail = {
    "a.rs": ['let a = r#"', "// x"], "b.cpp": ['const char* a = R"x(', "// x"], "c.cs": ['var a = @"', "// x"],
    "d.cs": ['var a = """', "// x"], "e.go": ["var a = `", "// x"], "f.kt": ['val a = """', "// x"],
    "g.swift": ['let a = #"""', "// x"], "h.java": ["int a; /*", "x"], "i.py": ['"""', "# x"],
    "j.sh": ["echo '", "# x"], "k.rb": ["=begin", "x"], "l.rb": ['x = "', "# x"], "m.rs": ["/* /* open", "x"],
    "n.py": ["x = 'a", "# y"], "o.ts": ["const t = `", "// x"],
  };
  const files = Object.fromEntries(Object.entries(tail).map(([k, v]) => [k, join(v)]));
  files["big.rs"] = join(Array.from({ length: 5000 }, (_, i) => (i % 9 === 0 ? `// c ${i}` : `let v${i} = 'a'; // t`)));
  files["big.py"] = join(Array.from({ length: 5000 }, (_, i) => (i % 2 ? `x${i} = "a" # t` : `y${i} = 1`)));
  const control = check({ "ok.ts": "const a = 1;\n" });
  const t0 = Date.now();
  const r = check(files);
  assert.ok(Date.now() - t0 < 30000, "completes");
  assert.equal(r.status, control.status, "exit code unchanged");
  assert.ok(r.lines.every((l) => l.startsWith(PREFIX)));
  assert.ok(!/TypeError|RangeError|at \S+ \(/.test(r.stderr), r.stderr);
  for (const [k, v] of Object.entries(files)) assert.ok(Array.isArray(analyze(k, v).lines), k);
});
