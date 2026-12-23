import { test } from "node:test";
import assert from "node:assert/strict";
import { validateManifest } from "../dist/tools/fanout-manifest.js";

const CODE = "HANDOFF_ABSOLUTE_PATH";

function closedManifest(body) {
  return [
    "# Fan-out: fixture",
    "base: abc1234    integration branch: integ/fx",
    "mailbox: ../lanes/_mailbox",
    "",
    "**狀態：已結案 2026-10-17。**",
    "",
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
    "| 2026-10-13 | 人類 | 開波 | s |",
    "",
    "## 接手步驟",
    "### 核對 primary",
    body,
    "### 已結案",
    "- e332",
    "### 待人類決定",
    "- 無",
    "### 進行中的背景工作",
    "無",
    "",
  ].join("\n");
}

const lineOf = (text, line) => text.split("\n").indexOf(line) + 1;
const pathErrors = (text) => validateManifest(text).errors.filter((e) => e.code === CODE);

test("fixture sanity: the closed manifest with a plain body validates clean", () => {
  assert.deepEqual(validateManifest(closedManifest("- git status 乾淨")).errors, []);
});

test("new boundaries and forms", () => {
  const probes = [
    "- 見 **/Users/x/y**",
    "- path:/home/user/r",
    "- a,/srv/a/b",
    "- | /opt/a/b |",
    "- |/opt/a/b|",
    "- file:///Users/x/y",
    "- $HOME/lanes/e1",
    "- ${HOME}/lanes/e1",
    "- \\\\server\\share\\x",
  ];
  const text = closedManifest(probes.join("\n"));
  const errs = pathErrors(text);
  assert.equal(errs.length, probes.length, `one error per offending line: ${errs.map((e) => e.message).join(" | ")}`);
  for (const p of probes) {
    const n = lineOf(text, p);
    assert.ok(n > 0);
    assert.equal(errs.filter((e) => e.message.includes(`line ${n} `)).length, 1, `${p} is reported on line ${n}`);
  }
  for (const needle of ["/Users/x/y", "/home/user/r", "/srv/a/b", "/opt/a/b", "file:///", "$HOME", "${HOME}", "\\\\server", "server\\share"]) {
    assert.ok(!errs.some((e) => e.message.includes(needle)), `message must not contain ${needle}`);
  }
  for (const p of probes) assert.equal(pathErrors(closedManifest(p)).length, 1, p);
});

test("non-hits", () => {
  const clean = [
    "- ~10/17",
    "- （~10/17）",
    "- 約 ~10/17 完成",
    "- tools/**/a/b",
    "- https://github.com/a/b",
    "- |https://x.y/a/b|",
    "- 10:30",
    "- a,b/c/d",
    "- |origin/main|",
    "- ../lanes/e1",
    "- /teamwork",
    "- //cdn.example/a/b",
  ];
  for (const c of clean) {
    assert.deepEqual(pathErrors(closedManifest(c)), [], c);
  }
  assert.deepEqual(validateManifest(closedManifest(clean.join("\n"))).errors, []);
});

test("the earlier hit and non-hit sets are unchanged", () => {
  for (const h of ["/Users/x/repo", "/home/user/b", "`/tmp/x/y`", "（/private/var/z）", "C:\\work\\x", "~/lanes/e283", "~user/x"]) {
    assert.equal(pathErrors(closedManifest(`- 在 ${h} 底下`)).length, 1, h);
  }
  for (const ok of ["../lanes/e283", ".current/history/x", "origin/main", "/teamwork", "https://github.com/a/b"]) {
    assert.deepEqual(pathErrors(closedManifest(`- 見 ${ok}`)), [], ok);
  }
});
