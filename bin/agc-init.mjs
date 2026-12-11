#!/usr/bin/env node
// `agc` — agent-governance-mcp workspace CLI (details: specs/e260c-bin-scripts.md).
//   agc init [--artifacts=local|repo] [--adapter=shared|local] [--knowledge=local|repo]
//     [--pr-host=github|azure-devops|none] [--pr-auto-merge=true|false]  scaffold
//     .current/.config.json, tasks.md, adapters; without --pr-host, only reports the
//     pull-request host detected from origin; without --pr-auto-merge, leaves that key alone.
//     Never writes .current/<lane>/handoff.md: any seeded prev tuple dead-ends the
//     ALLOWED_TRANSITIONS lookup, so the first pm:In_Progress write creates it (E34).
//   agc check  exit 1 on a stale adapter stamp; every other check is advisory.
//   agc feature start|finish|reseed  lane branch + linked worktree lifecycle (E73).
//   agc eject [--yes] [--purge-knowledge]  print or apply the removal plan.
//   agc pr-host  print the resolved pull-request host and where it came from (read-only).
//   agc trial --file <path>... [edits] [--ref <ref>] -- <command>  run it in an edited scratch copy, then remove the copy.

import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import * as crypto from "node:crypto";

// --- version-stamp parsing -------------------------------------------------
// Matches "<!-- agc-version: 3.28.0 -->" and "# agc-version: 3.28.0".
const STAMP_RE = /agc-version:\s*([0-9]+\.[0-9]+\.[0-9]+(?:[-+][0-9A-Za-z.-]+)?)/;

// CLAUDE.md marker block (exact; used by both write and check).
const CLAUDE_BEGIN = "<!-- BEGIN agc-adapter -->";
const CLAUDE_END = "<!-- END agc-adapter -->";

// Adapter registry — drives init write + check scan.
//   rel  = path in the target workspace
//   tpl  = template filename under templates/agent-adapters/
//   mode = "skip" (skip-if-exists, whole-file) | "upsert" (marker-block)
const ADAPTERS = [
  { rel: "CLAUDE.md", tpl: "claude.md", mode: "upsert" },
  { rel: "AGENTS.md", tpl: "codex.md", mode: "skip" },
  { rel: ".antigravityrules", tpl: "antigravity.md", mode: "skip" },
];

const STR_USAGE =
  "Usage: agc <command>\n" +
  "  init [--artifacts=local|repo] [--adapter=shared|local] [--knowledge=local|repo] [--pr-host=github|azure-devops|none] [--pr-auto-merge=true|false]\n" +
  "          Scaffold .current/.config.json, tasks.md, and per-agent entry\n" +
  "          adapters (CLAUDE.md, AGENTS.md, .antigravityrules) in the current\n" +
  "          directory. Existing files are left as-is, except CLAUDE.md's agc\n" +
  "          block and .config.json's \"host\" / \"artifacts\" keys, which are\n" +
  "          upserted. --artifacts=local (the default) keeps .current/,\n" +
  "          tasks.md, qa_reports/ and review_reports/ out of git via\n" +
  "          .git/info/exclude; --artifacts=repo tracks them. If any of them is\n" +
  "          already tracked, omitting the flag declares nothing — choose one.\n" +
  "          --adapter=local puts CLAUDE.md's agc block in CLAUDE.local.md\n" +
  "          instead, kept out of git via .git/info/exclude. With no flag,\n" +
  "          local is picked only on a first install into a tracked CLAUDE.md\n" +
  "          with local artifacts — see docs/install.md.\n" +
  "          --knowledge=local (opt-in, needs local artifacts) also keeps specs/,\n" +
  "          design/, research/, the ticket directory and docs/backlog.md out\n" +
  "          of git; agc feature start then seeds each lane with them.\n" +
  "          --pr-host records the pull-request host in .config.json; without\n" +
  "          it, init only prints the host it detected from origin.\n" +
  "  check   Warn if any generated adapter files are stale vs the installed\n" +
  "          agent-governance-mcp version.\n" +
  "  pr-host          print the pull-request host this workspace resolves to\n" +
  "  trial            run a command in an edited scratch copy of a commit, then remove the copy\n";

// --- version / template helpers --------------------------------------------

// Resolve the agc package root from this script's own location (mirror
// scripts/check-version.mjs:13-16). NOT process.cwd(): `agc` runs inside a
// target workspace whose package.json is unrelated. import.meta.url reflects
// the real module path in both local-dev and `npx github:` modes.
function pkgRoot() {
  const here = path.dirname(fileURLToPath(import.meta.url)); // <pkg>/bin
  return path.resolve(here, ".."); // <pkg>
}

// Read installed agc version from <pkgRoot>/package.json. Throws if unreadable
// — a broken install should fail loudly, not compare against undefined.
function installedVersion() {
  return JSON.parse(
    fs.readFileSync(path.join(pkgRoot(), "package.json"), "utf-8")
  ).version;
}

// The placeholder every adapter template carries where the version goes.
const AGC_VERSION_TOKEN = "{{AGC_VERSION}}";

// Read an adapter template as shipped, placeholder intact.
function readAdapterTemplate(tplName) {
  return fs.readFileSync(path.join(pkgRoot(), "templates/agent-adapters", tplName), "utf-8");
}

// Read a template, replace every {{AGC_VERSION}} with `version`, return text.
function stampTemplate(tplName, version) {
  return readAdapterTemplate(tplName).split(AGC_VERSION_TOKEN).join(version);
}

// Where `agc init --adapter=<value>` puts the CLAUDE.md marker block: the
// shared, usually tracked CLAUDE.md, or CLAUDE.local.md, which Claude Code
// loads beside it and which agc keeps out of git via info/exclude.
const ADAPTER_PLACEMENTS = { shared: "CLAUDE.md", local: "CLAUDE.local.md" };

// Whether `text` holds a well-formed agc block: BEGIN marker, then END later.
// The one definition of "holds a block" for init, check and eject.
function holdsClaudeBlock(text) {
  const beginIdx = text.indexOf(CLAUDE_BEGIN);
  const endIdx = text.indexOf(CLAUDE_END);
  return beginIdx !== -1 && endIdx !== -1 && endIdx > beginIdx;
}

// holdsClaudeBlock() for a file; false when it is absent or unreadable.
function fileHoldsClaudeBlock(abs) {
  try {
    return holdsClaudeBlock(fs.readFileSync(abs, "utf-8"));
  } catch {
    return false;
  }
}

// Upsert the marker-delimited block into `rel` (CLAUDE.md or CLAUDE.local.md).
//   file absent           -> create the file containing just the block.
//   file present, no block-> append a blank line + block.
//   file present, block   -> replace text between markers (inclusive); prose untouched.
// Returns "created" | "appended" | "updated".
function writeClaudeBlock(cwd, stampedBlock, rel = "CLAUDE.md") {
  const target = path.join(cwd, rel);
  const block = stampedBlock.replace(/\n+$/, ""); // normalize trailing newlines

  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, block + "\n");
    return "created";
  }

  const existing = fs.readFileSync(target, "utf-8");
  const beginIdx = existing.indexOf(CLAUDE_BEGIN);
  const endIdx = existing.indexOf(CLAUDE_END);

  if (beginIdx !== -1 && endIdx !== -1 && endIdx > beginIdx) {
    // Replace the existing block in place (markers inclusive). Atomic:
    // this mutates an EXISTING file that may carry the adopter's own prose
    // outside the markers — same class of exposure as the atomic-write fix
    // used for .config.json below, higher stakes here because that prose
    // is unrecoverable, not regenerable like .config.json.
    const before = existing.slice(0, beginIdx);
    const after = existing.slice(endIdx + CLAUDE_END.length);
    atomicWriteFile(target, before + block + after);
    return "updated";
  }

  // No block present — append after the user's prose. Also an in-place
  // mutation of an EXISTING file (unlike the brand-new-file "created"
  // branch above, which has no prior content to lose) — same exposure and
  // fix as the "updated" branch just above.
  const sep = existing.endsWith("\n") ? "\n" : "\n\n";
  atomicWriteFile(target, existing + sep + block + "\n");
  return "appended";
}

// Atomic in-place write: tmp file + renameSync, like tools/config.ts
// atomicWriteConfig(), so an interrupted write never truncates the target.
// Symlinks are resolved first so the write goes through the link instead of
// replacing it (E102). Hardlinks are unsupported by decision. Why, and what
// the dangling-symlink catch is for: see specs/e260c-bin-scripts.md.
function atomicWriteFile(target, content) {
  let resolvedTarget;
  try {
    resolvedTarget = fs.realpathSync(target);
  } catch (err) {
    if (err && err.code === "ENOENT") {
      // Distinguish the two ENOENT causes instead of assuming a dangling
      // symlink: lstatSync (does not follow the link) tells us whether
      // `target` itself is a symlink at all.
      let isSymlink = false;
      try {
        isSymlink = fs.lstatSync(target).isSymbolicLink();
      } catch {
        // target vanished between the failed realpathSync and this
        // lstatSync (or was never there) — fall through as plain-missing.
      }
      throw new Error(
        isSymlink
          ? `agc: cannot write ${target} — it is a symlink that does not ` +
              `resolve to anything (dangling)`
          : `agc: cannot write ${target} — no such file or directory`
      );
    }
    throw err;
  }

  // Preserve the existing file's mode (E102 / R3-C) instead of letting a
  // freshly-created tmp file take the process default (0666 & ~umask,
  // typically 0644) — without this, a deliberately-restricted 0600
  // CLAUDE.md silently widens to 0644 on every write through this
  // function. chmodSync (rather than passing `mode` to writeFileSync) is
  // used deliberately: it copies the exact mode regardless of umask, which
  // an open()-time mode does not.
  let mode;
  try {
    mode = fs.statSync(resolvedTarget).mode;
  } catch {
    mode = undefined; // shouldn't happen — resolvedTarget just resolved above
  }

  const tmpPath = `${resolvedTarget}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, content, "utf-8");
    if (mode !== undefined) fs.chmodSync(tmpPath, mode);
    fs.renameSync(tmpPath, resolvedTarget);
  } finally {
    // Clean up the tmp file (E102 / R3-C): a failure between opening tmpPath
    // and the rename above (ENOSPC mid-write is the realistic case) must not
    // strand a partial `.tmp` file beside the target file (the resolved
    // target's directory — e.g. the dotfiles dir a symlinked CLAUDE.md points
    // into, not necessarily the repo). A successful renameSync already
    // consumed tmpPath, so this unlink is a normal no-op on the success path
    // (ENOENT, swallowed) and only does real cleanup on failure.
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      // already consumed by a successful rename, or never created
    }
  }
}

// Upsert top-level "host": "claude-code" into an EXISTING .current/.config.json
// (E100) by a byte-preserving splice, not a JSON round-trip, so a large
// driftBaselineIds array is never reformatted.
//   returns "updated"   — key added or repaired, file rewritten
//   returns "has-host"  — host already a non-empty string; never overwritten
//   returns "malformed" — not a JSON object, or no unambiguous rewrite; untouched
function upsertHostKey(abs) {
  const raw = fs.readFileSync(abs, "utf-8");
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return "malformed";
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return "malformed";
  }

  // Value test, not presence test — MUST mirror the consumer:
  // tools/config.ts:255-258 surfaces `host` only when it is a non-empty
  // string. A `host` key that exists but holds "", null, or false reads as
  // ABSENT to that consumer, so treating hasOwnProperty alone as "declared"
  // silently reinstates the exact defect this function exists to close (a host
  // key present but empty read as declared, E100) — permanently, since a plain
  // presence check never becomes false again.
  const hasHostKey = Object.prototype.hasOwnProperty.call(parsed, "host");
  const hostIsDeclared =
    hasHostKey && typeof parsed.host === "string" && parsed.host.length > 0;
  if (hostIsDeclared) {
    return "has-host";
  }

  const updated = spliceTopLevelKey(raw, "host", '"claude-code"', hasHostKey);
  if (updated === null) return "malformed";

  // Load-bearing reparse guard: the splice regex is unanchored and may hit a
  // nested `host` first. The top-level value was not a non-empty string before
  // the splice, so it is one now only if the splice hit the top-level key.
  let reparsed;
  try {
    reparsed = JSON.parse(updated);
  } catch {
    return "malformed";
  }
  if (typeof reparsed.host !== "string" || reparsed.host.length === 0) {
    return "malformed";
  }

  atomicWriteFile(abs, updated);
  return "updated";
}

// Byte-preserving splice of one top-level `"<key>": <literal>` pair, shared by
// upsertHostKey and upsertArtifactsKey. `key` is an internal literal, never user
// input. Returns the new text or null. Callers MUST reparse: the key regex is
// unanchored and can hit a nested occurrence first.
//   hasKey = true  -> repair the existing value in place (a second copy would
//                     leave duplicate keys, and JSON.parse keeps the last one)
//   hasKey = false -> insert after the opening brace, reusing the file's indent
const JSON_SCALAR_SRC = /("(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.source;

function spliceTopLevelKey(raw, key, literal, hasKey) {
  if (hasKey) {
    const m = new RegExp(`("${key}"\\s*:\\s*)` + JSON_SCALAR_SRC).exec(raw);
    if (!m) {
      // No `"<key>": <scalar>` text anywhere: the top-level value is non-scalar
      // and no other key shares the name. A wrong-occurrence match is not
      // caught here; the caller's reparse guard rejects it.
      return null;
    }
    return raw.slice(0, m.index) + m[1] + literal + raw.slice(m.index + m[0].length);
  }
  const openBrace = raw.indexOf("{");
  if (openBrace === -1) return null;
  const afterBrace = raw.slice(openBrace + 1);
  const leadingWs = /^\s*/.exec(afterBrace)[0];
  const isEmptyObject = afterBrace.slice(leadingWs.length).startsWith("}");
  return isEmptyObject
    ? raw.slice(0, openBrace + 1) + `\n  "${key}": ${literal}\n` + afterBrace
    : raw.slice(0, openBrace + 1) +
        leadingWs +
        `"${key}": ${literal},` +
        leadingWs +
        afterBrace.slice(leadingWs.length);
}

// The two values the "artifacts" config key may hold. Mirrors the server's
// narrow filter in tools/config.ts: any other value reads as undeclared.
function isArtifactsMode(v) {
  return v === "local" || v === "repo";
}

// Upsert top-level "artifacts": "<value>" (or `key`, another local|repo mode
// key such as "knowledge") into an EXISTING .current/.config.json,
// with the same splice and reparse guard as upsertHostKey. Unlike `host`, the
// other valid value IS overwritten: the value is always an explicit request
// (or the fresh-workspace default), so switching local <-> repo is legitimate.
//   returns "updated"       — key added, repaired, or switched; file rewritten
//   returns "has-artifacts" — already this value; file left byte-identical
//   returns "malformed"     — not a JSON object, or no unambiguous rewrite
function upsertArtifactsKey(abs, value, key = "artifacts") {
  const raw = fs.readFileSync(abs, "utf-8");
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return "malformed";
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    return "malformed";
  }
  if (parsed[key] === value) return "has-artifacts";

  const hasKey = Object.prototype.hasOwnProperty.call(parsed, key);
  const updated = spliceTopLevelKey(raw, key, JSON.stringify(value), hasKey);
  if (updated === null) return "malformed";

  // Load-bearing for the same reason as upsertHostKey's guard: the
  // top-level value was confirmed NOT to equal `value` above, so it can
  // only equal it now if the splice hit the top-level occurrence.
  let reparsed;
  try {
    reparsed = JSON.parse(updated);
  } catch {
    return "malformed";
  }
  if (reparsed === null || typeof reparsed !== "object" || reparsed[key] !== value) {
    return "malformed";
  }

  atomicWriteFile(abs, updated);
  return "updated";
}

// The already-declared value in an existing config, or undefined when the
// file is absent, unparseable, or holds no valid "artifacts" value. Read-only;
// a malformed file is reported later by the upserts themselves.
function readDeclaredArtifacts(abs) {
  try {
    const parsed = JSON.parse(fs.readFileSync(abs, "utf-8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && isArtifactsMode(parsed.artifacts)) {
      return parsed.artifacts;
    }
  } catch {
    // absent / unreadable / unparseable — undeclared
  }
  return undefined;
}

// The values the "prHost" key may hold. Mirrors the filter in tools/config.ts.
function isPrHostSetting(v) {
  return v === "github" || v === "azure-devops" || v === "none";
}

// The usable "prHost" value of the config at `abs`, or undefined. Read raw,
// never through loadConfig, which may heal-write.
function readDeclaredPrHost(abs) {
  try {
    const parsed = JSON.parse(fs.readFileSync(abs, "utf-8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && isPrHostSetting(parsed.prHost)) {
      return parsed.prHost;
    }
  } catch {
    // absent / unreadable / unparseable — not set
  }
  return undefined;
}

// The pull-request host resolver (dist/tools/pr-host.js), loaded only by the
// init and pr-host paths. Throws a FeatureError naming the file when missing.
async function loadPrHost(command) {
  try {
    return await import(new URL("../dist/tools/pr-host.js", import.meta.url).href);
  } catch (err) {
    throw new FeatureError(
      `${command}: cannot load dist/tools/pr-host.js from the agc install ` +
        `(${err && err.message ? err.message : String(err)}) — run \`npm run build\``
    );
  }
}

// The resolver's git seam: git's own output is captured, never printed, and
// any failure (git missing included) is a non-zero status.
function prHostGit(args, cwd) {
  try {
    return gitTry(cwd, args);
  } catch {
    return { status: 1, stdout: "", stderr: "" };
  }
}

// The already-declared "knowledge" value ("local" | "repo"), or undefined, and
// the configured ticket directory (raw value, or undefined), from an existing
// config. Read raw like readDeclaredArtifacts: never through loadConfig.
function readDeclaredKnowledge(abs) {
  try {
    const parsed = JSON.parse(fs.readFileSync(abs, "utf-8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return {
        knowledge: isArtifactsMode(parsed.knowledge) ? parsed.knowledge : undefined,
        ticketDir: parsed.ticketDir,
      };
    }
  } catch {
    // absent / unreadable / unparseable — undeclared
  }
  return { knowledge: undefined, ticketDir: undefined };
}

// The ticket directory as a workspace-relative posix path without a trailing
// slash: a usable configured `ticketDir` (the server's rule in
// tools/config.ts: relative, no "~", not "." or above the workspace), else
// docs/tickets.
function knowledgeTicketDir(value) {
  if (typeof value !== "string" || value.trim() === "") return "docs/tickets";
  if (path.posix.isAbsolute(value) || path.win32.isAbsolute(value) || /^[A-Za-z]:/.test(value) || value.startsWith("~")) {
    return "docs/tickets";
  }
  const normalized = path.posix.normalize(value.replace(/\\/g, "/")).replace(/\/$/, "");
  return normalized === "." || normalized.split("/")[0] === ".." ? "docs/tickets" : normalized;
}

// --- subcommand: init ------------------------------------------------------
// Parse `agc init`'s arguments. `--help` / `-h` anywhere wins: every argument
// is scanned for them before any is parsed, so a bad value elsewhere (or
// `--pr-host --help`) still yields help, and the result is { help: true }.
// Otherwise only --artifacts, --adapter, --knowledge, --pr-host and
// --pr-auto-merge are recognised (`--name value` or `--name=value`); any other
// argument (unknown option, positional, lone `--` or `-`) and any invalid value
// throws a usage error BEFORE anything is written, so a typo never leaves a
// partial scaffold behind. Returns { artifacts, adapter, knowledge, prHost,
// prAutoMerge } — each undefined when omitted; prAutoMerge is a boolean.
function parseInitArgs(argv) {
  if (argv.some((a) => a === "--help" || a === "-h")) return { help: true };
  let artifacts;
  let adapter;
  let knowledge;
  let prHost;
  let prAutoMerge;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--artifacts") {
      artifacts = i + 1 < argv.length ? argv[++i] : "";
    } else if (a.startsWith("--artifacts=")) {
      artifacts = a.slice("--artifacts=".length);
    } else if (a === "--adapter") {
      adapter = i + 1 < argv.length ? argv[++i] : "";
    } else if (a.startsWith("--adapter=")) {
      adapter = a.slice("--adapter=".length);
    } else if (a === "--knowledge") {
      knowledge = i + 1 < argv.length ? argv[++i] : "";
    } else if (a.startsWith("--knowledge=")) {
      knowledge = a.slice("--knowledge=".length);
    } else if (a === "--pr-host") {
      prHost = i + 1 < argv.length ? argv[++i] : "";
    } else if (a.startsWith("--pr-host=")) {
      prHost = a.slice("--pr-host=".length);
    } else if (a === "--pr-auto-merge") {
      prAutoMerge = i + 1 < argv.length ? argv[++i] : "";
    } else if (a.startsWith("--pr-auto-merge=")) {
      prAutoMerge = a.slice("--pr-auto-merge=".length);
    } else {
      throw usageError(`agc init: unknown option ${a}`);
    }
  }
  if (artifacts !== undefined && !isArtifactsMode(artifacts)) {
    throw usageError(
      `agc init: --artifacts must be "local" or "repo" (got ${JSON.stringify(artifacts)})`
    );
  }
  if (adapter !== undefined && !Object.prototype.hasOwnProperty.call(ADAPTER_PLACEMENTS, adapter)) {
    throw usageError(`agc init: --adapter must be "shared" or "local" (got ${JSON.stringify(adapter)})`);
  }
  if (knowledge !== undefined && !isArtifactsMode(knowledge)) {
    throw usageError(`agc init: --knowledge must be "local" or "repo" (got ${JSON.stringify(knowledge)})`);
  }
  if (prHost !== undefined && !isPrHostSetting(prHost)) {
    throw usageError(`agc init: --pr-host must be "github", "azure-devops" or "none" (got ${JSON.stringify(prHost)})`);
  }
  if (prAutoMerge !== undefined && prAutoMerge !== "true" && prAutoMerge !== "false") {
    throw usageError(`agc init: --pr-auto-merge must be "true" or "false" (got ${JSON.stringify(prAutoMerge)})`);
  }
  return {
    artifacts,
    adapter,
    knowledge,
    prHost,
    prAutoMerge: prAutoMerge === undefined ? undefined : prAutoMerge === "true",
  };
}

// The init.* line for a workspace with no usable "prHost": what the origin
// remote says, and the command that records it. Writes nothing.
function prHostDetectedLine(resolution) {
  const { host, originHost } = resolution;
  if (host === "none") return "agc init — no origin remote: detected none; run agc init --pr-host=none to record it";
  if (host === "unknown") {
    return (
      `agc init — cannot tell the pull-request host from origin (${originHost}); ` +
      `run agc init --pr-host=github|azure-devops|none to record it`
    );
  }
  return `agc init — detected ${host} from origin (${originHost}); run agc init --pr-host=${host} to record it`;
}

