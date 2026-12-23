import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  validateManifest,
  isManifestClosed,
  runRender,
  runCheck,
  runOwners,
} from "../dist/tools/fanout-manifest.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e283-qa-"));
let seq = 0;
let spawned = 0;

function cli(args) {
  spawned++;
  const r = spawnSync(process.execPath, [FANOUT, ...args], { cwd: ROOT, encoding: "utf8" });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}
function tmpFile(name, text) {
  const p = path.join(TMP, `${seq++}-${name}`);
  fs.writeFileSync(p, text);
  return p;
}

function validate(text) {
  const { errors } = validateManifest(text);
  return { status: errors.length > 0 ? 2 : 0, codes: errors.map((e) => e.code), errors };
}
const errMessages = (r, code) => r.errors.filter((e) => e.code === code).map((e) => e.message);

const CLOSED = "**狀態：已結案 2026-10-17。**";
const DECISIONS_OK = ["| 2026-10-13 | 人類 | 開波 | s |"];

function manifest({ status = CLOSED, tail = "", decisions = DECISIONS_OK } = {}) {
  return [
    "# Fan-out: fixture",
    "base: abc1234    integration branch: integ/fx",
    "mailbox: ../lanes/_mailbox",
    "",
    ...(status === null ? [] : [status, ""]),
    "## Lanes",
    "| lane | 票 | branch | worktree | 擁有 | 禁止 | 範圍切線 | 相依 |",
    "|---|---|---|---|---|---|---|---|",
    "| a | E1 | feat/a | ../lanes/a | `tools/a.ts` | `docs/**` | 做：x。　不做：y | 無 |",
    "",
    "## Dispatch pins",
    "- a：`sr-engineer=opus`。",
    "",
    "## Decisions",
    "| 日期 | 裁決者 | 內容 | 出處 |",
    "|---|---|---|---|",
    ...decisions,
    "",
    tail,
    "",
  ].join("\n");
}

const MANDATORY = ["核對 primary", "已結案", "待人類決定", "進行中的背景工作"];
function section({ heading = "## 接手步驟", bodies = {}, extra = "" } = {}) {
  const b = { "核對 primary": "git status 乾淨", 已結案: "e283", 待人類決定: "無", 進行中的背景工作: "無", ...bodies };
  const parts = [heading, ""];
  for (const name of MANDATORY) {
    if (b[name] === undefined) continue;
    parts.push(`### ${name}`, b[name], "");
  }
  if (extra) parts.push(extra, "");
  return parts.join("\n");
}
const closedWith = (sec, opts = {}) => validate(manifest({ tail: sec, ...opts }));
const OPEN = "**狀態：人類核准 2026-10-13。**";

test("fixture sanity: a not-closed manifest validates", () => {
  const text = manifest({ status: OPEN });
  assert.equal(isManifestClosed(text), false);
  const r = validate(text);
  assert.equal(r.status, 0, JSON.stringify(r.errors));
});

test("CLI: exit 0 prints the `fanout: ok` line", () => {
  const r = cli(["validate", tmpFile("m.md", manifest({ tail: section() }))]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^fanout: ok — 1 dispatchable lane\(s\), 0 provisional, 1 decision\(s\)/);
});

test("CLI: exit 2 prints `fanout: error: <CODE>:` on stderr, no stack trace", () => {
  const r = cli(["validate", tmpFile("m.md", manifest())]);
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes("fanout: error: HANDOFF_SECTION_ABSENT:"), r.stderr);
  assert.ok(!/^\s+at /m.test(r.stderr), r.stderr);
});

test("AC-E283-1 closed without section", () => {
  const text = manifest();
  assert.equal(isManifestClosed(text), true);
  const r = validate(text);
  assert.equal(r.status, 2);
  assert.ok(r.codes.includes("HANDOFF_SECTION_ABSENT"), r.codes.join(","));
});

test("AC-E283-2 closed with complete section", () => {
  const plain = closedWith(section());
  assert.equal(plain.status, 0, JSON.stringify(plain.errors));
  const suffixed = closedWith(
    section({ heading: "## 接手步驟（換 session 用）" }).replace("### 已結案", "### 已結案（本波）"),
  );
  assert.equal(suffixed.status, 0, JSON.stringify(suffixed.errors));
  const ascii = closedWith(section({ heading: "## 接手步驟(換 session 用)" }));
  assert.equal(ascii.status, 0, JSON.stringify(ascii.errors));
  for (const st of ["**狀態**：已結案 2026-10-17。", "**狀態:已結案 2026-10-17**", "狀態： 已結案"]) {
    assert.equal(isManifestClosed(manifest({ status: st })), true, st);
    const r = validate(manifest({ status: st, tail: section() }));
    assert.equal(r.status, 0, `${st}: ${JSON.stringify(r.errors)}`);
    const missing = validate(manifest({ status: st }));
    assert.ok(missing.codes.includes("HANDOFF_SECTION_ABSENT"), `${st} must count as closed`);
  }
});

