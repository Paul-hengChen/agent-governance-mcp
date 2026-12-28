#!/usr/bin/env node
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const BUILT_FILE = /^dist\/(.+?)(?:\.d\.ts|\.js)(?:\.map)?$/;

function git(...args) {
  const out = execFileSync("git", args, {
    cwd: root,
    encoding: "utf8",
    maxBuffer: Infinity,
    stdio: ["ignore", "pipe", "pipe"],
  });
  return out.split("\0").filter(Boolean);
}

function changeOf(entry) {
  const rel = entry.slice(3);
  if (entry.startsWith("??")) return `${rel}: on disk, not tracked and not ignored`;
  if (!existsSync(path.join(root, rel))) return `${rel}: tracked and not on disk`;
  return `${rel}: differs from the file git tracks`;
}

function check() {
  const tracked = new Set(git("ls-files", "-z"));
  const built = [...tracked].filter((rel) => rel.startsWith("dist/"));
  const hasSource = (rel) => tracked.has(`${BUILT_FILE.exec(rel)?.[1]}.ts`);
  const changes = git("status", "--porcelain", "-z", "--no-renames", "--untracked-files=all", "--", "dist");
  const faults = [
    ...changes.map(changeOf),
    ...built.filter((rel) => !hasSource(rel)).map((rel) => `${rel}: has no source file that git tracks`),
  ];
  if (faults.length === 0) {
    console.log(`check:dist — OK (${built.length} file(s))`);
    return 0;
  }
  for (const fault of faults) console.error(fault);
  console.error(
    "check:dist — FAILED: run npm run build and commit dist/; remove a built file whose source is gone",
  );
  return 1;
}

try {
  process.exitCode = check();
} catch (err) {
  console.error(`check:dist: could not run: ${err.message.trim()}`);
  process.exitCode = 2;
}
