#!/usr/bin/env node
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";

export const EXIT_OK = 0;
export const EXIT_ERROR = 1;
export const EXIT_USAGE = 64;

export const PROMPT_NAMES = [
  "teamwork",
  "teamwork-lite",
  "pm",
  "architect",
  "sr-engineer",
  "code-reviewer",
  "qa-engineer",
  "integrator",
  "spec-workshop",
  "conductor",
  "ticket-reviewer",
];
const UNKNOWN = "unknown";
const NO_FIGURES = { requests: 0, input: 0, cacheWrite: 0, cacheWrite1h: 0, cacheRead: 0, output: 0 };
const RECORD_SUFFIX = ".jsonl";
const SUBAGENT_RE = /^agent-.*\.jsonl$/;
const OPTION_NAME_RE = /^--?[A-Za-z-]+$/;
const COMMAND_RE = /<command-name>\/([^<]*)<\/command-name>/g;

const VALUE_OPTIONS = {
  "--workspace": "workspace",
  "--lanes-root": "lanesRoot",
  "--projects-dir": "projectsDir",
  "--since": "since",
  "--until": "until",
};
const COLUMNS = ["part", "model", "count", "requests", "input", "cache write", "cache write 1h", "cache read", "output"];

const USAGE = [
  "Usage: node <agc install>/scripts/usage-report.mjs [--workspace <dir>] [--lanes-root <dir>] [--projects-dir <dir>]",
  "                                                   [--since <time>] [--until <time>] [--json]",
].join("\n");

class UsageError extends Error {}
class ProjectsDirError extends Error {}

const isObject = (value) => value !== null && typeof value === "object";
const textOr = (value, fallback) => (typeof value === "string" && value !== "" ? value : fallback);
const numberOf = (value) => (Number.isFinite(value) ? value : 0);

async function* linesOf(file) {
  let rest = "";
  for await (const chunk of fs.createReadStream(file, "utf8")) {
    const lines = (rest + chunk).split("\n");
    rest = lines.pop();
    yield* lines;
  }
  yield rest;
}

async function* objectsOf(file, leftOut) {
  for await (const text of linesOf(file)) {
    if (text.trim() === "") continue;
    let line;
    try {
      line = JSON.parse(text);
    } catch {
      leftOut.lines++;
      continue;
    }
    if (isObject(line)) yield line;
  }
}

function listNames(directory, leftOut) {
  try {
    return fs.readdirSync(directory).sort();
  } catch (err) {
    if (err.code !== "ENOENT" && err.code !== "ENOTDIR") leftOut.files++;
    return [];
  }
}

async function directoryOf(file, leftOut) {
  try {
    for await (const line of objectsOf(file, { lines: 0 })) {
      if (textOr(line.cwd, null) !== null) return line.cwd;
    }
  } catch {
    leftOut.files++;
  }
  return null;
}

function relativeInside(root, directory) {
  const relative = path.relative(root, directory);
  if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join("/");
}

function placeOf(directory, workspace, lanesRoot) {
  const inLanes = relativeInside(lanesRoot, directory);
  if (inLanes) return { lane: true, name: inLanes.split("/")[0] };
  const inWorkspace = relativeInside(workspace, directory);
  return inWorkspace === null ? null : { lane: false, name: inWorkspace || "." };
}

function requestOf(id, model, timestamp, usage) {
  const time = Date.parse(timestamp);
  return {
    id,
    model,
    time: Number.isNaN(time) ? null : time,
    figures: {
      requests: 1,
      input: numberOf(usage.input_tokens),
      cacheWrite: numberOf(usage.cache_creation_input_tokens),
      cacheWrite1h: numberOf(usage.cache_creation?.ephemeral_1h_input_tokens),
      cacheRead: numberOf(usage.cache_read_input_tokens),
      output: numberOf(usage.output_tokens),
    },
  };
}

function messageRequest(line) {
  const message = line.message;
  if (!isObject(message) || !isObject(message.usage) || typeof message.id !== "string") return null;
  if (message.model === "<synthetic>") return null;
  return requestOf(message.id, textOr(message.model, UNKNOWN), line.timestamp, message.usage);
}