test("AC-E283-3 sub-item absent / duplicate / empty", () => {
  for (const name of MANDATORY) {
    const absent = closedWith(section({ bodies: { [name]: undefined } }));
    assert.equal(absent.status, 2, name);
    const l = errMessages(absent, "HANDOFF_SUBITEM_ABSENT");
    assert.ok(l.length >= 1 && l.some((x) => x.includes(name)), `absent ${name}: ${absent.codes}`);

    const dup = closedWith(section({ extra: `### ${name}\n再一次` }));
    assert.equal(dup.status, 2, name);
    assert.ok(errMessages(dup, "HANDOFF_SUBITEM_DUPLICATE").some((x) => x.includes(name)), `dup ${name}: ${dup.codes}`);

    const empty = closedWith(section({ bodies: { [name]: "\n   \n" } }));
    assert.equal(empty.status, 2, name);
    assert.ok(errMessages(empty, "HANDOFF_SUBITEM_EMPTY").some((x) => x.includes(name)), `empty ${name}: ${empty.codes}`);
  }
});

test("AC-E283-4 background must be 無", () => {
  for (const ok of ["無", "- 無", "* 無", "無。"]) {
    const r = closedWith(section({ bodies: { 進行中的背景工作: ok } }));
    assert.equal(r.status, 0, `${JSON.stringify(ok)}: ${JSON.stringify(r.errors)}`);
  }
  for (const bad of ["監看 e283 信箱", "無\n- 整合分支未刪", "none"]) {
    const r = closedWith(section({ bodies: { 進行中的背景工作: bad } }));
    assert.equal(r.status, 2, JSON.stringify(bad));
    assert.ok(r.codes.includes("HANDOFF_BACKGROUND_NOT_NONE"), `${JSON.stringify(bad)}: ${r.codes}`);
  }
});

