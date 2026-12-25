import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../scripts/usage-report.mjs", import.meta.url));
const OPUS = "claude-opus-5-6";
const HAIKU = "claude-haiku-4-5";
const USAGE_LINE =
  "node <agc install>/scripts/usage-report.mjs [--workspace <dir>] [--lanes-root <dir>] [--projects-dir <dir>] [--since <time>] [--until <time>] [--json]";
const SPOKEN = "words of the conversation";

function sandbox(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e721-command-")));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const workspace = path.join(root, "my-repo");
  const projectsDir = path.join(root, "projects");
  const home = path.join(root, "home");
  for (const dir of [workspace, projectsDir, home]) fs.mkdirSync(dir);
  const run = (...args) =>
    spawnSync(process.execPath, [SCRIPT, ...args], {
      cwd: workspace,
      encoding: "utf8",
      env: { ...process.env, HOME: home, USERPROFILE: home },
    });
  return { root, workspace, projectsDir, run };
}

function writeLines(file, lines) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lines.map((line) => `${JSON.stringify(line)}\n`).join(""));
}

const folderOf = (projectsDir, directory) => path.join(projectsDir, directory.replace(/[^A-Za-z0-9]/g, "-"));

function writeSession(projectsDir, directory, id, lines) {
  const folder = folderOf(projectsDir, directory);
  writeLines(path.join(folder, `${id}.jsonl`), lines);
  return path.join(folder, id, "subagents");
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

function request(cwd, id, timestamp, model, tokens) {
  return {
    type: "assistant",
    cwd,
    timestamp,
    message: { id, model, role: "assistant", content: [{ type: "text", text: SPOKEN }], usage: tokens },
  };
}

function figures(requests, input, cacheWrite, cacheWrite1h, cacheRead, output) {
  return { requests, input, cacheWrite, cacheWrite1h, cacheRead, output };
}

function numbersIn(value) {
  if (typeof value === "number") return [value];
  if (value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap(numbersIn);
}

test("S7: the text and the JSON form hold the same report, and no absolute path", (t) => {
  const { root, workspace, projectsDir, run } = sandbox(t);
  const lanesRoot = path.join(root, "worktrees");
  const lane = path.join(lanesRoot, "e716");
  const site = path.join(workspace, "tools", "site");
  const laneParts = writeSession(projectsDir, lane, "0a1b2c3d-0000-4000-8000-000000000001", [
    request(lane, "msg_too_early", "2026-12-25T09:00:00.000Z", OPUS, usage(9, 9, 9, 9, 9)),
    request(lane, "msg_l1", "2026-12-25T10:00:00.000Z", OPUS, usage(101, 2001, 1201, 30001, 401)),
    request(lane, "msg_l2", "2026-12-25T10:10:00.000Z", OPUS, usage(103, 2203, 0, 41007, 433)),
    request(lane, "msg_too_late", "2026-12-25T13:00:00.000Z", OPUS, usage(9, 9, 9, 9, 9)),
  ]);
  writeLines(path.join(laneParts, "agent-a1.jsonl"), [
    request(lane, "msg_l3", "2026-12-25T10:05:00.000Z", HAIKU, usage(57, 5301, 0, 61003, 677)),
  ]);
  fs.writeFileSync(path.join(laneParts, "agent-a1.meta.json"), JSON.stringify({ agentType: "pm" }));
  const call = { type: "model_call", source: "compact" };
  writeLines(path.join(laneParts, "model-calls", "calls.jsonl.record"), [
    { type: "attachment", uuid: "sent", parentUuid: null, timestamp: "2026-12-25T10:20:00.000Z", attachment: { ...call, sent: { model: OPUS } } },
    { type: "user", uuid: "user", parentUuid: "sent", timestamp: "2026-12-25T10:20:01.000Z", message: { role: "user", content: SPOKEN } },
    {
      type: "attachment",
      uuid: "came",
      parentUuid: "user",
      timestamp: "2026-12-25T10:21:00.000Z",
      attachment: { ...call, came: { requestId: "req_1", usage: usage(5009, 0, 0, 300007, 7013) } },
    },
  ]);
  const integratorParts = writeSession(projectsDir, site, "4e5f6a7b-0000-4000-8000-000000000002", [
    {
      type: "user",
      cwd: site,
      timestamp: "2026-12-25T10:59:00.000Z",
      message: { role: "user", content: `<command-name>/mcp__agent-governance-mcp__integrator</command-name> ${SPOKEN}` },
    },
    request(site, "msg_i1", "2026-12-25T11:00:00.000Z", OPUS, usage(211, 6007, 5003, 81001, 1013)),
  ]);
  writeLines(path.join(integratorParts, "agent-b2.jsonl"), [
    request(site, "msg_i2", "2026-12-25T11:30:00.000Z", OPUS, usage(307, 7001, 3001, 91009, 1103)),
  ]);
  fs.writeFileSync(path.join(integratorParts, "agent-b2.meta.json"), JSON.stringify({ agentType: "code-reviewer" }));
  const options = [
    "--workspace", workspace,
    "--lanes-root", lanesRoot,
    "--projects-dir", projectsDir,
    "--since", "2026-12-25T09:30:00Z",
    "--until", "2026-12-25T12:30:00Z",
  ];

  const json = run(...options, "--json");
  const text = run(...options);

  assert.equal(json.status, 0, json.stderr);
  assert.equal(text.status, 0, text.stderr);
  const laneMain = figures(2, 204, 4204, 1201, 71008, 834);
  const lanePm = figures(1, 57, 5301, 0, 61003, 677);
  const laneCall = figures(1, 5009, 0, 0, 300007, 7013);
  const integratorMain = figures(1, 211, 6007, 5003, 81001, 1013);
  const integratorReviewer = figures(1, 307, 7001, 3001, 91009, 1103);
  const report = JSON.parse(json.stdout);
  const rowKey = (row) => `${row.kind} ${row.part} ${row.model}`;
  report.totals.sort((a, b) => (rowKey(a) < rowKey(b) ? -1 : 1));
  assert.deepEqual(report, {
    workspace: "my-repo",
    since: "2026-12-25T09:30:00.000Z",
    until: "2026-12-25T12:30:00.000Z",
    sessions: [
      {
        kind: "lane",
        name: "e716",
        id: "0a1b2c3d",
        first: "2026-12-25T10:00:00.000Z",
        last: "2026-12-25T10:21:00.000Z",
        firstContext: 32103,
        largestContext: 43313,
        main: [{ model: OPUS, ...laneMain }],
        subagents: [{ type: "pm", model: HAIKU, count: 1, ...lanePm }],
        calls: [{ source: "compact", model: OPUS, ...laneCall }],
      },
      {
        kind: "integrator",
        name: "tools/site",
        id: "4e5f6a7b",
        first: "2026-12-25T11:00:00.000Z",
        last: "2026-12-25T11:30:00.000Z",
        firstContext: 87219,
        largestContext: 87219,
        main: [{ model: OPUS, ...integratorMain }],
        subagents: [{ type: "code-reviewer", model: OPUS, count: 1, ...integratorReviewer }],
        calls: [],
      },
    ],
    totals: [
      { kind: "integrator", part: "code-reviewer", model: OPUS, count: 1, ...integratorReviewer },
      { kind: "integrator", part: "main", model: OPUS, count: 1, ...integratorMain },
      { kind: "lane", part: "call:compact", model: OPUS, count: 1, ...laneCall },
      { kind: "lane", part: "main", model: OPUS, count: 1, ...laneMain },
      { kind: "lane", part: "pm", model: HAIKU, count: 1, ...lanePm },
    ],
    total: figures(6, 5788, 22513, 9205, 604028, 10640),
    leftOut: { files: 0, lines: 0 },
  });

  const names = [
    ...report.sessions.flatMap(({ kind, name, id }) => [kind, name, id]),
    ...report.totals.flatMap(({ part, model }) => [part, model]),
  ];
  for (const name of names) assert.ok(text.stdout.includes(name), `the text form does not name ${name}`);
  for (const number of numbersIn(report)) {
    assert.match(text.stdout, new RegExp(`(?<!\\d)${number}(?!\\d)`), `the text form does not hold the figure ${number}`);
  }
  for (const [form, output] of [["JSON", json.stdout], ["text", text.stdout]]) {
    for (const directory of [workspace, lanesRoot, projectsDir, root]) {
      assert.ok(!output.includes(directory), `the ${form} form holds an absolute path`);
    }
    assert.ok(!output.includes(SPOKEN), `the ${form} form holds text of a conversation`);
  }
});

test("S8: a record that cannot be read does not stop the report, and wrong arguments do", (t) => {
  const { root, workspace, projectsDir, run } = sandbox(t);
  const lane = path.join(root, "my-repo-lanes", "e716");
  const parts = writeSession(projectsDir, workspace, "12345678-0000-4000-8000-000000000001", [
    request(workspace, "msg_1", "2026-12-25T10:00:00.000Z", OPUS, usage(1, 20, 5, 300, 4)),
  ]);
  writeLines(path.join(parts, "agent-a1.jsonl"), [
    request(workspace, "msg_2", "2026-12-25T10:01:00.000Z", OPUS, usage(2, 30, 6, 500, 7)),
  ]);
  fs.writeFileSync(path.join(parts, "agent-a1.meta.json"), "{ this is no JSON");
  writeSession(projectsDir, lane, "87654321-0000-4000-8000-000000000002", [
    request(lane, "msg_3", "2026-12-25T10:02:00.000Z", OPUS, usage(3, 40, 8, 700, 9)),
  ]);
  fs.mkdirSync(path.join(folderOf(projectsDir, workspace), "99999999-0000-4000-8000-000000000003.jsonl"));

  const json = run("--projects-dir", projectsDir, "--json");
  assert.equal(json.status, 0, json.stderr);
  const report = JSON.parse(json.stdout);
  assert.deepEqual(report.sessions.map(({ id, kind, name }) => ({ id, kind, name })), [
    { id: "12345678", kind: "other", name: "." },
    { id: "87654321", kind: "lane", name: "e716" },
  ]);
  assert.deepEqual(report.sessions[0].subagents, [{ type: "unknown", model: OPUS, count: 1, ...figures(1, 2, 30, 6, 500, 7) }]);
  assert.deepEqual(report.total, figures(3, 6, 90, 19, 1500, 20));
  assert.deepEqual(report.leftOut, { files: 2, lines: 0 });
  assert.equal(report.since, null);
  assert.equal(report.until, null);
  const text = run("--projects-dir", projectsDir);
  assert.equal(text.status, 0, text.stderr);
  assert.ok(text.stdout.includes("left out: 2 files, 0 lines"), text.stdout);
  assert.ok(!text.stdout.includes("no session matched"), text.stdout);

  const empty = path.join(root, "empty-repo");
  fs.mkdirSync(empty);
  const none = run("--projects-dir", projectsDir, "--workspace", empty);
  assert.equal(none.status, 0, none.stderr);
  assert.ok(none.stdout.includes("no session matched"), none.stdout);
  const noneJson = run("--projects-dir", projectsDir, "--workspace", empty, "--json");
  assert.equal(noneJson.status, 0, noneJson.stderr);
  const noneReport = JSON.parse(noneJson.stdout);
  assert.deepEqual(noneReport.sessions, []);
  assert.deepEqual(noneReport.leftOut, { files: 1, lines: 0 });

  const plainFile = path.join(root, "plain-file");
  fs.writeFileSync(plainFile, "");
  for (const unreadable of [path.join(root, "missing"), plainFile]) {
    const result = run("--projects-dir", unreadable);
    assert.equal(result.status, 1, result.stderr);
    assert.ok(result.stderr.includes("usage-report: the projects directory does not exist or cannot be read"), result.stderr);
    assert.ok(!result.stderr.includes(root), "the error message holds an absolute path");
  }

  const wrongArguments = [
    ["--unknown"],
    ["--workspace"],
    ["--since", "no time"],
    ["--until", "no time"],
    ["--since", "2026-12-25T12:00:00Z", "--until", "2026-12-25T11:59:59Z"],
  ];
  for (const args of wrongArguments) {
    const result = run("--projects-dir", projectsDir, ...args);
    assert.equal(result.status, 64, `${args.join(" ")}: ${result.stderr}`);
    assert.ok(result.stderr.replace(/\s+/g, " ").includes(USAGE_LINE), `${args.join(" ")}: ${result.stderr}`);
    assert.equal(result.stdout, "", args.join(" "));
  }
});