function promptOf(line) {
  if (line.type !== "user") return null;
  const content = line.message?.content;
  const texts = Array.isArray(content) ? content.filter((block) => block?.type === "text").map((block) => block.text) : [content];
  for (const text of texts) {
    if (typeof text !== "string") continue;
    for (const [, command] of text.matchAll(COMMAND_RE)) {
      const name = command.split(/__|:/).pop();
      if (PROMPT_NAMES.includes(name)) return name;
    }
  }
  return null;
}

async function readRecord(file, leftOut) {
  const requests = [];
  let prompt = null;
  try {
    for await (const line of objectsOf(file, leftOut)) {
      const request = messageRequest(line);
      if (request) requests.push(request);
      prompt ??= promptOf(line);
    }
  } catch {
    leftOut.files++;
    return { requests: [], prompt };
  }
  return { requests, prompt };
}

function subagentType(file, leftOut) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (err) {
    if (err.code !== "ENOENT") leftOut.files++;
    return UNKNOWN;
  }
  try {
    return textOr(JSON.parse(text)?.agentType, UNKNOWN);
  } catch {
    leftOut.files++;
    return UNKNOWN;
  }
}

async function readSubagents(directory, leftOut) {
  const subagents = [];
  for (const name of listNames(directory, leftOut).filter((entry) => SUBAGENT_RE.test(entry))) {
    const { requests } = await readRecord(path.join(directory, name), leftOut);
    const meta = `${name.slice(0, -RECORD_SUFFIX.length)}.meta.json`;
    subagents.push({ type: subagentType(path.join(directory, meta), leftOut), requests });
  }
  return subagents;
}

async function readCalls(file, leftOut) {
  const lines = new Map();
  const answers = [];
  try {
    for await (const { uuid, parentUuid, timestamp, attachment } of objectsOf(file, leftOut)) {
      if (typeof uuid === "string") lines.set(uuid, { parentUuid, model: attachment?.sent?.model });
      const came = attachment?.came;
      if (isObject(came?.usage)) answers.push({ parentUuid, timestamp, source: textOr(attachment.source, UNKNOWN), came });
    }
  } catch (err) {
    if (err.code !== "ENOENT") leftOut.files++;
    return [];
  }
  return answers.map(({ parentUuid, timestamp, source, came }) => {
    const sent = lines.get(lines.get(parentUuid)?.parentUuid);
    return { source, ...requestOf(came.requestId, textOr(sent?.model, UNKNOWN), timestamp, came.usage) };
  });
}

function makeCounter(since, until) {
  const seen = new Set();
  const inRange = (time) => {
    if (since === null && until === null) return true;
    return time !== null && (since === null || time >= since) && (until === null || time < until);
  };
  return (requests) =>
    requests.filter(({ id, time }) => {
      if (typeof id === "string") {
        if (seen.has(id)) return false;
        seen.add(id);
      }
      return inRange(time);
    });
}

function addFigures(target, figures) {
  for (const name of Object.keys(NO_FIGURES)) target[name] += figures[name];
}

function addToRow(rows, labels, figures, count) {
  const key = JSON.stringify(labels);
  if (!rows.has(key)) rows.set(key, { ...labels, ...(count === undefined ? {} : { count: 0 }), ...NO_FIGURES });
  const row = rows.get(key);
  if (count !== undefined) row.count += count;
  addFigures(row, figures);
}

function modelRows(requests) {
  const rows = new Map();
  for (const { model, figures } of requests) addToRow(rows, { model }, figures);
  return [...rows.values()];
}

function subagentRows(subagents) {
  const rows = new Map();
  for (const { type, requests } of subagents) {
    for (const { model, ...figures } of modelRows(requests)) addToRow(rows, { type, model }, figures, 1);
  }
  return [...rows.values()];
}

function callRows(calls) {
  const rows = new Map();
  for (const { source, model, figures } of calls) addToRow(rows, { source, model }, figures);
  return [...rows.values()];
}

