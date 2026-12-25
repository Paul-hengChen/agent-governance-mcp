import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const OPUS = "claude-opus-5-6";
const HAIKU = "claude-haiku-4-5";
const load = () => import("../scripts/usage-report.mjs");

function sandbox(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e721-parts-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspace = path.join(root, "my-repo");
  const projectsDir = path.join(root, "projects");
  fs.mkdirSync(workspace);
  fs.mkdirSync(projectsDir);
  return { root, workspace, projectsDir };
}

function writeLines(file, lines) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lines.map((line) => `${JSON.stringify(line)}\n`).join(""));
}

function writeSession(projectsDir, directory, id, lines) {
  const folder = path.join(projectsDir, directory.replace(/[^A-Za-z0-9]/g, "-"));
  writeLines(path.join(folder, `${id}.jsonl`), lines);
  return path.join(folder, id, "subagents");
}

function request(cwd, id, timestamp, model, usage) {
  return { type: "assistant", cwd, timestamp, message: { id, model, role: "assistant", usage } };
}

function usage(input, write, hour, read, output) {
  return {
    input_tokens: input,
    cache_creation_input_tokens: write,
    cache_read_input_tokens: read,
    output_tokens: output,
    cache_creation: { ephemeral_5m_input_tokens: write - hour, ephemeral_1h_input_tokens: hour },
  };
}

function figures(requests, input, cacheWrite, cacheWrite1h, cacheRead, output) {
  return { requests, input, cacheWrite, cacheWrite1h, cacheRead, output };
}

const rowKey = (row) => [row.kind, row.part, row.type, row.source, row.model].join(" ");
const sorted = (rows) => [...rows].sort((a, b) => (rowKey(a) < rowKey(b) ? -1 : 1));

test("S5: subagents are counted under their session by type and model, apart from its own requests", async (t) => {
  const { buildReport } = await load();
  const { root, workspace, projectsDir } = sandbox(t);
  const subagents = writeSession(projectsDir, workspace, "cccccccc-0000-4000-8000-000000000001", [
    request(workspace, "msg_main", "2026-12-25T10:00:00.000Z", OPUS, usage(1, 200, 150, 3000, 40)),
  ]);
  const elsewhere = path.join(root, "scratch");
  writeLines(path.join(subagents, "agent-a1.jsonl"), [
    request(elsewhere, "msg_a1", "2026-12-25T10:01:00.000Z", OPUS, usage(2, 10, 6, 100, 7)),
    request(elsewhere, "msg_a2", "2026-12-25T10:02:00.000Z", OPUS, usage(3, 20, 7, 300, 8)),
    request(elsewhere, "msg_a3", "2026-12-25T10:03:00.000Z", HAIKU, usage(5, 40, 9, 700, 11)),
  ]);
  fs.writeFileSync(path.join(subagents, "agent-a1.meta.json"), JSON.stringify({ agentType: "pm" }));
  writeLines(path.join(subagents, "agent-b2.jsonl"), [
    request(workspace, "msg_b1", "2026-12-25T10:04:00.000Z", HAIKU, usage(11, 80, 13, 1500, 17)),
  ]);
  fs.writeFileSync(path.join(subagents, "agent-b2.meta.json"), JSON.stringify({ agentType: "pm" }));
  writeLines(path.join(subagents, "agent-c3.jsonl"), [
    request(workspace, "msg_c1", "2026-12-25T10:05:00.000Z", HAIKU, {
      input_tokens: "19",
      cache_creation_input_tokens: 160,
      cache_read_input_tokens: 3100,
      output_tokens: 23,
    }),
  ]);

  const report = await buildReport({ workspace, projectsDir });

  assert.equal(report.sessions.length, 1);
  const [session] = report.sessions;
  const main = figures(1, 1, 200, 150, 3000, 40);
  const pmOpus = figures(2, 5, 30, 13, 400, 15);
  const pmHaiku = figures(2, 16, 120, 22, 2200, 28);
  const unknown = figures(1, 0, 160, 0, 3100, 23);
  assert.deepEqual(sorted(session.subagents), sorted([
    { type: "pm", model: OPUS, count: 1, ...pmOpus },
    { type: "pm", model: HAIKU, count: 2, ...pmHaiku },
    { type: "unknown", model: HAIKU, count: 1, ...unknown },
  ]));
  assert.deepEqual(session.main, [{ model: OPUS, ...main }]);
  assert.equal(session.firstContext, 3201);
  assert.equal(session.largestContext, 3201);
  assert.equal(session.first, "2026-12-25T10:00:00.000Z");
  assert.equal(session.last, "2026-12-25T10:05:00.000Z");
  assert.deepEqual(sorted(report.totals), sorted([
    { kind: "other", part: "main", model: OPUS, count: 1, ...main },
    { kind: "other", part: "pm", model: OPUS, count: 1, ...pmOpus },
    { kind: "other", part: "pm", model: HAIKU, count: 2, ...pmHaiku },
    { kind: "other", part: "unknown", model: HAIKU, count: 1, ...unknown },
  ]));
  assert.deepEqual(report.total, figures(6, 22, 510, 185, 8700, 106));
  assert.deepEqual(report.leftOut, { files: 0, lines: 0 });
});

