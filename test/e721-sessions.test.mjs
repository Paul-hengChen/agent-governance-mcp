import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { PROMPT_REGISTRY } from "../dist/tools/registry.js";

const OPUS = "claude-opus-5-6";
const load = () => import("../scripts/usage-report.mjs");

function sandbox(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e721-sessions-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspace = path.join(root, "my-repo");
  const projectsDir = path.join(root, "projects");
  fs.mkdirSync(workspace);
  fs.mkdirSync(projectsDir);
  return { root, workspace, projectsDir };
}

function writeSession(projectsDir, directory, id, lines) {
  const folder = path.join(projectsDir, directory.replace(/[^A-Za-z0-9]/g, "-"));
  fs.mkdirSync(folder, { recursive: true });
  const text = lines.map((line) => (typeof line === "string" ? line : JSON.stringify(line))).join("\n");
  fs.writeFileSync(path.join(folder, `${id}.jsonl`), `${text}\n`);
}

function request(cwd, id, timestamp, usage, model = OPUS) {
  return {
    type: "assistant",
    cwd,
    timestamp,
    message: {
      id,
      model,
      role: "assistant",
      usage: {
        input_tokens: usage.input ?? 0,
        cache_creation_input_tokens: usage.write ?? 0,
        cache_read_input_tokens: usage.read ?? 0,
        output_tokens: usage.output ?? 0,
        cache_creation: { ephemeral_5m_input_tokens: (usage.write ?? 0) - (usage.hour ?? 0), ephemeral_1h_input_tokens: usage.hour ?? 0 },
      },
    },
  };
}

function userLine(cwd, content) {
  return { type: "user", cwd, timestamp: "2026-12-25T09:00:00.000Z", message: { role: "user", content } };
}

const command = (name) => `<command-message>started</command-message>\n<command-name>${name}</command-name>`;

test("S1: a request on several lines is counted once, and only a request adds figures", async (t) => {
  const { buildReport } = await load();
  const { workspace, projectsDir } = sandbox(t);
  const first = { input: 3, write: 1000, hour: 400, read: 20000, output: 70 };
  const second = { input: 5, write: 60, hour: 10, read: 30000, output: 900 };
  writeSession(projectsDir, workspace, "11111111-aaaa-4aaa-8aaa-000000000001", [
    request(workspace, "msg_first", "2026-12-25T10:00:00.000Z", first),
    request(workspace, "msg_first", "2026-12-25T10:00:01.000Z", first),
    request(workspace, "synthetic-1", "2026-12-25T10:00:02.000Z", {}, "<synthetic>"),
    "this line is no JSON",
    { type: "assistant", cwd: workspace, timestamp: "2026-12-25T10:00:03.000Z", message: { id: "msg_no_usage", model: OPUS } },
    request(workspace, "msg_second", "2026-12-25T10:00:04.000Z", second),
    request(workspace, "msg_first", "2026-12-25T10:00:05.000Z", { ...first, output: 71 }),
  ]);

  const report = await buildReport({ workspace, projectsDir });

  assert.equal(report.sessions.length, 1);
  const [session] = report.sessions;
  const figures = { requests: 2, input: 8, cacheWrite: 1060, cacheWrite1h: 410, cacheRead: 50000, output: 970 };
  assert.deepEqual(session.main, [{ model: OPUS, ...figures }]);
  assert.deepEqual(report.total, figures);
  assert.equal(session.firstContext, 21003);
  assert.equal(session.largestContext, 30065);
  assert.deepEqual(report.leftOut, { files: 0, lines: 1 });
});

test("S2: a request that two records hold is counted once in the total", async (t) => {
  const { buildReport } = await load();
  const { workspace, projectsDir } = sandbox(t);
  const shared = request(workspace, "msg_shared", "2026-12-25T10:00:00.000Z", { input: 7, write: 500, hour: 200, read: 6000, output: 80 });
  writeSession(projectsDir, workspace, "22222222-aaaa-4aaa-8aaa-000000000001", [
    shared,
    request(workspace, "msg_one", "2026-12-25T10:01:00.000Z", { input: 1, write: 20, hour: 3, read: 400, output: 5 }),
  ]);
  writeSession(projectsDir, workspace, "22222222-bbbb-4bbb-8bbb-000000000002", [
    shared,
    request(workspace, "msg_two", "2026-12-25T10:02:00.000Z", { input: 2, write: 30, hour: 4, read: 700, output: 9 }),
  ]);

  const report = await buildReport({ workspace, projectsDir });

  assert.deepEqual(report.total, { requests: 3, input: 10, cacheWrite: 550, cacheWrite1h: 207, cacheRead: 7100, output: 94 });
});

