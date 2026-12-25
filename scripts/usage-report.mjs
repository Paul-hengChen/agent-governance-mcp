#!/usr/bin/env node
import * as fs from "node:fs";
import * as path from "node:path";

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
const COMMAND_RE = /<command-name>\/([^<]*)<\/command-name>/g;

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

function makeCounter() {
  const seen = new Set();
  return (requests) =>
    requests.filter(({ id }) => {
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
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

function mainRows(requests) {
  const rows = new Map();
  for (const { model, figures } of requests) addToRow(rows, { model }, figures);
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
  for (const { kind, main } of sessions) {
    for (const { model, ...figures } of main) addToRow(rows, { kind, part: "main", model }, figures, 1);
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

export async function buildReport({ workspace, projectsDir, lanesRoot }) {
  const lanes = lanesRoot ?? path.join(path.dirname(workspace), `${path.basename(workspace)}-lanes`);
  const leftOut = { files: 0, lines: 0 };
  const countOnce = makeCounter();
  const sessions = [];
  for (const { folder, id } of sessionRecords(projectsDir, leftOut)) {
    const file = path.join(folder, `${id}${RECORD_SUFFIX}`);
    const directory = await directoryOf(file, leftOut);
    const place = directory === null ? null : placeOf(directory, workspace, lanes);
    if (place === null) continue;
    const record = await readRecord(file, leftOut);
    const main = countOnce(record.requests);
    if (main.length === 0) continue;
    sessions.push({
      kind: place.lane ? "lane" : (record.prompt ?? "other"),
      name: place.name,
      id: id.slice(0, 8),
      ...spanOf(main),
      ...contextsOf(main),
      main: mainRows(main),
      subagents: [],
      calls: [],
    });
  }
  sessions.sort(compareSessions);
  return {
    workspace: path.basename(workspace),
    since: null,
    until: null,
    sessions,
    ...sumUp(sessions),
    leftOut,
  };
}