test("S6: only a request at or after the start and before the end of the range counts", async (t) => {
  const { buildReport } = await load();
  const { workspace, projectsDir } = sandbox(t);
  const subagents = writeSession(projectsDir, workspace, "dddddddd-0000-4000-8000-000000000001", [
    request(workspace, "msg_before", "2026-12-25T09:59:59.999Z", HAIKU, usage(100, 1000, 500, 90000, 600)),
    request(workspace, "msg_start", "2026-12-25T10:00:00.000Z", OPUS, usage(2, 300, 200, 5000, 40)),
    request(workspace, "msg_inside", "2026-12-25T11:59:59.999Z", OPUS, usage(4, 100, 30, 7000, 50)),
    request(workspace, "msg_end", "2026-12-25T12:00:00.000Z", OPUS, usage(200, 2000, 900, 80000, 700)),
    request(workspace, "msg_after", "2026-12-25T13:00:00.000Z", OPUS, usage(400, 4000, 1100, 70000, 800)),
  ]);
  writeLines(path.join(subagents, "agent-a1.jsonl"), [
    request(workspace, "msg_sub_before", "2026-12-25T09:30:00.000Z", OPUS, usage(1, 1, 1, 1, 1)),
    request(workspace, "msg_sub_after", "2026-12-25T12:30:00.000Z", OPUS, usage(1, 1, 1, 1, 1)),
  ]);
  fs.writeFileSync(path.join(subagents, "agent-a1.meta.json"), JSON.stringify({ agentType: "pm" }));
  writeSession(projectsDir, workspace, "eeeeeeee-0000-4000-8000-000000000002", [
    request(workspace, "msg_other_before", "2026-12-25T08:00:00.000Z", OPUS, usage(1, 1, 1, 1, 1)),
    request(workspace, "msg_other_after", "2026-12-25T14:00:00.000Z", OPUS, usage(1, 1, 1, 1, 1)),
  ]);

  const report = await buildReport({
    workspace,
    projectsDir,
    since: "2026-12-25T10:00:00Z",
    until: "2026-12-25T20:00:00+08:00",
  });

  const counted = figures(2, 6, 400, 230, 12000, 90);
  assert.deepEqual(report.sessions, [
    {
      kind: "other",
      name: ".",
      id: "dddddddd",
      first: "2026-12-25T10:00:00.000Z",
      last: "2026-12-25T11:59:59.999Z",
      firstContext: 5302,
      largestContext: 7104,
      main: [{ model: OPUS, ...counted }],
      subagents: [],
      calls: [],
    },
  ]);
  assert.deepEqual(report.totals, [{ kind: "other", part: "main", model: OPUS, count: 1, ...counted }]);
  assert.deepEqual(report.total, counted);
  assert.equal(report.since, "2026-12-25T10:00:00.000Z");
  assert.equal(report.until, "2026-12-25T12:00:00.000Z");
});

function callLine(uuid, parentUuid, timestamp, attachment) {
  return {
    type: attachment ? "attachment" : "user",
    uuid,
    parentUuid,
    timestamp,
    ...(attachment
      ? { attachment: { type: "model_call", source: "compact", ...attachment } }
      : { message: { role: "user", content: "what was sent" } }),
  };
}