async function runInit(cwd, argv = []) {
  // NOTE (E34): no .current/<lane>/handoff.md is scaffolded here. The transition
  // matrix's only fresh-workspace key is null:null — "handoff.md absent" —
  // so ANY seeded (last_agent, status) tuple (the old pm:Not_Started
  // template, or even an empty-status pm:null) has no ALLOWED_TRANSITIONS
  // entry and rejects every subsequent tw_update_state. The first
  // pm:In_Progress write creates the file through the normal null:null edge.

  // Everything that can fail on bad input or an unusable git setup runs
  // before the first write, so a failure leaves the directory untouched.
  const parsed = parseInitArgs(argv);
  if (parsed.help) {
    process.stdout.write(STR_USAGE);
    return;
  }
  const {
    artifacts: requested,
    adapter: requestedAdapter,
    knowledge: requestedKnowledge,
    prHost: requestedPrHost,
    prAutoMerge: requestedPrAutoMerge,
  } = parsed;
  const repoRoot = resolveRepoRootOrNull(cwd); // null = not inside a git repo
  // Rules and pathspecs are anchored at the workspace, not at the repo root:
  // run from a subdirectory, the scaffold lands there and so must the rules.
  const workspace = repoRoot === null ? null : repoRelativeWorkspacePrefix(repoRoot, cwd);
  const tracked = repoRoot === null ? [] : trackedArtifactPaths(repoRoot, artifactPathsForPrefix(workspace.prefix));

  const configRel = ".current/.config.json";
  const configAbs = path.join(cwd, configRel);
  const declared = readDeclaredArtifacts(configAbs);

  // Pull-request host: without the flag and with no usable key, only report
  // what origin says. The probe is read-only and never fails init: a missing
  // dist/tools/pr-host.js skips the line.
  let prHostLine = null;
  if (requestedPrHost === undefined && readDeclaredPrHost(configAbs) === undefined) {
    const prHostModule = await loadPrHost("agc init").catch(() => null);
    if (prHostModule !== null) {
      prHostLine = prHostDetectedLine(prHostModule.resolvePrHost(cwd, {}, prHostGit));
    }
  }

  // Effective mode: an explicit flag wins; otherwise keep what is already
  // declared; otherwise default to "local" — but only on a tree where no
  // artifact path is tracked yet. On a tree that already tracks one, a
  // silent "local" would add exclude rules that do nothing for those files
  // and record a choice the user never made, so nothing is declared and the
  // user is asked to pick (mode = null).
  let mode;
  if (requested !== undefined) mode = requested;
  else if (declared !== undefined) mode = declared;
  else mode = tracked.length > 0 ? null : "local";
  // Only write the key when the user asked for a value, or when the default
  // applies to an undeclared workspace. An already-declared value re-read
  // without a flag is left byte-identical.
  const keyValue = requested !== undefined ? requested : declared === undefined ? mode : null;

  // Knowledge mode: an explicit flag wins, else the declared value; absent
  // means "repo" (nothing changes). Only a flag writes the key. "local" needs
  // local artifacts: the lane seed record lives in the git-ignored .current/.
  const declaredKnowledge = readDeclaredKnowledge(configAbs);
  const knowledgeLocal = (requestedKnowledge ?? declaredKnowledge.knowledge) === "local";
  if (knowledgeLocal && mode !== "local") {
    throw usageError(
      `agc init: --knowledge=local needs local artifacts — the lane seed record lives in the git-ignored ` +
        `.current/; re-run with --artifacts=local`
    );
  }
  const ticketDir = knowledgeTicketDir(declaredKnowledge.ticketDir);
  if (knowledgeLocal && repoRoot !== null && ticketDir.split("/").some((seg) => GITIGNORE_UNSAFE_SEGMENT_RE.test(seg))) {
    throw usageError(
      `agc init: refusing --knowledge=local — ticketDir "${escapeSegmentForDisplay(ticketDir)}" contains a character ` +
        `unsafe for a gitignore exclude rule (a wildcard, a backslash, or a control character). ` +
        `Rename the directory, or re-run with --knowledge=repo.`
    );
  }
  const knowledgeBaseRules = [...new Set([...KNOWLEDGE_LOCAL_RULES, `/${ticketDir}/`, `/${BACKLOG_REL}`])];

  // A workspace path segment with a character unsafe for a gitignore exclude
  // rule (see GITIGNORE_UNSAFE_SEGMENT_RE) cannot be turned into an exclude
  // rule that matches exactly the scaffold, so local mode refuses here —
  // before any write. "repo" never writes the exclude file, and outside git
  // there is no exclude file, so neither is affected.
  if (mode === "local" && workspace !== null && workspace.unsafeSegment !== null) {
    throw usageError(
      `agc init: refusing --artifacts=local — workspace path segment "${escapeSegmentForDisplay(workspace.unsafeSegment)}" ` +
        `contains a character unsafe for a gitignore exclude rule (a wildcard, a backslash, or a control character), ` +
        `so the exclude rule agc would write could match unintended files or be split across lines. ` +
        `Rename the directory, or re-run with --artifacts=repo.`
    );
  }

  // Where CLAUDE.md's agc block goes. An explicit --adapter wins. Otherwise
  // a re-run keeps the block where it already is: "local" when only
  // CLAUDE.local.md holds it, in any artifacts mode and git state. Failing
  // that, "local" only on a first install into a team file: inside git,
  // CLAUDE.md tracked, artifacts mode "local", and no block in CLAUDE.md yet.
  // With "knowledge": "local", "local" whenever CLAUDE.md holds no block yet,
  // tracked or not: a new untracked CLAUDE.md would be visible to git.
  // Every other case is "shared", so a workspace whose CLAUDE.md holds the
  // block (alone or beside CLAUDE.local.md) re-runs exactly as before.
  const claudeTracked = isWorkspaceFileTracked({ repoRoot, workspace }, "CLAUDE.md");
  const claudeHoldsBlock = fileHoldsClaudeBlock(path.join(cwd, "CLAUDE.md"));
  const localHoldsBlock = fileHoldsClaudeBlock(path.join(cwd, ADAPTER_PLACEMENTS.local));
  const keepsLocalBlock = requestedAdapter === undefined && localHoldsBlock && !claudeHoldsBlock;
  const adapter =
    requestedAdapter !== undefined
      ? requestedAdapter
      : keepsLocalBlock
        ? "local"
        : (claudeTracked || knowledgeLocal) && mode === "local" && !claudeHoldsBlock
          ? "local"
          : "shared";

  // Same refusal as local artifacts: the CLAUDE.local.md exclude rule is
  // built from the workspace prefix, so an unsafe segment cannot be anchored.
  // When no --adapter was given, the message names why "local" was picked
  // instead of blaming a flag the user never passed.
  if (adapter === "local" && workspace !== null && workspace.unsafeSegment !== null) {
    if (keepsLocalBlock) {
      throw usageError(
        `agc init: refusing to update the agc block in CLAUDE.local.md — no --adapter was given, so local placement ` +
          `was picked because CLAUDE.local.md already holds the agc block, but workspace path segment ` +
          `"${escapeSegmentForDisplay(workspace.unsafeSegment)}" contains a character unsafe for a gitignore exclude rule ` +
          `(a wildcard, a backslash, or a control character), so the CLAUDE.local.md exclude rule agc would write ` +
          `could match unintended files or be split across lines. Rename the directory, or move the agc block ` +
          `from CLAUDE.local.md into CLAUDE.md and re-run.`
      );
    }
    throw usageError(
      `agc init: refusing --adapter=local — workspace path segment "${escapeSegmentForDisplay(workspace.unsafeSegment)}" ` +
        `contains a character unsafe for a gitignore exclude rule (a wildcard, a backslash, or a control character), ` +
        `so the exclude rule agc would write could match unintended files or be split across lines. ` +
        `Rename the directory, or re-run with --adapter=shared.`
    );
  }

  const configTemplate =
    `{
  "schema_version": 2,
  "host": "claude-code"` +
    (keyValue ? `,\n  "artifacts": ${JSON.stringify(keyValue)}` : "") +
    (requestedKnowledge ? `,\n  "knowledge": ${JSON.stringify(requestedKnowledge)}` : "") +
    (requestedPrHost ? `,\n  "prHost": ${JSON.stringify(requestedPrHost)}` : "") +
    (requestedPrAutoMerge !== undefined ? `,\n  "prAutoMerge": ${JSON.stringify(requestedPrAutoMerge)}` : "") +
    `
}
`;

  const tasksTemplate = `# Tasks

<!-- Append via tw_add_task. -->

## Completed

<!-- tw_complete_task will move items here -->
`;

  const created = [];
  const skipped = [];
  const updated = [];
  const notUpdated = [];
  const warnings = [];
  const notices = []; // extra stdout lines
  const errBlocks = []; // multi-line stderr messages, printed verbatim
  let artifactsRecorded = false;
  if (prHostLine !== null) notices.push(prHostLine);

  // .current/.config.json — special-cased (E100): a brand-new workspace
  // gets the full template (already carries "host", and "artifacts" when a
  // value is being recorded); an EXISTING file gets in-place key upserts
  // rather than a blanket skip, so re-running `agc init` in a workspace that
  // predates either key still gains it. .current/ itself is created by the
  // mkdirSync in this block — the loop below (remaining scaffolding) never
  // creates .current/.
  {
    if (!fs.existsSync(configAbs)) {
      fs.mkdirSync(path.dirname(configAbs), { recursive: true });
      fs.writeFileSync(configAbs, configTemplate);
      created.push(configRel);
      artifactsRecorded = Boolean(keyValue);
      if (requestedPrHost) notices.push(`agc init — prHost ${requestedPrHost} recorded`);
      if (requestedPrAutoMerge !== undefined) notices.push(`agc init — prAutoMerge ${requestedPrAutoMerge} recorded`);
    } else {
      const hostResult = upsertHostKey(configAbs);
      const artifactsResult = keyValue ? upsertArtifactsKey(configAbs, keyValue) : "has-artifacts";
      artifactsRecorded = artifactsResult !== "malformed" && (keyValue !== null || declared !== undefined);
      const knowledgeResult = requestedKnowledge
        ? upsertArtifactsKey(configAbs, requestedKnowledge, "knowledge")
        : "has-artifacts";
      const prHostResult = requestedPrHost
        ? upsertArtifactsKey(configAbs, requestedPrHost, "prHost")
        : "has-artifacts";
      const prAutoMergeResult =
        requestedPrAutoMerge !== undefined
          ? upsertArtifactsKey(configAbs, requestedPrAutoMerge, "prAutoMerge")
          : "has-artifacts";
      const results = [hostResult, artifactsResult, knowledgeResult, prHostResult, prAutoMergeResult];
      if (hostResult === "malformed") {
        warnings.push(
          `${configRel}: could not add "host" — left untouched (not valid JSON, ` +
            `or the "host" key could not be rewritten unambiguously)`
        );
      }
      if (artifactsResult === "malformed") {
        warnings.push(
          `${configRel}: could not add "artifacts" — left untouched (not valid JSON, ` +
            `or the "artifacts" key could not be rewritten unambiguously)`
        );
      }
      if (knowledgeResult === "malformed") {
        warnings.push(
          `${configRel}: could not add "knowledge" — left untouched (not valid JSON, ` +
            `or the "knowledge" key could not be rewritten unambiguously)`
        );
      }
      if (prHostResult === "malformed") {
        warnings.push(
          `${configRel}: could not add "prHost" — left untouched (not valid JSON, ` +
            `or the "prHost" key could not be rewritten unambiguously)`
        );
      } else if (requestedPrHost) {
        notices.push(`agc init — prHost ${requestedPrHost} recorded`);
      }
      if (prAutoMergeResult === "malformed") {
        warnings.push(
          `${configRel}: could not add "prAutoMerge" — left untouched (not valid JSON, ` +
            `or the "prAutoMerge" key could not be rewritten unambiguously)`
        );
      } else if (requestedPrAutoMerge !== undefined) {
        notices.push(`agc init — prAutoMerge ${requestedPrAutoMerge} recorded`);
      }
      if (results.includes("updated")) {
        updated.push(configRel);
      } else if (results.includes("malformed")) {
        // Left byte-identical. Reported in its own bucket, NOT "skipped":
        // this file was rejected, not left alone because it was already
        // correct, and a caller scripting against the structured stdout
        // bucket lists (created/updated/skipped/not updated) needs to be
        // able to tell the two apart without having to parse the free-text
        // stderr warning below for the distinction.
        notUpdated.push(configRel);
      } else {
        skipped.push(configRel);
      }
    }
  }

  // Git-side half of the artifacts choice. "repo" writes nothing here: a
  // stale exclude line left by an earlier "local" run has no effect once the
  // path is tracked, so there is nothing to clean up.
  if (mode === "local") {
    if (repoRoot === null) {
      if (artifactsRecorded) {
        errBlocks.push(
          `agc init — note: not inside a git repository — skipped .git/info/exclude; ` +
            `recorded "artifacts": "local" in .current/.config.json`
        );
      }
    } else {
      const added = upsertSharedExclude(repoRoot, artifactExcludeRulesForPrefix(workspace.prefix));
      if (added.length > 0) {
        notices.push(`agc init — added ${added.join(", ")} to the shared info/exclude`);
      }
      if (tracked.length > 0) {
        // Report only. Untracking is left to the user: `git rm --cached`
        // stages deletions for every teammate and cannot remove the files
        // from history, so it must be a deliberate human act.
        errBlocks.push(
          `agc init — warning: the following artifact path(s) are already tracked in this repo — ` +
            `the exclude rule just added has no effect on tracked files:\n` +
            tracked.map((t) => `  ${t.display}`).join("\n") +
            // The targets are repo-relative; from a subdirectory workspace
            // they only resolve when pasted at the repo root, so say so.
            `\nUntrack them with${workspace.prefix === "" ? "" : " (run from the repository root)"}:\n` +
            `  git rm -r --cached ${tracked.map((t) => t.target).join(" ")}\n` +
            `Note: history still contains these files after that command.`
        );
      }
    }
  } else if (mode === null) {
    errBlocks.push(
      `agc init — the following artifact path(s) are already tracked in this repo:\n` +
        tracked.map((t) => `  ${t.display}`).join("\n") +
        `\nNot defaulting to "local" automatically — re-run with --artifacts=local ` +
        `or --artifacts=repo to choose explicitly.`
    );
  }

  // Git-side half of the knowledge choice (mode is "local" here, by the
  // refusal above). "repo" writes nothing, as for artifacts. AGENTS.md and
  // .antigravityrules get a rule only when they are agc's own: absent (init
  // creates them below) or untracked and stamped; a team file never does.
  if (knowledgeLocal && repoRoot !== null) {
    const agcAdapters = ADAPTERS.filter(({ rel, mode: m }) => {
      if (m !== "skip" || isWorkspaceFileTracked({ repoRoot, workspace }, rel)) return false;
      const abs = path.join(cwd, rel);
      return !fs.existsSync(abs) || STAMP_RE.test(fs.readFileSync(abs, "utf-8"));
    }).map(({ rel }) => `/${rel}`);
    const added = upsertSharedExclude(
      repoRoot,
      artifactExcludeRulesForPrefix(workspace.prefix, [...knowledgeBaseRules, ...agcAdapters])
    );
    if (added.length > 0) {
      notices.push(`agc init — added ${added.join(", ")} to the shared info/exclude`);
    }
    const trackedKnowledge = trackedArtifactPaths(repoRoot, artifactPathsForPrefix(workspace.prefix, knowledgeBaseRules));
    if (trackedKnowledge.length > 0) {
      // Report only, as for artifacts: untracking is a deliberate human act.
      errBlocks.push(
        `agc init — warning: the following knowledge path(s) are already tracked in this repo — ` +
          `the exclude rule just added has no effect on tracked files:\n` +
          trackedKnowledge.map((t) => `  ${t.display}`).join("\n") +
          `\nUntrack them with${workspace.prefix === "" ? "" : " (run from the repository root)"}:\n` +
          `  git rm -r --cached ${trackedKnowledge.map((t) => t.target).join(" ")}\n` +
          `Note: history still contains these files after that command.`
      );
    }
  }

  // Git-side half of the adapter choice, independent of the artifacts mode.
  // A CLAUDE.md that still holds the block is never edited here: it is a
  // shared file, so removing the block is the user's own commit.
  if (adapter === "local") {
    if (repoRoot === null) {
      errBlocks.push(
        `agc init — note: not inside a git repository — skipped .git/info/exclude for CLAUDE.local.md`
      );
    } else {
      const added = upsertSharedExclude(
        repoRoot,
        artifactExcludeRulesForPrefix(workspace.prefix, ADAPTER_LOCAL_EXCLUDE_RULES)
      );
      if (added.length > 0) {
        notices.push(`agc init — added ${added.join(", ")} to the shared info/exclude`);
      }
    }
    if (claudeHoldsBlock) {
      errBlocks.push(
        `agc init — note: CLAUDE.md still holds an agc adapter block; the block was also written to ` +
          `CLAUDE.local.md. agc init does not edit CLAUDE.md: delete the lines from ` +
          `"${CLAUDE_BEGIN}" to "${CLAUDE_END}" there by hand and commit that change.`
      );
    }
  }

  // Remaining scaffolding (preserved verbatim; skip-if-exists). A fresh
  // workspace whose `_primary` ledger path is not git-ignored gets the layout
  // the server's E125a forward migration would write on its first task read,
  // so that read leaves the tree clean (E475).
  const files = primaryLayoutWanted(cwd)
    ? primaryLayoutFiles(tasksTemplate)
    : [{ rel: "tasks.md", content: tasksTemplate }];
  for (const { rel, content } of files) {
    const abs = path.join(cwd, rel);
    if (fs.existsSync(abs)) {
      skipped.push(rel);
      continue;
    }
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
    created.push(rel);
  }

  // Per-agent entry adapters.
  const ver = installedVersion();
  for (const { rel, tpl, mode } of ADAPTERS) {
    if (mode === "upsert") {
      const target = ADAPTER_PLACEMENTS[adapter];
      const result = writeClaudeBlock(cwd, stampTemplate(tpl, ver), target);
      if (result === "updated" || result === "appended") {
        updated.push(target); // both mean the file pre-existed
      } else {
        created.push(target); // "created" — brand-new file
      }
      // Only a fresh append prints this: an in-place update is an existing
      // adopter's re-run, whose output stays as it was. No git command runs.
      if (adapter === "shared" && result === "appended" && claudeTracked) {
        errBlocks.push(
          `agc init — note: CLAUDE.md is tracked by git, so the agc adapter block just added to it shows in ` +
            `the team's diff — to keep the block out of git, use agc init --adapter=local (see docs/install.md)`
        );
      }
      continue;
    }
    // mode === "skip": writes only when `abs` does not exist yet, so there is
    // no in-place mutation to make atomic; an existing file is left untouched.
    const abs = path.join(cwd, rel);
    if (fs.existsSync(abs)) {
      skipped.push(rel);
      continue;
    }
    fs.writeFileSync(abs, stampTemplate(tpl, ver));
    created.push(rel);
  }

  if (created.length > 0) {
    process.stdout.write(`Created: ${created.join(", ")}\n`);
  }
  if (updated.length > 0) {
    process.stdout.write(`Updated: ${updated.join(", ")}\n`);
  }
  if (skipped.length > 0) {
    process.stdout.write(`Skipped (already exists): ${skipped.join(", ")}\n`);
  }
  if (notUpdated.length > 0) {
    process.stdout.write(
      `Not updated (rejected, see warnings): ${notUpdated.join(", ")}\n`
    );
  }
  for (const n of notices) {
    process.stdout.write(`${n}\n`);
  }
  for (const w of warnings) {
    process.stderr.write(`agc init — warning: ${w}\n`);
  }
  for (const b of errBlocks) {
    process.stderr.write(`${b}\n`);
  }
  if (
    created.length === 0 &&
    updated.length === 0 &&
    notUpdated.length === 0 &&
    notices.length === 0 &&
    skipped.length > 0
  ) {
    process.stdout.write("All files already exist — nothing to do.\n");
  }
}

// --- post-migration `_primary` task layout (E475) ---------------------------
// Byte copies of the server's E125a `_primary` forward migration
// (tools/tasks-lane-migrate.ts migratePrimaryForward). TASKS_SENTINEL tracks
// CURRENT_VERSIONS.tasks; test/e475-init-clean.test.mjs fails if they diverge.
const TASKS_SENTINEL = "<!-- schema_version: 2 -->\n";
const TASKS_INDEX_NOTICE =
  "<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->";
const PRIMARY_TASKS_REL = path.join(".current", "_primary", "tasks.md");
const TASKS_RECEIPT_REL = path.join(".current", "tasks-index-receipt.json");

// The server's isLanePathIgnored predicate: exit 0 only is ignored; any other
// exit, no repo or no git binary counts as not ignored.
function primaryLedgerIgnored(cwd) {
  try {
    execFileSync("git", ["check-ignore", "-q", "--", PRIMARY_TASKS_REL], {
      cwd,
      stdio: "ignore",
      timeout: 5_000,
    });
    return true;
  } catch {
    return false;
  }
}

// Only a fresh scaffold (none of the three files present) whose ledger path
// the server would migrate; anything else keeps the plain skip-if-exists file.
function primaryLayoutWanted(cwd) {
  const present = ["tasks.md", PRIMARY_TASKS_REL, TASKS_RECEIPT_REL].some((rel) =>
    fs.existsSync(path.join(cwd, rel))
  );
  return !present && !primaryLedgerIgnored(cwd);
}

// The template body is canonical (no Closed Lanes, no tasks_moved markers,
// one trailing newline), so the server's normalizeIndexBody leaves it as is
// and the ledger copy is the body verbatim.
function primaryLayoutFiles(body) {
  const bodySha256 = crypto.createHash("sha256").update(body).digest("hex");
  return [
    { rel: "tasks.md", content: `${TASKS_SENTINEL}${TASKS_INDEX_NOTICE}\n${body}` },
    { rel: PRIMARY_TASKS_REL, content: TASKS_SENTINEL + body },
    { rel: TASKS_RECEIPT_REL, content: `${JSON.stringify({ bodySha256 })}\n` },
  ];
}

// --- research/ binary-residue advisory (E104 prevention (c)) ---------------
// Flags a tracked binary under research/ (confidential screenshots once sat
// there in a public repo). Classified by an extension allowlist, not content
// sniffing: it may miss an exotic binary but never flags a text file.
const RESEARCH_BINARY_RE = /\.(png|jpe?g|gif|pdf|fig|sketch|xd|webp|mp4|zip)$/i;

// Advisory only (warn, never exit 1): research/ is this repo's convention, and
// an adopter's own research/ directory may legitimately hold binaries. Scoped
// to the `research` pathspec, so it is a silent no-op for most adopters.
function checkResearchBinaries(cwd) {
  let out;
  try {
    // `-z` is load-bearing: the default core.quotePath C-quotes non-ASCII
    // paths, which the $-anchored regex would never match. argv form, no shell.
    // Any git failure (no git, not a repo, no commits) lands in the catch.
    out = execFileSync("git", ["ls-files", "-z", "--", "research"], {
      cwd,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return;
  }

  const hits = out
    .split("\0")
    .filter((line) => line.length > 0 && RESEARCH_BINARY_RE.test(line));

  for (const hit of hits) {
    process.stderr.write(
      `agc check — warning: tracked binary under research/: ${hit} — keep binary design/research sources workspace-local, don't commit them\n`
    );
  }
}

// --- linked-worktree evidence advisory (E111, E385) -------------------------
// In a linked worktree (`.git` is a file), an evidence dir is expected to be a
// real directory: evidence must be written inside the worktree itself while
// the lane runs. So an absent dir, a real
// dir (empty, tracked or holding untracked content) and a symlink resolving
// inside the worktree are all silent. Warn per dir
// only when it is a symlink that resolves outside the worktree (a session
// isolated to the worktree, e.g. Claude Code EnterWorktree, cannot write
// through it) or one that does not resolve at all. A primary checkout is a
// no-op. Advisory only: never affects the exit code.
const WORKTREE_EVIDENCE_DIRS = ["qa_reports", "review_reports", "specs"];

function isLinkedWorktree(cwd) {
  try {
    return fs.statSync(path.join(cwd, ".git")).isFile();
  } catch {
    return false;
  }
}

// true iff `git ls-files` lists at least one tracked file under `rel` (used
// by `agc feature finish`: tracked content is durable via the kept branch).
// Same `-z` / NUL-split / execFileSync-argv discipline as
// checkResearchBinaries above. Any git failure (git absent, not a repo, zero
// commits) reads as "zero tracked files".
function hasTrackedContent(cwd, rel) {
  try {
    const out = execFileSync("git", ["ls-files", "-z", "--", rel], {
      cwd,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return out.split("\0").some((line) => line.length > 0);
  } catch {
    return false;
  }
}

// true iff `target` resolves to a real path OUTSIDE this worktree (back to
// primary, or anywhere else not torn down with the lane), so it survives
// `git worktree remove` on its own. A symlink resolving INSIDE the lane
// (e.g. `qa_reports -> ./local-eviddir`) is deleted along with its target,
// and a dangling symlink resolves nowhere: both are false.
function isSafelyLinkedOutside(cwd, target) {
  let real;
  try {
    real = fs.realpathSync(target);
  } catch {
    return false; // dangling symlink — cannot resolve, so cannot be "outside"
  }
  let realCwd;
  try {
    realCwd = fs.realpathSync(cwd);
  } catch {
    return false;
  }
  return real !== realCwd && !real.startsWith(realCwd + path.sep);
}

function checkWorktreeEvidence(cwd) {
  if (!isLinkedWorktree(cwd)) return;

  for (const rel of WORKTREE_EVIDENCE_DIRS) {
    const target = path.join(cwd, rel);
    let st;
    try {
      st = fs.lstatSync(target);
    } catch {
      continue; // absent entirely — nothing to warn about
    }

    // A real directory (or any non-link) is the expected shape. Silent.
    if (!st.isSymbolicLink()) continue;

    let dangling;
    try {
      fs.realpathSync(target);
      dangling = false;
    } catch {
      dangling = true; // cannot resolve at all
    }
    if (dangling) {
      process.stderr.write(
        `agc check — warning: ${rel}/ is a symlink that does not resolve to anything (dangling) in a linked git worktree — evidence writes into it fail; replace it with a real directory in the worktree: evidence must be written inside the worktree itself while the lane runs\n`
      );
    } else if (isSafelyLinkedOutside(cwd, target)) {
      process.stderr.write(
        `agc check — warning: ${rel}/ is a symlink that resolves outside this linked git worktree — a session isolated to the worktree (e.g. Claude Code EnterWorktree) cannot write through it, so code-review/QA evidence cannot land; replace it with a real directory in the worktree: evidence must be written inside the worktree itself while the lane runs\n`
      );
    }
    // else: resolves inside this worktree. Silent.
  }
}

// Orphan-lane advisory (E179 AC5): a local branch with no live worktree whose
// committed `.current/<lane>/pending-tickets.md` still holds an unapplied entry
// or a malformed block. Every git read is repo-global, so unlike
// checkWorktreeEvidence this is not gated on isLinkedWorktree. A branch is
// judged only by its own lane's file (the lane resolveCurrentLane would name);
// a lane-less one is skipped. Never reads `.current/history/`, throws or exits.
// Why each rule holds: see specs/e260c-bin-scripts.md.
async function checkOrphanLanes(cwd) {
  let probe;
  try {
    probe = gitTry(cwd, ["rev-parse", "--is-inside-work-tree"]);
  } catch {
    return; // git not installed — nothing to scan
  }
  if (probe.status !== 0 || probe.stdout.trim() !== "true") return;
  try {
    const [lp, ta] = await Promise.all([loadLanePaths(), loadTicketAllocation()]);
    const filename = lp.laneFile("pendingTickets").filename;
    const live = listWorktrees(cwd)
      .filter((w) => w.branch && w.branch.startsWith("refs/heads/") && fs.existsSync(w.path))
      .map((w) => w.branch.slice("refs/heads/".length));
    const refs = git(cwd, ["for-each-ref", "--format=%(refname)", "refs/heads/"])
      .split("\n")
      .filter((r) => r.length > 0);
    const candidates = [];
    const laneOf = new Map(); // branch -> its own lane
    const errorsOf = new Map(); // branch -> its file's parse errors, when any
    for (const ref of refs) {
      const branch = ref.slice("refs/heads/".length);
      // The branch -> lane mapping resolveCurrentLane applies to a checked-out
      // HEAD: `feat/<rest>` with a leading ticket id, via the same
      // TICKET_ID_RE owner (resolveLaneName). Anything else has no lane.
      if (!branch.startsWith("feat/")) continue;
      const lane = lp.resolveLaneName(branch.slice("feat/".length));
      if (lane === lp.LEGACY_LANE || !lp.isSafeLaneName(lane) || lp.NON_LANE_DIRS.has(lane)) continue;
      const text = readBlob(cwd, ref, path.posix.join(".current", lane, filename));
      // Two-argument parse (E124 AC7's contract): no backlog cross-check.
      // target_repo entries are another repo's (E287 D4): never this repo's orphans.
      // Malformed blocks count too: finish refuses them, so they are stranded as well.
      const parsed = text === null ? null : ta.parsePendingTickets(text, lane);
      const has =
        parsed !== null &&
        (parsed.entries.some((e) => e.targetRepo === undefined) || parsed.errors.length > 0);
      laneOf.set(branch, lane);
      if (parsed !== null && parsed.errors.length > 0) errorsOf.set(branch, parsed.errors);
      candidates.push({ branch, hasUnappliedPendingTickets: has });
    }
    for (const branch of ta.detectOrphanLanes(candidates, live).orphans) {
      const lane = laneOf.get(branch);
      process.stderr.write(
        `agc check — warning: branch ${branch} carries an unapplied pending-tickets file ` +
          `with no live worktree — findings may be stranded; re-attach it ` +
          `(\`git worktree add <dir> ${branch}\`) and run \`agc feature finish --abandoned ` +
          `${lane}\` to apply and retire it, or investigate why the worktree is gone\n`
      );
      const errors = errorsOf.get(branch);
      if (errors !== undefined) {
        // Copy / Strings e225.orphan-errors-head + e225.orphan-errors-item.
        process.stderr.write(
          `agc check — warning: branch ${branch}'s .current/${lane}/${filename} has ${errors.length} ` +
            `malformed pending-ticket block(s) — agc feature finish will refuse it until they are fixed:\n` +
            errors.map((e) => `  ${e}\n`).join("")
        );
      }
    }
  } catch (err) {
    process.stderr.write(
      `agc check — warning: orphan-lane scan skipped (${err && err.message ? err.message : String(err)})\n`
    );
  }
}

// Lane-side pending-tickets advisory: in a linked worktree on a real lane,
// parses `.current/<lane>/pending-tickets.md` the way finish does
// (planPendingApply's options, the worktree's backlog standing in for --base)
// and lists every error finish would refuse, while the lane can still fix
// them. Silent when the file is absent or clean. Never touches the exit code.
async function checkLanePendingTickets(cwd) {
  if (!isLinkedWorktree(cwd)) return;
  try {
    const lp = await loadLanePaths();
    const lane = lp.resolveCurrentLane(cwd);
    if (lane === lp.PRIMARY_LANE || !lp.isSafeLaneName(lane)) return;
    const filename = lp.laneFile("pendingTickets").filename;
    const text = readFileOrNull(path.join(cwd, ".current", lane, filename));
    if (text === null) return;
    const ta = await loadTicketAllocation();
    const prov = ta.findAppliedProvenance(readFileOrNull(path.join(cwd, BACKLOG_REL)) ?? "", lane);
    const { errors } = ta.parsePendingTickets(text, lane, { appliedLaneLocalIds: new Set(prov.keys()) });
    if (errors.length === 0) return;
    // Copy / Strings e225.lane-check-head + e225.lane-check-item.
    process.stderr.write(
      `agc check — warning: .current/${lane}/${filename} has ${errors.length} problem(s) that ` +
        `agc feature finish will refuse — fix them on this branch before the lane report:\n` +
        errors.map((e) => `  ${e}\n`).join("")
    );
  } catch (err) {
    // Copy / Strings e225.lane-check-skip.
    process.stderr.write(
      `agc check — warning: pending-tickets check skipped (${err && err.message ? err.message : String(err)})\n`
    );
  }
}

// --- artifacts declared-vs-actual advisory ---------------------------------
// Compares the "artifacts" choice `agc init` recorded with the repo's real
// state. Advisory: WARN to stderr only. Reads the file directly, not via
// loadConfig, which heal-writes; `agc check` must not write. Undeclared always
// warns; "local" warns on a missing exclude rule or a tracked artifact path;
// "repo" warns on a present rule. Silent without a parseable config or on git
// failure. Which rules count, and wildcard paths: see specs/e260c-bin-scripts.md.
function checkArtifactsDrift(cwd) {
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(cwd, ".current", ".config.json"), "utf-8"));
  } catch {
    return;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
  const declared = isArtifactsMode(parsed.artifacts) ? parsed.artifacts : undefined;
  if (declared === undefined) {
    process.stderr.write("agc check — artifacts undeclared — run agc init --artifacts=local|repo\n");
    return;
  }

  let repoRoot;
  let workspace;
  let excludeLines;
  try {
    repoRoot = resolveRepoRootOrNull(cwd);
    if (repoRoot === null) return;
    workspace = repoRelativeWorkspacePrefix(repoRoot, cwd);
    excludeLines = readSharedExclude(repoRoot).lines;
  } catch {
    return;
  }
  const drift = (fact) =>
    process.stderr.write(`agc check — artifacts drift: config declares "${declared}" but ${fact}\n`);
  const rules = artifactExcludeRulesForPrefix(workspace.prefix);

  if (declared === "local") {
    if (workspace.unsafeSegment !== null) {
      process.stderr.write(
        `agc check — cannot verify artifacts drift: workspace path segment "${escapeSegmentForDisplay(workspace.unsafeSegment)}" ` +
          `contains a character unsafe for a gitignore exclude rule (a wildcard, a backslash, or a control character) ` +
          `— rename the directory, or declare artifacts explicitly via agc init --artifacts=repo\n`
      );
      return;
    }
    if (rules.some((rule) => !excludeLines.has(rule))) {
      drift("exclude rules are missing from .git/info/exclude");
    }
    let tracked = [];
    try {
      tracked = trackedArtifactPaths(repoRoot, artifactPathsForPrefix(workspace.prefix));
    } catch {
      tracked = [];
    }
    for (const { display } of tracked) {
      drift(`${display} is tracked despite local mode`);
    }
  } else if (rules.some((rule) => excludeLines.has(rule))) {
    drift("an artifact exclude rule is present in .git/info/exclude despite repo mode");
  }
}

// Information-hygiene scan: flags absolute paths and similar leaks in tracked
// files (E234). The scan logic lives in the compiled
// dist/tools/hygiene-scan.js, loaded like loadLanePaths. Returns null instead
// of throwing: agc check must never fail over an advisory.
async function loadHygieneScan() {
  try {
    return await import(new URL("../dist/tools/hygiene-scan.js", import.meta.url).href);
  } catch {
    return null;
  }
}

// Advisory only: every branch returns normally and nothing here touches the
// exit code. A load failure prints fixed text, never the raw import error,
// because that message carries the install's absolute file URL.
async function checkHygiene(cwd) {
  const skipped = (why) => process.stderr.write(`agc check — hygiene: scan skipped (${why})\n`);
  const mod = await loadHygieneScan();
  if (mod === null || typeof mod.runHygieneScan !== "function") {
    skipped("cannot load dist/tools/hygiene-scan.js — run `npm run build`");
    return;
  }
  try {
    mod.runHygieneScan(cwd, { env: process.env, write: (l) => process.stderr.write(`${l}\n`) });
  } catch {
    skipped("unexpected error"); // runHygieneScan never throws by contract; belt and braces
  }
}

async function loadCommentScan() {
  try {
    return await import(new URL("../dist/tools/comment-scan.js", import.meta.url).href);
  } catch {
    return null;
  }
}

// Comment-length scan (E258B): advisory, never touches the exit code.
async function checkComments(cwd) {
  const skipped = (why) => process.stderr.write(`agc check — comments: scan skipped (${why})\n`);
  const mod = await loadCommentScan();
  if (mod === null || typeof mod.runCommentScan !== "function") {
    skipped("cannot load dist/tools/comment-scan.js — run `npm run build`");
    return;
  }
  try {
    mod.runCommentScan(cwd, { write: (l) => process.stderr.write(`${l}\n`) });
  } catch {
    skipped("unexpected error");
  }
}

// --- adapter placement + git index-flag advisories (E444) --------------------
// The files the CLAUDE.md block can live in; the index-flag advisory covers
// exactly these (AGENTS.md and .antigravityrules are out of scope).
const CLAUDE_BLOCK_FILES = [ADAPTER_PLACEMENTS.shared, ADAPTER_PLACEMENTS.local];

// Which of CLAUDE.md / CLAUDE.local.md the stale check reads: the file(s)
// holding a block, else CLAUDE.md alone (any stamp in it, as before
// CLAUDE.local.md was a placement).
function claudeCheckTargets(cwd) {
  const holders = CLAUDE_BLOCK_FILES.filter((rel) => fileHoldsClaudeBlock(path.join(cwd, rel)));
  return holders.length > 0 ? holders : [ADAPTER_PLACEMENTS.shared];
}

// Git index flags on CLAUDE.md / CLAUDE.local.md, from `git ls-files -v`:
// tag S or s = skip-worktree, any lowercase tag = assume-unchanged ("s" is
// both). Returns [{ rel, flag }] with rel relative to cwd; [] outside git or
// on any git failure. Read-only: agc never runs git update-index.
function adapterIndexFlags(cwd) {
  let out;
  try {
    out = execFileSync("git", ["ls-files", "-v", "-z", "--", ...CLAUDE_BLOCK_FILES], {
      cwd,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return [];
  }
  const flags = [];
  const seen = new Set();
  const add = (rel, flag) => {
    const key = `${flag}\0${rel}`;
    if (seen.has(key)) return;
    seen.add(key);
    flags.push({ rel, flag });
  };
  for (const entry of out.split("\0")) {
    if (entry.length < 3 || entry[1] !== " ") continue;
    const tag = entry[0];
    const rel = entry.slice(2);
    if (tag === "S" || tag === "s") add(rel, "skip-worktree");
    if (tag !== tag.toUpperCase()) add(rel, "assume-unchanged");
  }
  return flags;
}

// Advisory only (never touches the exit code): the block in both files, and
// index flags that hide local changes from git status and later stop git pull.
function checkAdapterPlacement(cwd) {
  if (CLAUDE_BLOCK_FILES.every((rel) => fileHoldsClaudeBlock(path.join(cwd, rel)))) {
    process.stderr.write(
      "agc check — adapter block found in both CLAUDE.md and CLAUDE.local.md — Claude Code loads both files, so the block is read twice; remove it from one of them\n"
    );
  }
  for (const { rel, flag } of adapterIndexFlags(cwd)) {
    if (flag === "skip-worktree") {
      process.stderr.write(
        `agc check — ${rel} is flagged skip-worktree in the git index: git status and git diff hide its local changes, and git pull stops with "local changes would be overwritten" once upstream changes it — clear the flag with: git update-index --no-skip-worktree ${rel}\n`
      );
    } else {
      process.stderr.write(
        `agc check — ${rel} is flagged assume-unchanged in the git index: git status and git diff hide its local changes, and git pull can stop with "local changes would be overwritten" once upstream changes it — clear the flag with: git update-index --no-assume-unchanged ${rel}\n`
      );
    }
  }
}

// --- subcommand: check -----------------------------------------------------
async function runCheck(cwd) {
  checkResearchBinaries(cwd); // advisory; never affects exit code
  checkWorktreeEvidence(cwd); // advisory; never affects exit code
  await checkLanePendingTickets(cwd); // advisory; never affects exit code
  await checkOrphanLanes(cwd); // advisory; never affects exit code
  checkArtifactsDrift(cwd); // advisory; never affects exit code
  await checkHygiene(cwd); // advisory; never affects exit code
  await checkComments(cwd);
  checkAdapterPlacement(cwd); // advisory; never affects exit code

  const ver = installedVersion();
  const stale = [];
  let present = 0;

  const targets = ADAPTERS.flatMap(({ rel }) =>
    rel === ADAPTER_PLACEMENTS.shared ? claudeCheckTargets(cwd) : [rel]
  );
  for (const rel of targets) {
    const target = path.join(cwd, rel);
    if (!fs.existsSync(target)) continue; // absent is not a stale condition
    present++;
    const m = STAMP_RE.exec(fs.readFileSync(target, "utf-8"));
    const stamped = m ? m[1] : "(none)";
    if (stamped !== ver) {
      stale.push({ file: rel, stamped, installed: ver });
    }
  }

  if (stale.length > 0) {
    for (const s of stale) {
      process.stderr.write(
        `agc check — stale adapter: ${s.file} (stamped ${s.stamped}, installed ${s.installed})\n`
      );
    }
    process.exit(1);
  }

  if (present > 0) {
    process.stdout.write(`agc check — OK (${ver}) — all adapters current\n`);
    process.exit(0);
  }

  // No adapters present — silent, exit 0.
  process.exit(0);
}

// --- subcommand: feature (E73) ---------------------------------------------
// `agc feature start` / `agc feature finish` — lane lifecycle on top of
// `git worktree`. Mechanism only; whether lanes are the default workflow is E130.
// Lane names come only from tools/lane-paths.ts's exported functions and are
// never written to a tracked file (E123 F1-S0). Every git call is execFileSync
// with an argv array; `.env` is only byte-copied, never read into a string (§6).
// More: see specs/e260c-bin-scripts.md.

const STR_USAGE_FEATURE =
  "  feature start <ticket-slug> [--base <branch>] [--path <dir>]\n" +
  "          Cut a lane from the primary checkout: branch feat/<ticket-slug>\n" +
  "          (from --base, default main) + a linked git worktree at --path\n" +
  "          (default <parent>/<repo>-lanes/<ticket-id>), node_modules\n" +
  "          symlinked to primary's (root, or the directories listed in\n" +
  "          .current/.config.json nodeModulesLinks), .env byte-copied.\n" +
  "          Primary's .current/.config.json is copied in when the checkout\n" +
  "          has none and git ignores it there (a snapshot: later edits in\n" +
  "          primary do not reach the lane). An ignored CLAUDE.local.md is\n" +
  "          byte-copied the same way (agc init --adapter=local).\n" +
  "          With \"knowledge\": \"local\", also copies the primary checkout's\n" +
  "          untracked specs/, design/, research/, ticket files and\n" +
  "          docs/backlog.md (a snapshot, hashes in .current/<lane>/).\n" +
  "  feature finish <ticket-id> (--shipped|--abandoned) [--base <branch>] [--pr <n>]\n" +
  "          Tear a lane down from the primary checkout. --shipped requires\n" +
  "          the branch merged into --base (default main), moves the lane's\n" +
  "          .current/<lane>/ into .current/history/<YYYY-MM>/<lane>/, records a\n" +
  "          lane_closed pointer (pr=<n> from --pr, else none) under\n" +
  "          tasks.md's ## Closed Lanes, commits both on --base, git rm-ing in\n" +
  "          that commit (or one of its own) the tracked qa_reports/ +\n" +
  "          review_reports/ files named with the ticket id. The specs the\n" +
  "          lane added (files directly under specs/ that its own commits\n" +
  "          added after its recorded fork point, never specs/fanout-*.md) are\n" +
  "          deleted with git rm in that same commit; with no fork point\n" +
  "          record no spec is removed. Git-ignored specs are not copied\n" +
  "          anywhere: they go with the worktree. It then removes the\n" +
  "          worktree and deletes the branch — on origin too when it was pushed\n" +
  "          (no origin / no remote branch: a hint, not a failure); --abandoned\n" +
  "          moves the lane's qa_reports/ + review_reports/ evidence into\n" +
  "          abandoned/<ticket-id>/, commits it, copies git-ignored specs/\n" +
  "          files into primary's specs/abandoned/<ticket-id>/, removes the\n" +
  "          worktree, and keeps the branch. Either way, the lane's committed\n" +
  "          .current/<lane>/pending-tickets.md findings (if any) first get\n" +
  "          real ids, appended to docs/backlog.md and committed on --base in\n" +
  "          the primary checkout. Only the copy committed on --base\n" +
  "          (--shipped) or on the branch (--abandoned) is numbered: a\n" +
  "          pending-tickets.md that exists only in the worktree is not\n" +
  "          numbered — finish warns, lists its findings and keeps a copy\n" +
  "          under .current/history/<YYYY-MM>/<lane>/. A finding that carries\n" +
  "          target_repo: <repo> belongs to another repo: it gets no id here,\n" +
  "          is archived with the others and is listed on stderr for a human\n" +
  "          ruling. Also deletes\n" +
  "          <worktree-parent>/_mailbox/<lane>/ when it holds only\n" +
  "          to-integrator.md, to-lane.md and watch-lock sidecars; otherwise\n" +
  "          keeps it with a warning.\n" +
  "          With \"knowledge\": \"local\", copies back only the knowledge files\n" +
  "          the lane created or changed: to the same path (--shipped; refused\n" +
  "          when primary changed that file too) or under\n" +
  "          <dir>/abandoned/<lane>/ (--abandoned). On --shipped, a spec the\n" +
  "          lane created directly under specs/ (not in its seed record, not\n" +
  "          specs/fanout-*.md) is dropped, not copied back; a worktree-only\n" +
  "          pending-tickets.md is numbered into primary's untracked\n" +
  "          docs/backlog.md, not committed.\n" +
  "  feature reseed <path>...\n" +
  "          Inside a lane worktree, with \"knowledge\": \"local\": copy each named\n" +
  "          knowledge file from the primary checkout over the lane's copy and\n" +
  "          record its new hash. Refuses a file the lane has changed.\n";

// Exclude rules upserted into the SHARED info/exclude (git-common-dir), never
// the tracked .gitignore. `/node_modules` has no trailing slash because the
// lane's node_modules is a SYMLINK, which `node_modules/` does not match (AC12).
// `/.current/**/base-sha` ignores the worktree-local fork-point file `start`
// writes (e125b AC11). Why: see specs/e260c-bin-scripts.md.
const LANE_EXCLUDE_RULES = [".env", "/node_modules", "/.current/**/base-sha"];

// Exclude rules `agc init --artifacts=local` upserts into the same shared
// info/exclude, independent of LANE_EXCLUDE_RULES. Root-anchored, runtime
// artifacts only: specs/, design/ and research/ stay tracked. `agc check` keys
// its drift test on these exact strings, so a lane rule never reads as an
// artifacts choice. A subdirectory workspace must go through
// artifactExcludeRulesForPrefix() / artifactPathsForPrefix() below.
const ARTIFACT_EXCLUDE_RULES = ["/.current/", "/tasks.md", "/qa_reports/", "/review_reports/"];

// The exclude rule `agc init --adapter=local` upserts, anchored to the
// workspace through artifactExcludeRulesForPrefix(prefix, this list). Kept
// apart from ARTIFACT_EXCLUDE_RULES: the adapter placement is independent of
// the artifacts mode (check's drift test keys on that list), and eject
// deletes every artifact path wholesale while CLAUDE.local.md may also hold
// the user's own notes.
const ADAPTER_LOCAL_EXCLUDE_RULES = ["/CLAUDE.local.md"];

// The knowledge directories `agc init --knowledge=local` excludes besides the
// ticket directory (from ticketDir) and docs/backlog.md; root-anchored, and
// re-anchored for a subdirectory workspace by artifactExcludeRulesForPrefix().
const KNOWLEDGE_LOCAL_RULES = ["/specs/", "/design/", "/research/"];

// Characters unsafe in a path segment agc writes verbatim into a gitignore
// rule: the wildcards `* ? [ ]` (match too much), a backslash (git reads an
// escape) and the C0 controls plus DEL (a CR or LF splits the rule). No
// escaping is attempted; callers refuse or skip. The ONE definition of the
// class: every caller reads repoRelativeWorkspacePrefix().unsafeSegment.
const GITIGNORE_UNSAFE_SEGMENT_RE = /[*?[\]\\\x00-\x1f\x7f]/;

// A copy of an unsafe `segment` fit for a one-line message: LF, CR and TAB
// become `\n` `\r` `\t`, other C0 bytes and DEL become `\xHH` (lowercase hex),
// everything else is unchanged. Display only; logic keeps the raw
// `unsafeSegment`. Also applied to whole display paths (eject's plan and stderr).
function escapeSegmentForDisplay(segment) {
  return segment.replace(/[\x00-\x1f\x7f]/g, (ch) => {
    if (ch === "\n") return "\\n";
    if (ch === "\r") return "\\r";
    if (ch === "\t") return "\\t";
    return `\\x${ch.charCodeAt(0).toString(16).padStart(2, "0")}`;
  });
}

// Where workspace `cwd` sits inside the work tree at `repoRoot`, as a
// `/`-separated repo-relative path: "" at the root, "sub" or "pkgs/app" below.
// Both sides are canonicalised, because git reports the toplevel with
// symlinks resolved. `unsafeSegment` is the first segment unsafe for a
// gitignore rule (null if none); callers must not build a rule from it.
function repoRelativeWorkspacePrefix(repoRoot, cwd) {
  const rel = path.relative(canonicalPath(repoRoot), canonicalPath(cwd));
  if (rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel)) {
    throw new Error(`workspace ${cwd} is not inside the git work tree at ${repoRoot}`);
  }
  const prefix = rel === "" ? "" : rel.split(path.sep).join("/");
  const unsafeSegment =
    prefix === "" ? null : (prefix.split("/").find((seg) => GITIGNORE_UNSAFE_SEGMENT_RE.test(seg)) ?? null);
  return { prefix, unsafeSegment };
}

// The exact exclude lines `agc init --artifacts=local` writes for a workspace
// whose repoRelativeWorkspacePrefix() is `prefix`: the root set unchanged for
// "", else each rule re-anchored (`/.current/` -> `/sub/.current/`). The drift
// check and eject rebuild them here instead of assuming the root set.
// `baseRules` may be any other root-anchored list (eject's knowledge paths).
function artifactExcludeRulesForPrefix(prefix, baseRules = ARTIFACT_EXCLUDE_RULES) {
  return prefix === "" ? [...baseRules] : baseRules.map((rule) => `/${prefix}${rule}`);
}

// Per artifact rule for `prefix`: the repo-relative path shown to the user
// (`.current/`, `sub/.current/`) and the pathspec used for `git ls-files` /
// the printed `git rm` (`.current`, `sub/.current`). Same reuse note as
// artifactExcludeRulesForPrefix(), including the optional `baseRules`.
function artifactPathsForPrefix(prefix, baseRules = ARTIFACT_EXCLUDE_RULES) {
  return artifactExcludeRulesForPrefix(prefix, baseRules).map((rule) => {
    const display = rule.replace(/^\//, "");
    return { display, target: display.replace(/\/$/, "") };
  });
}

// Evidence directories whose ticket-named files `finish --abandoned` retires
// (moved into abandoned/<ticket>/ and committed on the kept branch). specs/
// is deliberately absent (D2: a spec is a design record, kept in place so a
// re-picked-up ticket still finds it); its git-ignored files are copied out
// instead — see ABANDON_HARVEST_DIRS.
const ABANDON_EVIDENCE_DIRS = ["qa_reports", "review_reports"];

// Directories `finish --abandoned` only COPIES from (E217): every git-ignored,
// untracked file under them, recursively and with no ticket-token filter (in
// a fresh worktree every such file was written by this lane), goes to
// primary's `<dir>/abandoned/<ticket>/<relpath>`, never committed. Tracked
// files stay where they are on the kept branch, so a move would save nothing.
const ABANDON_HARVEST_DIRS = ["specs"];

// `finish --shipped` harvests no evidence dir into primary (E547, E564):
// nothing reads a merged lane's reports or specs, so git-ignored ones go with
// the worktree, and tracked ones are removed on --base: the reports named with
// the ticket id (planShippedReportRemoval) and the specs the lane added
// (planShippedSpecRemoval).

class FeatureError extends Error {
  constructor(message, { exitCode = 1, usage = false } = {}) {
    super(message);
    this.exitCode = exitCode;
    this.usage = usage;
  }
}

function usageError(message) {
  return new FeatureError(message, { exitCode: 2, usage: true });
}

// git with an argv array; returns stdout, throws on non-zero exit. `env`
// (optional) adds to / overrides the inherited environment for this one call.
function git(cwd, args, env) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    ...(env ? { env: { ...process.env, ...env } } : {}),
  });
}

// Like git(), but a non-zero exit is returned rather than thrown so the caller
// can branch on it and surface git's own stderr verbatim. A spawn failure
// (git not installed: no numeric status) still throws.
function gitTry(cwd, args, env) {
  try {
    return { status: 0, stdout: git(cwd, args, env), stderr: "" };
  } catch (err) {
    if (err && typeof err.status === "number") {
      return {
        status: err.status,
        stdout: String(err.stdout ?? ""),
        stderr: String(err.stderr ?? ""),
      };
    }
    throw err;
  }
}

// The single lane-naming module, loaded from the compiled dist/ (committed,
// so `npx github:` consumers have it). Dynamic so `agc init` / `agc check`
// never depend on dist/ being present.
async function loadLanePaths() {
  try {
    return await import(new URL("../dist/tools/lane-paths.js", import.meta.url).href);
  } catch (err) {
    throw new FeatureError(
      `agc feature: cannot load dist/tools/lane-paths.js from the agc install ` +
        `(${err && err.message ? err.message : String(err)}) — run \`npm run build\``
    );
  }
}

// Minimal flag parser: `--name value` / `--name=value` for valueFlags,
// `--name` for boolFlags; anything else starting with "-" is rejected.
function parseFeatureArgs(argv, valueFlags, boolFlags) {
  const positionals = [];
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--") {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (!a.startsWith("-") || a === "-") {
      positionals.push(a);
      continue;
    }
    if (!a.startsWith("--")) throw usageError(`agc feature: unknown option ${a}`);
    const eq = a.indexOf("=");
    const name = eq === -1 ? a.slice(2) : a.slice(2, eq);
    if (Object.prototype.hasOwnProperty.call(opts, name)) {
      throw usageError(`agc feature: --${name} given more than once`);
    }
    if (valueFlags.includes(name)) {
      let value;
      if (eq !== -1) {
        value = a.slice(eq + 1);
      } else {
        if (i + 1 >= argv.length) throw usageError(`agc feature: --${name} requires a value`);
        value = argv[++i];
      }
      if (value === "") throw usageError(`agc feature: --${name} requires a non-empty value`);
      opts[name] = value;
    } else if (boolFlags.includes(name) && eq === -1) {
      opts[name] = true;
    } else {
      throw usageError(`agc feature: unknown option ${a}`);
    }
  }
  return { positionals, opts };
}