function contextsOf(requests) {
  let first = null;
  let largest = null;
  for (const { time, figures } of requests) {
    const context = figures.input + figures.cacheRead + figures.cacheWrite;
    const at = time ?? Infinity;
    if (first === null || at < first.at) first = { at, context };
    largest = Math.max(largest ?? 0, context);
  }
  return { firstContext: first && first.context, largestContext: largest };
}

function spanOf(requests) {
  let first = null;
  let last = null;
  for (const { time } of requests) {
    if (time === null) continue;
    if (first === null || time < first) first = time;
    if (last === null || time > last) last = time;
  }
  return { first: isoOf(first), last: isoOf(last) };
}

const isoOf = (time) => (time === null ? null : new Date(time).toISOString());

function compareSessions(a, b) {
  if (a.first === b.first) return 0;
  if (a.first === null) return 1;
  if (b.first === null) return -1;
  return a.first < b.first ? -1 : 1;
}

function sumUp(sessions) {
  const rows = new Map();
  const total = { ...NO_FIGURES };
  for (const { kind, main, subagents, calls } of sessions) {
    for (const { model, ...figures } of main) addToRow(rows, { kind, part: "main", model }, figures, 1);
    for (const { type, model, count, ...figures } of subagents) addToRow(rows, { kind, part: type, model }, figures, count);
    for (const { source, model, ...figures } of calls) addToRow(rows, { kind, part: `call:${source}`, model }, figures, 1);
  }
  for (const row of rows.values()) addFigures(total, row);
  const totals = [...rows.values()].sort((a, b) => (a.kind === b.kind ? 0 : a.kind < b.kind ? -1 : 1));
  return { totals, total };
}

function sessionRecords(projectsDir, leftOut) {
  let folders;
  try {
    folders = fs.readdirSync(projectsDir).sort();
  } catch {
    throw new ProjectsDirError("the projects directory does not exist or cannot be read");
  }
  return folders.flatMap((name) => {
    const folder = path.join(projectsDir, name);
    return listNames(folder, leftOut)
      .filter((entry) => entry.endsWith(RECORD_SUFFIX))
      .map((entry) => ({ folder, id: entry.slice(0, -RECORD_SUFFIX.length) }));
  });
}

const timeOf = (value) => (value === undefined ? null : Date.parse(value));

export async function buildReport({ workspace, projectsDir, lanesRoot, since, until }) {
  const lanes = lanesRoot ?? path.join(path.dirname(workspace), `${path.basename(workspace)}-lanes`);
  const leftOut = { files: 0, lines: 0 };
  const range = { since: timeOf(since), until: timeOf(until) };
  const countOnce = makeCounter(range.since, range.until);
  const sessions = [];
  for (const { folder, id } of sessionRecords(projectsDir, leftOut)) {
    const file = path.join(folder, `${id}${RECORD_SUFFIX}`);
    const directory = await directoryOf(file, leftOut);
    const place = directory === null ? null : placeOf(directory, workspace, lanes);
    if (place === null) continue;
    const record = await readRecord(file, leftOut);
    const main = countOnce(record.requests);
    const parts = path.join(folder, id, "subagents");
    const subagents = (await readSubagents(parts, leftOut)).map(({ type, requests }) => ({ type, requests: countOnce(requests) }));
    const calls = countOnce(await readCalls(path.join(parts, "model-calls", "calls.jsonl.record"), leftOut));
    const counted = [...main, ...subagents.flatMap(({ requests }) => requests), ...calls];
    if (counted.length === 0) continue;
    sessions.push({
      kind: place.lane ? "lane" : (record.prompt ?? "other"),
      name: place.name,
      id: id.slice(0, 8),
      ...spanOf(counted),
      ...contextsOf(main),
      main: modelRows(main),
      subagents: subagentRows(subagents),
      calls: callRows(calls),
    });
  }
  sessions.sort(compareSessions);
  return {
    workspace: path.basename(workspace),
    since: isoOf(range.since),
    until: isoOf(range.until),
    sessions,
    ...sumUp(sessions),
    leftOut,
  };
}