test("S11: a request that compacts a conversation is a part of its own under its session", async (t) => {
  const { buildReport } = await load();
  const { workspace, projectsDir } = sandbox(t);
  const subagents = writeSession(projectsDir, workspace, "ffffffff-0000-4000-8000-000000000001", [
    {
      type: "user",
      cwd: workspace,
      timestamp: "2026-12-25T08:59:00.000Z",
      message: { role: "user", content: "<command-name>/mcp__agent-governance-mcp__conductor</command-name>" },
    },
    request(workspace, "msg_early", "2026-12-25T09:00:00.000Z", OPUS, usage(1, 200, 90, 3000, 40)),
    request(workspace, "msg_late", "2026-12-25T12:00:00.000Z", OPUS, usage(2, 300, 80, 4000, 50)),
  ]);
  const firstUsage = usage(5000, 11, 7, 300000, 7000);
  writeLines(path.join(subagents, "model-calls", "calls.jsonl.record"), [
    callLine("sent-1", null, "2026-12-25T10:00:00.000Z", { sent: { model: OPUS } }),
    callLine("sent-2", null, "2026-12-25T10:01:00.000Z", { sent: { model: HAIKU } }),
    callLine("user-1", "sent-1", "2026-12-25T10:02:00.000Z"),
    callLine("user-2", "sent-2", "2026-12-25T10:03:00.000Z"),
    callLine("came-1", "user-1", "2026-12-25T10:10:00.000Z", { came: { requestId: "req_1", usage: firstUsage } }),
    callLine("came-2", "user-2", "2026-12-25T10:20:00.000Z", { came: { requestId: "req_2", usage: usage(600, 23, 13, 50000, 800) } }),
    callLine("sent-3", null, "2026-12-25T10:30:00.000Z", { sent: { model: OPUS } }),
    callLine("user-3", "sent-3", "2026-12-25T10:31:00.000Z"),
    callLine("came-3", "user-3", "2026-12-25T10:32:00.000Z", { came: { requestId: "req_3" } }),
    callLine("user-4", "sent-4", "2026-12-25T10:40:00.000Z"),
    callLine("came-4", "user-4", "2026-12-25T10:41:00.000Z", { came: { requestId: "req_4", usage: usage(70, 37, 17, 6000, 90) } }),
    callLine("came-5", "user-1", "2026-12-25T10:50:00.000Z", { came: { requestId: "req_1", usage: firstUsage } }),
  ]);
  const first = figures(1, 5000, 11, 7, 300000, 7000);
  const second = figures(1, 600, 23, 13, 50000, 800);
  const noSentLine = figures(1, 70, 37, 17, 6000, 90);
  const main = figures(2, 3, 500, 170, 7000, 90);

  const report = await buildReport({ workspace, projectsDir });

  assert.equal(report.sessions.length, 1);
  const [session] = report.sessions;
  assert.deepEqual(sorted(session.calls), sorted([
    { source: "compact", model: OPUS, ...first },
    { source: "compact", model: HAIKU, ...second },
    { source: "compact", model: "unknown", ...noSentLine },
  ]));
  assert.deepEqual(session.main, [{ model: OPUS, ...main }]);
  assert.equal(session.firstContext, 3201);
  assert.equal(session.largestContext, 4302);
  assert.deepEqual(session.subagents, []);
  assert.deepEqual(sorted(report.totals), sorted([
    { kind: "conductor", part: "main", model: OPUS, count: 1, ...main },
    { kind: "conductor", part: "call:compact", model: OPUS, count: 1, ...first },
    { kind: "conductor", part: "call:compact", model: HAIKU, count: 1, ...second },
    { kind: "conductor", part: "call:compact", model: "unknown", count: 1, ...noSentLine },
  ]));
  assert.deepEqual(report.total, figures(5, 5673, 571, 207, 363000, 7980));

  const ranged = await buildReport({
    workspace,
    projectsDir,
    since: "2026-12-25T10:15:00Z",
    until: "2026-12-25T10:25:00Z",
  });

  assert.deepEqual(ranged.sessions, [
    {
      kind: "conductor",
      name: ".",
      id: "ffffffff",
      first: "2026-12-25T10:20:00.000Z",
      last: "2026-12-25T10:20:00.000Z",
      firstContext: null,
      largestContext: null,
      main: [],
      subagents: [],
      calls: [{ source: "compact", model: HAIKU, ...second }],
    },
  ]);
  assert.deepEqual(ranged.totals, [{ kind: "conductor", part: "call:compact", model: HAIKU, count: 1, ...second }]);
  assert.deepEqual(ranged.total, second);
});