// `git worktree list --porcelain` -> [{ path, branch }] (branch is the full
// ref, e.g. "refs/heads/feat/e73-x", or null for a detached/bare entry). The
// FIRST entry is always the main (primary) worktree.
function listWorktrees(repoRoot) {
  const out = git(repoRoot, ["worktree", "list", "--porcelain"]);
  const entries = [];
  let cur = null;
  for (const line of out.split("\n")) {
    if (line.startsWith("worktree ")) {
      cur = { path: line.slice("worktree ".length), branch: null };
      entries.push(cur);
    } else if (cur && line.startsWith("branch ")) {
      cur.branch = line.slice("branch ".length);
    } else if (line === "") {
      cur = null;
    }
  }
  return entries;
}

// Canonical form of a path that may not exist yet: realpath of the nearest
// existing ancestor + the remaining segments. Needed to compare against
// `git worktree list` output, which git prints realpath'd (e.g. macOS's
// /var -> /private/var).
function canonicalPath(p) {
  const rest = [];
  let cur = path.resolve(p);
  for (;;) {
    try {
      return path.join(fs.realpathSync(cur), ...rest);
    } catch {
      const parent = path.dirname(cur);
      if (parent === cur) return path.resolve(p);
      rest.unshift(path.basename(cur));
      cur = parent;
    }
  }
}

function lstatOrNull(p) {
  try {
    return fs.lstatSync(p);
  } catch {
    return null;
  }
}

// Resolve the repo toplevel for `cwd` and refuse a linked worktree: a lane is
// always cut from — and torn down from — the primary checkout (you cannot
// `git worktree remove` the directory you are standing in). Reuses
// isLinkedWorktree (the `.git`-is-a-FILE signal), applied to the toplevel so
// a subdirectory of a lane is refused too. `command` is the label every
// message starts with; it defaults to `agc feature <verb>`, and a command
// outside the feature family passes its own (`agc eject`).
function resolvePrimaryRepoRoot(cwd, verb, command = `agc feature ${verb}`) {
  const r = gitTry(cwd, ["rev-parse", "--show-toplevel"]);
  if (r.status !== 0) {
    throw new FeatureError(`${command}: not inside a git repository (${cwd})`);
  }
  const top = r.stdout.trim();
  if (isLinkedWorktree(top)) {
    let primary = null;
    try {
      primary = listWorktrees(top)[0]?.path ?? null;
    } catch {
      // best effort — the refusal below stands either way
    }
    throw new FeatureError(
      `${command}: refusing to run from inside a linked git worktree ` +
        `(${top}) — run it from the primary checkout` +
        (primary ? ` (${primary})` : "")
    );
  }
  return top;
}

// Resolve `base` to a commit, refusing option-shaped values so a user-supplied
// ref can never be parsed by git as a flag.
function resolveBaseCommit(repoRoot, base, verb) {
  if (base.startsWith("-")) {
    throw usageError(`agc feature ${verb}: invalid --base ${JSON.stringify(base)}`);
  }
  const r = gitTry(repoRoot, ["rev-parse", "--verify", "--quiet", `${base}^{commit}`]);
  if (r.status !== 0) {
    throw new FeatureError(`agc feature ${verb}: --base ${base} does not resolve to a commit`);
  }
  return r.stdout.trim();
}

// Read <git-common-dir>/info/exclude — shared by every worktree of the repo
// and untracked. `lines` holds each line trimmed, for exact-rule membership
// tests; absence of the file reads as empty.
function readSharedExclude(repoRoot) {
  const common = git(repoRoot, ["rev-parse", "--git-common-dir"]).trim();
  const excludePath = path.join(path.resolve(repoRoot, common), "info", "exclude");
  let existing = "";
  let exists = false;
  try {
    existing = fs.readFileSync(excludePath, "utf-8");
    exists = true;
  } catch (err) {
    if (!err || err.code !== "ENOENT") throw err;
  }
  const lines = new Set(existing.split(/\r?\n/).map((l) => l.trim()));
  return { excludePath, existing, exists, lines };
}

// Idempotent upsert of `rules` into the shared info/exclude, checked by line
// content (never blindly appended). Used by `agc feature start`
// (LANE_EXCLUDE_RULES) and `agc init` (artifactExcludeRulesForPrefix). Returns the
// rules actually added.
function upsertSharedExclude(repoRoot, rules) {
  const { excludePath, existing, exists, lines } = readSharedExclude(repoRoot);
  const missing = rules.filter((rule) => !lines.has(rule));
  if (missing.length === 0) return [];
  const sep = existing === "" || existing.endsWith("\n") ? "" : "\n";
  const content = existing + sep + missing.join("\n") + "\n";
  if (exists) {
    atomicWriteFile(excludePath, content);
  } else {
    fs.mkdirSync(path.dirname(excludePath), { recursive: true });
    fs.writeFileSync(excludePath, content);
  }
  return missing;
}

// Toplevel of the git work tree containing `cwd`, or null when `cwd` is not
// inside one (or git is not installed — there is then no repo this CLI could
// act on either). The "not a git repository" case is recognised from git's
// own message, so the locale is pinned to C: a translated message would
// otherwise turn a plain non-repo directory into a hard failure. Any other
// git failure (e.g. a repo git refuses to operate on) is thrown, not
// silently treated as "outside git".
function resolveRepoRootOrNull(cwd) {
  try {
    return execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd,
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "pipe"],
      env: { ...process.env, LC_ALL: "C", LANGUAGE: "C" },
    }).trim();
  } catch (err) {
    if (err && err.code === "ENOENT") return null;
    const stderr = String(err?.stderr ?? "");
    if (err && typeof err.status === "number" && /not a git repository/i.test(stderr)) {
      return null;
    }
    throw new Error(
      `cannot determine the git repository for ${cwd}: ${stderr.trim() || (err && err.message) || String(err)}`
    );
  }
}

// The `artifactPaths` entries with at least one file in the index at
// `repoRoot`, one per path rather than per file, so the list stays short.
// Shared by `agc init` (tracked-tree warning, omitted-flag refusal) and
// `agc check` (local-mode drift). `-z` keeps non-ASCII paths unquoted; literal
// pathspecs stop a wildcard in a name being globbed. Throws on git failure.
function trackedArtifactPaths(repoRoot, artifactPaths) {
  const out = git(repoRoot, [
    "--literal-pathspecs",
    "ls-files",
    "-z",
    "--",
    ...artifactPaths.map((p) => p.target),
  ]);
  const files = out.split("\0").filter((f) => f.length > 0);
  return artifactPaths.filter(({ display, target }) =>
    display.endsWith("/")
      ? files.some((f) => f.startsWith(display))
      : files.some((f) => f === target)
  );
}

// The node_modules link locations `feature start` uses (E291 D1/D4): "." is
// the repo root. Read raw from the primary checkout's config, never through
// loadConfig (which may heal-write). Key absent, or no usable config file:
// the root-only default, and dist/tools/config.js is not loaded at all.
// `warn` holds the invalid-entry / not-array lines, printed before any
// per-location line. Runs before `git worktree add`, so a load failure
// creates nothing.
async function resolveNodeModulesLinks(repoRoot) {
  const rootOnly = { locations: ["."], warn: [] };
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(repoRoot, ".current", ".config.json"), "utf-8"));
  } catch {
    return rootOnly;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return rootOnly;
  if (!Object.prototype.hasOwnProperty.call(parsed, "nodeModulesLinks")) return rootOnly;
  let config;
  try {
    config = await import(new URL("../dist/tools/config.js", import.meta.url).href);
  } catch (err) {
    throw new FeatureError(
      `agc feature: cannot load dist/tools/config.js from the agc install ` +
        `(${err && err.message ? err.message : String(err)}) — run \`npm run build\` (nothing created)`
    );
  }
  const result = config.parseNodeModulesLinks(parsed.nodeModulesLinks);
  if (result === null) {
    // Copy / Strings e291.not-array.
    return {
      locations: ["."],
      warn: [
        "agc feature start — warning: .current/.config.json nodeModulesLinks is not an array — " +
          "ignored, linking the root node_modules only",
      ],
    };
  }
  // Copy / Strings e291.invalid-entry, one line per rejected entry.
  const warn = result.rejected.map(
    (entry) =>
      `agc feature start — warning: .current/.config.json nodeModulesLinks entry ${JSON.stringify(entry)} ` +
      `is not a repo-relative directory path (no absolute path, no empty, "." or ".." segment, no ` +
      `backslash, wildcard or control character) — skipped`
  );
  return { locations: result.links, warn };
}

// True when every segment of `segs` below `lanePath` is a real directory —
// no missing segment and no symlink (E291 D6 step 1).
function isRealLaneDir(lanePath, segs) {
  let cur = lanePath;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    const st = lstatOrNull(cur);
    if (!st || st.isSymbolicLink() || !st.isDirectory()) return false;
  }
  return true;
}

// node_modules for one location: a symlink to primary's install, never a
// copy (AC9; E291 D6). The "." rendering of every line is byte-identical to
// the pre-E291 root-only text.
function linkLaneNodeModules(repoRoot, lanePath, loc, out, warn) {
  const root = loc === ".";
  const segs = root ? [] : loc.split("/");
  const rel = root ? "node_modules" : `${loc}/node_modules`;
  if (!root && !isRealLaneDir(lanePath, segs)) {
    // Copy / Strings e291.lane-dir-missing.
    warn.push(
      `agc feature start — warning: ${loc}/ is not a directory in the lane checkout — ` +
        `no ${loc}/node_modules link created`
    );
    return;
  }
  const where = root ? "the lane" : `the lane's ${loc}/`;
  const pwhere = root ? "the primary checkout" : `the primary checkout's ${loc}/`;
  const primaryNm = path.join(repoRoot, ...segs, "node_modules");
  const laneNm = path.join(lanePath, ...segs, "node_modules");
  let nmStat = null;
  try {
    nmStat = fs.statSync(primaryNm);
  } catch {
    nmStat = null;
  }
  if (!nmStat || !nmStat.isDirectory()) {
    // Copy / Strings e291.primary-missing.
    warn.push(
      `agc feature start — warning: the primary checkout has no ${rel} ` +
        `(${primaryNm}) — run \`npm install\` in ${pwhere} first; the ` +
        `lane was created without a ${rel} link`
    );
  } else if (lstatOrNull(laneNm)) {
    // Copy / Strings e291.lane-exists.
    warn.push(
      `agc feature start — warning: ${laneNm} already exists after checkout ` +
        `(tracked in this repo?) — left as checked out, not linked`
    );
  } else {
    fs.symlinkSync(primaryNm, laneNm, process.platform === "win32" ? "junction" : "dir");
    // Copy / Strings e291.link-line.
    out.push(`agc feature start — linked ${rel} -> ${primaryNm}`);
    // AC14 — one line, stdout, right after the link exists. e291.shared-warning.
    out.push(
      `agc feature start — warning: ${rel} is shared with the primary ` +
        `checkout (symlink) — never run \`npm ci\` / \`npm install\` inside ${where} ` +
        `(\`npm ci\` deletes the directory first, which would delete primary's real ` +
        `${rel} through the link); for an independent install, \`rm ` +
        `${rel}\` (removes only the link) and then run \`npm ci\` in ${where}`
    );
  }
}

// Env bootstrap for a freshly-added lane (AC9–AC14). `nmLinks` is
// resolveNodeModulesLinks()'s result. Returns { out: string[], warn: string[] }
// lines for the caller to print.
function bootstrapLaneEnv(repoRoot, lanePath, nmLinks) {
  const out = [];
  const warn = [...nmLinks.warn];

  // Exclude rules first, so the lane's `git status` is clean the moment the
  // link / copy below exist (AC8, AC13). One `/<loc>/node_modules` per
  // non-root location, after the static rules (E291 D5).
  const added = upsertSharedExclude(repoRoot, [
    ...LANE_EXCLUDE_RULES,
    ...nmLinks.locations.filter((loc) => loc !== ".").map((loc) => `/${loc}/node_modules`),
  ]);
  if (added.length > 0) {
    out.push(`agc feature start — added ${added.join(", ")} to the shared info/exclude`);
  }

  for (const loc of nmLinks.locations) linkLaneNodeModules(repoRoot, lanePath, loc, out, warn);

  // .env: byte copy only — fs.copyFileSync never materializes the content as
  // a JS string (§6). COPYFILE_EXCL: never clobber a .env the checkout
  // already produced (a repo that tracks one).
  const primaryEnv = path.join(repoRoot, ".env");
  if (fs.existsSync(primaryEnv)) {
    const laneEnv = path.join(lanePath, ".env");
    try {
      fs.copyFileSync(primaryEnv, laneEnv, fs.constants.COPYFILE_EXCL);
      out.push("agc feature start — copied .env from the primary checkout (bytes only; contents never read)");
    } catch (err) {
      if (err && err.code === "EEXIST") {
        warn.push(
          `agc feature start — warning: ${laneEnv} already exists after checkout ` +
            `(tracked in this repo?) — left as checked out, not overwritten`
        );
      } else {
        throw err;
      }
    }
  }

  // Workspace config: with local artifacts `.current/` is excluded from git,
  // so the checkout has no config and every opt-in setting would silently
  // fall back to its default in the lane. Copy primary's file as a one-time
  // snapshot, only when git ignores the lane path (the shared `/.current/`
  // rule): an untracked, unignored copy would dirty the lane's `git status`
  // and make `finish` refuse to remove the worktree without --force.
  const configRel = path.join(".current", ".config.json");
  const primaryConfig = path.join(repoRoot, configRel);
  const laneConfig = path.join(lanePath, configRel);
  if (
    fs.existsSync(primaryConfig) &&
    !lstatOrNull(laneConfig) &&
    gitTry(lanePath, ["check-ignore", "-q", "--", ".current/.config.json"]).status === 0
  ) {
    try {
      fs.mkdirSync(path.dirname(laneConfig), { recursive: true });
      fs.copyFileSync(primaryConfig, laneConfig, fs.constants.COPYFILE_EXCL);
      out.push(
        "agc feature start — copied .current/.config.json from the primary checkout " +
          "(a snapshot; later changes there do not reach this lane)"
      );
    } catch (err) {
      if (!err || err.code !== "EEXIST") {
        // The lane already exists; a failed copy only leaves it on defaults,
        // so say so instead of aborting the rest of the bootstrap.
        warn.push(
          `agc feature start — warning: could not copy .current/.config.json into the lane ` +
            `(${err && err.message ? err.message : String(err)}) — the lane uses default settings ` +
            `until it is copied by hand`
        );
      }
    }
  }

  // CLAUDE.local.md (`agc init --adapter=local`): the agc adapter block lives
  // in this untracked file, so a fresh worktree lacks it and the lane would
  // load no governance block. Byte copy from the repo root, like .env, only
  // when the lane has no file there and git ignores it in the lane: an
  // unignored copy would show as untracked and make `finish` refuse to remove
  // the worktree. Not ignored: copy nothing and say how to add the rule.
  const claudeLocalRel = "CLAUDE.local.md";
  const primaryClaudeLocal = path.join(repoRoot, claudeLocalRel);
  const laneClaudeLocal = path.join(lanePath, claudeLocalRel);
  let primaryIsFile = false;
  try {
    primaryIsFile = fs.statSync(primaryClaudeLocal).isFile();
  } catch {
    // Absent (or unreadable): nothing to copy.
  }
  if (primaryIsFile && !lstatOrNull(laneClaudeLocal)) {
    const ignored = gitTry(lanePath, ["check-ignore", "-q", "--", claudeLocalRel]).status;
    if (ignored === 0) {
      try {
        fs.copyFileSync(primaryClaudeLocal, laneClaudeLocal, fs.constants.COPYFILE_EXCL);
        out.push(
          "agc feature start — copied CLAUDE.local.md from the primary checkout (bytes only; contents never read)"
        );
      } catch (err) {
        if (!err || err.code !== "EEXIST") {
          warn.push(
            `agc feature start — warning: could not copy CLAUDE.local.md into the lane ` +
              `(${err && err.message ? err.message : String(err)}) — copy it by hand to load the agc block there`
          );
        }
      }
    } else if (ignored === 1) {
      warn.push(
        "agc feature start — warning: CLAUDE.local.md in the primary checkout is not ignored by git, " +
          "so it was not copied into the lane (it would show as untracked there) — run agc init " +
          "--adapter=local in the primary checkout to add the exclude rule"
      );
    }
  }

  return { out, warn };
}