function parseArgs(argv) {
  const options = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i];
    if (name === "--json") {
      options.json = true;
      continue;
    }
    if (!Object.hasOwn(VALUE_OPTIONS, name)) throw new UsageError(OPTION_NAME_RE.test(name) ? `unknown option: ${name}` : "unknown argument");
    const value = argv[++i];
    if (!value || value.startsWith("--")) throw new UsageError(`${name} requires a value`);
    options[VALUE_OPTIONS[name]] = value;
  }
  for (const name of ["since", "until"]) {
    if (Number.isNaN(timeOf(options[name]))) throw new UsageError(`--${name} is a time that cannot be read`);
  }
  if (options.since && options.until && timeOf(options.since) > timeOf(options.until)) {
    throw new UsageError("--since is later than --until");
  }
  return options;
}

function cellsOf(part, row) {
  return [part, row.model, row.count ?? "-", ...Object.keys(NO_FIGURES).map((name) => row[name])].map(String);
}

function tableOf(rows) {
  const lines = [COLUMNS, ...rows];
  const widths = COLUMNS.map((_, i) => Math.max(...lines.map((cells) => cells[i].length)));
  return lines.map((cells) => `  ${cells.map((cell, i) => (i < 2 ? cell.padEnd(widths[i]) : cell.padStart(widths[i]))).join("  ")}`);
}

function sessionLines(session) {
  return [
    "",
    `${session.kind}  ${session.name}  ${session.id}  ${session.first ?? "-"} to ${session.last ?? "-"}`,
    `  first context ${session.firstContext ?? "-"}, largest context ${session.largestContext ?? "-"}`,
    ...tableOf([
      ...session.main.map((row) => cellsOf("main", row)),
      ...session.subagents.map((row) => cellsOf(row.type, row)),
      ...session.calls.map((row) => cellsOf(`call:${row.source}`, row)),
    ]),
  ];
}

function totalLines({ totals, total }) {
  return [
    "",
    "totals",
    ...tableOf([
      ...totals.map((row) => cellsOf(`${row.kind} ${row.part}`, row)),
      cellsOf("everything", { model: "-", ...total }),
    ]),
  ];
}

export function formatReport(report) {
  return [
    `usage report of ${report.workspace}, in tokens`,
    `since: ${report.since ?? "-"}, until: ${report.until ?? "-"}`,
    ...(report.sessions.length === 0 ? ["", "no session matched"] : [...report.sessions.flatMap(sessionLines), ...totalLines(report)]),
    "",
    `left out: ${report.leftOut.files} files, ${report.leftOut.lines} lines`,
  ].join("\n");
}

const defaultIo = {
  out: (text) => process.stdout.write(`${text}\n`),
  err: (text) => process.stderr.write(`${text}\n`),
};

export async function main(argv = process.argv.slice(2), io = defaultIo) {
  try {
    const { json, workspace, lanesRoot, projectsDir, since, until } = parseArgs(argv);
    const report = await buildReport({
      workspace: path.resolve(workspace ?? "."),
      lanesRoot: lanesRoot && path.resolve(lanesRoot),
      projectsDir: path.resolve(projectsDir ?? path.join(os.homedir(), ".claude", "projects")),
      since,
      until,
    });
    io.out(json ? JSON.stringify(report, null, 2) : formatReport(report));
    return EXIT_OK;
  } catch (err) {
    if (err instanceof UsageError) {
      io.err(`usage-report: ${err.message}\n${USAGE}`);
      return EXIT_USAGE;
    }
    io.err(`usage-report: ${err instanceof ProjectsDirError ? err.message : "the report could not be built"}`);
    return EXIT_ERROR;
  }
}

function invokedDirectly() {
  if (!process.argv[1]) return false;
  try {
    return import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href;
  } catch {
    return false;
  }
}

if (invokedDirectly()) {
  main().then((code) => {
    process.exitCode = code;
  });
}
