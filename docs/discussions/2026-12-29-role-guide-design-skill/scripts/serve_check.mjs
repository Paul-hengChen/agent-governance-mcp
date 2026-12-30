#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const USAGE = `usage: node serve_check.mjs <workspace> [--agc <agc install directory>] [--out <folder>]

Builds the prompt agc would serve for each role that takes a role guide and reports whether the
guide named in <workspace>/.current/.config.json reaches that role.

Run it on a throwaway clone or on a test lane that holds the config and the guide files, not on a
workspace somebody is working in: building a prompt reads that workspace's agc state.

The agc install is taken from --agc, else from AGC_SERVER_ROOT, else from the agc command on PATH.

--out <folder> also writes the text each role would be served to <folder>/<role>.md, for a role trial.
Give a folder outside the workspace.

The text a role is served holds, in order: agc's constitution, the core SOP of the role, the role
guide, and data blocks (the state of the project; for pm the index of the architecture map).

exit 0  every role named in roleGuides is served with its guide and without a warning
exit 1  a guide does not reach its role, agc printed a warning for it, or roleGuides holds an entry
        that agc ignores (a misspelled role, a value that is not a path)
exit 2  usage error, or this agc install does not have the modules this script calls`;

const ROLES = ["pm", "architect", "qa-engineer", "sr-engineer", "code-reviewer"];

function stop(message) {
  process.stderr.write(`serve_check: ${message}\n`);
  process.exit(2);
}

function sameFile(one, other) {
  try {
    const first = fs.statSync(one);
    const second = fs.statSync(other);
    return first.dev === second.dev && first.ino === second.ino;
  } catch {
    return false;
  }
}

function realOf(target) {
  let probe = path.resolve(target);
  const tail = [];
  for (;;) {
    try {
      return path.join(fs.realpathSync(probe), ...tail);
    } catch {
      const above = path.dirname(probe);
      if (above === probe) return path.resolve(target);
      tail.unshift(path.basename(probe));
      probe = above;
    }
  }
}

function liesWithin(parent, child) {
  let probe = realOf(child);
  for (;;) {
    if (sameFile(probe, parent)) return true;
    const above = path.dirname(probe);
    if (above === probe) return false;
    probe = above;
  }
}

function findInstall(explicit) {
  if (explicit) return path.resolve(explicit);
  if (process.env.AGC_SERVER_ROOT) return path.resolve(process.env.AGC_SERVER_ROOT);
  let found = "";
  try {
    found = execFileSync("sh", ["-c", "command -v agc"], { encoding: "utf8" }).trim();
  } catch {
    stop("no --agc given, AGC_SERVER_ROOT is not set and agc is not on PATH");
  }
  if (!found) stop("no --agc given, AGC_SERVER_ROOT is not set and agc is not on PATH");
  return path.dirname(path.dirname(fs.realpathSync(found)));
}

const args = process.argv.slice(2);
if (args.includes("--help") || args.includes("-h")) {
  process.stdout.write(`${USAGE}\n`);
  process.exit(0);
}
let workspace = "";
let explicitInstall = "";
let outFolder = "";
for (let i = 0; i < args.length; i += 1) {
  if (args[i] === "--agc") {
    explicitInstall = args[i + 1] || "";
    if (!explicitInstall) stop("--agc needs a directory");
    i += 1;
  } else if (args[i] === "--out") {
    outFolder = args[i + 1] || "";
    if (!outFolder) stop("--out needs a folder");
    i += 1;
  } else if (args[i].startsWith("--")) {
    stop(`unknown option ${args[i]}`);
  } else if (!workspace) {
    workspace = args[i];
  } else {
    stop("give one workspace");
  }
}
if (!workspace) stop("give the workspace to build the prompts for (see --help)");
workspace = path.resolve(workspace);
if (outFolder) {
  outFolder = path.resolve(outFolder);
  if (liesWithin(workspace, outFolder)) stop("give --out a folder outside the workspace");
  fs.mkdirSync(outFolder, { recursive: true });
}

const configPath = path.join(workspace, ".current", ".config.json");
let config;
try {
  config = JSON.parse(fs.readFileSync(configPath, "utf8"));
} catch (error) {
  stop(`cannot read ${configPath}: ${error.message}`);
}
const rawGuides = config.roleGuides;
const isMap = rawGuides !== null && typeof rawGuides === "object" && !Array.isArray(rawGuides);
const allStrings = isMap && Object.values(rawGuides).every((value) => typeof value === "string");
const named = isMap && allStrings ? rawGuides : {};

const install = findInstall(explicitInstall);
let buildPromptForRole;
let registry;
try {
  ({ buildPromptForRole } = await import(pathToFileURL(path.join(install, "dist/prompts/build.js")).href));
  ({ PROMPT_REGISTRY: registry } = await import(pathToFileURL(path.join(install, "dist/tools/registry.js")).href));
} catch (error) {
  stop(`${install} has no dist/prompts/build.js or dist/tools/registry.js that can be loaded (${error.message})`);
}
if (typeof buildPromptForRole !== "function" || !Array.isArray(registry)) {
  stop(`${install} does not export buildPromptForRole and PROMPT_REGISTRY the way this script expects`);
}

let version = "unknown";
try {
  version = JSON.parse(fs.readFileSync(path.join(install, "package.json"), "utf8")).version;
} catch {
  version = "unknown";
}
process.stdout.write(`agc ${version}\n`);

let problems = 0;
if (rawGuides !== undefined && !(isMap && allStrings)) {
  process.stdout.write("roleGuides is not an object whose values are all strings: agc reads it as absent\n");
  problems += 1;
}
for (const key of Object.keys(named)) {
  if (!ROLES.includes(key)) {
    process.stdout.write(`roleGuides names "${key}", which is not a role agc serves in two parts: agc ignores the entry\n`);
    problems += 1;
  }
}
for (const role of ROLES) {
  const guidePath = typeof named[role] === "string" ? named[role] : "";
  const entry = registry.find((candidate) => candidate.name === role);
  if (!entry) {
    process.stdout.write(`${role}: this agc has no prompt of that name\n`);
    if (guidePath) problems += 1;
    continue;
  }
  let text = "";
  try {
    const built = buildPromptForRole(entry.skillFile, entry.description, workspace);
    text = built.messages.map((message) => message.content.text).join("\n");
  } catch (error) {
    process.stdout.write(`${role}: the prompt could not be built (${error.message})\n`);
    problems += 1;
    continue;
  }
  if (outFolder) fs.writeFileSync(path.join(outFolder, `${role}.md`), text);
  const hasGuide = /(^|\n)## Role guide\n/.test(text);
  const warnings = text.split("\n").filter((line) => line.startsWith("Warning: role guide"));
  const folder = text.split("\n").find((line) => line.startsWith("Role guide folder: "));
  const hostLoaded = /invoke the skill `[^`]+` with the Skill tool/.test(text);
  if (!guidePath) {
    process.stdout.write(`${role}: no entry in roleGuides; core SOP only (${text.length} chars)\n`);
  } else {
    const mode = hostLoaded ? "the host loads it through the Skill tool" : "body pasted into the prompt";
    let state = "NOT SERVED";
    if (hasGuide) state = warnings.length === 0 ? `served; ${mode}` : `served WITH A WARNING; ${mode}`;
    process.stdout.write(`${role}: ${state}; prompt ${text.length} chars; ${guidePath}\n`);
    if (folder) process.stdout.write(`   ${folder}\n`);
    for (const warning of warnings) process.stdout.write(`   ${warning}\n`);
    if (!hasGuide || warnings.length > 0) problems += 1;
  }
  if (role === "pm" && typeof config.architectureMap === "string") {
    const at = text.indexOf("## Architecture Map Index");
    if (at < 0) {
      process.stdout.write("   architecture map: no block in the pm prompt\n");
      problems += 1;
    } else {
      const block = text.slice(at).split("```");
      const lines = block.length > 1 ? block[1].split("\n").filter((line) => line.trim().length > 0) : [];
      const sections = lines.filter((line) => /^\d+-\d+ /.test(line)).length;
      if (sections > 0) {
        process.stdout.write(`   architecture map: ${config.architectureMap}, ${sections} sections indexed\n`);
      } else {
        process.stdout.write(`   architecture map: ${config.architectureMap} gave no section index (missing file or refused path)\n`);
        problems += 1;
      }
    }
  }
}

if (Object.keys(named).length === 0 && problems === 0) {
  process.stdout.write("result: NO ROLE GUIDES (the config names none)\n");
  process.exit(1);
}
process.stdout.write(problems === 0 ? "result: SERVED\n" : `result: PROBLEMS (${problems})\n`);
process.exit(problems === 0 ? 0 : 1);