// --- "knowledge": "local" lane seeding (E447) --------------------------------
// The primary checkout's knowledge mode, read raw from its config (never
// through loadConfig, which may heal-write): `local` and the knowledge roots
// as repo-relative posix paths — the four directories (ticket directory from
// ticketDir) and the backlog file.
function readKnowledgeMode(repoRoot) {
  const declared = readDeclaredKnowledge(path.join(repoRoot, ".current", ".config.json"));
  const dirs = [...new Set(["specs", "design", "research", knowledgeTicketDir(declared.ticketDir)])];
  return { local: declared.knowledge === "local", dirs, files: [BACKLOG_REL] };
}

// true iff repo-relative posix `rel` names a file under a knowledge root.
function isKnowledgePath(rel, mode) {
  return mode.files.includes(rel) || mode.dirs.some((d) => rel.startsWith(`${d}/`));
}

const sha256Tag = (buf) => "sha256:" + crypto.createHash("sha256").update(buf).digest("hex");

// Every file or symlink under the knowledge roots of the checkout at `root`,
// repo-relative posix. A root directory that is a symlink is followed; below
// it symlinks are listed, not followed (the caller resolves them).
function listKnowledgeEntries(root, mode) {
  const out = [];
  const walk = (abs, rel) => {
    for (const name of fs.readdirSync(abs).sort()) {
      const st = lstatOrNull(path.join(abs, name));
      if (!st) continue;
      if (st.isDirectory()) walk(path.join(abs, name), `${rel}/${name}`);
      else if (st.isFile() || st.isSymbolicLink()) out.push(`${rel}/${name}`);
    }
  };
  for (const dir of mode.dirs) {
    let st = null;
    try {
      st = fs.statSync(path.join(root, dir));
    } catch {
      // absent root: nothing to list
    }
    if (st && st.isDirectory()) walk(path.join(root, dir), dir);
  }
  for (const file of mode.files) if (lstatOrNull(path.join(root, file))) out.push(file);
  return [...new Set(out)];
}

// The subset of repo-relative `rels` git ignores in the checkout at `cwd`, in
// one `check-ignore --stdin -z` call (exit 1 = none ignored). A tracked path
// is never reported as ignored.
function gitIgnoredSet(cwd, rels) {
  if (rels.length === 0) return new Set();
  try {
    const out = execFileSync("git", ["check-ignore", "-z", "--stdin"], {
      cwd,
      input: rels.join("\0") + "\0",
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    });
    return new Set(out.split("\0").filter((p) => p.length > 0));
  } catch (err) {
    if (err && err.status === 1) return new Set();
    throw err;
  }
}

// The regular-file bytes behind `abs` (a symlink is followed), "dangling" for
// a symlink that resolves to nothing, or null for anything else.
function readKnowledgeBytes(abs) {
  let st;
  try {
    st = fs.statSync(abs);
  } catch {
    return lstatOrNull(abs)?.isSymbolicLink() ? "dangling" : null;
  }
  return st.isFile() ? fs.readFileSync(abs) : null;
}

// Write `buf` to `abs` through a temp file in `tmpDir` (git-ignored) + rename.
function writeViaRename(abs, buf, tmpDir) {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmp = path.join(tmpDir, `.agc-seed-${process.pid}-${crypto.randomBytes(4).toString("hex")}.tmp`);
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, abs);
}

// D4 record body: {"version":1,"files":{...}} with the keys sorted.
function knowledgeSeedJson(files) {
  const sorted = {};
  for (const rel of Object.keys(files).sort()) sorted[rel] = files[rel];
  return JSON.stringify({ version: 1, files: sorted }, null, 2) + "\n";
}

// The D4 record's files map ({} when the record is absent); throws on a record
// that is unreadable or has no files map.
function readKnowledgeSeedFiles(seedAbs) {
  if (!lstatOrNull(seedAbs)) return {};
  const parsed = JSON.parse(fs.readFileSync(seedAbs, "utf-8"));
  if (!parsed || typeof parsed.files !== "object" || parsed.files === null || Array.isArray(parsed.files)) {
    throw new Error("no files map");
  }
  return { ...parsed.files };
}

// Fix (2) / D5: copy the primary checkout's untracked knowledge files into a
// fresh lane and record their hashes. Only with "knowledge": "local"; a file
// is copied when it is not tracked in primary, its lane path is absent after
// checkout and git ignores that path in the lane (the condition the config
// copy uses), so the lane's status stays clean. A symlink is copied as its
// target's bytes; a dangling one is skipped with a warning. Returns
// { out, warn } lines; never throws (a failure only leaves fewer seeds).
function seedLaneKnowledge(repoRoot, lanePath, lanePaths, lane) {
  const out = [];
  const warn = [];
  const mode = readKnowledgeMode(repoRoot);
  if (!mode.local) return { out, warn };
  const seedAbs = lanePaths.resolveLanePaths(lanePath, lane).knowledgeSeedPath;
  const seedRel = `.current/${lane}/${lanePaths.laneFile("knowledgeSeed").filename}`;
  try {
    if (!gitIgnoredSet(lanePath, [seedRel]).has(seedRel)) {
      warn.push(
        `agc feature start — warning: ${seedRel} would not be ignored by git in the lane — no knowledge ` +
          `file copied (run agc init --artifacts=local in the primary checkout)`
      );
      return { out, warn };
    }
    const tracked = new Set(
      git(repoRoot, ["--literal-pathspecs", "ls-files", "-z", "--", ...mode.dirs, ...mode.files])
        .split("\0")
        .filter((f) => f.length > 0)
    );
    const candidates = [];
    for (const rel of listKnowledgeEntries(repoRoot, mode)) {
      if (tracked.has(rel) || lstatOrNull(path.join(lanePath, rel))) continue;
      const bytes = readKnowledgeBytes(path.join(repoRoot, rel));
      if (bytes === "dangling") {
        warn.push(
          `agc feature start — warning: ${rel} in the primary checkout is a symlink that does not resolve — ` +
            `not copied into the lane`
        );
      } else if (bytes !== null) {
        candidates.push({ rel, bytes });
      }
    }
    const ignored = gitIgnoredSet(lanePath, candidates.map((c) => c.rel));
    const files = {};
    for (const { rel, bytes } of candidates) {
      if (!ignored.has(rel)) continue;
      const laneAbs = path.join(lanePath, rel);
      try {
        fs.mkdirSync(path.dirname(laneAbs), { recursive: true });
        fs.writeFileSync(laneAbs, bytes, { flag: "wx" });
        files[rel] = sha256Tag(bytes);
      } catch (err) {
        // Only recorded files count as seeded; this one stays out of the record.
        warn.push(
          `agc feature start — warning: could not copy ${rel} into the lane ` +
            `(${err && err.message ? err.message : String(err)}) — not seeded`
        );
      }
    }
    writeViaRename(seedAbs, knowledgeSeedJson(files), path.dirname(seedAbs));
    out.push(
      `agc feature start — copied ${Object.keys(files).length} knowledge file(s) from the primary checkout ` +
        `(a snapshot; content hashes recorded in ${seedRel})`
    );
  } catch (err) {
    warn.push(
      `agc feature start — warning: could not seed the lane's knowledge files ` +
        `(${err && err.message ? err.message : String(err)}) — copy them by hand or re-run in a new lane`
    );
  }
  return { out, warn };
}

// The lane's missing-hooks warning (E215), or null. git resolves a relative
// core.hooksPath against each checkout's own working-tree root (githooks(5)),
// so a hooks directory that is generated and git-ignored (husky's `.husky/_`)
// exists in primary but not in a fresh worktree, and git then runs NO hooks
// in the lane without saying so. Quiet when the value is unset, absolute or
// `~`-relative, when the lane has the directory, or when primary lacks it
// too (the lane then behaves like primary). Warns only, creating nothing: a
// link could run hooks generated for primary's tree and would leave the
// lane's status dirty (specs/e217-lane-lifecycle-gaps.md D-E215-1).
// Best-effort and never throws: any git status other than 0, or any error,
// skips the check.
function laneHooksPathWarning(repoRoot, lanePath) {
  try {
    const r = gitTry(lanePath, ["config", "--get", "core.hooksPath"]);
    if (r.status !== 0) return null; // 1 = unset; anything else: skip silently
    const value = r.stdout.replace(/\n$/, "");
    if (value === "" || value.startsWith("~") || path.isAbsolute(value)) return null;
    // stat, not lstat: git follows a symlinked hooks directory.
    const isDir = (p) => {
      try {
        return fs.statSync(p).isDirectory();
      } catch {
        return false;
      }
    };
    if (isDir(path.join(lanePath, value)) || !isDir(path.join(repoRoot, value))) return null;
    // Copy / Strings e215.hooks-missing.
    return (
      `agc feature start — warning: core.hooksPath "${escapeSegmentForDisplay(value)}" is a relative path ` +
      `that the primary checkout has but the lane worktree does not — git runs NO hooks in this lane ` +
      `until it exists; recreate it inside the lane with the tool that generated it (for husky: \`npx husky\`)`
    );
  } catch {
    return null;
  }
}

async function runFeatureStart(cwd, argv) {
  const { positionals, opts } = parseFeatureArgs(argv, ["base", "path"], []);
  if (positionals.length !== 1) {
    throw usageError("agc feature start: expected exactly one <ticket-slug>");
  }
  const slug = positionals[0];

  // AC2 — primary-checkout guard before anything else.
  const repoRoot = resolvePrimaryRepoRoot(cwd, "start");

  // AC4 — the slug must lead with a ticket id, judged by the lane module's
  // own pattern (resolveLaneName shares TICKET_ID_RE with resolveCurrentLane)
  // before any git mutation.
  const lanePaths = await loadLanePaths();
  const ticketId = lanePaths.resolveLaneName(slug);
  if (slug !== slug.trim() || ticketId === lanePaths.LEGACY_LANE) {
    throw usageError(
      `agc feature start: ${JSON.stringify(slug)} does not start with a ticket id ` +
        `(expected e.g. e73-agc-feature-lifecycle)`
    );
  }
  const branch = `feat/${slug}`;
  if (gitTry(repoRoot, ["check-ref-format", "--branch", branch]).status !== 0) {
    throw usageError(`agc feature start: ${JSON.stringify(branch)} is not a valid branch name`);
  }

  const base = opts.base ?? "main";
  const baseCommit = resolveBaseCommit(repoRoot, base, "start");

  // AC5 — default --path: <dirname(repoRoot)>/<basename(repoRoot)>-lanes/<ticket-id>.
  const lanePath =
    opts.path !== undefined
      ? path.resolve(cwd, opts.path)
      : path.join(path.dirname(repoRoot), `${path.basename(repoRoot)}-lanes`, ticketId);

  // AC6 — refuse (creating nothing) on an existing branch, an existing path,
  // or a path still registered as a (missing) worktree. The last one matters
  // because git itself creates the -b branch BEFORE discovering that clash,
  // and would leave it behind.
  if (gitTry(repoRoot, ["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]).status === 0) {
    throw new FeatureError(`agc feature start: branch ${branch} already exists — nothing created`);
  }
  if (lstatOrNull(lanePath)) {
    throw new FeatureError(`agc feature start: target path already exists: ${lanePath} — nothing created`);
  }
  const canonicalLane = canonicalPath(lanePath);
  if (listWorktrees(repoRoot).some((w) => canonicalPath(w.path) === canonicalLane)) {
    throw new FeatureError(
      `agc feature start: ${lanePath} is still registered as a git worktree ` +
        `(run \`git worktree prune\`) — nothing created`
    );
  }

  // E291 D4 — the node_modules link locations, resolved before any mutation.
  const nmLinks = await resolveNodeModulesLinks(repoRoot);

  // AC1 — git creates any missing leading directories of lanePath itself.
  // AC7 — deliberately NOT followed by `agc init` / writeClaudeBlock: that
  // would rewrite the lane's tracked CLAUDE.md and leave it dirty.
  const add = gitTry(repoRoot, ["worktree", "add", "-b", branch, lanePath, base]);
  if (add.status !== 0) {
    // Defensive rollback: drop the branch only if git created it and it still
    // points at the base commit (conditional update-ref — never deletes a
    // branch that gained commits).
    gitTry(repoRoot, ["update-ref", "-d", `refs/heads/${branch}`, baseCommit]);
    process.stderr.write(add.stderr);
    throw new FeatureError(`agc feature start: git worktree add failed — no lane created`);
  }
  process.stdout.write(
    `agc feature start — created branch ${branch} (from ${base}) and worktree ${lanePath}\n`
  );

  const { out, warn } = bootstrapLaneEnv(repoRoot, lanePath, nmLinks);
  const hooksWarning = laneHooksPathWarning(repoRoot, lanePath);
  if (hooksWarning !== null) warn.push(hooksWarning);
  for (const line of out) process.stdout.write(`${line}\n`);
  for (const line of warn) process.stderr.write(`${line}\n`);

  // Persist the fork point this command already resolved (E125b AC11), so
  // `finish --shipped` can record it even after base advances past it. After
  // bootstrapLaneEnv, so the exclude rule covering it is already in place.
  // Best-effort: a failed write only degrades the pointer to base_sha=unknown.
  try {
    const baseShaPath = lanePaths.resolveLanePaths(lanePath, ticketId).baseShaPath;
    fs.mkdirSync(path.dirname(baseShaPath), { recursive: true });
    fs.writeFileSync(baseShaPath, baseCommit);
  } catch (err) {
    process.stderr.write(
      `agc feature start — warning: could not record the fork point in .current/${ticketId}/base-sha ` +
        `(${err && err.message ? err.message : String(err)}) — finish will record base_sha=unknown\n`
    );
  }

  // The primary checkout's git status now, so finish can name paths a lane
  // session wrote there by mistake (warn-only). Same best-effort contract.
  try {
    fs.writeFileSync(primaryStatusSnapshotPath(lanePath), primaryStatusBytes(repoRoot));
  } catch (err) {
    // Copy / Strings e205.start-snapshot-warn.
    process.stderr.write(
      `agc feature start — warning: could not record the primary checkout's git status snapshot ` +
        `(${gitErrorReason(err)}) — finish will not check the primary checkout for new paths\n`
    );
  }

  // E447 Fix (2) — after the fork-point write, so `.current/<lane>/` exists.
  const seeded = seedLaneKnowledge(repoRoot, lanePath, lanePaths, ticketId);
  for (const line of seeded.out) process.stdout.write(`${line}\n`);
  for (const line of seeded.warn) process.stderr.write(`${line}\n`);

  // AC3 — the printed lane id IS resolveCurrentLane over the new worktree.
  const lane = lanePaths.resolveCurrentLane(lanePath);
  if (lane !== ticketId) {
    process.stderr.write(
      `agc feature start — warning: lane resolved as ${lane}, expected ${ticketId}\n`
    );
  }
  process.stdout.write(`lane: ${lane}\n`);
}

// `agc feature reseed <path>...` (E447 O2 (a)): the one sanctioned way to
// refresh a lane's seeded knowledge copy. Run inside a lane worktree whose
// primary checkout sets "knowledge": "local". All-or-nothing: every path is
// checked first (knowledge path, git-ignored in the lane, a file in primary,
// lane copy still the recorded seed), then the copies and the record update.
async function runFeatureReseed(cwd, argv) {
  const { positionals } = parseFeatureArgs(argv, [], []);
  if (positionals.length === 0) throw usageError("agc feature reseed: expected at least one <path>");
  const notLane = new FeatureError(
    'agc feature reseed: run it inside a lane worktree of a workspace whose .current/.config.json sets "knowledge": "local"'
  );
  const top = gitTry(cwd, ["rev-parse", "--show-toplevel"]);
  if (top.status !== 0 || !isLinkedWorktree(top.stdout.trim())) throw notLane;
  const laneRoot = top.stdout.trim();
  const primary = listWorktrees(laneRoot)[0]?.path ?? null;
  if (primary === null || canonicalPath(primary) === canonicalPath(laneRoot)) throw notLane;
  const mode = readKnowledgeMode(primary);
  const lanePaths = await loadLanePaths();
  const lane = lanePaths.resolveCurrentLane(laneRoot);
  if (!mode.local || lane === lanePaths.PRIMARY_LANE) throw notLane;

  // Repo-relative posix path of each operand; the parent directory is
  // canonicalised so `..` or a symlinked directory cannot escape the lane.
  const rels = [];
  for (const p of positionals) {
    const abs = path.resolve(cwd, p);
    const relNative = path.relative(
      canonicalPath(laneRoot),
      path.join(canonicalPath(path.dirname(abs)), path.basename(abs))
    );
    const rel = relNative.split(path.sep).join("/");
    if (relNative.startsWith("..") || path.isAbsolute(relNative) || !isKnowledgePath(rel, mode)) {
      throw new FeatureError(
        `agc feature reseed: ${escapeSegmentForDisplay(p)} is not under a knowledge path of this workspace — nothing changed`,
        { exitCode: 2 }
      );
    }
    if (!rels.includes(rel)) rels.push(rel);
  }

  const seedAbs = lanePaths.resolveLanePaths(laneRoot, lane).knowledgeSeedPath;
  const seedRel = `.current/${lane}/${lanePaths.laneFile("knowledgeSeed").filename}`;
  let files;
  try {
    files = readKnowledgeSeedFiles(seedAbs);
  } catch (err) {
    throw new FeatureError(
      `agc feature reseed: cannot read ${seedRel} (${err && err.message ? err.message : String(err)}) — nothing changed`
    );
  }

  const ignored = gitIgnoredSet(laneRoot, rels);
  const refusals = [];
  const copies = [];
  for (const rel of rels) {
    const bytes = readKnowledgeBytes(path.join(primary, rel));
    const laneStat = lstatOrNull(path.join(laneRoot, rel));
    const recorded = Object.prototype.hasOwnProperty.call(files, rel) ? files[rel] : undefined;
    if (!ignored.has(rel)) {
      refusals.push(`agc feature reseed: ${rel} is not ignored by git in this lane (tracked, or no exclude rule) — nothing changed`);
    } else if (!Buffer.isBuffer(bytes)) {
      refusals.push(`agc feature reseed: ${rel} is not a file in the primary checkout — nothing changed`);
    } else if (
      laneStat
        ? !laneStat.isFile() || recorded === undefined || sha256Tag(fs.readFileSync(path.join(laneRoot, rel))) !== recorded
        : recorded !== undefined
    ) {
      // Copy / Strings e447.reseed-refuse-changed (a lane-created or lane-deleted file counts as changed).
      refusals.push(`agc feature reseed: ${rel} was changed in this lane since it was seeded — not re-seeded (nothing changed)`);
    } else {
      copies.push({ rel, bytes });
    }
  }
  if (refusals.length > 0) throw new FeatureError(refusals.join("\n"));

  const tmpDir = path.dirname(seedAbs);
  for (const { rel, bytes } of copies) {
    writeViaRename(path.join(laneRoot, rel), bytes, tmpDir);
    files[rel] = sha256Tag(bytes);
  }
  writeViaRename(seedAbs, knowledgeSeedJson(files), tmpDir);
  for (const { rel } of copies) {
    process.stdout.write(`agc feature reseed — re-seeded ${rel} from the primary checkout\n`);
  }
}

// --- "knowledge": "local" finish (E447 Fix (3)/(4), O3 (a), D6, D7) ---------
// With the mode on, a knowledge dir (specs/) leaves the evidence harvest;
// planKnowledgeHarvest brings it back instead. Mode off: the call as before.
function planEvidenceHarvestOutsideKnowledge(knowledge, args) {
  const dirs = knowledge.local ? args.dirs.filter((d) => !knowledge.dirs.includes(d)) : args.dirs;
  if (dirs.length === 0) return { copies: [], verb: args.verb, display: args.display };
  return planIgnoredEvidenceHarvest({ ...args, dirs });
}

// specs/<name> directly under specs/, other than a fan-out manifest: the
// shape of a spec a lane adds for itself (E564).
function isLaneAddedSpecRel(rel) {
  return /^specs\/[^/]+$/.test(rel) && !/^specs\/fanout-[^/]*\.md$/.test(rel);
}

// Read-only; null with the mode off. Lists the lane's untracked, git-ignored
// knowledge files whose bytes differ from the seed record (created or changed
// in the lane), each with its destination: the same path (--shipped) or
// <root>/abandoned/<lane>/<path below root> (--abandoned; the backlog's root
// is docs/). An unchanged seed is only counted; a seeded file the lane deleted
// has no lane bytes and stays in primary (D7). A differing destination refuses
// the run with the e180 refuse line, except on --shipped while the primary
// copy still has the seeded bytes (then it is overwritten); an identical one
// needs no copy (a re-run). On --shipped, a first-level spec with no seed
// entry counts as added by the lane and is skipped: not copied, not counted,
// never a conflict (E564 R17).
function planKnowledgeHarvest({ knowledge, repoRoot, lanePath, lanePaths, ticketId, verb }) {
  if (!knowledge.local) return null;
  let seeded;
  try {
    seeded = readKnowledgeSeedFiles(lanePaths.resolveLanePaths(lanePath, ticketId).knowledgeSeedPath);
  } catch (err) {
    throw new FeatureError(
      `agc feature finish ${verb}: cannot read .current/${ticketId}/${lanePaths.laneFile("knowledgeSeed").filename} ` +
        `(${err && err.message ? err.message : String(err)}) — nothing removed`
    );
  }
  const tracked = new Set(
    git(lanePath, ["--literal-pathspecs", "ls-files", "-z", "--", ...knowledge.dirs, ...knowledge.files])
      .split("\0")
      .filter((f) => f.length > 0)
  );
  const untracked = listKnowledgeEntries(lanePath, knowledge).filter((rel) => !tracked.has(rel));
  const ignored = gitIgnoredSet(lanePath, untracked);
  const copies = [];
  const conflicts = [];
  let unchanged = 0;
  for (const rel of untracked) {
    const bytes = ignored.has(rel) ? readKnowledgeBytes(path.join(lanePath, rel)) : null;
    if (!Buffer.isBuffer(bytes)) continue;
    const recorded = Object.hasOwn(seeded, rel) ? seeded[rel] : undefined;
    if (verb === "--shipped" && recorded === undefined && isLaneAddedSpecRel(rel)) continue; // E564 R17
    if (sha256Tag(bytes) === recorded) {
      unchanged++;
      continue;
    }
    const root = knowledge.dirs.find((d) => rel.startsWith(`${d}/`)) ?? path.posix.dirname(rel);
    const dst = verb === "--shipped" ? rel : path.posix.join(root, "abandoned", ticketId, rel.slice(root.length + 1));
    const dstAbs = path.join(repoRoot, ...dst.split("/"));
    const blocker = blockingAncestor(dstAbs, repoRoot);
    const dstStat = lstatOrNull(dstAbs);
    if (blocker !== null) {
      conflicts.push(blocker);
    } else if (dstStat === null) {
      copies.push({ rel, dst, dstAbs, bytes });
    } else if (fileHasBytes(dstAbs, bytes)) {
      continue;
    } else if (
      verb === "--shipped" && recorded !== undefined && dstStat.isFile() && sha256Tag(fs.readFileSync(dstAbs)) === recorded
    ) {
      copies.push({ rel, dst, dstAbs, bytes });
    } else {
      conflicts.push(dstAbs); // both sides changed, or an unrelated primary file
    }
  }
  if (conflicts.length > 0) {
    // Copy / Strings e180.evidence-harvest-refuse-line (reused).
    throw new FeatureError(
      `agc feature finish ${verb}: harvest destination already exists in the primary checkout and differs (nothing moved):\n` +
        [...new Set(conflicts)].map((p) => `  ${escapeSegmentForDisplay(p)}`).join("\n")
    );
  }
  return { copies, unchanged, verb };
}

// The copies planKnowledgeHarvest asked for (temp file + rename, never
// committed). A failed copy leaves the worktree and branch; a re-run finds
// the copies already made identical.
function applyKnowledgeHarvest(h) {
  for (const c of h.copies) {
    try {
      // D11: a backlog with numbered rows goes to the lane copy first, so a
      // re-run finds the primary copy identical to it or still seeded.
      if (c.laneAbs) writeViaRename(c.laneAbs, c.bytes, path.dirname(c.laneAbs));
      writeViaRename(c.dstAbs, c.bytes, path.dirname(c.dstAbs));
    } catch (err) {
      throw new FeatureError(
        `agc feature finish ${h.verb}: harvest of ${escapeSegmentForDisplay(c.rel)} into the primary checkout failed ` +
          `(${err && err.message ? err.message : String(err)}) — worktree and branch left in place (re-running finish is safe)`
      );
    }
    // Copy / Strings e447.finish-harvest.
    process.stdout.write(
      `agc feature finish — harvested knowledge file ${escapeSegmentForDisplay(c.rel)} -> primary ` +
        `${escapeSegmentForDisplay(c.dst)} (fs copy, not committed — the lane created or changed it)\n`
    );
  }
  if (h.unchanged > 0) {
    // Copy / Strings e447.finish-unchanged.
    process.stdout.write(
      `agc feature finish — ${h.unchanged} seeded knowledge file(s) unchanged in the lane — not copied back\n`
    );
  }
}

// Fix (4): with the mode on, the backlog and the lane's pending-tickets.md are
// both git-ignored, so a worktree-only pending file (`findings`) is numbered
// into the primary checkout's untracked docs/backlog.md, never committed. When
// this run's harvest brings the lane's own backlog back to the same path, the
// final backlog (lane bytes + numbered rows) replaces that copy's bytes, and
// the harvest writes it to the lane copy and then to primary (D11). Writes
// nothing; null with nothing to number.
async function planKnowledgeNumbering({ findings, harvest, repoRoot, lanePath, lane, verb }) {
  if (!findings) return null;
  const backlogAbs = path.join(repoRoot, BACKLOG_REL);
  const laneBacklog = harvest?.copies.find((c) => c.dstAbs === backlogAbs);
  const alloc = await loadTicketAllocation();
  const plan = planPendingApply({
    alloc, repoRoot, pendingText: findings.bytes.toString("utf-8"), revLabel: "the lane worktree",
    base: "the primary checkout", lane, pendingRel: findings.pendingRel, verb,
    backlogBlob: laneBacklog ? laneBacklog.bytes.toString("utf-8") : readFileOrNull(backlogAbs),
    knowledgeLocal: true,
  });
  if (plan && laneBacklog && plan.allocated.length > 0) {
    laneBacklog.bytes = Buffer.from(plan.newBacklogText, "utf-8");
    laneBacklog.laneAbs = path.join(lanePath, ...laneBacklog.rel.split("/"));
  }
  return plan && {
    alloc, plan, lane, backlogAbs, pendingAbs: path.join(lanePath, findings.pendingRel),
    backlogViaHarvest: Boolean(laneBacklog),
  };
}

// After the knowledge harvest, before the lane's .current/<lane>/ goes into
// history (which then carries the blocks under ## Applied). Backlog first: a
// re-run skips the rows already there.
function applyKnowledgeNumbering(n) {
  const { alloc, plan, lane } = n;
  printSkipped(lane, plan.skipped);
  const ids = plan.allocated.map((t) => t.id);
  if (ids.length > 0 && !n.backlogViaHarvest) atomicWriteFile(n.backlogAbs, plan.newBacklogText);
  atomicWriteFile(n.pendingAbs, newPendingText(alloc, plan));
  if (ids.length > 0) {
    // Copy / Strings e447.finish-numbered.
    process.stdout.write(
      `agc feature finish — appended ${ids.join(", ")} to ${BACKLOG_REL} in the primary checkout ` +
        `(not committed — knowledge files stay out of git)\n`
    );
  }
  printAppliedSummary(plan.allocated);
  printTargetRepoListing(lane, plan.external);
}

// NUL-separated `git status --porcelain -z` -> every path it names (both
// sides of a rename/copy entry).
function parsePorcelainZ(out) {
  const tokens = out.split("\0");
  const paths = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.length < 4) continue;
    paths.push(t.slice(3));
    if (t[0] === "R" || t[0] === "C") {
      i++;
      if (i < tokens.length && tokens[i].length > 0) paths.push(tokens[i]);
    }
  }
  return paths;
}

// --- primary side-effect check (E205) ---------------------------------------
// start saves primary's porcelain status into the lane's per-worktree git dir:
// outside every working tree, so it is never committed or harvested, and git
// deletes it with the worktree's admin dir. finish compares path sets only.
const PRIMARY_STATUS_SNAPSHOT = "agc-primary-status";

function primaryStatusSnapshotPath(lanePath) {
  return path.resolve(lanePath, git(lanePath, ["rev-parse", "--git-path", PRIMARY_STATUS_SNAPSHOT]).trim());
}