test("S3: a session belongs to the report by its first directory, and is a lane inside the lanes root", async (t) => {
  const { buildReport } = await load();
  const { root, workspace, projectsDir } = sandbox(t);
  const inside = path.join(workspace, "packages", "app");
  const lane = path.join(root, "my-repo-lanes", "e716");
  const belowLane = path.join(lane, "test", "fixtures");
  const neither = path.join(root, "my-repo-other", "e900");
  writeSession(projectsDir, workspace, "aaaaaaa1-0000-4000-8000-000000000001", [
    { type: "summary", summary: "no directory on this line" },
    request(workspace, "msg_1", "2026-12-25T10:04:00.000Z", { output: 1 }),
    { ...userLine(neither, "the session moved to another directory"), timestamp: "2026-12-25T10:05:00.000Z" },
  ]);
  writeSession(projectsDir, inside, "aaaaaaa2-0000-4000-8000-000000000002", [
    request(inside, "msg_2", "2026-12-25T10:02:00.000Z", { output: 10 }),
  ]);
  writeSession(projectsDir, lane, "aaaaaaa3-0000-4000-8000-000000000003", [
    userLine(lane, command("/mcp__agent-governance-mcp__teamwork")),
    request(lane, "msg_3", "2026-12-25T10:03:00.000Z", { output: 100 }),
  ]);
  writeSession(projectsDir, belowLane, "aaaaaaa4-0000-4000-8000-000000000004", [
    request(belowLane, "msg_4", "2026-12-25T10:01:00.000Z", { output: 1000 }),
  ]);
  writeSession(projectsDir, neither, "aaaaaaa5-0000-4000-8000-000000000005", [
    request(neither, "msg_5", "2026-12-25T10:00:00.000Z", { output: 10000 }),
  ]);
  const listed = (report) => report.sessions.map(({ id, kind, name }) => ({ id, kind, name }));

  const report = await buildReport({ workspace, projectsDir });

  assert.deepEqual(listed(report), [
    { id: "aaaaaaa4", kind: "lane", name: "e716" },
    { id: "aaaaaaa2", kind: "other", name: "packages/app" },
    { id: "aaaaaaa3", kind: "lane", name: "e716" },
    { id: "aaaaaaa1", kind: "other", name: "." },
  ]);
  assert.equal(report.workspace, "my-repo");
  assert.equal(report.total.output, 1111);
  const totals = report.totals.map(({ kind, part, count, output }) => ({ kind, part, count, output }));
  assert.deepEqual(totals.sort((a, b) => a.kind.localeCompare(b.kind)), [
    { kind: "lane", part: "main", count: 2, output: 1100 },
    { kind: "other", part: "main", count: 2, output: 11 },
  ]);

  const besideWorkspace = await buildReport({ workspace, projectsDir, lanesRoot: path.dirname(neither) });
  assert.deepEqual(listed(besideWorkspace), [
    { id: "aaaaaaa5", kind: "lane", name: "e900" },
    { id: "aaaaaaa2", kind: "other", name: "packages/app" },
    { id: "aaaaaaa1", kind: "other", name: "." },
  ]);

  const insideWorkspace = await buildReport({ workspace, projectsDir, lanesRoot: path.dirname(inside) });
  assert.deepEqual(listed(insideWorkspace), [
    { id: "aaaaaaa2", kind: "lane", name: "app" },
    { id: "aaaaaaa1", kind: "other", name: "." },
  ]);
});

test("S4: the kind of a session that is no lane is the first agc prompt a person started in it", async (t) => {
  const { buildReport, PROMPT_NAMES } = await load();
  const { workspace, projectsDir } = sandbox(t);
  const sessions = [
    [
      userLine(workspace, command("/mcp__agent-governance-mcp__integrator")),
      userLine(workspace, command("/mcp__agent-governance-mcp__pm")),
    ],
    [userLine(workspace, [{ type: "text", text: command("/agent-governance-mcp:conductor") }])],
    [
      userLine(workspace, command("/notes:integrator-notes")),
      userLine(workspace, command("/mcp__agent-governance-mcp__spec-workshop")),
    ],
    [
      userLine(workspace, command("/compact")),
      userLine(workspace, [{ type: "tool_result", tool_use_id: "tool_1", content: command("/mcp__agent-governance-mcp__architect") }]),
      {
        type: "assistant",
        cwd: workspace,
        timestamp: "2026-12-25T09:00:00.000Z",
        message: { role: "assistant", content: [{ type: "text", text: command("/mcp__agent-governance-mcp__teamwork") }] },
      },
    ],
  ];
  sessions.forEach((lines, i) => {
    writeSession(projectsDir, workspace, `bbbbbbb${i}-0000-4000-8000-00000000000${i}`, [
      ...lines,
      request(workspace, `msg_${i}`, `2026-12-25T10:0${i}:00.000Z`, { output: 1 }),
    ]);
  });

  const report = await buildReport({ workspace, projectsDir });

  assert.deepEqual(report.sessions.map(({ id, kind }) => [id, kind]), [
    ["bbbbbbb0", "integrator"],
    ["bbbbbbb1", "conductor"],
    ["bbbbbbb2", "spec-workshop"],
    ["bbbbbbb3", "other"],
  ]);
  assert.deepEqual([...PROMPT_NAMES].sort(), PROMPT_REGISTRY.map(({ name }) => name).sort());
});