test("AC-E283-5 absolute path", () => {
  const hits = ["/Users/x/repo", "/home/user/b", "`/tmp/x/y`", "（/private/var/z）", "C:\\work\\x", "~/lanes/e283"];
  for (const h of hits) {
    const r = closedWith(section({ bodies: { "核對 primary": `在 ${h} 底下` } }));
    assert.equal(r.status, 2, h);
    const l = errMessages(r, "HANDOFF_ABSOLUTE_PATH");
    assert.equal(l.length, 1, `${h}: exactly one per offending line: ${l}`);
    assert.match(l[0], /line \d+/, "names the line number");
    const needle = h.replace(/[`（）]/g, "");
    assert.ok(!r.errors.some((e) => e.message.includes(needle)), `message must not echo the path ${needle}`);
  }
  const two = closedWith(section({ bodies: { "核對 primary": "`/a/b` 與 `/c/d`\n另一行 /x/y/z" } }));
  assert.equal(errMessages(two, "HANDOFF_ABSOLUTE_PATH").length, 2);
  const head = closedWith(section({ extra: "### 備註 /Users/x/y" }));
  assert.ok(head.codes.includes("HANDOFF_ABSOLUTE_PATH"));
  for (const ok of ["../lanes/e283", ".current/history/x", "origin/main", "/teamwork", "https://github.com/a/b"]) {
    const r = closedWith(section({ bodies: { "核對 primary": `見 ${ok}` } }));
    assert.ok(!r.codes.includes("HANDOFF_ABSOLUTE_PATH"), `${ok}: ${r.codes}`);
    assert.equal(r.status, 0, `${ok}: ${JSON.stringify(r.errors)}`);
  }
});

test("CLI: the absolute path is not echoed on stderr", () => {
  const r = cli(["validate", tmpFile("m.md", manifest({ tail: section({ bodies: { "核對 primary": "在 /Users/x/repo 底下" } }) }))]);
  assert.equal(r.status, 2);
  assert.ok(r.stderr.includes("fanout: error: HANDOFF_ABSOLUTE_PATH:"), r.stderr);
  assert.ok(!r.stderr.includes("/Users/x/repo"), r.stderr);
});

test("AC-E283-6 optional and unknown sub-items", () => {
  const extra = "### 裝置\n本機\n\n### 工具\ngit\n\n### 備註\n隨便";
  assert.equal(closedWith(section({ extra })).status, 0);
  assert.equal(closedWith(section({ extra: "### 備註\n隨便" })).status, 0);
  assert.equal(closedWith(section()).status, 0);
});

test("AC-E283-7 duplicate section", () => {
  const r = closedWith(section() + "\n" + section({ heading: "## 接手步驟（第二份）" }));
  assert.equal(r.status, 2);
  assert.ok(r.codes.includes("HANDOFF_SECTION_DUPLICATE"), r.codes.join(","));
});

test("AC-E283-8 not closed is not checked", () => {
  const statuses = [
    "**狀態：結案 2026-10-15。**",
    "**狀態：已合併（PR #1）。**",
    "**狀態：人類核准 2026-10-07；已結案 2026-10-08**",
    "**狀態：人類核准 2026-10-07**",
    null,
  ];
  const badSections = ["", section({ bodies: { 進行中的背景工作: "還有" } }), section({ bodies: { "核對 primary": "/Users/x/y" } }), section({ bodies: { 已結案: undefined } })];
  for (const st of statuses) {
    assert.equal(isManifestClosed(manifest({ status: st })), false, `${st}`);
    const baseline = validate(manifest({ status: st }));
    assert.equal(baseline.status, 0, `${st}: ${JSON.stringify(baseline.errors)}`);
    for (const sec of badSections) {
      const r = validate(manifest({ status: st, tail: sec }));
      assert.equal(r.status, baseline.status, `${st}`);
      assert.deepEqual(r.codes, baseline.codes);
      assert.ok(!r.codes.some((c) => c.startsWith("HANDOFF_")), `${st}: ${r.codes}`);
    }
  }
});

test("AC-E283-8 status line is only read before the first ## heading", () => {
  const text = manifest({ status: null, tail: "## 備註\n**狀態：已結案 2026-10-17。**\n" });
  assert.equal(isManifestClosed(text), false);
  const r = validate(text);
  assert.equal(r.status, 0, JSON.stringify(r.errors));
});

test("AC-E283-9 validate-only", () => {
  const bad = section({ bodies: { 進行中的背景工作: "還有", "核對 primary": "/Users/x/y" } });
  const closedBad = manifest({ tail: bad });
  const open = manifest({ status: OPEN, tail: bad });
  const specFile = tmpFile(
    "spec.md",
    "# x\n\n## Cut\n\n| id | desc | depends_on | est. files | touches |\n|---|---|---|---|---|\n| T-X-01 | x | none | 1 | `tools/a.ts` |\n",
  );
  const pathsFile = tmpFile("paths.txt", "tools/a.ts\nREADME.md\n");
  const c = tmpFile("m.md", closedBad);
  const o = tmpFile("m.md", open);
  const runs = (m) => [
    runRender([m, "a", "--summary", "s", "--reading", "r"]),
    runCheck([m, "a", "--repo", ROOT]),
    runCheck(["--cut", m, "a", specFile]),
    runOwners([m, "--paths", pathsFile]),
  ];
  const rc = runs(c);
  const ro = runs(o);
  for (let i = 0; i < rc.length; i++) {
    assert.equal(rc[i].exitCode, ro[i].exitCode, `cmd ${i}`);
    assert.ok(!rc[i].stderr.includes("HANDOFF_"), `cmd ${i}: ${rc[i].stderr}`);
    assert.ok(!rc[i].stdout.includes("HANDOFF_"));
  }
  const cliC = cli(["render", c, "a", "--summary", "s", "--reading", "r"]);
  const cliO = cli(["render", o, "a", "--summary", "s", "--reading", "r"]);
  assert.equal(cliC.status, cliO.status, cliC.stderr);
  assert.equal(cliC.status, rc[0].exitCode);
  assert.ok(!cliC.stderr.includes("HANDOFF_") && !cliC.stdout.includes("HANDOFF_"));
  assert.equal(validate(closedBad).status, 2);
  assert.equal(validate(open).status, 0);
});

test("AC-E283-10 reported with other errors", () => {
  const r = validate(manifest({ decisions: ["| 13 Oct | 人類 | 開波 | s |"] }));
  assert.equal(r.status, 2);
  assert.ok(r.codes.includes("HANDOFF_SECTION_ABSENT"), r.codes.join(","));
  assert.ok(r.codes.some((c) => c !== "HANDOFF_SECTION_ABSENT"), `a decisions error is also reported: ${r.codes}`);
});

test("CLI spawn budget: at most 6 child processes in this file", () => {
  assert.ok(spawned <= 6, `spawned ${spawned}`);
});