// Raw bytes; --no-optional-locks keeps this read from refreshing primary's index.
function primaryStatusBytes(repoRoot) {
  return execFileSync(
    "git",
    ["--no-optional-locks", "status", "--porcelain", "-z", "--untracked-files=all"],
    { cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"], maxBuffer: BLOB_MAX_BUFFER }
  );
}

// One line for a message: git's own first stderr line when there is one.
function gitErrorReason(err) {
  const first = String(err?.stderr ?? "").trim().split("\n")[0];
  if (first) return first;
  return err && err.message ? err.message : String(err);
}

// Paths finish itself writes into primary (history and --abandoned harvests,
// on a re-run after a refused worktree remove) and the lane worktree's own path.
function isFinishOwnPath(p, ticketId, laneRelPrefix) {
  const segs = p.split("/");
  if (segs.length > 4 && segs[0] === ".current" && segs[1] === "history" && segs[3] === ticketId) return true;
  if (segs.length > 3 && segs[2] === ticketId) {
    if (segs[1] === "abandoned" && [...ABANDON_EVIDENCE_DIRS, ...ABANDON_HARVEST_DIRS].includes(segs[0])) {
      return true;
    }
  }
  return laneRelPrefix !== null && p.startsWith(laneRelPrefix);
}

// Warn-only (never refuses, never changes the exit code): names every path in
// primary's status that the start snapshot did not have. No snapshot: silent.
function warnPrimaryNewPaths({ repoRoot, lanePath, ticketId }) {
  // Copy / Strings e205.finish-check-skip.
  const skip = (err) =>
    process.stderr.write(
      `agc feature finish — warning: primary checkout new-path check skipped (${gitErrorReason(err)})\n`
    );
  let before;
  let after;
  try {
    before = fs.readFileSync(primaryStatusSnapshotPath(lanePath));
  } catch (err) {
    if (err && err.code === "ENOENT") return;
    skip(err);
    return;
  }
  try {
    after = primaryStatusBytes(repoRoot);
  } catch (err) {
    skip(err);
    return;
  }
  const laneRel = path.relative(canonicalPath(repoRoot), canonicalPath(lanePath));
  const laneRelPrefix =
    laneRel !== "" && !laneRel.startsWith("..") && !path.isAbsolute(laneRel)
      ? `${laneRel.split(path.sep).join("/")}/`
      : null;
  const seen = new Set(parsePorcelainZ(before.toString("utf-8")));
  const fresh = [...new Set(parsePorcelainZ(after.toString("utf-8")))]
    .filter((p) => !seen.has(p) && !isFinishOwnPath(p, ticketId, laneRelPrefix))
    .sort();
  if (fresh.length === 0) return;
  // Copy / Strings e205.finish-new-paths-head + e205.finish-new-paths-item.
  process.stderr.write(
    `agc feature finish — warning: ${fresh.length} path(s) in the primary checkout's git status are new ` +
      `since agc feature start (a lane session may have written here by mistake; nothing was changed — ` +
      `check them by hand):\n` +
      fresh.map((p) => `  ${escapeSegmentForDisplay(p)}\n`).join("")
  );
}

// Warn-only, like warnPrimaryNewPaths: names each window the lane launcher's
// record (<git-common-dir>/agc-lane-launch.json, its LaunchState shape) holds
// for this lane under any manifest key and does not record as closed or gone.
// A missing, unreadable or malformed record, or a failing git, prints nothing.
function warnOpenLaneWindows(repoRoot, lane) {
  let state;
  try {
    const common = git(repoRoot, ["rev-parse", "--git-common-dir"]).trim();
    state = JSON.parse(fs.readFileSync(path.join(path.resolve(repoRoot, common), "agc-lane-launch.json"), "utf-8"));
  } catch {
    return;
  }
  const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
  if (!isObject(state) || state.version !== 1 || !isObject(state.manifests)) return;
  const windowIds = new Set();
  for (const manifest of Object.values(state.manifests)) {
    if (!isObject(manifest) || !isObject(manifest.lanes) || !Object.hasOwn(manifest.lanes, lane)) continue;
    const rec = manifest.lanes[lane];
    if (!isObject(rec) || typeof rec.windowId !== "string" || rec.windowId === "") continue;
    if (rec.windowClosed === true || rec.status === "window-gone") continue;
    windowIds.add(rec.windowId);
  }
  for (const windowId of windowIds) {
    // Copy / Strings e473.finish-window-warning.
    process.stderr.write(
      `agc feature finish — warning: the lane launcher's record does not say lane ${lane}'s window ${windowId} ` +
        `is closed — close that window before the worktree is removed (lane-launch --close-finished, or by hand)\n`
    );
  }
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// `finish --abandoned` evidence disposition (AC21–AC25), split so the
// precondition runs before any other mutation (E179 AC3(a), G4):
//   planAbandonEvidence  — precondition + clash check; read-only, throws on
//                          refusal. Returns { moves }.
//   applyAbandonEvidence — git mv / fs.renameSync into <dir>/abandoned/<id>/,
//                          one commit if staged. Returns { committed, untrackedMoved }.
// apply(plan(...).moves) is the same behaviour as before the split.
// Bounded token: the id delimited by _ - . or a string edge, case-
// insensitive — `e73` never matches `e730` / `e73b`. Shared by the
// --abandoned evidence move and the --shipped report removal (E547).
function ticketTokenRe(ticketId) {
  return new RegExp(`(?:^|[_.-])${escapeRegExp(ticketId)}(?:[_.-]|$)`, "i");
}

function planAbandonEvidence(lanePath, ticketId) {
  const tokenRe = ticketTokenRe(ticketId);
  const tracked = new Set(
    git(lanePath, ["ls-files", "-z", "--", ...ABANDON_EVIDENCE_DIRS])
      .split("\0")
      .filter((p) => p.length > 0)
  );

  const moves = [];
  for (const dir of ABANDON_EVIDENCE_DIRS) {
    let entries;
    try {
      entries = fs.readdirSync(path.join(lanePath, dir), { withFileTypes: true });
    } catch {
      continue; // directory absent in this lane
    }
    for (const d of entries) {
      if (!d.isFile() || !tokenRe.test(d.name)) continue; // files directly under dir only
      const src = `${dir}/${d.name}`;
      moves.push({
        src,
        dst: `${dir}/abandoned/${ticketId}/${d.name}`,
        tracked: tracked.has(src),
      });
    }
  }

  // Precondition (AC21): any dirty entry that is not a to-be-moved evidence
  // file refuses the whole run — never commit unrelated work, never force.
  const evidence = new Set(moves.map((m) => m.src));
  const dirty = parsePorcelainZ(
    git(lanePath, ["status", "--porcelain", "-z", "--untracked-files=all"])
  );
  const unrelated = dirty.filter((p) => !evidence.has(p));
  if (unrelated.length > 0) {
    throw new FeatureError(
      `agc feature finish --abandoned: ${lanePath} has uncommitted changes unrelated ` +
        `to ${ticketId} evidence — commit or discard them first (nothing moved):\n` +
        unrelated.map((p) => `  ${p}`).join("\n")
    );
  }
  const clashes = moves.filter((m) => lstatOrNull(path.join(lanePath, m.dst)));
  if (clashes.length > 0) {
    throw new FeatureError(
      `agc feature finish --abandoned: destination already exists (nothing moved):\n` +
        clashes.map((m) => `  ${m.dst}`).join("\n")
    );
  }
  planAbandonEvidenceHarvest(lanePath, moves);
  return { moves };
}

// Mark each move whose file `git worktree remove` (never --force) would delete
// without refusing (untracked, ignored, evidence dir not linked outside; E180)
// with `harvestAbs`, its primary-checkout copy target. An identical primary
// copy needs none (re-run, AC4/AC6); a differing one refuses the run here, in
// the read-only phase (AC3). Mutates only the plan objects.
function planAbandonEvidenceHarvest(lanePath, moves) {
  const atRisk = moves.filter((m) => !m.tracked && evidenceAtRisk(lanePath, m));
  if (atRisk.length === 0) return;
  const repoRoot = listWorktrees(lanePath)[0]?.path;
  if (!repoRoot) {
    throw new FeatureError(
      `agc feature finish --abandoned: could not resolve the primary checkout of ${lanePath} ` +
        `to harvest git-ignored evidence into (nothing moved)`
    );
  }
  const conflicts = [];
  for (const m of atRisk) {
    // The primary copy (E216 AC14; made this run, or already there
    // byte-identical) is this file's durable one; the in-lane move is not.
    m.harvested = true;
    const harvestAbs = path.join(repoRoot, m.dst);
    if (lstatOrNull(harvestAbs) === null) {
      m.harvestAbs = harvestAbs;
    } else if (!sameFileBytes(path.join(lanePath, m.src), harvestAbs)) {
      conflicts.push(harvestAbs);
    }
  }
  if (conflicts.length > 0) {
    // Copy / Strings e180.evidence-harvest-refuse-line.
    throw new FeatureError(
      `agc feature finish --abandoned: harvest destination already exists in the primary checkout and differs (nothing moved):\n` +
        conflicts.map((p) => `  ${p}`).join("\n")
    );
  }
}

// Per FILE, never per directory (a directory holding one tracked file reports
// "not ignored" — see hasIgnoredUntrackedContent). Both the current path and
// the post-move path are asked, since the file sits at `dst` when the worktree
// goes. Exit 1 is git's "not ignored"; any other non-zero (e.g. 128, a path
// beyond an in-worktree symlink) cannot prove the file survives, so it fails
// toward harvesting — a spare primary copy is harmless, a lost file is not.
function evidenceAtRisk(lanePath, m) {
  const dir = m.src.split("/")[0];
  if (isSafelyLinkedOutside(lanePath, path.join(lanePath, dir))) return false; // AC2
  return [m.src, m.dst].some(
    (rel) => gitTry(lanePath, ["check-ignore", "-q", "--", rel]).status !== 1
  );
}

// The fs copies planAbandonEvidenceHarvest asked for (E180), ALL before the
// first move, so a copy that throws leaves every evidence file where it was
// (re-running finds the copies already made identical — AC4).
function applyAbandonEvidenceHarvest(lanePath, moves) {
  for (const m of moves) {
    if (!m.harvestAbs) continue;
    try {
      fs.mkdirSync(path.dirname(m.harvestAbs), { recursive: true });
      fs.copyFileSync(path.join(lanePath, m.src), m.harvestAbs, fs.constants.COPYFILE_EXCL);
    } catch (err) {
      // The plan saw harvestAbs absent and COPYFILE_EXCL only ever creates it,
      // so anything there now (bar a concurrent EEXIST) is this copy's partial
      // output — drop it, or the re-run would refuse on it as "differs".
      if (!err || err.code !== "EEXIST") fs.rmSync(m.harvestAbs, { force: true });
      throw new FeatureError(
        `agc feature finish --abandoned: harvest of ${m.src} into the primary checkout failed ` +
          `(${err && err.message ? err.message : String(err)}) — nothing moved, worktree left in place ` +
          `(re-running finish is safe)`
      );
    }
    // Copy / Strings e180.evidence-harvest-line.
    const dir = m.src.split("/")[0];
    process.stdout.write(
      `agc feature finish — harvested git-ignored evidence ${m.src} -> primary ${m.dst} ` +
        `(fs copy, not committed — ${dir}/ is git-ignored here and not linked outside the worktree, ` +
        `so \`git worktree remove\` would otherwise delete it silently)\n`
    );
  }
}

function applyAbandonEvidence(lanePath, ticketId, moves) {
  applyAbandonEvidenceHarvest(lanePath, moves);
  const untrackedMoved = [];
  for (const m of moves) {
    fs.mkdirSync(path.dirname(path.join(lanePath, m.dst)), { recursive: true });
    if (m.tracked) {
      git(lanePath, ["mv", "--", m.src, m.dst]);
    } else {
      fs.renameSync(path.join(lanePath, m.src), path.join(lanePath, m.dst));
      untrackedMoved.push(m.dst);
    }
    process.stdout.write(
      m.harvested
        ? // Copy / Strings e216.moved-qualified-line (AC14); plain line otherwise (AC15).
          `agc feature finish — moved ${m.src} -> ${m.dst} (inside the lane worktree only — removed with it; ` +
            `the primary copy harvested above is the durable one)\n`
        : `agc feature finish — moved ${m.src} -> ${m.dst}\n`
    );
  }

  // AC23 — commit only when something is staged; zero tracked matches means
  // no commit at all (never an empty one).
  const staged = git(lanePath, ["diff", "--cached", "--name-only", "-z"]);
  let committed = false;
  if (staged.split("\0").some((p) => p.length > 0)) {
    const c = gitTry(lanePath, [
      "commit",
      "-m",
      `chore(lane): abandon ${ticketId} — evidence to abandoned/`,
    ]);
    if (c.status !== 0) {
      process.stderr.write(c.stderr);
      throw new FeatureError(
        `agc feature finish --abandoned: git commit failed in ${lanePath} — the ` +
          `moves above are staged but uncommitted; worktree left in place`
      );
    }
    committed = true;
  }
  return { committed, untrackedMoved };
}

// Harvest of an untracked lane state dir `.current/<ticket>/` (E194, AC7–AC12):
// if the lane never tracked it, it is the only governance record, and
// `git worktree remove` deletes the ignored part. Read-only, before any
// --abandoned mutation: null with nothing to harvest (absent, AC11; linked
// outside; tracked content with no git-ignored file left to copy, AC8), a
// refusal if the primary history path is a non-directory (AC9), else the copy
// to make — the whole dir, or `files` per file when the dir has tracked content.
function planAbandonCurrentHarvest({ lanePaths, lanePath, ticketId, branch, now }) {
  const laneRel = path.posix.join(".current", ticketId);
  const laneAbs = path.join(lanePath, ".current", ticketId);
  let st;
  try {
    st = fs.statSync(laneAbs);
  } catch {
    return null; // AC11 — absent (or a dangling link: nothing to copy)
  }
  if (!st.isDirectory()) return null;
  if (isSafelyLinkedOutside(lanePath, laneAbs)) return null; // survives the removal on its own
  // Tracked content is durable via the kept branch (AC8); only the git-ignored
  // files the worktree removal deletes are copied.
  const ignored = hasTrackedContent(lanePath, laneRel)
    ? laneIgnoredStateFiles(lanePaths, lanePath, laneRel, "--abandoned")
    : null;
  if (ignored !== null && ignored.length === 0) return null;
  const repoRoot = listWorktrees(lanePath)[0]?.path;
  if (!repoRoot) {
    throw new FeatureError(
      `agc feature finish --abandoned: could not resolve the primary checkout of ${lanePath} ` +
        `to harvest ${laneRel}/ into (nothing moved)`
    );
  }
  const bucket = lanePaths.resolveHistoryBucket(now);
  const histAbs = lanePaths.resolveHistoryLaneDir(repoRoot, bucket, ticketId);
  if (lstatOrNull(histAbs) !== null && !isDirectoryPath(histAbs)) {
    // Copy / Strings e194.current-harvest-refuse-line.
    throw new FeatureError(
      `agc feature finish --abandoned: .current/history/${bucket}/${ticketId}/ already exists in the ` +
        `primary checkout and is not a directory — move it aside first (nothing moved, worktree left in place)`
    );
  }
  if (ignored !== null) {
    // Copy-over; identical history copies are skipped, as planLaneClose's refresh does.
    const files = ignored
      .map((p) => ({
        src: path.join(lanePath, p),
        dst: path.join(histAbs, path.posix.relative(laneRel, p)),
        rel: p,
      }))
      .filter((f) => !sameFileBytes(f.src, f.dst));
    return files.length === 0 ? null : { ticketId, branch, bucket, histAbs, files };
  }
  return {
    ticketId,
    branch,
    bucket,
    histAbs,
    // Real path, so an in-worktree symlink is copied as its content, not as
    // a link into the directory about to be removed.
    srcAbs: fs.realpathSync(laneAbs),
    // Picks the advisory's reason clause. A directory-level ask is exact
    // here: the directory holds no tracked file (checked above), which is the
    // only thing that makes git report an ignored directory as not ignored.
    sourceIgnored: gitTry(lanePath, ["check-ignore", "-q", "--", laneRel]).status === 0,
  };
}

// E335 D8: renames aside (into `asides`) each history link a same-named lane
// link would be copied over — Node 20 cpSync refuses link over link. Walks
// without following links; recurses only where both sides are real dirs.
function setAsideCollidingHistoryLinks(srcDir, histDir, asides) {
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const dst = path.join(histDir, ent.name);
    if (ent.isDirectory()) {
      if (lstatOrNull(dst)?.isDirectory() === true) {
        setAsideCollidingHistoryLinks(path.join(srcDir, ent.name), dst, asides);
      }
    } else if (ent.isSymbolicLink() && lstatOrNull(dst)?.isSymbolicLink() === true) {
      const aside = `${dst}.${process.pid}.${Date.now()}.aside.tmp`;
      fs.renameSync(dst, aside);
      asides.push({ orig: dst, aside });
    }
  }
}

// The copy planAbandonCurrentHarvest asked for, just before worktree removal.
// Copy-over of every file, NEVER rm-then-copy (AC10): history-only files stay.
// A failed copy leaves the worktree in place; re-running redoes it.
// `preserve` is the findings plan (or null): a symlinked pending-tickets.md it
// covers ends as a regular file of the detector's bytes. History entries the
// copy replaces (that file's earlier copy; links under lane links, D8) are set
// aside first and restored on failure. Rationale: E335 T-E335-03/04 commits.
function executeAbandonCurrentHarvest(harvest, preserve) {
  const { ticketId, branch, bucket, histAbs, srcAbs, sourceIgnored } = harvest;
  if (harvest.files !== undefined) {
    const histRel = path.posix.join(".current", "history", bucket, ticketId);
    copyLaneIgnoredFiles({
      files: harvest.files,
      preserve,
      fail: ignoredCopyFail("--abandoned", ticketId, histRel),
      // Copy / Strings e196.abandoned-copy-line.
      head:
        `agc feature finish — copied ${harvest.files.length} git-ignored file(s) under .current/${ticketId}/ ` +
        `into ${histRel}/ (fs copy, not committed — the tracked rest of .current/${ticketId}/ stays on ${branch}):\n`,
    });
    return;
  }
  const derefPending =
    preserve?.covered === true &&
    lstatOrNull(path.join(srcAbs, preserve.filename))?.isSymbolicLink() === true;
  const prior = derefPending ? lstatOrNull(preserve.dstAbs) : null;
  const asides = [];
  try {
    fs.mkdirSync(histAbs, { recursive: true });
    if (prior !== null && (prior.isFile() || prior.isSymbolicLink())) {
      const aside = `${preserve.dstAbs}.${process.pid}.${Date.now()}.aside.tmp`;
      fs.renameSync(preserve.dstAbs, aside);
      asides.push({ orig: preserve.dstAbs, aside });
    }
    // After the pending-tickets.md set-aside, so that file is never set aside twice.
    setAsideCollidingHistoryLinks(srcAbs, histAbs, asides);
    fs.cpSync(srcAbs, histAbs, { recursive: true, force: true, errorOnExist: false });
    if (derefPending) materializeFindingsCopy(preserve.dstAbs, preserve.bytes);
  } catch (err) {
    for (const { orig, aside } of asides.reverse()) {
      if (lstatOrNull(aside) === null) continue;
      try {
        fs.renameSync(aside, orig);
      } catch {
        // left at `aside` (lossless); the error below is the one to report
      }
    }
    throw new FeatureError(
      `agc feature finish --abandoned: harvest of .current/${ticketId}/ into .current/history/${bucket}/${ticketId}/ ` +
        `failed (${err && err.message ? err.message : String(err)}) — worktree and branch left in place ` +
        `(re-running finish is safe)`
    );
  }
  for (const { aside } of asides) {
    try {
      fs.rmSync(aside, { force: true });
    } catch {
      // a leftover copy of the old history entry is harmless
    }
  }
  // Copy / Strings e194.current-harvest-line (reason clause per sourceIgnored).
  const reason = sourceIgnored
    ? `the source path is git-ignored in this workspace`
    : `this lane never committed .current/${ticketId}/ on ${branch}, so there was nothing durable to keep`;
  process.stdout.write(
    `agc feature finish — harvested untracked .current/${ticketId}/ into .current/history/${bucket}/${ticketId}/ ` +
      `(fs copy, not committed — ${reason}; if your .gitignore ` +
      `does not also cover .current/history/, this copy will show up as untracked in \`git status\` here)\n`
  );
}

// `git worktree remove` WITHOUT --force; a refusal is surfaced verbatim
// (git's own message) and never retried with --force (AC19, AC24).
function removeWorktreeNoForce(repoRoot, lanePath, hint) {
  const r = gitTry(repoRoot, ["worktree", "remove", lanePath]);
  if (r.status !== 0) {
    process.stderr.write(r.stderr);
    throw new FeatureError(
      `agc feature finish: git worktree remove refused (not retried with --force) — ` +
        `${lanePath} left in place` + (hint ? `\n${hint}` : "")
    );
  }
}

// --- finish-time mailbox teardown (E246, specs/e246-mailbox-teardown.md) ---
const MAILBOX_MESSAGE_FILES = new Set(["to-integrator.md", "to-lane.md"]);
const MAILBOX_WATCH_LOCK_RE = /^\..+\.watch-lock$/;

// Same liveness rule as scripts/mailbox-watch.mjs isPidAlive (EPERM = alive);
// duplicated because bin/ ships standalone.
function isMailboxPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return Boolean(err) && err.code === "EPERM";
  }
}

/**
 * Why the mailbox at `dir` must be kept, or null when it is safe to delete.
 * Only regular files named as a message file or a `.*.watch-lock` sidecar
 * with a dead holder pid are deletable. Throws on fs errors.
 */
function mailboxKeepReason(dir) {
  const st = fs.lstatSync(dir);
  if (!st.isDirectory()) return "not a plain directory";
  for (const name of fs.readdirSync(dir).sort()) {
    const est = fs.lstatSync(path.join(dir, name));
    if (!est.isFile()) return `unknown entry ${name}`;
    if (MAILBOX_MESSAGE_FILES.has(name)) continue;
    if (!MAILBOX_WATCH_LOCK_RE.test(name)) return `unknown entry ${name}`;
    let holder;
    try {
      holder = JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));
    } catch {
      return `unparseable watch-lock ${name}`;
    }
    if (holder === null || typeof holder !== "object" || !Number.isInteger(holder.pid)) {
      return `unparseable watch-lock ${name}`;
    }
    if (isMailboxPidAlive(holder.pid)) return `watch-lock ${name} held by live pid ${holder.pid}`;
  }
  return null;
}

/**
 * Delete the lane's default-location mailbox `<dirname(lanePath)>/_mailbox/<ticketId>/`.
 * Call only after the worktree is removed. Never throws: an absent mailbox is
 * silent, anything unrecognised keeps the folder with one stderr warning.
 */
function removeLaneMailbox(lanePath, ticketId) {
  const dir = path.join(path.dirname(lanePath), "_mailbox", ticketId);
  const keep = (reason) =>
    process.stderr.write(`agc feature finish — kept mailbox ${dir}: ${reason}\n`);
  let reason;
  try {
    reason = mailboxKeepReason(dir);
  } catch (err) {
    if (err && err.code === "ENOENT" && !fs.existsSync(dir)) return;
    keep(`unreadable (${err && err.code ? err.code : String(err)})`);
    return;
  }
  if (reason !== null) {
    keep(reason);
    return;
  }
  try {
    fs.rmSync(dir, { recursive: true });
  } catch (err) {
    keep(`delete failed (${err && err.code ? err.code : String(err)})`);
    return;
  }
  process.stdout.write(`agc feature finish — removed mailbox ${dir}\n`);
}

// --- finish-time pending-ticket apply (E179, specs/e179-*.md) ---------------
// A lane files findings in `.current/<lane>/pending-tickets.md` (E124) and never
// picks a real backlog id. `agc feature finish` is the ONE numbering step: it
// reads the pending file and docs/backlog.md fresh from git's object db (AC4),
// allocates ids above the backlog max, appends the rows, archives the entries
// with markApplied and commits, all BEFORE the worktree is removed. Every check
// runs before the first mutation (why: see specs/e260c-bin-scripts.md).

const BACKLOG_REL = "docs/backlog.md";
// docs/backlog.md is already ~0.7 MB; execFileSync's 1 MiB default maxBuffer
// would start failing the blob read as it grows.
const BLOB_MAX_BUFFER = 256 * 1024 * 1024;

// Pure module, loaded from dist/ like loadLanePaths. Loaded lazily (only once
// a pending file is found), so a lane with no findings finishes exactly as
// before even without it.
async function loadTicketAllocation() {
  try {
    return await import(new URL("../dist/tools/lane-ticket-allocation.js", import.meta.url).href);
  } catch (err) {
    throw new FeatureError(
      `agc: cannot load dist/tools/lane-ticket-allocation.js from the agc install ` +
        `(${err && err.message ? err.message : String(err)}) — run \`npm run build\``
    );
  }
}

// `<rev>:<rel>` from the object db through `cwd`'s repo — never the working
// tree. null when the path is absent at that revision. `rev` is a resolved
// --base or a `refs/heads/...` ref (never option-shaped: resolveBaseCommit
// refuses a leading "-", and the argument starts with the rev either way).
function readBlob(cwd, rev, rel) {
  if (gitTry(cwd, ["cat-file", "-e", `${rev}:${rel}`]).status !== 0) return null;
  return execFileSync("git", ["show", `${rev}:${rel}`], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: BLOB_MAX_BUFFER,
  });
}

// C1 content refusals + allocation (no mutation). `pendingText` is the
// pending file's blob; `revLabel` names where it was read from. Returns null
// for a silent no-op (zero unapplied entries), else
// { backlogText, pendingText, skipped: Map<laneLocalId,rowId>, toAllocate,
//   external, allocated, newBacklogText, backlogPresent }. `external` holds
// the live target_repo entries with no backlog provenance (E287 D4): never
// numbered, archived with the rest. Throws FeatureError, listing every error
// verbatim.
// `backlogBlob`, when given, replaces the --base read (E447: the primary
// checkout's untracked backlog; `base` then only labels messages).
// `knowledgeLocal` selects the mode-on malformed-block wording.
function planPendingApply({
  alloc, repoRoot, pendingText, revLabel, base, lane, pendingRel, verb, backlogBlob: given, knowledgeLocal = false,
}) {
  const backlogBlob = given !== undefined ? given : readBlob(repoRoot, base, BACKLOG_REL);
  const backlogText = backlogBlob ?? "";
  const prov = alloc.findAppliedProvenance(backlogText, lane);
  const parsed = alloc.parsePendingTickets(pendingText, lane, {
    appliedLaneLocalIds: new Set(prov.keys()),
  });
  if (parsed.errors.length > 0) {
    // Copy / Strings e447.finish-pending-malformed (mode on); mode off unchanged.
    const where = knowledgeLocal
      ? `in ${revLabel} has ${parsed.errors.length} problem(s) — fix them in that file in the lane worktree ` +
        `(it is never committed in this mode) and re-run`
      : `on ${revLabel} has ${parsed.errors.length} problem(s) — fix them on the lane branch and re-run`;
    throw new FeatureError(
      `agc feature finish ${verb}: ${pendingRel} ${where} (nothing applied, nothing removed):\n` +
        parsed.errors.map((e) => `  ${e}`).join("\n")
    );
  }
  if (parsed.entries.length === 0) return null;

  const skipped = new Map();
  const toAllocate = [];
  const external = [];
  for (const entry of parsed.entries) {
    // Provenance wins whatever target_repo says, so a re-run stays idempotent.
    const row = prov.get(entry.laneLocalId);
    if (row !== undefined) skipped.set(entry.laneLocalId, row);
    else if (entry.targetRepo !== undefined) external.push(entry);
    else toAllocate.push(entry);
  }
  let allocated = [];
  if (toAllocate.length > 0) {
    // External entries ride along only so a local depends_on naming one is
    // refused with a reason that says target_repo (E287 Q5); the allocator
    // never numbers them.
    const res = alloc.allocateTicketIds({
      currentMaxId: alloc.extractMaxBacklogId(backlogText),
      batches: [{ lane, entries: [...toAllocate, ...external] }],
    });
    if (res.unresolvedDependencies.length > 0) {
      throw new FeatureError(
        `agc feature finish ${verb}: ${pendingRel} has ${res.unresolvedDependencies.length} ` +
          `unresolvable depends_on reference(s) — fix them on the lane branch and re-run ` +
          `(nothing applied, nothing removed):\n` +
          res.unresolvedDependencies
            .map(
              (u) =>
                `  ${u.lane}/${u.laneLocalId} (provisional ${u.id}): depends_on ` +
                `${JSON.stringify(u.reference)} — ${u.reason}`
            )
            .join("\n")
      );
    }
    if (backlogBlob === null) {
      throw new FeatureError(
        `agc feature finish ${verb}: ${BACKLOG_REL} not found on ${base} — cannot allocate ` +
          `ids for ${pendingRel} (nothing applied, nothing removed)`
      );
    }
    allocated = res.allocated;
  }
  // Composed here, before any primary-state check (review R1): a backlog
  // with no ticket-table header is a content refusal like the ones above.
  let newBacklogText = backlogText;
  if (allocated.length > 0) {
    try {
      newBacklogText = alloc.appendBacklogRows(backlogText, allocated.map((t) => t.backlogRow));
    } catch (err) {
      throw new FeatureError(
        `agc feature finish ${verb}: ${err && err.message ? err.message : String(err)} on ` +
          `${base} — cannot append rows for ${pendingRel} (nothing applied, nothing removed)`
      );
    }
  }
  return {
    backlogText, newBacklogText, pendingText, skipped, toAllocate, external, allocated,
    backlogPresent: backlogBlob !== null,
  };
}

// `finish --shipped` report removal (E547). Read-only: the files tracked on
// --base directly under qa_reports/ or review_reports/ (first level only)
// whose name holds the ticket id as a token (ticketTokenRe). Git-ignored
// reports are never tracked, so the set is then empty. Sorted rels.
function planShippedReportRemoval(repoRoot, base, ticketId) {
  const tokenRe = ticketTokenRe(ticketId);
  const out = git(repoRoot, [
    "ls-tree", "-z", `${base}^{commit}`, "--", ...ABANDON_EVIDENCE_DIRS.map((d) => `${d}/`),
  ]);
  const rels = [];
  for (const entry of out.split("\0")) {
    const tab = entry.indexOf("\t");
    if (tab < 0) continue;
    const [, type] = entry.slice(0, tab).split(" ");
    const rel = entry.slice(tab + 1);
    if (type !== "blob") continue; // a subdirectory is never recursed into
    if (tokenRe.test(rel.slice(rel.indexOf("/") + 1))) rels.push(rel);
  }
  return rels.sort();
}

