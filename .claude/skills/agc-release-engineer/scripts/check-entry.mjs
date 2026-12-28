#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import * as path from "node:path";
import { checkChangelogCitations, extractCitations, unreleasedEntry } from "./release.mjs";

const USAGE = "usage: node .claude/skills/agc-release-engineer/scripts/check-entry.mjs --tickets <E1[,E2…]|none> [--file <draft>] [--also <path>]… [--has <text>]…";
const ONCE = ["--tickets", "--file"];
const REPEATED = ["--also", "--has"];

class CannotRun extends Error {}

function parseArgs(argv) {
  const seen = { "--also": [], "--has": [] };
  for (let i = 0; i < argv.length; i += 2) {
    const [option, value] = [argv[i], argv[i + 1]];
    if (!ONCE.includes(option) && !REPEATED.includes(option)) throw new CannotRun(`unknown option ${option}\n${USAGE}`);
    if (!value || value.startsWith("--")) throw new CannotRun(`${option} requires a value\n${USAGE}`);
    if (REPEATED.includes(option)) seen[option].push(value);
    else if (Object.hasOwn(seen, option)) throw new CannotRun(`${option} is given twice\n${USAGE}`);
    else seen[option] = value;
  }
  if (!Object.hasOwn(seen, "--tickets")) throw new CannotRun(`--tickets is required\n${USAGE}`);
  return { tickets: seen["--tickets"], file: seen["--file"], also: seen["--also"], has: seen["--has"] };
}

function readDraft(file) {
  try { return readFileSync(file, "utf-8"); } catch (e) { throw new CannotRun(`--file ${file} cannot be read: ${e.message}\n${USAGE}`); }
}

function git(cwd, args) {
  const res = spawnSync("git", args, { cwd, encoding: "utf-8", maxBuffer: 64 << 20 });
  return { ok: res.status === 0, stdout: res.stdout ?? "", why: res.error?.message ?? String(res.stderr ?? "").trim() };
}

function gitOrStop(cwd, args) {
  const res = git(cwd, args);
  if (!res.ok) throw new CannotRun(`git ${args.join(" ")} failed: ${res.why}`);
  return res.stdout;
}

function changedFiles(root) {
  const tag = git(root, ["describe", "--tags", "--abbrev=0"]);
  if (!tag.ok) return [];
  return gitOrStop(root, ["diff", "--name-only", "-z", "--no-renames", `${tag.stdout.trim()}..HEAD`]).split("\0").filter(Boolean);
}

function namedTickets(entry) {
  const words = [...entry.matchAll(/(?<!\w)E(\d+)([a-z]?)(?!\w)/g)], ids = new Set();
  words.forEach((word, i) => {
    ids.add(word[0]);
    const next = words[i + 1];
    if (!next || word[2] || next[2]) return;
    if (!/^ *[–-] *$/.test(entry.slice(word.index + word[0].length, next.index))) return;
    for (let n = Number(word[1]) + 1; n < Number(next[1]); n++) ids.add(`E${n}`);
  });
  return ids;
}

function ticketFaults(entry, tickets) {
  if (tickets === "none") return [];
  const wanted = new Set(tickets.split(",")), named = namedTickets(entry);
  return [
    ...[...wanted].filter((id) => !named.has(id)).map((id) => `ticket ${id} is not named in the entry`),
    ...[...named].filter((id) => !wanted.has(id)).map((id) => `ticket ${id} is named in the entry but is not in the list`),
  ];
}

function pathFaults(entry, root, also) {
  const exists = (rel) => {
    const abs = path.resolve(root, rel), back = path.relative(root, abs);
    return back !== ".." && !back.startsWith(`..${path.sep}`) && !path.isAbsolute(back) && existsSync(abs);
  };
  return checkChangelogCitations({ citations: extractCitations(entry), union: [...changedFiles(root), ...also], exists });
}

function findFaults({ tickets, file, also, has }) {
  const draft = file === undefined ? null : readDraft(file);
  const root = gitOrStop(process.cwd(), ["rev-parse", "--show-toplevel"]).replace(/\r?\n$/, "");
  const changelog = path.join(root, "CHANGELOG.md");
  const entry = draft ?? unreleasedEntry(existsSync(changelog) ? readFileSync(changelog, "utf-8") : "");
  if (entry === null || entry.trim() === "") return ["there is no entry"];
  return [
    ...ticketFaults(entry, tickets),
    ...has.filter((text) => !entry.includes(text)).map((text) => `the entry does not hold the text ${text}`),
    ...pathFaults(entry, root, also),
  ];
}

try {
  const faults = findFaults(parseArgs(process.argv.slice(2)));
  const last = faults.length === 0 ? "OK" : `FAILED (${faults.length})`;
  process.stdout.write([...faults, last].map((line) => `check-entry: ${line}\n`).join(""));
  process.exitCode = faults.length === 0 ? 0 : 1;
} catch (e) {
  if (!(e instanceof CannotRun)) throw e;
  process.stderr.write(`check-entry: ${e.message}\n`);
  process.exitCode = 2;
}
