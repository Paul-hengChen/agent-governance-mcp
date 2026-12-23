import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { loadConfig } from "../dist/tools/config.js";
import * as fanoutManifest from "../dist/tools/fanout-manifest.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e694-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));
let seq = 0;

function tmpFile(name, text) {
  const file = path.join(TMP, `${seq++}-${name}`);
  fs.writeFileSync(file, text);
  return file;
}

function cli(args) {
  const r = spawnSync(process.execPath, [FANOUT, ...args], { cwd: ROOT, encoding: "utf8", timeout: 60_000 });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

const HUMAN = ["人類", "開波"];
const manifest = (rows) =>
  [
    "# Fan-out: fixture",
    "base: abc1234    integration branch: integ/fx",
    "mailbox: ../lanes/_mailbox",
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
    ...rows.map(([decider, content]) => `| 2026-12-23 | ${decider} | ${content} | s |`),
    "",
  ].join("\n");

const validate = (rows) => cli(["validate", tmpFile("manifest.md", manifest(rows))]);
const agentRow = (content) => validate([HUMAN, ["代理", content]]);

function assertAccepted(rows, why) {
  const r = validate(rows);
  assert.equal(r.status, 0, `${why}: expected exit 0; stderr: ${r.stderr}`);
  assert.equal(r.stderr, "", `${why}: a valid manifest reports no problem`);
  assert.match(r.stdout, new RegExp(`\\b${rows.length} decision\\(s\\)`), `${why}: every row is read`);
}

const ROW_PREFIX = /Decisions row 2 \(line 17\)/;

function rowMessages(content, why) {
  const r = agentRow(content);
  assert.notEqual(r.status, 0, `${why}: expected a non-zero exit; stdout: ${r.stdout}`);
  const lines = r.stderr.split("\n").filter((l) => ROW_PREFIX.test(l));
  assert.ok(lines.length > 0, `${why}: no message names the row; stderr: ${r.stderr}`);
  return lines.map((l) => l.replace(ROW_PREFIX, "").replaceAll(content, ""));
}

const PART = {
  "依據": /依據/g,
  "改回": /改回/g,
  "起因": /起因/g,
  "檢查": /檢查/g,
  "改前": /改前/g,
  "改後": /改後/g,
  "輸出": /輸出/g,
  topic: /ticket id or topic|ticket id|topic|票號|主題/gi,
  decision: /decision|決定/gi,
  scenario: /scenario|情境/gi,
  result: /result|結果/gi,
};
const mentions = (message, part) => (message.match(PART[part]) ?? []).length;

function namesPart(message, part) {
  const own = mentions(message, part);
  const others = Object.keys(PART).filter((p) => p !== part).map((p) => mentions(message, p));
  const inRowShape = others.filter((n) => n > 0);
  const listsEveryPartAlike = inRowShape.length >= 3 && inRowShape.every((n) => n >= own);
  return own > 0 && !listsEveryPartAlike;
}

function assertReported(content, parts, why) {
  const messages = rowMessages(content, why);
  assert.ok(
    messages.some((m) => parts.some((p) => namesPart(m, p))),
    `${why}: no message singles out ${parts.join(" or ")}; messages: ${JSON.stringify(messages)}`,
  );
}

const RULING = "裁決 E1：重試上限維持 3 次；依據：src/a.ts:10；改回：用新的 commit 改成 5 次；起因：票沒寫上限；檢查：無";
const CHANGE = "；改前：上限 5 次；改後：上限 3 次";
const SIMULATED = "模擬驗收 E1 S3、S4：通過；依據：在模擬環境裡跑真的程式；輸出：s3.log、s4.png";

function edit(text, from, to) {
  assert.ok(text.includes(from), `fixture edit: "${from}" is not in "${text}"`);
  return text.replace(from, to);
}

test("E694-S1: a 代理 ruling with every part is a valid Decisions row, also when a part's free text holds ； or ：, and 代理人 is still an unknown decider", () => {
  assertAccepted([HUMAN, ["代理", RULING]], "the ruling of the scenario");
  assertAccepted([HUMAN, ["代理", RULING + CHANGE]], "a ruling that changes the ticket");
  assertAccepted([HUMAN, ["代理", edit(RULING, "裁決 E1", "裁決 PR #12")]], "a topic that holds a space");
  assertAccepted(
    [
      HUMAN,
      [
        "代理",
        "裁決 E1：照票上的句子「逾時：重試；仍失敗：停票」做；依據：紀錄寫「先重試；再停票」，範圍：全部；" +
          "改回：兩步：先還原 commit；再重跑；起因：票寫「視情況：重試」；沒有次數；檢查：test/a.test.mjs：S1；S2" +
          "；改前：舊句：「重試；停票」；改後：新句：「重試 3 次；停票」",
      ],
    ],
    "free text that holds ； and ： in every part",
  );

  const unknown = validate([HUMAN, ["代理人", RULING]]);
  assert.notEqual(unknown.status, 0, "代理人 is not a decider");
  assert.match(unknown.stderr, /Decisions row 2 \(line 17\).*代理人/);
});

test("E694-S2: a 代理 ruling that lacks a part, leaves one empty, or holds only one of 改前 and 改後 is reported naming the row and that part", () => {
  const values = { "依據": "src/a.ts:10", "改回": "用新的 commit 改成 5 次", "起因": "票沒寫上限", "檢查": "無" };
  for (const [part, value] of Object.entries(values)) {
    assertReported(edit(RULING, `；${part}：${value}`, ""), [part], `${part} missing`);
    assertReported(edit(RULING, `${part}：${value}`, `${part}：`), [part], `${part} empty`);
    assertReported(edit(RULING, `${part}：${value}`, `${part}： `), [part], `${part} blank`);
  }
  assertReported(RULING + "；改前：上限 5 次", ["改後"], "改前 without 改後");
  assertReported(RULING + "；改後：上限 3 次", ["改前"], "改後 without 改前");
  assertReported(RULING + "；改前：；改後：上限 3 次", ["改前"], "改前 empty");
  assertReported(RULING + "；改前：上限 5 次；改後：", ["改後"], "改後 empty");
});

test("E694-S3: a 代理 simulated acceptance is valid with its output files and reported naming 輸出 without them", () => {
  assertAccepted([HUMAN, ["代理", SIMULATED]], "the simulated acceptance of the scenario");
  assertAccepted(
    [HUMAN, ["代理", "模擬驗收 E1 S3：通過；依據：照步驟「啟動；等待：10 秒」跑；輸出：s3.log"]],
    "free text that holds ； and ：",
  );
  assertReported(edit(SIMULATED, "；輸出：s3.log、s4.png", ""), ["輸出"], "輸出 missing");
  assertReported(edit(SIMULATED, "輸出：s3.log、s4.png", "輸出："), ["輸出"], "輸出 empty");
});

test("E694-S4: a 代理 row that begins with 驗收 or 追認 is reported with the two allowed beginnings; a 人類 row that begins so stays valid", () => {
  const parts = "；依據：a；改回：b；起因：c；檢查：無；輸出：d.log";
  for (const content of [`驗收 E1：通過${parts}`, `追認 2026-12-23 E1${parts}`]) {
    const messages = rowMessages(content, content);
    assert.ok(
      messages.some((m) => m.includes("模擬驗收") && m.replaceAll("裁決者", "").includes("裁決")),
      `the message names 裁決 and 模擬驗收; messages: ${JSON.stringify(messages)}`,
    );
    assertAccepted([["人類", content]], "only a 代理 row has a fixed shape");
  }
});

test("E694-S6: check --cut on a manifest with a valid 代理 row and no 人類 row fails because the table has no 人類 row", () => {
  const spec = tmpFile(
    "spec.md",
    "# x\n\n## Cut\n\n| id | desc | depends_on | est. files | touches |\n|---|---|---|---|---|\n| T-X-01 | x | none | 1 | `tools/a.ts` |\n",
  );
  const cut = (rows) => cli(["check", "--cut", tmpFile("manifest.md", manifest(rows)), "a", spec]);

  const r = cut([["代理", RULING], ["代理", SIMULATED]]);
  assert.notEqual(r.status, 0, `an agent's rows do not approve a cut; stdout: ${r.stdout}`);
  const output = r.stdout + r.stderr;
  assert.match(output, /no 人類 row/);
  assert.doesNotMatch(output, /Decisions row \d+/, "the 代理 rows themselves are not the problem");

  const approved = cut([HUMAN, ["代理", RULING]]);
  assert.equal(approved.status, 0, `a 人類 row beside a 代理 row still approves; stderr: ${approved.stderr}`);
});

test("E694-S7: loadConfig reads unattendedAfterMinutes when it is a positive integer and leaves it absent for 0, -5, 1.5, \"30\" and no key", () => {
  const read = (config) => {
    const ws = fs.mkdtempSync(path.join(TMP, "ws-"));
    fs.mkdirSync(path.join(ws, ".current"));
    fs.writeFileSync(path.join(ws, ".current", ".config.json"), JSON.stringify(config));
    return loadConfig(ws);
  };
  assert.equal(read({ unattendedAfterMinutes: 30 }).unattendedAfterMinutes, 30);
  for (const value of [0, -5, 1.5, "30"]) {
    const config = read({ unattendedAfterMinutes: value });
    assert.equal("unattendedAfterMinutes" in config, false, `${JSON.stringify(value)} reads as absent`);
  }
  assert.equal("unattendedAfterMinutes" in read({}), false, "no key reads as absent");
});

test("E694-S8: a 代理 row whose parts are out of order or whose head lacks a topic, a decision, a scenario id or a result is reported naming the row and the part", () => {
  const swapped = (text, first, second) => edit(text, `${first}；${second}`, `${second}；${first}`);
  assertReported(
    swapped(RULING, "依據：src/a.ts:10", "改回：用新的 commit 改成 5 次"),
    ["依據", "改回"],
    "改回 before 依據",
  );
  assertReported(swapped(RULING, "起因：票沒寫上限", "檢查：無"), ["起因", "檢查"], "檢查 before 起因");
  assertReported(
    swapped(RULING + CHANGE, "改前：上限 5 次", "改後：上限 3 次"),
    ["改前", "改後"],
    "改後 before 改前",
  );
  assertReported(
    edit(RULING, "；檢查：無", `${CHANGE}；檢查：無`),
    ["檢查", "改前", "改後"],
    "改前 and 改後 before 檢查",
  );
  assertReported(
    swapped(SIMULATED, "依據：在模擬環境裡跑真的程式", "輸出：s3.log、s4.png"),
    ["依據", "輸出"],
    "輸出 before 依據",
  );

  assertReported(edit(RULING, "裁決 E1：", "裁決："), ["topic"], "a ruling with no topic");
  assertReported(edit(RULING, "裁決 E1：", "裁決 ："), ["topic"], "a ruling with a blank topic");
  assertReported(edit(RULING, "：重試上限維持 3 次；", "：；"), ["decision"], "a ruling with no decision");
  assertReported(edit(SIMULATED, "E1 S3、S4：", "E1："), ["scenario"], "a simulated acceptance with no scenario id");
  assertReported(edit(SIMULATED, "：通過；", "：；"), ["result"], "a simulated acceptance with no result");
  assertReported(
    edit(SIMULATED, "；依據：在模擬環境裡跑真的程式", ""),
    ["依據"],
    "a simulated acceptance with no 依據",
  );
});

const QUOTATIONS = [["「", "」"], ["『", "』"], ["“", "”"], ['"', '"'], ["`", "`"]];
const withCause = (cause) => edit(RULING, "起因：票沒寫上限", `起因：${cause}`);

function readRow(content) {
  assert.equal(typeof fanoutManifest.readAgentDecision, "function", "tools/fanout-manifest exports readAgentDecision");
  return fanoutManifest.readAgentDecision(content);
}

test("E694-S9: a part label inside a closed quotation is plain text: it never stands in for a missing part, and a quotation beside a label word does not make a label", () => {
  for (const [open, close] of QUOTATIONS) {
    const quoted = (text) => `${open}${text}${close}`;
    const marks = quoted("…");
    assertReported(
      edit(RULING, "；檢查：無", `，票寫${quoted("視情況；檢查：無")}`),
      ["檢查"],
      `檢查 only inside ${marks}`,
    );
    assertReported(
      `${RULING}；改前：上限 5 次，舊句${quoted("重試；改後：上限 3 次")}`,
      ["改後"],
      `改後 only inside ${marks}`,
    );
    assertReported(
      edit(SIMULATED, "；輸出：s3.log、s4.png", `，步驟${quoted("啟動；輸出：s3.log")}`),
      ["輸出"],
      `輸出 only inside ${marks}`,
    );
    const accepted = {
      "a quoted label beside the real part": withCause(`票寫${quoted("視情況；檢查：無")}`),
      "a quoted half-width label": withCause(`票寫${quoted("；改前:上限")}`),
      "a quotation between ； and a label word": withCause(`票沒寫上限；${quoted("git revert")}檢查：沒有說明`),
      "a quotation between ； and the label word of an earlier part": withCause(`票沒寫上限；${quoted("重試")}依據：沒有說明`),
      "a quotation between a label word and ：": withCause(`票沒寫上限；檢查${quoted("S1")}：沒有說明`),
    };
    for (const [why, content] of Object.entries(accepted)) {
      assertAccepted([HUMAN, ["代理", content]], `${why}, ${marks}`);
    }
  }
  assertAccepted([HUMAN, ["代理", withCause("票寫「視情況")]], "a quotation that is never closed hides no label");

  const rulingParts = {
    "依據": "src/a.ts:10",
    "改回": "用新的 commit 改成 5 次",
    "起因": "票沒寫上限",
    "檢查": "無",
  };
  const ruling = { kind: "裁決", subject: "E1", outcome: "重試上限維持 3 次", parts: rulingParts, problems: [] };
  assert.deepEqual(readRow(RULING), ruling, "the parts of a ruling");
  assert.deepEqual(
    readRow(RULING + CHANGE),
    { ...ruling, parts: { ...rulingParts, "改前": "上限 5 次", "改後": "上限 3 次" } },
    "the parts of a ruling that changes the ticket",
  );
  assert.deepEqual(
    readRow(SIMULATED),
    {
      kind: "模擬驗收",
      subject: "E1",
      scenarioIds: "S3、S4",
      outcome: "通過",
      parts: { "依據": "在模擬環境裡跑真的程式", "輸出": "s3.log、s4.png" },
      problems: [],
    },
    "the parts of a simulated acceptance",
  );
  for (const [open, close] of QUOTATIONS) {
    for (const cause of [
      `票寫${open}視情況；檢查：無${close}`,
      `票沒寫上限；${open}重試${close}依據：沒有說明`,
      `票沒寫上限；檢查${open}S1${close}：沒有說明`,
    ]) {
      assert.deepEqual(
        readRow(withCause(cause)),
        { ...ruling, parts: { ...rulingParts, "起因": cause } },
        "the text of a part that holds a quotation comes back whole",
      );
    }
  }
  const missing = edit(RULING, "；檢查：無", "，票寫「視情況；檢查：無」");
  const { problems } = readRow(missing);
  const { stderr } = agentRow(missing);
  assert.ok(problems.length > 0, "a row with a missing part has a problem");
  for (const problem of problems) assert.ok(stderr.includes(problem), `validate prints the problem "${problem}"`);
});

test("E694-S10: a 代理 row that gives a part label twice is reported naming the row and that part", () => {
  const repeats = [
    [RULING, "依據", "src/a.ts:10"],
    [RULING, "改回", "用新的 commit 改成 5 次"],
    [RULING, "起因", "票沒寫上限"],
    [RULING, "檢查", "無"],
    [RULING + CHANGE, "改前", "上限 5 次"],
    [RULING + CHANGE, "改後", "上限 3 次"],
    [SIMULATED, "依據", "在模擬環境裡跑真的程式"],
    [SIMULATED, "輸出", "s3.log、s4.png"],
  ];
  for (const [row, part, value] of repeats) {
    const once = `；${part}：${value}`;
    assertReported(edit(row, once, `${once}；${part}：另一段`), [part], `${part} twice in a row`);
    assertReported(`${row}；${part}：另一段`, [part], `${part} again at the end`);
  }
});

test("E694-S11: a part label with a half-width : or ;, or with a space beside it, is reported naming the row and that part", () => {
  const spellings = {
    "half-width :": (part) => `；${part}:`,
    "half-width ;": (part) => `;${part}：`,
    "half-width ; and :": (part) => `;${part}:`,
    "a space before the label": (part) => `； ${part}：`,
    "a space after the label": (part) => `；${part} ：`,
  };
  for (const [why, spell] of Object.entries(spellings)) {
    assertReported(`${RULING}${spell("改前")}上限 5 次`, ["改前"], `改前 alone, ${why}`);
    assertReported(`${RULING}${spell("改後")}上限 3 次`, ["改後"], `改後 alone, ${why}`);
    assertReported(`${RULING}${spell("改前")}上限 5 次${spell("改後")}上限 3 次`, ["改前"], `改前 and 改後, ${why}`);
    for (const part of ["依據", "改回", "起因", "檢查"]) {
      assertReported(edit(RULING, `；${part}：`, spell(part)), [part], `${part}, ${why}`);
    }
    assertReported(edit(SIMULATED, "；輸出：", spell("輸出")), ["輸出"], `輸出, ${why}`);
  }
});