// `finish --shipped` spec removal (E564, R13/R18). Read-only: the files
// directly under specs/ (never specs/fanout-*.md) that a non-merge commit on
// the lane branch's first-parent chain added after the recorded fork point,
// kept only while --base still tracks them (a spec the lane added and later
// deleted drops out; so does a re-run's already-removed one). A spec merged in
// from the target branch is not the lane's. No fork point, or one git cannot
// read: { rels: [], unknown: true }, so nothing is removed.
function planShippedSpecRemoval({ repoRoot, base, branch, baseSha }) {
  if (baseSha === "unknown") return { rels: [], unknown: true };
  const log = gitTry(repoRoot, [
    "log", "--first-parent", "--no-merges", "--diff-filter=A", "--name-only", "--format=", "-z",
    `${baseSha}..refs/heads/${branch}`, "--", "specs/",
  ]);
  if (log.status !== 0) return { rels: [], unknown: true };
  const added = new Set(
    log.stdout
      .split("\0")
      .map((p) => p.trim())
      .filter(isLaneAddedSpecRel)
  );
  if (added.size === 0) return { rels: [], unknown: false };
  const out = git(repoRoot, ["ls-tree", "-z", `${base}^{commit}`, "--", "specs/"]);
  const rels = [];
  for (const entry of out.split("\0")) {
    const tab = entry.indexOf("\t");
    if (tab < 0) continue;
    const [, type] = entry.slice(0, tab).split(" ");
    const rel = entry.slice(tab + 1);
    if (type === "blob" && added.has(rel)) rels.push(rel);
  }
  return { rels: rels.sort(), unknown: false };
}

// Copy / Strings e547.removed-line and e564.removed-specs-line; a line only
// for a non-empty set.
function printReportRemoval(ticketId, base, removal) {
  if (removal.reports.length > 0) {
    process.stdout.write(
      `agc feature finish — removed ${removal.reports.length} tracked report(s) of ${ticketId} on ${base}: ` +
        `${removal.reports.join(", ")}\n`
    );
  }
  if (removal.specs.length > 0) {
    process.stdout.write(
      `agc feature finish — removed ${removal.specs.length} spec(s) lane ${ticketId} added on ${base}: ` +
        `${removal.specs.join(", ")}\n`
    );
  }
}

// Puts the removed reports back in the index and working tree (from HEAD,
// which assertPrimaryWritable proved they matched).
function restoreReportRemoval(repoRoot, removal) {
  gitTry(repoRoot, ["--literal-pathspecs", "checkout", "HEAD", "--", ...removal]);
}

// `git rm` of the removal set (index + working tree); true on success, else
// restores and writes git's stderr.
function gitRmReports(repoRoot, removal) {
  const rm = gitTry(repoRoot, ["--literal-pathspecs", "rm", "--quiet", "--", ...removal]);
  if (rm.status === 0) return true;
  restoreReportRemoval(repoRoot, removal);
  process.stderr.write(rm.stderr);
  return false;
}

// What a removal set holds, for its messages: "reports", "specs" or both.
function removalWhat(removal) {
  if (removal.specs.length === 0) return "reports";
  return removal.reports.length === 0 ? "specs" : "reports and specs";
}

// The removal as a commit of its own on --base, for a run whose lane close
// makes no commit (the alreadyClosed re-run, or nothing of the close tracked).
// An empty set is a no-op.
function commitReportRemoval({ repoRoot, base, ticketId, removal }) {
  const rels = [...removal.reports, ...removal.specs];
  if (rels.length === 0) return;
  const what = removalWhat(removal);
  const failed = `agc feature finish --shipped: removing the tracked ${what} of ${ticketId} on ${base} failed — ${what} restored, nothing removed`;
  if (!gitRmReports(repoRoot, rels)) throw new FeatureError(failed);
  // Copy / Strings e564.own-commit-subject.
  const c = gitTry(repoRoot, [
    "--literal-pathspecs", "commit", "-m", `chore(lanes): remove ${what} of lane ${ticketId} (shipped)`, "--", ...rels,
  ]);
  if (c.status !== 0) {
    restoreReportRemoval(repoRoot, rels);
    process.stderr.write(c.stderr);
    throw new FeatureError(failed);
  }
  printReportRemoval(ticketId, base, removal);
}

// C2 + C3 (spec AC2 (a)/(b)): the primary checkout must have --base checked
// out, and the files this command is about to write must be clean there.
// Reads only; throws FeatureError. After both pass, the working-tree copy of
// every existing path in `rels` is byte-identical to its --base blob.
// `what` names what gets committed on --base (the refusal's reason clause).
function assertPrimaryWritable(repoRoot, base, rels, verb, what = "pending tickets are") {
  const head = gitTry(repoRoot, ["rev-parse", "--abbrev-ref", "HEAD"]);
  const current = head.status === 0 ? head.stdout.trim() : "(unknown)";
  if (current !== base) {
    throw new FeatureError(
      `agc feature finish ${verb}: the primary checkout (${repoRoot}) has ${current} checked ` +
        `out, not --base ${base} — ${what} committed on ${base}; check it out ` +
        `there first (nothing applied, nothing removed)`
    );
  }
  const dirty = parsePorcelainZ(
    git(repoRoot, ["status", "--porcelain", "-z", "--untracked-files=all", "--", ...rels])
  );
  if (dirty.length > 0) {
    throw new FeatureError(
      `agc feature finish ${verb}: the primary checkout has uncommitted changes to files ` +
        `this command writes — commit or discard them first (nothing applied, nothing removed):\n` +
        dirty.map((p) => `  ${p}`).join("\n")
    );
  }
}

function printSkipped(lane, skipped) {
  for (const [id, row] of skipped) {
    process.stdout.write(
      `agc feature finish — ${lane}/${id} already applied, skipping (backlog row ${row})\n`
    );
  }
}

function printAppliedSummary(allocated) {
  if (allocated.length === 0) return;
  process.stdout.write(
    `agc feature finish — applied ${allocated.length} pending ticket(s): ` +
      `${allocated.map((t) => t.id).join(", ")}\n`
  );
}

// Path-limited commit (`git commit -- <rels>`: --only semantics, no `git
// add`), so any other staged or unstaged change in `cwd` is left exactly as
// it was. On failure every file in `restore` is written back to its pre-run
// bytes (DR-3) before the FeatureError is thrown.
function commitPathsOrRestore(cwd, message, rels, restore, failMessage) {
  const c = gitTry(cwd, ["commit", "-m", message, "--", ...rels]);
  if (c.status === 0) return;
  for (const { abs, text } of restore) atomicWriteFile(abs, text);
  process.stderr.write(c.stderr);
  throw new FeatureError(failMessage);
}

function newPendingText(alloc, plan) {
  return alloc.markApplied(plan.pendingText, [
    ...plan.allocated.map((t) => t.laneLocalId),
    ...plan.skipped.keys(),
    // E287 Q4: target_repo entries are archived in the same commit.
    ...plan.external.map((e) => e.laneLocalId),
  ]);
}

// --shipped (spec AC2, AC4; architecture "Step order — --shipped" 3–M3).
// The lane is merged, so both files are read from --base. Split in two
// (for the lane-close writeback, E125b) so the lane-close plan's own checks
// and the combined primary-state precondition (assertPrimaryWritable over BOTH
// commits' paths) run after these content refusals but before this commit:
// planPendingOnShipped only reads and refuses; commitPendingOnShipped mutates.
// null = silent no-op.
async function planPendingOnShipped({ lanePaths, repoRoot, base, lane }) {
  const pendingRel = path.posix.join(".current", lane, lanePaths.laneFile("pendingTickets").filename);
  const pendingText = readBlob(repoRoot, base, pendingRel);
  if (pendingText === null) return null; // silent no-op
  const alloc = await loadTicketAllocation();
  const plan = planPendingApply({
    alloc, repoRoot, pendingText, revLabel: base, base, lane, pendingRel, verb: "--shipped",
  });
  if (plan === null) return null; // zero unapplied entries: silent no-op
  // The backlog is named only when it exists at --base: an external-only file
  // with no backlog commits the pending file alone (E287 AC-E287-7).
  return { alloc, plan, pendingRel, rels: plan.backlogPresent ? [BACKLOG_REL, pendingRel] : [pendingRel] };
}

function commitPendingOnShipped({ repoRoot, base, lane, pending }) {
  const { alloc, plan, pendingRel, rels } = pending;
  printSkipped(lane, plan.skipped);
  const backlogAbs = path.join(repoRoot, BACKLOG_REL);
  const pendingAbs = path.join(repoRoot, pendingRel);
  if (plan.allocated.length > 0) atomicWriteFile(backlogAbs, plan.newBacklogText);
  atomicWriteFile(pendingAbs, newPendingText(alloc, plan));
  const ids = plan.allocated.map((t) => t.id);
  commitPathsOrRestore(
    repoRoot,
    ids.length > 0
      ? `chore(backlog): allocate ${ids.join(", ")} from lane ${lane} (shipped)`
      : plan.skipped.size > 0
        ? `chore(backlog): mark lane ${lane} pending tickets applied`
        : `chore(lane): archive lane ${lane} target_repo finding(s) (shipped, not allocated here)`,
    rels,
    [
      // The backlog is restored only when this run wrote it: an absent one
      // must never be re-created as an empty file (E287).
      ...(plan.allocated.length > 0 ? [{ abs: backlogAbs, text: plan.backlogText }] : []),
      { abs: pendingAbs, text: plan.pendingText },
    ],
    // An external-only commit with no backlog names only the pending file (E287 R2).
    `agc feature finish --shipped: git commit on ${base} failed — ` +
      `${rels.includes(BACKLOG_REL) ? `${BACKLOG_REL} and ` : ""}${pendingRel} restored; ` +
      `nothing applied, nothing removed`
  );
  printAppliedSummary(plan.allocated);
  printTargetRepoListing(lane, plan.external);
}

// --- finish-time unallocated findings + target_repo listing (E287) ---------
// O6: a lane's pending-tickets.md that is in the worktree but NOT at the
// revision finish reads (git-excluded agc artifacts) is never numbered — only
// what was committed is (E179 AC4). finish reports it on stderr and keeps a
// verified copy in the lane's .current/history/<YYYY-MM>/<lane>/ dir in the
// primary checkout, so `git worktree remove` never deletes the only copy.
// D4: a block carrying `target_repo` belongs to another repo — it gets no id
// here, is archived with the rest and is listed on stderr for a human ruling.
// Every refusal runs at plan time, before the first mutation.

// Display form of a free-text field on a one-line message: whitespace runs
// (incl. newlines) → one space, trimmed, then escapeSegmentForDisplay.
function displayField(s) {
  return escapeSegmentForDisplay(String(s).replace(/\s+/g, " ").trim());
}

// True when `abs` is a regular file (lstat, no link-following) whose bytes equal `buf`.
function fileHasBytes(abs, buf) {
  try {
    const st = fs.lstatSync(abs);
    if (!st.isFile() || st.size !== buf.length) return false;
    return fs.readFileSync(abs).equals(buf);
  } catch {
    return false;
  }
}

// O6 detector. Read-only. null when the worktree file is absent or not a
// regular file, when it IS at any of `revs` (the E179 path owns it), or when
// it holds no pending-ticket block at all. Two-argument parse: report only,
// never numbered. The allocation module is loaded only once such a file is
// found.
async function readUnallocatedFindings({ lanePaths, repoRoot, lanePath, lane, revs, revLabel }) {
  const filename = lanePaths.laneFile("pendingTickets").filename;
  const pendingRel = path.posix.join(".current", lane, filename);
  const abs = path.join(lanePath, ".current", lane, filename);
  let bytes;
  try {
    if (!fs.statSync(abs).isFile()) return null;
    bytes = fs.readFileSync(abs);
  } catch {
    return null;
  }
  for (const rev of revs) {
    if (gitTry(repoRoot, ["cat-file", "-e", `${rev}:${pendingRel}`]).status === 0) return null;
  }
  const alloc = await loadTicketAllocation();
  const parsed = alloc.parsePendingTickets(bytes.toString("utf-8"), lane);
  if (parsed.entries.length === 0 && parsed.errors.length === 0) return null;
  return { lane, pendingRel, filename, bytes, entries: parsed.entries, errors: parsed.errors, revLabel };
}

// --shipped destination. First run: the lane-close dir, covered when the
// untracked-dir harvest copies the lane's .current/<lane>/ or the tracked
// shape's ignored-file copy includes the file; a tracked lane dir is
// `git mv`'d, which carries primary's own untracked copy (`carryAbs`).
// Re-run: the pointer's dir, covered when the refresh re-copies the file.
function shippedFindingsTarget({ close, findings, repoRoot }) {
  if (close.alreadyClosed) {
    if (close.hist === null) {
      // Copy / Strings e287.preserve-nohist-refuse.
      throw new FeatureError(
        `agc feature finish --shipped: lane ${findings.lane} is already recorded under ${TASKS_REL} ` +
          `${CLOSED_LANES_HEADING}, but its pointer's history= field does not resolve to a ` +
          `.current/history/<YYYY-MM>/${findings.lane}/ dir, so the ${findings.entries.length} unallocated ` +
          `finding(s) in ${findings.pendingRel} have nowhere to be kept — copy the file somewhere safe ` +
          `and remove the worktree by hand (nothing removed)`
      );
    }
    return {
      histAbs: close.hist.histAbs,
      histRel: close.hist.histRel,
      covered: close.refresh?.files.some((f) => f.rel === findings.pendingRel) ?? false,
      carryAbs: null,
    };
  }
  return {
    histAbs: close.histAbs,
    histRel: close.histRel,
    covered: close.harvestSrc !== null || close.ignoredCopy.some((f) => f.rel === findings.pendingRel),
    carryAbs: close.tracked ? path.join(repoRoot, findings.pendingRel) : null,
  };
}

// --abandoned destination. `now` is the SAME Date planAbandonCurrentHarvest
// got, so both land in one bucket. Covered when that harvest copies the file:
// always for the whole-dir copy; for the tracked shape's `files`, only onto an
// absent destination, so an existing one keeps the plan-time collision check.
function abandonedFindingsTarget({ lanePaths, repoRoot, currentHarvest, findings, ticketId, now }) {
  if (currentHarvest !== null) {
    return {
      histAbs: currentHarvest.histAbs,
      histRel: path.posix.join(".current", "history", currentHarvest.bucket, ticketId),
      covered:
        currentHarvest.files === undefined ||
        (currentHarvest.files.some((f) => f.rel === findings.pendingRel) &&
          lstatOrNull(path.join(currentHarvest.histAbs, findings.filename)) === null),
      carryAbs: null,
    };
  }
  const bucket = lanePaths.resolveHistoryBucket(now);
  const histAbs = lanePaths.resolveHistoryLaneDir(repoRoot, bucket, ticketId);
  if (lstatOrNull(histAbs) !== null && !isDirectoryPath(histAbs)) {
    // Copy / Strings e194.current-harvest-refuse-line.
    throw new FeatureError(
      `agc feature finish --abandoned: .current/history/${bucket}/${ticketId}/ already exists in the ` +
        `primary checkout and is not a directory — move it aside first (nothing moved, worktree left in place)`
    );
  }
  return {
    histAbs,
    histRel: path.posix.join(".current", "history", bucket, ticketId),
    covered: false,
    carryAbs: null,
  };
}

// Plan-time collision check (read-only), the E180 discipline: an existing
// different file is never overwritten by this copy. The destination check is
// skipped when an existing harvest step writes it from the same lane file.
function planFindingsPreserve({ findings, target, verb }) {
  const dstAbs = path.join(target.histAbs, findings.filename);
  const dstRel = path.posix.join(target.histRel, findings.filename);
  const n = findings.entries.length;
  // Armed even when covered: the first-run copy would overwrite the file
  // `git mv` carries, so primary's differing bytes would be lost.
  if (
    target.carryAbs !== null &&
    lstatOrNull(target.carryAbs) !== null &&
    !fileHasBytes(target.carryAbs, findings.bytes)
  ) {
    // Copy / Strings e287.preserve-carry-refuse.
    throw new FeatureError(
      `agc feature finish --shipped: the primary checkout's untracked ${findings.pendingRel} differs ` +
        `from the lane's copy (${n} unallocated finding(s)), and the lane close would carry it into ` +
        `${target.histRel}/ — move it aside first (nothing applied, nothing removed)`
    );
  }
  if (!target.covered) {
    if (lstatOrNull(dstAbs) !== null && !fileHasBytes(dstAbs, findings.bytes)) {
      // Copy / Strings e287.preserve-differs-refuse.
      throw new FeatureError(
        `agc feature finish ${verb}: ${dstRel} already exists in the primary checkout and differs from ` +
          `the lane's ${findings.pendingRel} (${n} unallocated finding(s)) — move it aside first ` +
          `(nothing applied, nothing removed)`
      );
    }
  }
  return { ...findings, dstAbs, dstRel, verb, covered: target.covered };
}

// E335 D7: replaces the directory entry at `dstAbs` (a symlink a harvest
// copied as a link) with a regular file holding `bytes` — sibling temp file,
// then renameSync over the entry itself, so nothing is written through the
// link. Throws on failure, after removing its own temp file.
function materializeFindingsCopy(dstAbs, bytes) {
  const tmp = `${dstAbs}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, bytes, { flag: "wx" });
    fs.renameSync(tmp, dstAbs);
  } catch (err) {
    if (!err || err.code !== "EEXIST") fs.rmSync(tmp, { force: true });
    throw err;
  }
}

// Runs after the harvest step that may cover the file and before the worktree
// is removed. The warning names the destination only once it is verified to
// be a regular file byte-identical to the lane's (AC-E287-3).
function executeFindingsPreserve(p) {
  // Copy / Strings e287.preserve-fail.
  const fail = (reason) =>
    new FeatureError(
      `agc feature finish ${p.verb}: could not keep ${p.pendingRel} at ${p.dstRel} (${reason}) — ` +
        `worktree and branch left in place (re-running finish is safe)`
    );
  const msg = (err) => (err && err.message ? err.message : String(err));
  try {
    fs.mkdirSync(path.dirname(p.dstAbs), { recursive: true });
  } catch (err) {
    throw fail(msg(err));
  }
  const dstStat = lstatOrNull(p.dstAbs);
  if (dstStat === null) {
    try {
      fs.writeFileSync(p.dstAbs, p.bytes, { flag: "wx" });
    } catch (err) {
      if (!err || err.code !== "EEXIST") fs.rmSync(p.dstAbs, { force: true });
      throw fail(msg(err));
    }
  } else if (dstStat.isSymbolicLink() && p.covered) {
    // E335 D7: only a link this run's harvest put there; an uncovered one
    // was already refused at plan time (e287.preserve-differs-refuse).
    try {
      materializeFindingsCopy(p.dstAbs, p.bytes);
    } catch (err) {
      throw fail(msg(err));
    }
  }
  if (!fileHasBytes(p.dstAbs, p.bytes)) throw fail("a different file is already there");
  process.stderr.write(formatUnallocatedWarning(p));
}

// Copy / Strings e287.unallocated-warning — the ONE composer.
function formatUnallocatedWarning(p) {
  const lines = [
    `agc feature finish — warning: lane ${p.lane}: ${p.pendingRel} is not committed on ${p.revLabel}, ` +
      `so its ${p.entries.length} unapplied finding(s) were not allocated ids (only a committed ` +
      `pending-tickets.md is numbered); kept at ${p.dstRel} in the primary checkout (fs copy, not ` +
      `committed) — a human must file them:\n`,
  ];
  for (const e of p.entries) {
    lines.push(
      e.targetRepo === undefined
        ? `  ${displayField(e.laneLocalId)} — ${displayField(e.title)}\n`
        : `  ${displayField(e.laneLocalId)} — ${displayField(e.title)} [target_repo: ` +
            `${displayField(e.targetRepo)} — needs a human ruling, not this repo's]\n`
    );
  }
  if (p.errors.length > 0) {
    lines.push(`  (+ ${p.errors.length} malformed pending-ticket block(s), not listed — see ${p.dstRel})\n`);
  }
  return lines.join("");
}

// Copy / Strings e287.target-repo-line, one stderr line per entry; no-op on [].
function printTargetRepoListing(lane, external) {
  for (const e of external) {
    process.stderr.write(
      `agc feature finish — ${lane}/${displayField(e.laneLocalId)} "${displayField(e.title)}" names ` +
        `target_repo ${displayField(e.targetRepo)}: not allocated here, archived under ## Applied — ` +
        `needs a human ruling (file it in that repo)\n`
    );
  }
}

// --- finish-time lane close writeback (E125b, specs/e125b-*.md) -----------
// `--shipped` moves `.current/<lane>/` into `.current/history/<YYYY-MM>/<lane>/`
// and leaves ONE pointer line under root tasks.md's `## Closed Lanes` (never a
// checkbox row, X3). Tracked lane dir: `git mv` + one commit on --base (AC1/AC2);
// untracked: fs-copied from the lane worktree, never committed (AC9/AC10). An
// ignored root tasks.md is written fs-only (E213; see specs/e260c-bin-scripts.md).
// planLaneClose only reads and refuses; executeLaneClose mutates and restores.

const TASKS_REL = "tasks.md";
const CLOSED_LANES_HEADING = "## Closed Lanes";
const CLOSED_LANES_HEADING_RE = /^##\s+Closed Lanes\s*$/;
const SECTION_OR_TITLE_RE = /^#{1,2}\s/;
// The lane-ledger migration's feat marker (E125a; tools/tasks-lane-migrate.ts
// featMarker / MARKER_LANE_RE):
// `<!-- tasks_moved: lane=<lane> run=... -> ... -->`.
const TASKS_MOVED_LANE_RE = /^<!-- tasks_moved: lane=([A-Za-z0-9_-]+) /;
// A git object id: SHA-1 (40 hex) or SHA-256 (64 hex).
const BASE_SHA_RE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;

// Copy / Strings e125b.closed-lane-pointer-line — the ONE composer.
function closedLanePointerLine({ ticketId, branch, baseSha, pr, historyRel, closedAt }) {
  return (
    `<!-- lane_closed: ticket=${ticketId} branch=${branch} base_sha=${baseSha} pr=${pr} ` +
    `history=${historyRel}/ closed_at=${closedAt} (base_sha invalidated by a history rewrite; ` +
    `git log -i --grep ${ticketId} is the universal fallback) -->`
  );
}

function hasClosedLanePointer(text, ticketId, branch) {
  const prefix = `<!-- lane_closed: ticket=${ticketId} branch=${branch} `;
  return text.split("\n").some((line) => line.startsWith(prefix));
}

// tasks.md text -> the same text with every lane-migration feat marker for
// `lane` removed (AC3: its target `.current/<lane>/tasks.md` is about to move)
// and `line` appended as the last row of the `## Closed Lanes` section, which
// is created at the end of the file when absent. Pure.
function applyClosedLanePointer(text, lane, line) {
  const trailingNewline = text.endsWith("\n");
  let lines = text === "" ? [] : (trailingNewline ? text.slice(0, -1) : text).split("\n");
  lines = lines.filter((l) => {
    const m = TASKS_MOVED_LANE_RE.exec(l);
    return !(m && m[1] === lane);
  });
  const h = lines.findIndex((l) => CLOSED_LANES_HEADING_RE.test(l));
  if (h === -1) {
    while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
    if (lines.length > 0) lines.push("");
    lines.push(CLOSED_LANES_HEADING, "", line);
  } else {
    let end = h + 1;
    while (end < lines.length && !SECTION_OR_TITLE_RE.test(lines[end])) end++;
    let last = end - 1;
    while (last > h && lines[last].trim() === "") last--;
    if (last === h) lines.splice(h + 1, 0, "", line);
    else lines.splice(last + 1, 0, line);
  }
  return `${lines.join("\n")}\n`;
}

// The lane's recorded fork point (T-E125B-07), read from the lane WORKTREE
// (the file is worktree-local — see LANE_EXCLUDE_RULES). Anything but a bare
// object id (absent, unreadable, a lane started before fork points were
// recorded, E125b) -> "unknown".
function readLaneBaseSha(lanePaths, lanePath, ticketId) {
  try {
    const text = fs.readFileSync(lanePaths.resolveLanePaths(lanePath, ticketId).baseShaPath, "utf-8").trim();
    return BASE_SHA_RE.test(text) ? text : "unknown";
  } catch {
    return "unknown";
  }
}

function readFileOrNull(abs) {
  try {
    return fs.readFileSync(abs, "utf-8");
  } catch (err) {
    if (err && err.code === "ENOENT") return null;
    throw err;
  }
}

function isDirectoryPath(p) {
  const st = lstatOrNull(p);
  return st !== null && st.isDirectory();
}

// The history dir a committed pointer names (`history=.current/history/<bucket>/<lane>/`),
// re-validated through resolveHistoryLaneDir; null when the field is missing,
// names another lane, or carries a bucket outside HISTORY_BUCKET_RE.
function closedLanePointerHistory(lanePaths, repoRoot, text, ticketId, branch) {
  const prefix = `<!-- lane_closed: ticket=${ticketId} branch=${branch} `;
  const line = text.split("\n").find((l) => l.startsWith(prefix));
  const m = line === undefined ? null : / history=\.current\/history\/([^/\s]+)\/([^/\s]+)\/ /.exec(line);
  if (m === null || m[2] !== ticketId) return null;
  try {
    return {
      histAbs: lanePaths.resolveHistoryLaneDir(repoRoot, m[1], ticketId),
      histRel: path.posix.join(".current", "history", m[1], ticketId),
    };
  } catch {
    return null;
  }
}

// Files under the lane worktree's `.current/<lane>/` that `git worktree remove`
// (never --force) deletes WITHOUT refusing: the git-ignored ones. Tracked edits
// and non-ignored untracked files make git refuse, so they are never at risk.
// `base-sha` is left out — its content is durable in the pointer's base_sha=.
function laneIgnoredStateFiles(lanePaths, lanePath, laneRel, verb = "--shipped") {
  const baseShaRel = path.posix.join(laneRel, lanePaths.laneFile("baseSha").filename);
  const r = gitTry(lanePath, ["ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--", laneRel]);
  if (r.status !== 0) {
    process.stderr.write(r.stderr);
    // Fail closed: without the listing nothing proves the removal is lossless.
    throw new FeatureError(
      `agc feature finish ${verb}: could not list git-ignored files under ${laneRel}/ in ${lanePath} (nothing removed)`
    );
  }
  return r.stdout
    .split("\0")
    .filter((p) => p.length > 0 && p !== baseShaRel);
}

function sameFileBytes(a, b) {
  try {
    const sa = fs.lstatSync(a);
    const sb = fs.lstatSync(b);
    if (!sa.isFile() || !sb.isFile() || sa.size !== sb.size) return false;
    return fs.readFileSync(a).equals(fs.readFileSync(b));
  } catch {
    return false;
  }
}

// Reads and refuses only. `alreadyClosed` = a pointer for this ticket+branch
// is already in tasks.md (a re-run after a later step — typically a refused
// `git worktree remove` — failed). The close itself is not redone, but the
// lane's git-ignored state may have changed since the first run's harvest
// (E125b R1): every such file whose history copy is missing or differs is
// returned as `refresh` so the re-run re-harvests it before the worktree goes.
function planLaneClose({ lanePaths, repoRoot, lanePath, ticketId, branch, pr, now }) {
  const tasksAbs = path.join(repoRoot, TASKS_REL);
  const tasksText = readFileOrNull(tasksAbs);
  const laneRel = path.posix.join(".current", ticketId);
  if (tasksText !== null && hasClosedLanePointer(tasksText, ticketId, branch)) {
    const atRisk = laneIgnoredStateFiles(lanePaths, lanePath, laneRel);
    // `hist` is returned on both paths: the E287 unallocated-findings copy
    // needs the pointer's dir even when no ignored lane state is at risk.
    const hist = closedLanePointerHistory(lanePaths, repoRoot, tasksText, ticketId, branch);
    if (atRisk.length === 0) return { alreadyClosed: true, refresh: null, hist };
    if (hist === null) {
      throw new FeatureError(
        `agc feature finish --shipped: lane ${ticketId} is already recorded under ${TASKS_REL} ` +
          `${CLOSED_LANES_HEADING}, but its pointer's history= field does not resolve to a ` +
          `.current/history/<YYYY-MM>/${ticketId}/ dir, and ${lanePath} still holds git-ignored ` +
          `lane state that removing the worktree would delete — copy it somewhere safe and ` +
          `remove the worktree by hand (nothing removed):\n` +
          atRisk.map((p) => `  ${p}`).join("\n")
      );
    }
    const files = atRisk
      .map((p) => ({
        src: path.join(lanePath, p),
        dst: path.join(hist.histAbs, path.posix.relative(laneRel, p)),
        rel: p,
      }))
      .filter((f) => !sameFileBytes(f.src, f.dst));
    return { alreadyClosed: true, refresh: files.length > 0 ? { ...hist, files } : null, hist };
  }
  if (branch.includes("-->")) {
    throw new FeatureError(
      `agc feature finish --shipped: branch ${JSON.stringify(branch)} contains "-->", which would ` +
        `break the tasks.md lane_closed comment line — rename the branch first (nothing applied, nothing removed)`
    );
  }
  const bucket = lanePaths.resolveHistoryBucket(now);
  const histAbs = lanePaths.resolveHistoryLaneDir(repoRoot, bucket, ticketId);
  const histRel = path.posix.join(".current", "history", bucket, ticketId);
  if (lstatOrNull(histAbs)) {
    throw new FeatureError(
      `agc feature finish --shipped: ${histRel} already exists in the primary checkout — move it ` +
        `aside first (nothing applied, nothing removed)`
    );
  }
  const tracked = hasTrackedContent(repoRoot, laneRel);
  const harvestSrc = path.join(lanePath, ".current", ticketId);
  // `git mv` carries tracked files only; the lane's git-ignored ones are
  // copied after the close commit (executeShippedIgnoredCopy).
  const ignoredCopy = (tracked ? laneIgnoredStateFiles(lanePaths, lanePath, laneRel) : []).map((p) => ({
    src: path.join(lanePath, p),
    dst: path.join(histAbs, path.posix.relative(laneRel, p)),
    rel: p,
  }));
  const line = closedLanePointerLine({
    ticketId,
    branch,
    baseSha: readLaneBaseSha(lanePaths, lanePath, ticketId),
    pr,
    historyRel: histRel,
    closedAt: now.toISOString(),
  });
  return {
    alreadyClosed: false,
    ticketId,
    tracked,
    harvestSrc: !tracked && isDirectoryPath(harvestSrc) ? harvestSrc : null,
    ignoredCopy,
    // Picks the harvest advisory's reason clause: the spec's ignored-`.current/`
    // shape vs a lane that simply never committed `.current/<lane>/`.
    sourceIgnored: gitTry(repoRoot, ["check-ignore", "-q", "--", laneRel]).status === 0,
    // Exit 0 only (E213 AC1): a TRACKED tasks.md is never reported ignored
    // (check-ignore consults the index), so it keeps the committed path (AC4).
    tasksIgnored: gitTry(repoRoot, ["check-ignore", "-q", "--", TASKS_REL]).status === 0,
    laneRel,
    histRel,
    histAbs,
    bucket,
    tasksAbs,
    tasksText,
    newTasksText: applyClosedLanePointer(tasksText ?? "", ticketId, line),
    rels: [TASKS_REL, laneRel, histRel],
  };
}

// The missing ancestors of `dir` up to (not including) `stopAt`, deepest
// first — what a recursive mkdir would create, so a rollback can rmdir them.
function missingDirs(dir, stopAt) {
  const out = [];
  for (let d = dir; d !== stopAt && d.startsWith(stopAt) && !lstatOrNull(d); d = path.dirname(d)) {
    out.push(d);
  }
  return out;
}

// Any pending-ticket commit made just before this step stays (re-running
// skips entries already in the backlog), so the refusal never says "nothing
// applied" here.
const CLOSE_NOT_APPLIED =
  "lane close not applied, worktree and branch left in place (re-running finish is safe)";

// Every stdout line this step prints is buffered in `out` (E213 T02, AC5) and
// flushed only once the step's mutations have all durably succeeded — the
// close commit landed, or (no commit needed) the fs-only pointer write did —
// so a failed-and-rolled-back run never claims a harvest that no longer
// exists. Mutation order (and so line order, AC2): the tasks.md pointer
// write first, then the `.current/<lane>/` move or harvest.
function executeLaneClose({ repoRoot, base, close, removal = { reports: [], specs: [] } }) {
  const {
    ticketId, tracked, harvestSrc, sourceIgnored, tasksIgnored, laneRel, histRel, histAbs, bucket, tasksAbs, tasksText,
  } = close;
  const createdDirs = missingDirs(path.dirname(histAbs), path.join(repoRoot, ".current"));
  const out = [];
  // Set BEFORE cpSync (E125b R2): a copy that throws part-way has already
  // created histAbs, and planLaneClose asserted histAbs was absent, so
  // everything under it is this run's own output and rollback may remove it.
  let harvestStarted = false;
  let moved = false;
  let tasksAdded = false;
  let reportsRemoved = false;
  const removalRels = [...removal.reports, ...removal.specs];
  const rollback = () => {
    if (reportsRemoved) restoreReportRemoval(repoRoot, removalRels);
    if (moved) gitTry(repoRoot, ["mv", "--", histRel, laneRel]);
    if (harvestStarted) fs.rmSync(histAbs, { recursive: true, force: true });
    if (tasksText !== null) {
      atomicWriteFile(tasksAbs, tasksText);
    } else {
      if (tasksAdded) gitTry(repoRoot, ["rm", "--cached", "--quiet", "--", TASKS_REL]);
      fs.rmSync(tasksAbs, { force: true });
    }
    for (const d of createdDirs) {
      try {
        fs.rmdirSync(d);
      } catch {
        /* not empty — leave it */
      }
    }
  };
  const fail = (message, stderr) => {
    rollback();
    if (stderr) process.stderr.write(stderr);
    throw new FeatureError(message);
  };

  try {
    if (tasksText !== null) {
      atomicWriteFile(tasksAbs, close.newTasksText);
    } else {
      fs.writeFileSync(tasksAbs, close.newTasksText);
    }
    if (tasksIgnored) {
      // Copy / Strings e213.tasks-fsonly-line (AC1) — no `git add`: git
      // refuses an ignored path, and the pointer is recorded all the same.
      out.push(
        `agc feature finish — ${TASKS_REL} is git-ignored here: wrote the lane-close pointer to it ` +
          `directly (fs write, not committed)\n`
      );
    } else if (gitTry(repoRoot, ["ls-files", "--error-unmatch", "--", TASKS_REL]).status !== 0) {
      const add = gitTry(repoRoot, ["add", "--", TASKS_REL]);
      if (add.status !== 0) {
        fail(`agc feature finish --shipped: git add ${TASKS_REL} failed — ${CLOSE_NOT_APPLIED}`, add.stderr);
      }
      tasksAdded = true;
    }
    fs.mkdirSync(path.dirname(histAbs), { recursive: true });
    if (tracked) {
      const mv = gitTry(repoRoot, ["mv", "--", laneRel, histRel]);
      if (mv.status !== 0) {
        fail(`agc feature finish --shipped: git mv ${laneRel} ${histRel} failed — ${CLOSE_NOT_APPLIED}`, mv.stderr);
      }
      moved = true;
    } else if (harvestSrc !== null) {
      harvestStarted = true;
      fs.cpSync(harvestSrc, histAbs, { recursive: true, errorOnExist: true, force: false });
      // Copy / Strings e125b.harvest-advisory-line (reason clause per sourceIgnored).
      const reason = sourceIgnored
        ? `the source path is git-ignored in this workspace`
        : `this lane never committed .current/${ticketId}/, so there was nothing on ${base} to git mv`;
      out.push(
        `agc feature finish — harvested untracked .current/${ticketId}/ into .current/history/${bucket}/${ticketId}/ ` +
          `(fs copy, not committed — ${reason}; if your .gitignore ` +
          `does not also cover .current/history/, this copy will show up as untracked in \`git status\` here)\n`
      );
    }
  } catch (err) {
    if (err instanceof FeatureError) throw err;
    fail(
      `agc feature finish --shipped: lane close for ${ticketId} failed ` +
        `(${err && err.message ? err.message : String(err)}) — ${CLOSE_NOT_APPLIED}`
    );
  }

  // An ignored tasks.md (E213 AC3) leaves the commit only the `.current/`
  // paths a tracked lane dir moves; with neither, no commit is attempted at
  // all (never an empty-pathspec one).
  const rels = [...(tasksIgnored ? [] : [TASKS_REL]), ...(tracked ? [laneRel, histRel] : [])];
  if (rels.length === 0) {
    // Copy / Strings e213.tasks-nocommit-line — in place of the "recorded
    // lane" line, which would otherwise describe a commit that never happened.
    out.push(
      `agc feature finish — lane ${ticketId} closed with no primary commit (nothing here is git-tracked: ` +
        `${TASKS_REL} and .current/${ticketId}/ are both git-ignored) — the fs-only writes above are ` +
        `this lane's only durable record\n`
    );
    process.stdout.write(out.join(""));
    return { reportsCommitted: false };
  }
  // E547/E564: the tracked reports and the lane's specs go into this same commit.
  if (removalRels.length > 0) {
    if (!gitRmReports(repoRoot, removalRels)) {
      fail(`agc feature finish --shipped: removing the tracked ${removalWhat(removal)} of ${ticketId} failed — ${CLOSE_NOT_APPLIED}`);
    }
    reportsRemoved = true;
  }
  const c = gitTry(repoRoot, [
    "--literal-pathspecs",
    "commit",
    "-m",
    tracked
      ? `chore(lanes): close lane ${ticketId} (shipped) — ${laneRel}/ -> ${histRel}/`
      : `chore(lanes): record closed lane ${ticketId} (shipped)`,
    "--",
    ...rels,
    ...removalRels,
  ]);
  if (c.status !== 0) {
    fail(
      `agc feature finish --shipped: git commit on ${base} failed — ${TASKS_REL} and ${laneRel}/ ` +
        `restored; ${CLOSE_NOT_APPLIED}`,
      c.stderr
    );
  }
  out.push(
    tracked
      ? `agc feature finish — moved ${laneRel}/ -> ${histRel}/ and recorded it under ${TASKS_REL} ${CLOSED_LANES_HEADING}\n`
      : `agc feature finish — recorded lane ${ticketId} under ${TASKS_REL} ${CLOSED_LANES_HEADING}\n`
  );
  process.stdout.write(out.join(""));
  printReportRemoval(ticketId, base, removal);
  return { reportsCommitted: true };
}

// The alreadyClosed re-run's re-harvest (E125b R1): copy each git-ignored lane
// file whose history copy is missing or differs (planLaneClose's `refresh`)
// over that copy, BEFORE removeWorktreeNoForce. Overwriting is lossless (why:
// see specs/e260c-bin-scripts.md). Files only in the history copy are kept; a
// failed copy leaves the worktree in place, and a re-run redoes the comparison.
// `preserve` is the E287 findings plan (or null). A symlinked lane
// pending-tickets.md it covers is written as the detector's bytes instead of
// copied as a link (E335 D7): cpSync refuses a link over the history link
// a failed earlier run left ("src and dest cannot be the same").
function executeHarvestRefresh({ ticketId, refresh, preserve }) {
  copyLaneIgnoredFiles({
    files: refresh.files,
    preserve,
    fail: (reason) =>
      `agc feature finish --shipped: re-harvest of .current/${ticketId}/ into ${refresh.histRel}/ failed ` +
      `(${reason}) — worktree and branch left in place (re-running finish is safe)`,
    // Copy / Strings e125b.harvest-refresh-line.
    head:
      `agc feature finish — lane ${ticketId} was already closed, but ${refresh.files.length} git-ignored ` +
      `file(s) under .current/${ticketId}/ changed since its history copy; re-harvested into ` +
      `${refresh.histRel}/ before removing the worktree:\n`,
  });
}

// The one per-file copy of git-ignored lane state: each { src, dst, rel } of
// laneIgnoredStateFiles over its history copy, then `head` plus one line per
// file on stdout. A failure throws FeatureError(fail(reason)).
function copyLaneIgnoredFiles({ files, preserve, fail, head }) {
  try {
    for (const f of files) {
      fs.mkdirSync(path.dirname(f.dst), { recursive: true });
      if (preserve && f.rel === preserve.pendingRel && lstatOrNull(f.src)?.isSymbolicLink()) {
        materializeFindingsCopy(f.dst, preserve.bytes);
      } else {
        fs.cpSync(f.src, f.dst, { force: true });
      }
    }
  } catch (err) {
    throw new FeatureError(fail(err && err.message ? err.message : String(err)));
  }
  process.stdout.write(head + files.map((f) => `  ${f.rel}\n`).join(""));
}

// Copy / Strings e196.copy-fail.
function ignoredCopyFail(verb, ticketId, histRel) {
  return (reason) =>
    `agc feature finish ${verb}: copy of git-ignored .current/${ticketId}/ files into ${histRel}/ failed ` +
    `(${reason}) — worktree and branch left in place (re-running finish is safe)`;
}

// First-run --shipped with a tracked lane dir. Runs only after the close
// commit landed, so a failed copy is finished by the alreadyClosed re-run.
function executeShippedIgnoredCopy({ close, preserve }) {
  const { ticketId, histRel, ignoredCopy } = close;
  if (ignoredCopy.length === 0) return;
  copyLaneIgnoredFiles({
    files: ignoredCopy,
    preserve,
    fail: ignoredCopyFail("--shipped", ticketId, histRel),
    // Copy / Strings e196.shipped-copy-line.
    head:
      `agc feature finish — copied ${ignoredCopy.length} git-ignored file(s) under .current/${ticketId}/ ` +
      `into ${histRel}/ (fs copy, not committed — git mv carries tracked files only):\n`,
  });
}

// --- finish ignored-evidence harvest (E217 --abandoned specs/) ---
// `git worktree remove` (never --force) deletes untracked, git-ignored files
// WITHOUT refusing, so ignored evidence dirs not linked back to primary would
// lose the lane's review trail. Unlike the token-filtered --abandoned move
// (E180), every file is walked recursively and copied into primary's
// `<dir>/<bucket>/<ticket>/<relpath>` (bucket `abandoned`). --shipped copies
// nothing here since E564: a merged lane's specs go with the worktree.
//   planIgnoredEvidenceHarvest  — reads and refuses only (AC8, AC17), before any mutation.
//   applyIgnoredEvidenceHarvest — the fs copies, just before removal; never committed.
// `verb` is the flag token the messages name; `display` renders every path
// and error reason they echo (escapeSegmentForDisplay: no raw control byte).

// Every regular file under `rootAbs` (a real directory, or a symlink to one the
// caller resolved), as { rel, readAbs } with `rel` posix and relative to the
// evidence dir root. A symlink is DEREFERENCED (AC17, E207): content is copied,
// never a link into the worktree about to go, and a dir link is walked through.
// An unresolvable link lands in `dangling`. `chain` holds the real paths on the
// current descent, so a link cycle stops (its target is already walked).
// `msg` is the caller's { verb, display } for the read-failure message.
function walkEvidenceTree(dirAbs, relPrefix, chain, files, dangling, msg) {
  let entries;
  try {
    entries = fs.readdirSync(dirAbs, { withFileTypes: true });
  } catch (err) {
    throw new FeatureError(
      `agc feature finish ${msg.verb}: could not read ${msg.display(relPrefix)}/ in the lane worktree ` +
        `(${msg.display(err && err.message ? err.message : String(err))}) — nothing removed`
    );
  }
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const d of entries) {
    const abs = path.join(dirAbs, d.name);
    const rel = `${relPrefix}/${d.name}`;
    if (d.isSymbolicLink()) {
      let real;
      let st;
      try {
        real = fs.realpathSync(abs);
        st = fs.statSync(real);
      } catch {
        dangling.push(rel);
        continue;
      }
      if (st.isDirectory()) {
        if (!chain.has(real)) walkEvidenceTree(real, rel, new Set([...chain, real]), files, dangling, msg);
      } else if (st.isFile()) {
        files.push({ rel, readAbs: real });
      }
    } else if (d.isDirectory()) {
      let real;
      try {
        real = fs.realpathSync(abs);
      } catch {
        real = abs;
      }
      walkEvidenceTree(abs, rel, new Set([...chain, real]), files, dangling, msg);
    } else if (d.isFile()) {
      files.push({ rel, readAbs: abs });
    }
  }
}

// The nearest existing ancestor of `abs` strictly below `stopAt` that is NOT
// a directory (a file where the copy needs a directory) — else null. Lets
// the plan refuse the copy that would otherwise fail mid-apply.
function blockingAncestor(abs, stopAt) {
  for (let d = path.dirname(abs); d !== stopAt && d.startsWith(stopAt + path.sep); d = path.dirname(d)) {
    let st;
    try {
      st = fs.statSync(d);
    } catch {
      continue; // absent — mkdir creates it
    }
    if (!st.isDirectory()) return d;
  }
  return null;
}

// Read-only. Returns { copies: [{ src, dst, dir, readAbs, dstAbs }], verb,
// display }, the copies still to make (an identical destination needs none,
// AC9), or throws before any mutation on an unresolvable symlink (AC17) or a
// differing destination (AC8). "At risk" is per FILE: untracked, and `git
// check-ignore` not exit 1; other non-zero exits fail toward harvesting, as
// evidenceAtRisk does. A plain untracked file (exit 1) is left alone: remove
// refuses (AC10). `dirs` are lane-relative evidence dirs, `bucket` the
// primary subdirectory the copies land under.
function planIgnoredEvidenceHarvest({ repoRoot, lanePath, ticketId, dirs, bucket, verb, display }) {
  const msg = { verb, display };
  const tracked = new Set(
    git(lanePath, ["ls-files", "-z", "--", ...dirs])
      .split("\0")
      .filter((p) => p.length > 0)
  );
  const atRisk = (rel) =>
    !tracked.has(rel) && gitTry(lanePath, ["check-ignore", "-q", "--", rel]).status !== 1;

  const copies = [];
  const conflicts = [];
  const danglingByDir = [];
  for (const dir of dirs) {
    const rootAbs = path.join(lanePath, dir);
    const st = lstatOrNull(rootAbs);
    if (st === null) continue; // AC11 — absent
    if (isSafelyLinkedOutside(lanePath, rootAbs)) continue; // AC7 — survives the removal on its own
    let rootReal;
    try {
      rootReal = fs.realpathSync(rootAbs);
    } catch {
      // A dangling dir-level link holds no bytes to lose (and a dir symlink
      // is never git-ignored-untracked content in itself worth copying).
      continue;
    }
    if (!isDirectoryPath(rootReal)) continue;
    const files = [];
    const dangling = [];
    walkEvidenceTree(rootReal, dir, new Set([rootReal]), files, dangling, msg);
    const danglingAtRisk = dangling.filter(atRisk);
    if (danglingAtRisk.length > 0) danglingByDir.push({ dir, paths: danglingAtRisk });
    for (const f of files) {
      if (!atRisk(f.rel)) continue;
      const sub = f.rel.slice(dir.length + 1);
      const dst = path.posix.join(dir, bucket, ticketId, sub);
      const dstAbs = path.join(repoRoot, ...dst.split("/"));
      const blocker = blockingAncestor(dstAbs, repoRoot);
      if (blocker !== null) {
        conflicts.push(blocker);
      } else if (lstatOrNull(dstAbs) === null) {
        copies.push({ src: f.rel, dst, dir, readAbs: f.readAbs, dstAbs });
      } else if (!sameFileBytes(f.readAbs, dstAbs)) {
        conflicts.push(dstAbs);
      }
    }
  }
  if (danglingByDir.length > 0) {
    // Copy / Strings e214.evidence-harvest-symlink-refuse-line, one block per dir.
    throw new FeatureError(
      danglingByDir
        .map(
          ({ dir, paths }) =>
            `agc feature finish ${verb}: harvest of ${dir}/ found unresolvable symlink(s) — ` +
            `refusing before any mutation (nothing moved):\n` +
            paths.map((p) => `  ${display(p)}`).join("\n")
        )
        .join("\n")
    );
  }
  if (conflicts.length > 0) {
    // Copy / Strings e180.evidence-harvest-refuse-line, with the caller's verb token.
    throw new FeatureError(
      `agc feature finish ${verb}: harvest destination already exists in the primary checkout and differs (nothing moved):\n` +
        [...new Set(conflicts)].map((p) => `  ${display(p)}`).join("\n")
    );
  }
  return { copies, verb, display };
}

// The copies planIgnoredEvidenceHarvest asked for, after the caller's commits
// and just before removeWorktreeNoForce (so they capture the lane's final
// state).
// COPYFILE_EXCL, content only (readAbs is already dereferenced). A copy that
// throws drops its own partial output and leaves the worktree and branch in
// place; the copies already made are byte-identical on a re-run, which then
// makes none of them again (AC9).
function applyIgnoredEvidenceHarvest(harvest) {
  const { verb, display } = harvest;
  for (const c of harvest.copies) {
    try {
      fs.mkdirSync(path.dirname(c.dstAbs), { recursive: true });
      fs.copyFileSync(c.readAbs, c.dstAbs, fs.constants.COPYFILE_EXCL);
    } catch (err) {
      if (!err || err.code !== "EEXIST") fs.rmSync(c.dstAbs, { force: true });
      throw new FeatureError(
        `agc feature finish ${verb}: harvest of ${display(c.src)} into the primary checkout failed ` +
          `(${display(err && err.message ? err.message : String(err))}) — worktree and branch left in place ` +
          `(re-running finish is safe)`
      );
    }
    // Copy / Strings e180.evidence-harvest-line (reused; dst under <bucket>/<ticket>/).
    process.stdout.write(
      `agc feature finish — harvested git-ignored evidence ${display(c.src)} -> primary ${display(c.dst)} ` +
        `(fs copy, not committed — ${c.dir}/ is git-ignored here and not linked outside the worktree, ` +
        `so \`git worktree remove\` would otherwise delete it silently)\n`
    );
  }
}

// --abandoned (spec AC3; architecture "Step order — --abandoned" 2–M3). The
// branch never merges, so the pending file is read from the branch ref and
// archived by a commit ON the branch, in the lane's own worktree; the
// backlog rows are committed on --base in the primary checkout. Returns the
// evidence plan (C4, hoisted before every mutation — AC3(a)) or null when the
// caller should plan it itself.
async function applyPendingOnAbandoned({ lanePaths, repoRoot, lanePath, branch, base, lane, ticketId }) {
  const pendingRel = path.posix.join(".current", lane, lanePaths.laneFile("pendingTickets").filename);
  const branchRef = `refs/heads/${branch}`;
  const pendingText = readBlob(repoRoot, branchRef, pendingRel);
  if (pendingText === null) return null;
  resolveBaseCommit(repoRoot, base, "finish"); // DR-5: only when it is used
  const alloc = await loadTicketAllocation();
  const plan = planPendingApply({
    alloc, repoRoot, pendingText, revLabel: branch, base, lane, pendingRel, verb: "--abandoned",
  });
  if (plan === null) return null;
  const { moves } = planAbandonEvidence(lanePath, ticketId); // C4 (G4(a))
  const onBase = plan.toAllocate.length > 0;
  if (onBase) assertPrimaryWritable(repoRoot, base, [BACKLOG_REL, pendingRel], "--abandoned");

  printSkipped(lane, plan.skipped);
  const ids = plan.allocated.map((t) => t.id);
  if (onBase) {
    const backlogAbs = path.join(repoRoot, BACKLOG_REL);
    atomicWriteFile(backlogAbs, plan.newBacklogText);
    // Backlog only: the pending file is not on --base (naming it would fail
    // with "pathspec did not match").
    commitPathsOrRestore(
      repoRoot,
      `chore(backlog): allocate ${ids.join(", ")} from lane ${lane} (abandoned)`,
      [BACKLOG_REL],
      [{ abs: backlogAbs, text: plan.backlogText }],
      `agc feature finish --abandoned: git commit on ${base} failed — ${BACKLOG_REL} ` +
        `restored; nothing applied, nothing removed`
    );
  }

  const pendingAbs = path.join(lanePath, pendingRel);
  atomicWriteFile(pendingAbs, newPendingText(alloc, plan));
  const archived = [
    ...ids,
    ...plan.skipped.values(),
    ...plan.external.map((e) => `${e.laneLocalId} (target_repo)`),
  ];
  commitPathsOrRestore(
    lanePath,
    `chore(lane): mark ${lane} pending tickets applied (${archived.join(", ")})`,
    [pendingRel],
    [{ abs: pendingAbs, text: plan.pendingText }],
    `agc feature finish --abandoned: git commit of ${pendingRel} on ${branch} failed — ` +
      (onBase
        ? `the backlog commit on ${base} (${ids.join(", ")}) DID land; `
        : `no backlog commit was needed; `) +
      `re-running \`agc feature finish --abandoned ${ticketId}\` is idempotent (it skips ` +
      `entries already in ${BACKLOG_REL}); worktree left in place`
  );
  process.stdout.write(`agc feature finish — archived pending tickets on ${branch}\n`);
  printAppliedSummary(plan.allocated);
  printTargetRepoListing(lane, plan.external);
  return moves;
}

// --shipped, after the local branch is gone: drop the lane branch on origin
// too, so a pushed lane branch does not linger on the remote (E298). Only the
// branch name is used; the base branch plays no part. Every miss is one stderr
// hint and a normal return, never a FeatureError: no origin remote, a lane
// that was never pushed (no remote-tracking ref — the usual case), or a push
// that fails for any reason (offline, auth, the remote branch already gone).
// The pre-check is the local remote-tracking ref, not a network round-trip.
// The push runs with GIT_TERMINAL_PROMPT=0 so it can never stall on a
// credential prompt; it is never retried and never forced.
function deleteRemoteLaneBranch(repoRoot, branch) {
  const remotes = gitTry(repoRoot, ["remote"]);
  const hasOrigin =
    remotes.status === 0 &&
    remotes.stdout
      .split("\n")
      .map((line) => line.trim())
      .includes("origin");
  if (!hasOrigin) {
    process.stderr.write(
      `agc feature finish — no origin remote, nothing to delete remotely for ${branch}\n`
    );
    return;
  }
  const tracked = gitTry(repoRoot, [
    "show-ref", "--verify", "--quiet", `refs/remotes/origin/${branch}`,
  ]);
  if (tracked.status !== 0) {
    process.stderr.write(
      `agc feature finish — ${branch} was never pushed to origin (no remote-tracking ref), ` +
        `nothing to delete remotely\n`
    );
    return;
  }
  const push = gitTry(repoRoot, ["push", "origin", "--delete", branch], {
    GIT_TERMINAL_PROMPT: "0",
  });
  if (push.status !== 0) {
    const reason =
      push.stderr
        .split("\n")
        .map((line) => line.trim())
        .find((line) => line.length > 0) ?? `git push exited ${push.status}`;
    process.stderr.write(
      `agc feature finish — could not delete remote branch origin/${branch} (${reason}); ` +
        `delete it by hand if it still exists\n`
    );
    return;
  }
  process.stdout.write(`agc feature finish — deleted remote branch origin/${branch}\n`);
}

async function runFeatureFinish(cwd, argv) {
  const { positionals, opts } = parseFeatureArgs(argv, ["base", "pr"], ["shipped", "abandoned"]);
  if (positionals.length !== 1) {
    throw usageError("agc feature finish: expected exactly one <ticket-id>");
  }
  if (Boolean(opts.shipped) === Boolean(opts.abandoned)) {
    throw usageError("agc feature finish: exactly one of --shipped / --abandoned is required");
  }
  // Operator-supplied PR number (E125b AC12); never queried from a PR host.
  if (opts.pr !== undefined) {
    if (!/^\d+$/.test(opts.pr)) {
      throw usageError(`agc feature finish: invalid --pr ${JSON.stringify(opts.pr)} (expected a number)`);
    }
    if (!opts.shipped) {
      throw usageError("agc feature finish: --pr applies only to --shipped");
    }
  }

  // AC18 — primary-checkout guard.
  const repoRoot = resolvePrimaryRepoRoot(cwd, "finish");

  const lanePaths = await loadLanePaths();
  const raw = positionals[0];
  const ticketId = raw.toLowerCase();
  if (raw !== raw.trim() || lanePaths.resolveLaneName(raw) !== ticketId) {
    throw usageError(
      `agc feature finish: ${JSON.stringify(raw)} is not a bare ticket id (expected e.g. e73)`
    );
  }

  // Target = the linked worktree whose checked-out branch resolveCurrentLane
  // names exactly `ticketId` (no substring match: e73 never hits e730).
  const primaryCanon = canonicalPath(repoRoot);
  const matches = listWorktrees(repoRoot)
    .slice(1)
    .filter(
      (w) =>
        w.branch !== null &&
        w.branch.startsWith("refs/heads/") &&
        canonicalPath(w.path) !== primaryCanon &&
        lanePaths.resolveCurrentLane(w.path) === ticketId
    );
  if (matches.length === 0) {
    throw new FeatureError(`agc feature finish: no linked worktree found for lane ${ticketId}`);
  }
  if (matches.length > 1) {
    throw new FeatureError(
      `agc feature finish: more than one linked worktree resolves to lane ${ticketId} — ` +
        `remove the extra one by hand first:\n` +
        matches.map((w) => `  ${w.path} (${w.branch})`).join("\n")
    );
  }
  const lanePath = matches[0].path;
  const branch = matches[0].branch.slice("refs/heads/".length);
  // Before every check and mutation: it never sees finish's own writes, and
  // it prints even when finish later refuses.
  warnPrimaryNewPaths({ repoRoot, lanePath, ticketId });
  warnOpenLaneWindows(repoRoot, ticketId);
  // E447: "knowledge": "local" (read raw from primary) — record-filtered
  // knowledge copy-back and worktree numbering; mode off changes nothing.
  const knowledge = readKnowledgeMode(repoRoot);

  if (opts.shipped) {
    // AC16 — merge guard, --shipped only.
    const base = opts.base ?? "main";
    resolveBaseCommit(repoRoot, base, "finish");
    const anc = gitTry(repoRoot, ["merge-base", "--is-ancestor", `refs/heads/${branch}`, base]);
    if (anc.status === 1) {
      throw new FeatureError(
        `agc feature finish --shipped: ${branch} is not merged into ${base} — merge it ` +
          `first, or use --abandoned to retire an unmerged lane (a lane started with a ` +
          `non-default --base must pass the same --base here); nothing removed`
      );
    }
    if (anc.status !== 0) {
      process.stderr.write(anc.stderr);
      throw new FeatureError(`agc feature finish --shipped: merge check failed — nothing removed`);
    }
    // Apply the lane's pending tickets on --base before teardown (E179 AC2);
    // then close the lane's .current/<lane>/ into history and record the
    // pointer, also on --base (E125b AC1/AC2/AC9). Every refusal (pending
    // content, close plan, evidence-harvest plan, then primary state over BOTH
    // commits' paths) runs before the first mutation.
    const pending = await planPendingOnShipped({ lanePaths, repoRoot, base, lane: ticketId });
    const close = planLaneClose({
      lanePaths, repoRoot, lanePath, ticketId, branch, pr: opts.pr ?? "none", now: new Date(),
    });
    const knowledgeHarvest = planKnowledgeHarvest({
      knowledge, repoRoot, lanePath, lanePaths, ticketId, verb: "--shipped",
    });
    // E287 O6: a pending file only in the worktree is reported and kept, never
    // numbered; its collision checks run here, before the first mutation.
    // The lane branch is probed too: the merge guard proved it is contained in
    // --base, so a file committed there went the E179 path at merge time even
    // when --base no longer has it at <pendingRel> — e.g. a re-run after a late
    // failure, where the first run's lane close moved it into history.
    const findings = await readUnallocatedFindings({
      lanePaths, repoRoot, lanePath, lane: ticketId, revs: [base, `refs/heads/${branch}`], revLabel: base,
    });
    // With the mode on they are numbered instead of preserved (Fix (4)).
    const numbering = knowledge.local
      ? await planKnowledgeNumbering({
          findings, harvest: knowledgeHarvest, repoRoot, lanePath, lane: ticketId, verb: "--shipped",
        })
      : null;
    const preserve =
      findings &&
      !knowledge.local &&
      planFindingsPreserve({
        findings, target: shippedFindingsTarget({ close, findings, repoRoot }), verb: "--shipped",
      });
    // E547: tracked reports named with the ticket id, removed on --base;
    // E564: with them, the tracked specs the lane added.
    const specPlan = planShippedSpecRemoval({
      repoRoot, base, branch, baseSha: readLaneBaseSha(lanePaths, lanePath, ticketId),
    });
    const removal = { reports: planShippedReportRemoval(repoRoot, base, ticketId), specs: specPlan.rels };
    const removalRels = [...removal.reports, ...removal.specs];
    if (pending !== null || !close.alreadyClosed || removalRels.length > 0) {
      assertPrimaryWritable(
        repoRoot,
        base,
        [...(pending !== null ? pending.rels : []), ...(close.alreadyClosed ? [] : close.rels), ...removalRels],
        "--shipped",
        pending !== null
          ? "pending tickets are"
          : !close.alreadyClosed
            ? "the lane-close pointer is"
            : removal.specs.length === 0
              ? "the report removal is"
              : `the ${removalWhat(removal)} removal is`
      );
    }
    if (knowledgeHarvest) applyKnowledgeHarvest(knowledgeHarvest);
    if (numbering) applyKnowledgeNumbering(numbering);
    if (pending !== null) commitPendingOnShipped({ repoRoot, base, lane: ticketId, pending });
    if (close.alreadyClosed) {
      process.stdout.write(
        `agc feature finish — lane ${ticketId} already recorded under ${TASKS_REL} ${CLOSED_LANES_HEADING}, ` +
          `skipping the close writeback\n`
      );
      if (close.refresh !== null) executeHarvestRefresh({ ticketId, refresh: close.refresh, preserve });
      commitReportRemoval({ repoRoot, base, ticketId, removal });
    } else {
      const { reportsCommitted } = executeLaneClose({ repoRoot, base, close, removal });
      if (!reportsCommitted) commitReportRemoval({ repoRoot, base, ticketId, removal });
      executeShippedIgnoredCopy({ close, preserve });
    }
    if (specPlan.unknown) {
      // Copy / Strings e564.fork-point-unknown-line.
      process.stdout.write(
        `agc feature finish — no spec removed: the fork point of lane ${ticketId} is unknown ` +
          `(no .current/${ticketId}/base-sha record)\n`
      );
    }
    if (preserve) executeFindingsPreserve(preserve);
    removeWorktreeNoForce(repoRoot, lanePath); // AC17/AC19
    process.stdout.write(`agc feature finish — removed worktree ${lanePath}\n`);
    removeLaneMailbox(lanePath, ticketId); // E246: before branch -d, so its refusal cannot skip it
    const del = gitTry(repoRoot, ["branch", "-d", branch]); // safe delete, never -D
    if (del.status !== 0) {
      process.stderr.write(del.stderr);
      throw new FeatureError(
        `agc feature finish --shipped: worktree removed, but \`git branch -d ${branch}\` ` +
          `refused — delete it by hand once you have checked why`
      );
    }
    process.stdout.write(`agc feature finish — deleted branch ${branch}\n`);
    deleteRemoteLaneBranch(repoRoot, branch);
    return;
  }

  // --abandoned: no merge guard (AC20). Pending tickets first (E179 AC3;
  // their checks include the evidence precondition, hoisted), then the
  // evidence move as its own commit (DR-4). The git-ignored specs/ copy and
  // the `.current/<ticket>/` harvest are planned (their refusals included)
  // before any of those mutations and executed last, in that order, just
  // before the worktree is removed.
  const now = new Date();
  const currentHarvest = planAbandonCurrentHarvest({
    lanePaths, lanePath, ticketId, branch, now,
  });
  // E217: git-ignored specs would otherwise be deleted with the worktree.
  const specsHarvest = planEvidenceHarvestOutsideKnowledge(knowledge, {
    repoRoot,
    lanePath,
    ticketId,
    dirs: ABANDON_HARVEST_DIRS,
    bucket: "abandoned",
    verb: "--abandoned",
    display: escapeSegmentForDisplay,
  });
  // E447 D6: the same record filter, into <dir>/abandoned/<lane>/.
  const knowledgeHarvest = planKnowledgeHarvest({
    knowledge, repoRoot, lanePath, lanePaths, ticketId, verb: "--abandoned",
  });
  // E287 O6 (see the --shipped branch): read and planned before any mutation.
  const findings = await readUnallocatedFindings({
    lanePaths, repoRoot, lanePath, lane: ticketId, revs: [`refs/heads/${branch}`], revLabel: branch,
  });
  const numbering = knowledge.local
    ? await planKnowledgeNumbering({
        findings, harvest: knowledgeHarvest, repoRoot, lanePath, lane: ticketId, verb: "--abandoned",
      })
    : null;
  const preserve =
    findings &&
    !knowledge.local &&
    planFindingsPreserve({
      findings,
      target: abandonedFindingsTarget({ lanePaths, repoRoot, currentHarvest, findings, ticketId, now }),
      verb: "--abandoned",
    });
  const plannedMoves = await applyPendingOnAbandoned({
    lanePaths,
    repoRoot,
    lanePath,
    branch,
    base: opts.base ?? "main",
    lane: ticketId,
    ticketId,
  });
  const moves = plannedMoves ?? planAbandonEvidence(lanePath, ticketId).moves;
  const { committed, untrackedMoved } = applyAbandonEvidence(lanePath, ticketId, moves);
  if (committed) {
    process.stdout.write(`agc feature finish — committed evidence move on ${branch}\n`);
  }
  const hint =
    untrackedMoved.length > 0
      ? `untracked evidence was moved but not committed (nothing to git mv): ` +
        untrackedMoved.join(", ") +
        ` — git add + commit it in the lane and re-run, or remove the worktree by hand`
      : null;
  applyIgnoredEvidenceHarvest(specsHarvest);
  if (knowledgeHarvest) applyKnowledgeHarvest(knowledgeHarvest);
  if (numbering) applyKnowledgeNumbering(numbering);
  if (currentHarvest !== null) executeAbandonCurrentHarvest(currentHarvest, preserve);
  if (preserve) executeFindingsPreserve(preserve);
  removeWorktreeNoForce(repoRoot, lanePath, hint);
  process.stdout.write(`agc feature finish — removed worktree ${lanePath}\n`);
  removeLaneMailbox(lanePath, ticketId);
  // AC26 — the branch is deliberately kept (the orphan-lane detector needs
  // it, E124).
  process.stdout.write(`agc feature finish — kept branch ${branch} (abandoned lanes keep their branch)\n`);
}

async function runFeature(cwd, argv) {
  const verb = argv[0];
  if (verb === "start") return runFeatureStart(cwd, argv.slice(1));
  if (verb === "finish") return runFeatureFinish(cwd, argv.slice(1));
  if (verb === "reseed") return runFeatureReseed(cwd, argv.slice(1));
  throw usageError(
    verb === undefined
      ? "agc feature: missing subcommand (start | finish | reseed)"
      : `agc feature: unknown subcommand ${JSON.stringify(verb)} (start | finish | reseed)`
  );
}

function handleFeatureError(err) {
  if (err instanceof FeatureError) {
    process.stderr.write(`${err.message}\n`);
    if (err.usage) process.stderr.write(`Usage:\n${STR_USAGE_FEATURE}`);
    process.exit(err.exitCode);
  }
  process.stderr.write(`agc feature: ${err && err.message ? err.message : String(err)}\n`);
  process.exit(1);
}

// --- subcommand: eject -----------------------------------------------------
// `agc eject` takes agc back out of a workspace, by class: (i) machine state
// .current/; (ii-b) process evidence tasks.md, qa_reports/, review_reports/;
// (ii-a) domain knowledge design/, specs/, docs/backlog.md, kept unless
// --purge-knowledge; (iii) host traces: adapter files and this workspace's
// exclude lines. Dry-run unless --yes. Untracked paths are deleted; tracked
// ones only named in a printed `git rm -r` line. Why: specs/e260c-bin-scripts.md.

const STR_USAGE_EJECT =
  "  eject [--yes] [--purge-knowledge]\n" +
  "          Print (default) or execute (--yes) the removal plan for agc's own\n" +
  "          runtime artifacts, process evidence, and host traces. --purge-knowledge\n" +
  "          additionally offers to remove design/ and specs/ (never by default).\n" +
  "          Never interactive. See docs/install.md for the full disposition table.\n";

// Domain-knowledge paths, root-anchored like ARTIFACT_EXCLUDE_RULES so the
// same prefix helpers re-anchor them for a subdirectory workspace. These are
// never written to an exclude file; the rule shape is only reused for paths.
const KNOWLEDGE_RULES = ["/design/", "/specs/", `/${BACKLOG_REL}`];

// A path carrying a C0 control byte or DEL — the class escapeSegmentForDisplay()
// rewrites. Such a path is printed escaped, so a paste-me command built from
// it would name a different path than the one on disk, and embedding the raw
// byte instead would carry it into whatever shell runs the command. The
// command line is therefore replaced by this note.
const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const STR_EJECT_CONTROL_CHAR_NOTE =
  "note: one or more of the path(s) above contain a control character and cannot be pasted into a command safely — remove it by hand.";

// Every flag is boolean; anything else (including a positional) is a usage
// error raised before anything is read or written.
function parseEjectArgs(argv) {
  const opts = { yes: false, purgeKnowledge: false };
  for (const a of argv) {
    if (a === "--yes") opts.yes = true;
    else if (a === "--purge-knowledge") opts.purgeKnowledge = true;
    else throw usageError(`agc eject: unknown option ${a}`);
  }
  return opts;
}

// The agc subagent templates present in ~/.claude/agents/: only files named
// like one shipped under templates/claude-code-agents/, so a user's own
// agents there are never listed (and never end up in the printed rm line).
function installedAgentTemplates() {
  let names;
  try {
    names = fs.readdirSync(path.join(pkgRoot(), "templates", "claude-code-agents"));
  } catch {
    return [];
  }
  const dir = path.join(os.homedir(), ".claude", "agents");
  return names
    .filter((n) => n.endsWith(".md"))
    .sort()
    .map((n) => path.join(dir, n))
    .filter((f) => lstatOrNull(f) !== null);
}

// `flags` is adapterIndexFlags() output; item 5 is appended only when it is
// non-empty, so an unflagged workspace gets the four-item block unchanged.
function ejectCannotDoBlock(flags) {
  const present = installedAgentTemplates();
  const tail =
    present.length === 0
      ? "       (none)\n"
      : present.map((f) => `       ${escapeSegmentForDisplay(f)}\n`).join("") +
        "     Remove them yourself with:\n" +
        (present.some((f) => CONTROL_CHAR_RE.test(f))
          ? `       ${STR_EJECT_CONTROL_CHAR_NOTE}\n`
          : `       rm ${present.join(" ")}\n`);
  return (
    "agc eject cannot do the following — review and act on these yourself:\n" +
    "  1. Rewrite git history: any of the above that was ever tracked remains in git history even after this command untracks or deletes it.\n" +
    "  2. Edit code comments: citations to specs/, qa_reports/, review_reports/, or ticket/AC ids inside source comments are not machine-decidable and are left as-is.\n" +
    "  3. Edit your host's MCP/settings registration: this server's entry in .mcp.json, ~/.claude.json, or an equivalent settings file is untouched. Claude Code:\n" +
    "       claude mcp remove -s user agent-governance-mcp\n" +
    "     Other hosts: remove this server's entry from their MCP config file by hand.\n" +
    "  4. Remove the machine-wide subagent templates in ~/.claude/agents/: they may be in use by other projects on this machine, so eject never deletes them. Present:\n" +
    tail +
    (flags.length === 0
      ? ""
      : "  5. Clear git index flags: the adapter file(s) below are flagged in the git index, and git pull can fail on them until the flag is cleared. agc never runs git update-index:\n" +
        flags.map(({ rel, flag }) => `       git update-index --no-${flag} ${escapeSegmentForDisplay(rel)}\n`).join(""))
  );
}

// Plan entry shape, shared by every class (details: specs/e260c-bin-scripts.md):
//   line(applied)   the plan line; applied=false gives the dry-run wording
//   apply           performs the entry under --yes; null for a report-only line
//   untrackedDelete true when apply deletes an untracked path from disk
//   trackedChange   host traces only: "edited" or "deleted" (uncommitted change)
//   display         the path named in that list; raw, escaped only when printed
//   advisory        true for a report-only line that prints even with nothing to eject

// Host-trace entries (class iii), in plan order: the adapter block in
// CLAUDE.md then CLAUDE.local.md, AGENTS.md / .antigravityrules, and this
// workspace's artifact and adapter exclude lines.
// ctx = { cwd, repoRoot, workspace } (repoRoot null outside git).
function planHostTraceEntries(ctx) {
  const entries = [];
  for (const rel of CLAUDE_BLOCK_FILES) {
    const claude = planClaudeBlockEntry(ctx, rel);
    if (claude !== null) entries.push(claude);
  }
  for (const { rel, tpl, mode } of ADAPTERS) {
    if (mode !== "skip") continue;
    const e = planAdapterFileEntry(ctx, rel, tpl);
    if (e !== null) entries.push(e);
  }
  entries.push(...planExcludeEntries(ctx));
  return entries;
}

// The repo-relative display for a workspace file (`CLAUDE.md`, `sub/CLAUDE.md`).
function workspaceDisplay(workspace, rel) {
  return workspace.prefix === "" ? rel : `${workspace.prefix}/${rel}`;
}

// Whether workspace file `rel` is in the index; false outside git.
function isWorkspaceFileTracked(ctx, rel) {
  if (ctx.repoRoot === null) return false;
  const target = workspaceDisplay(ctx.workspace, rel);
  return trackedArtifactPaths(ctx.repoRoot, [{ display: target, target }]).length > 0;
}

// What removing the agc block would leave of file `abs`: null when the file
// is absent, { rest: null } when it holds no well-formed BEGIN..END pair (eject
// leaves it untouched), else { rest } with every byte outside the first block.
function claudeBlockRemoval(abs) {
  if (!fs.existsSync(abs)) return null;
  const existing = fs.readFileSync(abs, "utf-8");
  const beginIdx = existing.indexOf(CLAUDE_BEGIN);
  const endIdx = existing.indexOf(CLAUDE_END);
  if (beginIdx === -1 || endIdx === -1 || endIdx < beginIdx) return { rest: null };
  return { rest: existing.slice(0, beginIdx) + existing.slice(endIdx + CLAUDE_END.length) };
}

// Whether this workspace's CLAUDE.local.md is still on disk after eject: it
// is kept when it holds no agc block (eject leaves it alone) or holds content
// beside the block (only the block is removed).
function localAdapterFileSurvivesEject(ctx) {
  const removal = claudeBlockRemoval(path.join(ctx.cwd, ADAPTER_PLACEMENTS.local));
  return removal !== null && (removal.rest === null || removal.rest.trim() !== "");
}

// Reverse of writeClaudeBlock for `rel` (CLAUDE.md or CLAUDE.local.md): drop
// the first BEGIN..END block, markers inclusive, keeping every byte outside
// it. When what remains is only whitespace the file held nothing but the
// block (a fresh `agc init` creates exactly that), so the whole file is
// deleted rather than left empty; any other content keeps the file. An absent
// file is skipped silently; a file without a well-formed marker pair is
// reported and left alone.
function planClaudeBlockEntry(ctx, rel) {
  const abs = path.join(ctx.cwd, rel);
  const removal = claudeBlockRemoval(abs);
  if (removal === null) return null;
  const display = workspaceDisplay(ctx.workspace, rel);
  const label = `(iii) host traces — ${escapeSegmentForDisplay(display)}`;
  if (removal.rest === null) {
    const line = `${label}: no adapter block found — nothing to do`;
    return { line: () => line, apply: null, untrackedDelete: false };
  }
  const { rest } = removal;
  const tracked = isWorkspaceFileTracked(ctx, rel);
  if (rest.trim() === "") {
    return {
      line: (applied) =>
        applied
          ? `${label}: adapter block removed (file deleted, held only the block)`
          : `${label}: REMOVE adapter block (file will be deleted, holds only the block)`,
      // rmSync removes a symlink itself, never what it points to.
      apply: () => fs.rmSync(abs, { force: true }),
      untrackedDelete: !tracked,
      ...(tracked ? { trackedChange: "deleted", display } : {}),
    };
  }
  return {
    line: (applied) =>
      applied
        ? `${label}: adapter block removed (file kept, other content preserved)`
        : `${label}: REMOVE adapter block (file kept, other content preserved)`,
    apply: () => atomicWriteFile(abs, rest),
    untrackedDelete: false,
    ...(tracked ? { trackedChange: "edited", display } : {}),
  };
}

// AGENTS.md / .antigravityrules: deleted only when the file is exactly what
// some version of `agc init` wrote — its version stamp put back to the
// template placeholder, it must equal the installed template byte for byte.
// Anything else (no stamp, edited body, a template that has since changed,
// an unreadable file or template) is kept with an advisory; nothing is
// guessed. An absent file is skipped silently.
function planAdapterFileEntry(ctx, rel, tpl) {
  const abs = path.join(ctx.cwd, rel);
  if (lstatOrNull(abs) === null) return null;
  const display = workspaceDisplay(ctx.workspace, rel);
  const label = `(iii) host traces — ${escapeSegmentForDisplay(display)}`;
  let matches = false;
  try {
    const text = fs.readFileSync(abs, "utf-8");
    const m = STAMP_RE.exec(text);
    if (m !== null) {
      const verStart = m.index + m[0].length - m[1].length;
      const normalized = text.slice(0, verStart) + AGC_VERSION_TOKEN + text.slice(verStart + m[1].length);
      matches = normalized === readAdapterTemplate(tpl);
    }
  } catch {
    matches = false;
  }
  if (!matches) {
    const line = `${label}: KEPT — may hold content beyond agc's own template; review and remove by hand`;
    return { line: () => line, apply: null, untrackedDelete: false, advisory: true };
  }
  const tracked = isWorkspaceFileTracked(ctx, rel);
  return {
    line: (applied) =>
      applied ? `${label}: deleted (matched the installed template)` : `${label}: DELETE (matches the installed template)`,
    apply: () => fs.rmSync(abs, { force: true }),
    untrackedDelete: !tracked,
    ...(tracked ? { trackedChange: "deleted", display } : {}),
  };
}

// Remove exactly the exclude lines `agc init --artifacts=local` and
// `agc init --adapter=local` wrote for THIS workspace's prefix from the shared
// info/exclude. A line is removed only when it equals one of those rules (a
// trailing CR aside); every other line — lane rules, another workspace's
// rules, the adopter's own — keeps its exact bytes and position. A workspace
// whose path holds a character unsafe for an exclude rule never had rules
// written (init refuses local mode there), so there is nothing to look for.
// The CLAUDE.local.md rule is kept while that file stays on disk (it still
// holds the user's own notes, with or without an agc block): dropping it would
// leave the notes untracked, one `git add -A` away from the team's history.
// A kept rule adds a report-only advisory line naming it.
function planExcludeEntries(ctx) {
  const label = "(iii) host traces — .git/info/exclude";
  if (ctx.repoRoot === null) {
    const line = `${label}: skipped (not inside a git repository)`;
    return [{ line: () => line, apply: null, untrackedDelete: false }];
  }
  if (ctx.workspace.unsafeSegment !== null) return [];
  const rules = new Set(artifactExcludeRulesForPrefix(ctx.workspace.prefix));
  const [adapterRule] = artifactExcludeRulesForPrefix(ctx.workspace.prefix, ADAPTER_LOCAL_EXCLUDE_RULES);
  const keepAdapterRule = localAdapterFileSurvivesEject(ctx);
  const { excludePath, existing, exists } = readSharedExclude(ctx.repoRoot);
  // Each line with its own terminator, so joining the survivors reproduces
  // their bytes exactly, including a missing final newline.
  const lines = exists ? existing.match(/[^\n]*\n|[^\n]+$/g) ?? [] : [];
  let n = 0;
  let adapterHit = false;
  const kept = lines.filter((l) => {
    const rule = l.replace(/\r?\n$/, "");
    if (rules.has(rule)) {
      n += 1;
      return false;
    }
    if (rule === adapterRule) {
      adapterHit = true;
      return keepAdapterRule;
    }
    return true;
  });
  const removeAdapter = adapterHit && !keepAdapterRule;
  const entries = [];
  if (n === 0 && !removeAdapter) {
    const line = `${label}: nothing to remove`;
    entries.push({ line: () => line, apply: null, untrackedDelete: false });
  } else {
    // Without the adapter rule removed the wording is the artifacts-only line as before.
    const what = !removeAdapter
      ? `${n} artifact exclude line(s)`
      : n === 0
        ? `the ${adapterRule} line`
        : `${n} artifact exclude line(s) and the ${adapterRule} line`;
    entries.push({
      line: (applied) => (applied ? `${label}: removed ${what}` : `${label}: REMOVE ${what}`),
      apply: () => atomicWriteFile(excludePath, kept.join("")),
      untrackedDelete: false,
    });
  }
  if (adapterHit && keepAdapterRule) {
    const file = escapeSegmentForDisplay(workspaceDisplay(ctx.workspace, ADAPTER_PLACEMENTS.local));
    const why =
      `${file} stays on disk because it still holds your own notes, and the line keeps it out of git; ` +
      `remove the line by hand from the shared info/exclude once you no longer need it`;
    entries.push({
      line: (applied) =>
        applied ? `${label}: kept the ${adapterRule} line — ${why}` : `${label}: the ${adapterRule} line will be kept — ${why}`,
      apply: null,
      untrackedDelete: false,
      advisory: true,
    });
  }
  return entries;
}

// The class (i)/(ii-b)/(ii-a) paths for this workspace, prefix-anchored.
function ejectPathClasses(prefix) {
  const runtime = artifactPathsForPrefix(prefix).map((p, i) => ({
    ...p,
    label: ARTIFACT_EXCLUDE_RULES[i] === "/.current/" ? "(i) machine state" : "(ii-b) process evidence",
    knowledge: false,
    backlog: false,
  }));
  const knowledge = artifactPathsForPrefix(prefix, KNOWLEDGE_RULES).map((p, i) => ({
    ...p,
    label: "(ii-a) domain knowledge",
    knowledge: true,
    backlog: KNOWLEDGE_RULES[i] === `/${BACKLOG_REL}`,
  }));
  return [...runtime, ...knowledge];
}

function runEject(cwd, argv) {
  const { yes, purgeKnowledge } = parseEjectArgs(argv);

  // Refusals come first, before any plan is computed or printed.
  const repoRoot = resolveRepoRootOrNull(cwd);
  if (repoRoot !== null) resolvePrimaryRepoRoot(cwd, "eject", "agc eject");
  const linked = repoRoot === null ? [] : listWorktrees(repoRoot).slice(1).map((w) => w.path);
  const linkedList = linked.map((p) => `  ${escapeSegmentForDisplay(p)}`).join("\n");
  if (yes && linked.length > 0) {
    throw new FeatureError(
      `agc eject: refusing --yes — linked worktree(s) still exist and would be stranded:\n` +
        `${linkedList}\nFinish or remove them first (agc feature finish).`
    );
  }
  if (linked.length > 0) {
    process.stderr.write(
      `warning: linked worktree(s) still exist and would be stranded:\n` +
        `${linkedList}\nFinish or remove them first (agc feature finish).\n`
    );
  }

  const workspace = repoRoot === null ? { prefix: "", unsafeSegment: null } : repoRelativeWorkspacePrefix(repoRoot, cwd);
  // Targets are repo-relative inside git and cwd-relative outside it
  // (prefix "" there), so one base resolves both.
  const base = repoRoot ?? cwd;
  const declared = readDeclaredArtifacts(path.join(cwd, ".current", ".config.json")) ?? "undeclared";
  const classes = ejectPathClasses(workspace.prefix);
  const trackedTargets = new Set(
    repoRoot === null ? [] : trackedArtifactPaths(repoRoot, classes).map((p) => p.target)
  );
  const deletedWord = repoRoot === null ? "deleted (no git repo — nothing to check-ignore)" : "deleted";

  const entries = [];
  const tracked = [];
  for (const p of classes) {
    const abs = path.join(base, p.target);
    const onDisk = lstatOrNull(abs) !== null;
    if (p.knowledge && !purgeKnowledge) {
      if (onDisk) {
        const suffix = p.backlog ? " — may be this project's plan" : "";
        const line = `${p.label} — ${escapeSegmentForDisplay(p.display)}: KEPT (pass --purge-knowledge to remove; never the default)${suffix}`;
        entries.push({ line: () => line, apply: null, untrackedDelete: false });
      }
      continue;
    }
    if (trackedTargets.has(p.target)) {
      tracked.push(p);
      continue;
    }
    if (!onDisk) continue;
    entries.push({
      line: (applied) => `${p.label} — ${escapeSegmentForDisplay(p.display)}: ${applied ? deletedWord : "DELETE"}`,
      // rmSync removes a symlink itself, never what it points to.
      apply: () => fs.rmSync(abs, { recursive: true, force: true }),
      untrackedDelete: true,
    });
  }
  entries.push(...planHostTraceEntries({ cwd, repoRoot, workspace }));

  const indexFlags = repoRoot === null ? [] : adapterIndexFlags(cwd);

  if (tracked.length === 0 && !entries.some((e) => e.apply !== null)) {
    process.stdout.write("agc eject — nothing to eject.\n");
    for (const e of entries) {
      if (e.advisory) process.stdout.write(`${e.line(yes)}\n`);
    }
    process.stdout.write(ejectCannotDoBlock(indexFlags));
    return;
  }

  const cwdDisplay = escapeSegmentForDisplay(cwd);
  const header = [
    yes
      ? `agc eject — applying to ${cwdDisplay}:`
      : `agc eject — plan for ${cwdDisplay} (dry-run; re-run with --yes to apply):`,
  ];
  if (repoRoot !== null) {
    header.push(`  declared artifacts mode: ${declared}`);
    // design/, specs/ and the backlog are tracked by design in local mode,
    // so only a tracked runtime path means local mode was not in effect.
    if (declared === "local" && tracked.some((p) => !p.knowledge)) {
      header.push("  note: local mode was not in effect for the tracked path(s) listed below");
    }
  }
  if (entries.some((e) => e.untrackedDelete)) {
    header.push("  untracked paths marked DELETE have no git recovery — once deleted they are gone");
  }
  process.stdout.write(header.join("\n") + "\n");

  // Written one line at a time so a failure part-way leaves an accurate
  // record of what was already applied.
  for (const e of entries) {
    if (yes && e.apply !== null) e.apply();
    process.stdout.write(`${e.line(yes)}\n`);
  }

  // Reached under --yes only once every apply succeeded, so the list names
  // changes that were actually made.
  const hostChanges = entries.filter((e) => e.trackedChange !== undefined);
  if (hostChanges.length > 0) {
    process.stdout.write(
      (yes
        ? "Tracked host-trace file(s) were changed in the working tree — this is uncommitted; review and commit it yourself:\n"
        : "will change tracked file(s) — uncommitted until you commit:\n") +
        hostChanges.map((e) => `  ${escapeSegmentForDisplay(e.display)} (${e.trackedChange})\n`).join("")
    );
  }

  if (tracked.length > 0) {
    // Targets are repo-relative; from a subdirectory workspace they only
    // resolve when pasted at the repo root, so say so (same as init).
    process.stderr.write(
      `The following are tracked and were left untouched (agc does not run git rm):\n` +
        tracked.map((p) => `  ${escapeSegmentForDisplay(p.display)}\n`).join("") +
        `Remove them (from the index and the working tree) with` +
        `${workspace.prefix === "" ? "" : " (run from the repository root)"}:\n` +
        (tracked.some((p) => CONTROL_CHAR_RE.test(p.target))
          ? `  ${STR_EJECT_CONTROL_CHAR_NOTE}\n`
          : `  git rm -r ${tracked.map((p) => p.target).join(" ")}\n`) +
        `Note: history still contains these files after that command.\n`
    );
  }
  process.stdout.write(ejectCannotDoBlock(indexFlags));
}

// --- subcommand: pr-host ---------------------------------------------------
// Read-only: print the pull-request host this workspace resolves to and where
// it came from — the same resolver the conductor calls. pr-host.js is loaded
// before anything else, so a missing build names that file.
async function runPrHost(cwd) {
  const { resolvePrHost } = await loadPrHost("agc pr-host");
  const prHost = readDeclaredPrHost(path.join(cwd, ".current", ".config.json"));
  const r = resolvePrHost(cwd, prHost === undefined ? {} : { prHost }, prHostGit);
  let line;
  if (r.source === "config") line = `${r.host} (from .current/.config.json)`;
  else if (r.host === "none") line = "none (no origin remote; prHost not set)";
  else if (r.host === "unknown") line = `unknown (origin ${r.originHost}; prHost not set)`;
  else line = `${r.host} (detected from origin ${r.originHost}; prHost not set)`;
  process.stdout.write(`${line}\n`);
}

// --- subcommand: trial -----------------------------------------------------
// Copy a commit into a scratch directory, edit the named files, run the
// command there without a shell, then remove the copy in Node. trial.js is
// loaded only in this path, so other subcommands work without dist/.
async function runTrialCommand(cwd, argv) {
  let trial;
  try {
    trial = await import(new URL("../dist/tools/trial.js", import.meta.url).href);
  } catch (err) {
    throw new FeatureError(
      `agc trial: cannot load dist/tools/trial.js from the agc install ` +
        `(${err && err.message ? err.message : String(err)}) — run \`npm run build\``
    );
  }
  try {
    const opts = trial.parseTrialArgs(argv);
    return trial.runTrial(opts, cwd, (s) => process.stderr.write(s));
  } catch (err) {
    if (err instanceof trial.TrialError) {
      process.stderr.write(`${err.message}\n`);
      return 2;
    }
    throw err;
  }
}

// --- dispatch --------------------------------------------------------------
const sub = process.argv[2];
switch (sub) {
  case "init":
    runInit(process.cwd(), process.argv.slice(3)).catch((err) => {
      if (err instanceof FeatureError) {
        process.stderr.write(`${err.message}\n`);
        if (err.usage) process.stderr.write(STR_USAGE);
        process.exit(err.exitCode);
      }
      process.stderr.write(`agc init: ${err && err.message ? err.message : String(err)}\n`);
      process.exit(1);
    });
    break;
  case "pr-host":
    runPrHost(process.cwd()).catch((err) => {
      const msg = err && err.message ? err.message : String(err);
      process.stderr.write(err instanceof FeatureError ? `${msg}\n` : `agc pr-host: ${msg}\n`);
      process.exit(err instanceof FeatureError ? err.exitCode : 1);
    });
    break;
  case "trial":
    runTrialCommand(process.cwd(), process.argv.slice(3)).then(
      (code) => {
        process.exitCode = code;
      },
      (err) => {
        const msg = err && err.message ? err.message : String(err);
        process.stderr.write(err instanceof FeatureError ? `${msg}\n` : `agc trial: ${msg}\n`);
        process.exit(err instanceof FeatureError ? err.exitCode : 1);
      }
    );
    break;
  case "check":
    // runCheck calls process.exit itself; the catch is unreachable for
    // orphan-scan errors, which checkOrphanLanes swallows.
    runCheck(process.cwd()).catch((err) => {
      process.stderr.write(`agc check: ${err && err.message ? err.message : String(err)}\n`);
      process.exit(1);
    });
    break;
  case "feature":
    runFeature(process.cwd(), process.argv.slice(3)).catch(handleFeatureError);
    break;
  case "eject":
    try {
      runEject(process.cwd(), process.argv.slice(3));
    } catch (err) {
      if (err instanceof FeatureError) {
        process.stderr.write(`${err.message}\n`);
        if (err.usage) process.stderr.write(`Usage:\n${STR_USAGE_EJECT}`);
        process.exit(err.exitCode);
      }
      process.stderr.write(`agc eject: ${err && err.message ? err.message : String(err)}\n`);
      process.exit(1);
    }
    break;
  default:
    process.stderr.write(STR_USAGE + STR_USAGE_FEATURE + STR_USAGE_EJECT);
    process.exit(sub === undefined ? 1 : 2);
}
