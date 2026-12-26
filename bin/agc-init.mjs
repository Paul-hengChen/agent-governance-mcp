#!/usr/bin/env node
import * as fs from "fs";
import * as path from "path";
import * as os from "os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import * as crypto from "node:crypto";

const STAMP_RE = /agc-version:\s*([0-9]+\.[0-9]+\.[0-9]+(?:[-+][0-9A-Za-z.-]+)?)/;

const CLAUDE_BEGIN = "<!-- BEGIN agc-adapter -->";
const CLAUDE_END = "<!-- END agc-adapter -->";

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
  "          instead, kept out of git via .git/info/exclude. With no flag, local is\n" +
  "          picked on a first install into a tracked CLAUDE.md with local artifacts,\n" +
  "          or with --knowledge=local (see docs/install.md in agc's repository).\n" +
  "          --knowledge=local (opt-in, needs local artifacts) also keeps specs/,\n" +
  "          design/, research/, the ticket directory and docs/backlog.md out\n" +
  "          of git; agc feature start then seeds each lane with them.\n" +
  "          --pr-host records the pull-request host in .config.json; without\n" +
  "          it, init only prints the host it detected from origin.\n" +
  "  check   Warn if any generated adapter files are stale vs the installed\n" +
  "          agent-governance-mcp version.\n" +
  "  pr-host          print the pull-request host this workspace resolves to\n" +
  "  trial            run a command in an edited scratch copy of a commit, then remove the copy\n";

function pkgRoot() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, "..");
}

function installedVersion() {
  return JSON.parse(
    fs.readFileSync(path.join(pkgRoot(), "package.json"), "utf-8")
  ).version;
}

const AGC_VERSION_TOKEN = "{{AGC_VERSION}}";

function readAdapterTemplate(tplName) {
  return fs.readFileSync(path.join(pkgRoot(), "templates/agent-adapters", tplName), "utf-8");
}

function stampTemplate(tplName, version) {
  return readAdapterTemplate(tplName).split(AGC_VERSION_TOKEN).join(version);
}

const ADAPTER_PLACEMENTS = { shared: "CLAUDE.md", local: "CLAUDE.local.md" };

function holdsClaudeBlock(text) {
  const beginIdx = text.indexOf(CLAUDE_BEGIN);
  const endIdx = text.indexOf(CLAUDE_END);
  return beginIdx !== -1 && endIdx !== -1 && endIdx > beginIdx;
}

function fileHoldsClaudeBlock(abs) {
  try {
    return holdsClaudeBlock(fs.readFileSync(abs, "utf-8"));
  } catch {
    return false;
  }
}

function writeClaudeBlock(cwd, stampedBlock, rel = "CLAUDE.md") {
  const target = path.join(cwd, rel);
  const block = stampedBlock.replace(/\n+$/, "");

  if (!fs.existsSync(target)) {
    fs.writeFileSync(target, block + "\n");
    return "created";
  }

  const existing = fs.readFileSync(target, "utf-8");
  const beginIdx = existing.indexOf(CLAUDE_BEGIN);
  const endIdx = existing.indexOf(CLAUDE_END);

  if (beginIdx !== -1 && endIdx !== -1 && endIdx > beginIdx) {
    const before = existing.slice(0, beginIdx);
    const after = existing.slice(endIdx + CLAUDE_END.length);
    atomicWriteFile(target, before + block + after);
    return "updated";
  }

  const sep = existing.endsWith("\n") ? "\n" : "\n\n";
  atomicWriteFile(target, existing + sep + block + "\n");
  return "appended";
}

function atomicWriteFile(target, content) {
  let resolvedTarget;
  try {
    resolvedTarget = fs.realpathSync(target);
  } catch (err) {
    if (err && err.code === "ENOENT") {
      let isSymlink = false;
      try {
        isSymlink = fs.lstatSync(target).isSymbolicLink();
      } catch {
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

  let mode;
  try {
    mode = fs.statSync(resolvedTarget).mode;
  } catch {
    mode = undefined;
  }

  const tmpPath = `${resolvedTarget}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmpPath, content, "utf-8");
    if (mode !== undefined) fs.chmodSync(tmpPath, mode);
    fs.renameSync(tmpPath, resolvedTarget);
  } finally {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
    }
  }
}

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

  const hasHostKey = Object.prototype.hasOwnProperty.call(parsed, "host");
  const hostIsDeclared =
    hasHostKey && typeof parsed.host === "string" && parsed.host.length > 0;
  if (hostIsDeclared) {
    return "has-host";
  }

  const updated = spliceTopLevelKey(raw, "host", '"claude-code"', hasHostKey);
  if (updated === null) return "malformed";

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

const JSON_SCALAR_SRC = /("(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.source;

function spliceTopLevelKey(raw, key, literal, hasKey) {
  if (hasKey) {
    const m = new RegExp(`("${key}"\\s*:\\s*)` + JSON_SCALAR_SRC).exec(raw);
    if (!m) {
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

function isArtifactsMode(v) {
  return v === "local" || v === "repo";
}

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

function readDeclaredArtifacts(abs) {
  try {
    const parsed = JSON.parse(fs.readFileSync(abs, "utf-8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && isArtifactsMode(parsed.artifacts)) {
      return parsed.artifacts;
    }
  } catch {
  }
  return undefined;
}

function isPrHostSetting(v) {
  return v === "github" || v === "azure-devops" || v === "none";
}

function readDeclaredPrHost(abs) {
  try {
    const parsed = JSON.parse(fs.readFileSync(abs, "utf-8"));
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && isPrHostSetting(parsed.prHost)) {
      return parsed.prHost;
    }
  } catch {
  }
  return undefined;
}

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

function prHostGit(args, cwd) {
  try {
    return gitTry(cwd, args);
  } catch {
    return { status: 1, stdout: "", stderr: "" };
  }
}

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
  }
  return { knowledge: undefined, ticketDir: undefined };
}

function knowledgeTicketDir(value) {
  if (typeof value !== "string" || value.trim() === "") return "docs/tickets";
  if (path.posix.isAbsolute(value) || path.win32.isAbsolute(value) || /^[A-Za-z]:/.test(value) || value.startsWith("~")) {
    return "docs/tickets";
  }
  const normalized = path.posix.normalize(value.replace(/\\/g, "/")).replace(/\/$/, "");
  return normalized === "." || normalized.split("/")[0] === ".." ? "docs/tickets" : normalized;
}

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
  const repoRoot = resolveRepoRootOrNull(cwd);
  const workspace = repoRoot === null ? null : repoRelativeWorkspacePrefix(repoRoot, cwd);
  const tracked = repoRoot === null ? [] : trackedArtifactPaths(repoRoot, artifactPathsForPrefix(workspace.prefix));

  const configRel = ".current/.config.json";
  const configAbs = path.join(cwd, configRel);
  const declared = readDeclaredArtifacts(configAbs);

  let prHostLine = null;
  if (requestedPrHost === undefined && readDeclaredPrHost(configAbs) === undefined) {
    const prHostModule = await loadPrHost("agc init").catch(() => null);
    if (prHostModule !== null) {
      prHostLine = prHostDetectedLine(prHostModule.resolvePrHost(cwd, {}, prHostGit));
    }
  }

  let mode;
  if (requested !== undefined) mode = requested;
  else if (declared !== undefined) mode = declared;
  else mode = tracked.length > 0 ? null : "local";
  const keyValue = requested !== undefined ? requested : declared === undefined ? mode : null;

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

  if (mode === "local" && workspace !== null && workspace.unsafeSegment !== null) {
    throw usageError(
      `agc init: refusing --artifacts=local — workspace path segment "${escapeSegmentForDisplay(workspace.unsafeSegment)}" ` +
        `contains a character unsafe for a gitignore exclude rule (a wildcard, a backslash, or a control character), ` +
        `so the exclude rule agc would write could match unintended files or be split across lines. ` +
        `Rename the directory, or re-run with --artifacts=repo.`
    );
  }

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
  const notices = [];
  const errBlocks = [];
  let artifactsRecorded = false;
  if (prHostLine !== null) notices.push(prHostLine);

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
        notUpdated.push(configRel);
      } else {
        skipped.push(configRel);
      }
    }
  }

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
        errBlocks.push(
          `agc init — warning: the following artifact path(s) are already tracked in this repo — ` +
            `the exclude rule just added has no effect on tracked files:\n` +
            tracked.map((t) => `  ${t.display}`).join("\n") +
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

  const ver = installedVersion();
  for (const { rel, tpl, mode } of ADAPTERS) {
    if (mode === "upsert") {
      const target = ADAPTER_PLACEMENTS[adapter];
      const result = writeClaudeBlock(cwd, stampTemplate(tpl, ver), target);
      if (result === "updated" || result === "appended") {
        updated.push(target);
      } else {
        created.push(target);
      }
      if (adapter === "shared" && result === "appended" && claudeTracked) {
        errBlocks.push(
          `agc init — note: CLAUDE.md is tracked by git, so the agc adapter block just added to it shows in ` +
            `the team's diff — to keep the block out of git, use agc init --adapter=local (see docs/install.md in agc's repository)`
        );
      }
      continue;
    }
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

const TASKS_SENTINEL = "<!-- schema_version: 2 -->\n";
const TASKS_INDEX_NOTICE =
  "<!-- tasks_role: index — the tw_* ledger for lane _primary is .current/_primary/tasks.md (E125a); tw_* never writes this file -->";
const PRIMARY_TASKS_REL = path.join(".current", "_primary", "tasks.md");
const TASKS_RECEIPT_REL = path.join(".current", "tasks-index-receipt.json");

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

function primaryLayoutWanted(cwd) {
  const present = ["tasks.md", PRIMARY_TASKS_REL, TASKS_RECEIPT_REL].some((rel) =>
    fs.existsSync(path.join(cwd, rel))
  );
  return !present && !primaryLedgerIgnored(cwd);
}

function primaryLayoutFiles(body) {
  const bodySha256 = crypto.createHash("sha256").update(body).digest("hex");
  return [
    { rel: "tasks.md", content: `${TASKS_SENTINEL}${TASKS_INDEX_NOTICE}\n${body}` },
    { rel: PRIMARY_TASKS_REL, content: TASKS_SENTINEL + body },
    { rel: TASKS_RECEIPT_REL, content: `${JSON.stringify({ bodySha256 })}\n` },
  ];
}

const RESEARCH_BINARY_RE = /\.(png|jpe?g|gif|pdf|fig|sketch|xd|webp|mp4|zip)$/i;

function checkResearchBinaries(cwd) {
  let out;
  try {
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

const WORKTREE_EVIDENCE_DIRS = ["qa_reports", "review_reports", "specs"];

function isLinkedWorktree(cwd) {
  try {
    return fs.statSync(path.join(cwd, ".git")).isFile();
  } catch {
    return false;
  }
}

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

function isSafelyLinkedOutside(cwd, target) {
  let real;
  try {
    real = fs.realpathSync(target);
  } catch {
    return false;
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
      continue;
    }

    if (!st.isSymbolicLink()) continue;

    let dangling;
    try {
      fs.realpathSync(target);
      dangling = false;
    } catch {
      dangling = true;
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
  }
}

async function checkOrphanLanes(cwd) {
  let probe;
  try {
    probe = gitTry(cwd, ["rev-parse", "--is-inside-work-tree"]);
  } catch {
    return;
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
    const laneOf = new Map();
    const errorsOf = new Map();
    for (const ref of refs) {
      const branch = ref.slice("refs/heads/".length);
      if (!branch.startsWith("feat/")) continue;
      const lane = lp.resolveLaneName(branch.slice("feat/".length));
      if (lane === lp.LEGACY_LANE || !lp.isSafeLaneName(lane) || lp.NON_LANE_DIRS.has(lane)) continue;
      const text = readBlob(cwd, ref, path.posix.join(".current", lane, filename));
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
    process.stderr.write(
      `agc check — warning: .current/${lane}/${filename} has ${errors.length} problem(s) that ` +
        `agc feature finish will refuse — fix them on this branch before the lane report:\n` +
        errors.map((e) => `  ${e}\n`).join("")
    );
  } catch (err) {
    process.stderr.write(
      `agc check — warning: pending-tickets check skipped (${err && err.message ? err.message : String(err)})\n`
    );
  }
}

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

async function loadHygieneScan() {
  try {
    return await import(new URL("../dist/tools/hygiene-scan.js", import.meta.url).href);
  } catch {
    return null;
  }
}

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
    skipped("unexpected error");
  }
}

async function loadCommentScan() {
  try {
    return await import(new URL("../dist/tools/comment-scan.js", import.meta.url).href);
  } catch {
    return null;
  }
}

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

const CLAUDE_BLOCK_FILES = [ADAPTER_PLACEMENTS.shared, ADAPTER_PLACEMENTS.local];

function claudeCheckTargets(cwd) {
  const holders = CLAUDE_BLOCK_FILES.filter((rel) => fileHoldsClaudeBlock(path.join(cwd, rel)));
  return holders.length > 0 ? holders : [ADAPTER_PLACEMENTS.shared];
}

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

async function runCheck(cwd) {
  checkResearchBinaries(cwd);
  checkWorktreeEvidence(cwd);
  await checkLanePendingTickets(cwd);
  await checkOrphanLanes(cwd);
  checkArtifactsDrift(cwd);
  await checkHygiene(cwd);
  await checkComments(cwd);
  checkAdapterPlacement(cwd);

  const ver = installedVersion();
  const stale = [];
  let present = 0;

  const targets = ADAPTERS.flatMap(({ rel }) =>
    rel === ADAPTER_PLACEMENTS.shared ? claudeCheckTargets(cwd) : [rel]
  );
  for (const rel of targets) {
    const target = path.join(cwd, rel);
    if (!fs.existsSync(target)) continue;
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

  process.exit(0);
}

const STR_USAGE_FEATURE =
  "  feature start <ticket-slug> [--base <branch>] [--path <dir>]\n" +
  "          Cut a lane from the primary checkout: branch feat/<ticket-slug>\n" +
  "          (from --base, default main) + a linked git worktree at --path\n" +
  "          (default <parent>/<repo>-lanes/<ticket-id>), node_modules\n" +
  "          symlinked to primary's (root, or the directories listed in\n" +
  "          .current/.config.json nodeModulesLinks), .env byte-copied.\n" +
  "          Primary's .current/.config.json, its override files\n" +
  "          (.current/*.md, see agc's docs/config.md) and\n" +
  "          .current/exemptions.json are copied in when the checkout has\n" +
  "          none and git ignores them there (a snapshot: later edits in\n" +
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
  "          that commit (or one of its own) the tracked files directly under\n" +
  "          qa_reports/ + review_reports/ named with the ticket id plus those\n" +
  "          the lane's own commits added after its recorded fork point (with\n" +
  "          no fork point record, name match only). The specs the\n" +
  "          lane added (files directly under specs/ that its own commits\n" +
  "          added after its recorded fork point, never specs/fanout-*.md) are\n" +
  "          deleted with git rm in that same commit; with no fork point\n" +
  "          record no spec is removed. Git-ignored specs are not copied\n" +
  "          anywhere: they go with the worktree. It then removes the\n" +
  "          worktree and deletes the branch — on origin too when it was pushed\n" +
  "          (no origin / no remote branch: a hint, not a failure); --abandoned\n" +
  "          deletes the lane's tracked qa_reports/ + review_reports/ files\n" +
  "          named with the ticket id plus those the lane's own commits added\n" +
  "          after its recorded fork point (name match only with no fork point\n" +
  "          record), and the specs the lane added (the same rules as\n" +
  "          --shipped) with git rm in one commit on the branch,\n" +
  "          removes the worktree, and keeps the branch. Git-ignored reports\n" +
  "          and specs are not copied anywhere: they go with the worktree.\n" +
  "          Either way, the lane's committed .current/<lane>/\n" +
  "          pending-tickets.md findings (if any) first get real ids,\n" +
  "          appended to docs/backlog.md and committed on --base in the\n" +
  "          primary checkout. Only the copy committed on --base\n" +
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
  "          <dir>/abandoned/<lane>/ (--abandoned). On --abandoned, no spec\n" +
  "          is copied back (created or changed). On --shipped, a spec the\n" +
  "          lane created directly under specs/ (not in its seed record, not\n" +
  "          specs/fanout-*.md) is dropped, not copied back; a worktree-only\n" +
  "          pending-tickets.md is numbered into primary's untracked\n" +
  "          docs/backlog.md, not committed.\n" +
  "  feature reseed <path>...\n" +
  "          Inside a lane worktree, with \"knowledge\": \"local\": copy each named\n" +
  "          knowledge file from the primary checkout over the lane's copy and\n" +
  "          record its new hash. Refuses a file the lane has changed.\n";

const LANE_EXCLUDE_RULES = [".env", "/node_modules", "/.current/**/base-sha"];

const ARTIFACT_EXCLUDE_RULES = ["/.current/", "/tasks.md", "/qa_reports/", "/review_reports/"];

const ADAPTER_LOCAL_EXCLUDE_RULES = ["/CLAUDE.local.md"];

const KNOWLEDGE_LOCAL_RULES = ["/specs/", "/design/", "/research/"];

const GITIGNORE_UNSAFE_SEGMENT_RE = /[*?[\]\\\x00-\x1f\x7f]/;

function escapeSegmentForDisplay(segment) {
  return segment.replace(/[\x00-\x1f\x7f]/g, (ch) => {
    if (ch === "\n") return "\\n";
    if (ch === "\r") return "\\r";
    if (ch === "\t") return "\\t";
    return `\\x${ch.charCodeAt(0).toString(16).padStart(2, "0")}`;
  });
}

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

function artifactExcludeRulesForPrefix(prefix, baseRules = ARTIFACT_EXCLUDE_RULES) {
  return prefix === "" ? [...baseRules] : baseRules.map((rule) => `/${prefix}${rule}`);
}

function artifactPathsForPrefix(prefix, baseRules = ARTIFACT_EXCLUDE_RULES) {
  return artifactExcludeRulesForPrefix(prefix, baseRules).map((rule) => {
    const display = rule.replace(/^\//, "");
    return { display, target: display.replace(/\/$/, "") };
  });
}

const ABANDON_EVIDENCE_DIRS = ["qa_reports", "review_reports"];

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

function git(cwd, args, env) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    ...(env ? { env: { ...process.env, ...env } } : {}),
  });
}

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
    }
    throw new FeatureError(
      `${command}: refusing to run from inside a linked git worktree ` +
        `(${top}) — run it from the primary checkout` +
        (primary ? ` (${primary})` : "")
    );
  }
  return top;
}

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
    return {
      locations: ["."],
      warn: [
        "agc feature start — warning: .current/.config.json nodeModulesLinks is not an array — " +
          "ignored, linking the root node_modules only",
      ],
    };
  }
  const warn = result.rejected.map(
    (entry) =>
      `agc feature start — warning: .current/.config.json nodeModulesLinks entry ${JSON.stringify(entry)} ` +
      `is not a repo-relative directory path (no absolute path, no empty, "." or ".." segment, no ` +
      `backslash, wildcard or control character) — skipped`
  );
  return { locations: result.links, warn };
}

function isRealLaneDir(lanePath, segs) {
  let cur = lanePath;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    const st = lstatOrNull(cur);
    if (!st || st.isSymbolicLink() || !st.isDirectory()) return false;
  }
  return true;
}

function linkLaneNodeModules(repoRoot, lanePath, loc, out, warn) {
  const root = loc === ".";
  const segs = root ? [] : loc.split("/");
  const rel = root ? "node_modules" : `${loc}/node_modules`;
  if (!root && !isRealLaneDir(lanePath, segs)) {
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
    warn.push(
      `agc feature start — warning: the primary checkout has no ${rel} ` +
        `(${primaryNm}) — run \`npm install\` in ${pwhere} first; the ` +
        `lane was created without a ${rel} link`
    );
  } else if (lstatOrNull(laneNm)) {
    warn.push(
      `agc feature start — warning: ${laneNm} already exists after checkout ` +
        `(tracked in this repo?) — left as checked out, not linked`
    );
  } else {
    fs.symlinkSync(primaryNm, laneNm, process.platform === "win32" ? "junction" : "dir");
    out.push(`agc feature start — linked ${rel} -> ${primaryNm}`);
    out.push(
      `agc feature start — warning: ${rel} is shared with the primary ` +
        `checkout (symlink) — never run \`npm ci\` / \`npm install\` inside ${where} ` +
        `(\`npm ci\` deletes the directory first, which would delete primary's real ` +
        `${rel} through the link); for an independent install, \`rm ` +
        `${rel}\` (removes only the link) and then run \`npm ci\` in ${where}`
    );
  }
}

const LANE_SNAPSHOT_NOTE = "(a snapshot; later changes there do not reach this lane)";

const OVERRIDES_WITHOUT_BUNDLED_FILE = ["skill-coordinator.md"];

function overrideNames() {
  const contentDir = fileURLToPath(new URL("../content/", import.meta.url));
  const bundled = fs.existsSync(contentDir) ? fs.readdirSync(contentDir).filter((name) => name.endsWith(".md")) : [];
  return [...bundled, ...OVERRIDES_WITHOUT_BUNDLED_FILE, "exemptions.json"].sort();
}

function copyStateFileIntoLane(repoRoot, lanePath, name) {
  const from = path.join(repoRoot, ".current", name);
  const to = path.join(lanePath, ".current", name);
  if (!fs.existsSync(from) || lstatOrNull(to)) return {};
  if (gitTry(lanePath, ["check-ignore", "-q", "--", `.current/${name}`]).status !== 0) return {};
  try {
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to, fs.constants.COPYFILE_EXCL);
    return { copied: true };
  } catch (err) {
    if (err && err.code === "EEXIST") return {};
    return { error: err && err.message ? err.message : String(err) };
  }
}

function copyConfigAndOverridesIntoLane(repoRoot, lanePath, out, warn) {
  const config = copyStateFileIntoLane(repoRoot, lanePath, ".config.json");
  if (config.copied) {
    out.push(`agc feature start — copied .current/.config.json from the primary checkout ${LANE_SNAPSHOT_NOTE}`);
  }
  if (config.error) {
    warn.push(
      `agc feature start — warning: could not copy .current/.config.json into the lane ` +
        `(${config.error}) — the lane uses default settings until it is copied by hand`
    );
  }

  const copied = [];
  for (const name of overrideNames()) {
    const result = copyStateFileIntoLane(repoRoot, lanePath, name);
    if (result.copied) copied.push(`.current/${name}`);
    if (result.error) {
      warn.push(
        `agc feature start — warning: could not copy .current/${name} into the lane (${result.error}) — ` +
          `the lane ${name === "exemptions.json" ? "lists no exemptions" : "reads the text agc ships"} ` +
          `until it is copied by hand`
      );
    }
  }
  if (copied.length > 0) {
    out.push(`agc feature start — copied ${copied.join(", ")} from the primary checkout ${LANE_SNAPSHOT_NOTE}`);
  }
}

function bootstrapLaneEnv(repoRoot, lanePath, nmLinks) {
  const out = [];
  const warn = [...nmLinks.warn];

  const added = upsertSharedExclude(repoRoot, [
    ...LANE_EXCLUDE_RULES,
    ...nmLinks.locations.filter((loc) => loc !== ".").map((loc) => `/${loc}/node_modules`),
  ]);
  if (added.length > 0) {
    out.push(`agc feature start — added ${added.join(", ")} to the shared info/exclude`);
  }

  for (const loc of nmLinks.locations) linkLaneNodeModules(repoRoot, lanePath, loc, out, warn);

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

  copyConfigAndOverridesIntoLane(repoRoot, lanePath, out, warn);

  const claudeLocalRel = "CLAUDE.local.md";
  const primaryClaudeLocal = path.join(repoRoot, claudeLocalRel);
  const laneClaudeLocal = path.join(lanePath, claudeLocalRel);
  let primaryIsFile = false;
  try {
    primaryIsFile = fs.statSync(primaryClaudeLocal).isFile();
  } catch {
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

function readKnowledgeMode(repoRoot) {
  const declared = readDeclaredKnowledge(path.join(repoRoot, ".current", ".config.json"));
  const dirs = [...new Set(["specs", "design", "research", knowledgeTicketDir(declared.ticketDir)])];
  return { local: declared.knowledge === "local", dirs, files: [BACKLOG_REL] };
}

function isKnowledgePath(rel, mode) {
  return mode.files.includes(rel) || mode.dirs.some((d) => rel.startsWith(`${d}/`));
}

const sha256Tag = (buf) => "sha256:" + crypto.createHash("sha256").update(buf).digest("hex");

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
    }
    if (st && st.isDirectory()) walk(path.join(root, dir), dir);
  }
  for (const file of mode.files) if (lstatOrNull(path.join(root, file))) out.push(file);
  return [...new Set(out)];
}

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

function readKnowledgeBytes(abs) {
  let st;
  try {
    st = fs.statSync(abs);
  } catch {
    return lstatOrNull(abs)?.isSymbolicLink() ? "dangling" : null;
  }
  return st.isFile() ? fs.readFileSync(abs) : null;
}

function writeViaRename(abs, buf, tmpDir) {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmp = path.join(tmpDir, `.agc-seed-${process.pid}-${crypto.randomBytes(4).toString("hex")}.tmp`);
  fs.writeFileSync(tmp, buf);
  fs.renameSync(tmp, abs);
}

function knowledgeSeedJson(files) {
  const sorted = {};
  for (const rel of Object.keys(files).sort()) sorted[rel] = files[rel];
  return JSON.stringify({ version: 1, files: sorted }, null, 2) + "\n";
}

function readKnowledgeSeedFiles(seedAbs) {
  if (!lstatOrNull(seedAbs)) return {};
  const parsed = JSON.parse(fs.readFileSync(seedAbs, "utf-8"));
  if (!parsed || typeof parsed.files !== "object" || parsed.files === null || Array.isArray(parsed.files)) {
    throw new Error("no files map");
  }
  return { ...parsed.files };
}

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

function laneHooksPathWarning(repoRoot, lanePath) {
  try {
    const r = gitTry(lanePath, ["config", "--get", "core.hooksPath"]);
    if (r.status !== 0) return null;
    const value = r.stdout.replace(/\n$/, "");
    if (value === "" || value.startsWith("~") || path.isAbsolute(value)) return null;
    const isDir = (p) => {
      try {
        return fs.statSync(p).isDirectory();
      } catch {
        return false;
      }
    };
    if (isDir(path.join(lanePath, value)) || !isDir(path.join(repoRoot, value))) return null;
    return (
      `agc feature start — warning: core.hooksPath "${escapeSegmentForDisplay(value)}" is a relative path ` +
      `that the primary checkout has but the lane worktree does not — git runs NO hooks in this lane ` +
      `until it exists; recreate it inside the lane with the tool that generated it (for husky: \`npx husky\`)`
    );
  } catch {
    return null;
  }
}

async function loadTicketFile() {
  try {
    return await import(new URL("../dist/tools/ticket-file.js", import.meta.url).href);
  } catch (err) {
    throw new FeatureError(
      `agc feature: cannot load dist/tools/ticket-file.js from the agc install ` +
        `(${err && err.message ? err.message : String(err)}) — run \`npm run build\``
    );
  }
}

function ticketFieldBlockUnreadable(parsed) {
  return parsed.problems.some((p) => p.startsWith("no field block") || p.startsWith("field block is not valid YAML"));
}

async function checkDesignFilesOnBase(repoRoot, base, baseCommit) {
  const mode = readKnowledgeMode(repoRoot);
  if (mode.local) return;
  const ticketDir = knowledgeTicketDir(readDeclaredKnowledge(path.join(repoRoot, ".current", ".config.json")).ticketDir);
  const listing = gitTry(repoRoot, ["ls-tree", "-z", `${baseCommit}^{commit}`, "--", `${ticketDir}/`]);
  if (listing.status !== 0) return;
  const rels = [];
  for (const entry of listing.stdout.split("\0")) {
    const tab = entry.indexOf("\t");
    if (tab < 0) continue;
    const [, type] = entry.slice(0, tab).split(" ");
    const rel = entry.slice(tab + 1);
    if (type === "blob" && rel.endsWith(".md")) rels.push(rel);
  }
  if (rels.length === 0) return;
  const { parseTicketFile } = await loadTicketFile();
  const missing = [];
  for (const rel of rels.sort()) {
    let parsed = null;
    try {
      const text = readBlob(repoRoot, baseCommit, rel);
      if (text !== null) parsed = parseTicketFile(text);
    } catch {
      parsed = null;
    }
    if (parsed === null || ticketFieldBlockUnreadable(parsed)) {
      process.stderr.write(`warning: ${rel} at ${base} could not be parsed; its design file was not checked\n`);
      continue;
    }
    const { status, design, id } = parsed.fields;
    if (typeof design !== "string" || design === "" || design === "ignored") continue;
    if (typeof status === "string" && status === "done") continue;
    if (gitTry(repoRoot, ["cat-file", "-e", `${baseCommit}:${design}`]).status === 0) continue;
    const ticketId = typeof id === "string" && id !== "" ? id : path.posix.basename(rel, ".md");
    missing.push(`${ticketId}: ${design} not on the base`);
  }
  if (missing.length > 0) {
    throw new FeatureError(`agc feature start: ${missing.join("\n")} — nothing created`);
  }
}

async function runFeatureStart(cwd, argv) {
  const { positionals, opts } = parseFeatureArgs(argv, ["base", "path"], []);
  if (positionals.length !== 1) {
    throw usageError("agc feature start: expected exactly one <ticket-slug>");
  }
  const slug = positionals[0];

  const repoRoot = resolvePrimaryRepoRoot(cwd, "start");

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

  const lanePath =
    opts.path !== undefined
      ? path.resolve(cwd, opts.path)
      : path.join(path.dirname(repoRoot), `${path.basename(repoRoot)}-lanes`, ticketId);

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

  await checkDesignFilesOnBase(repoRoot, base, baseCommit);

  const nmLinks = await resolveNodeModulesLinks(repoRoot);

  const add = gitTry(repoRoot, ["worktree", "add", "-b", branch, lanePath, base]);
  if (add.status !== 0) {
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

  try {
    fs.writeFileSync(primaryStatusSnapshotPath(lanePath), primaryStatusBytes(repoRoot));
  } catch (err) {
    process.stderr.write(
      `agc feature start — warning: could not record the primary checkout's git status snapshot ` +
        `(${gitErrorReason(err)}) — finish will not check the primary checkout for new paths\n`
    );
  }

  const seeded = seedLaneKnowledge(repoRoot, lanePath, lanePaths, ticketId);
  for (const line of seeded.out) process.stdout.write(`${line}\n`);
  for (const line of seeded.warn) process.stderr.write(`${line}\n`);

  const lane = lanePaths.resolveCurrentLane(lanePath);
  if (lane !== ticketId) {
    process.stderr.write(
      `agc feature start — warning: lane resolved as ${lane}, expected ${ticketId}\n`
    );
  }
  process.stdout.write(`lane: ${lane}\n`);
}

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

function blockingAncestor(abs, stopAt) {
  for (let d = path.dirname(abs); d !== stopAt && d.startsWith(stopAt + path.sep); d = path.dirname(d)) {
    let st;
    try {
      st = fs.statSync(d);
    } catch {
      continue;
    }
    if (!st.isDirectory()) return d;
  }
  return null;
}

function isLaneAddedSpecRel(rel) {
  return /^specs\/[^/]+$/.test(rel) && !/^specs\/fanout-[^/]*\.md$/.test(rel);
}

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
    if (verb === "--shipped" && recorded === undefined && isLaneAddedSpecRel(rel)) continue;
    if (sha256Tag(bytes) === recorded) {
      unchanged++;
      continue;
    }
    if (verb === "--abandoned" && rel.startsWith("specs/")) continue;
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
      conflicts.push(dstAbs);
    }
  }
  if (conflicts.length > 0) {
    throw new FeatureError(
      `agc feature finish ${verb}: harvest destination already exists in the primary checkout and differs (nothing moved):\n` +
        [...new Set(conflicts)].map((p) => `  ${escapeSegmentForDisplay(p)}`).join("\n")
    );
  }
  return { copies, unchanged, verb };
}

function applyKnowledgeHarvest(h) {
  for (const c of h.copies) {
    try {
      if (c.laneAbs) writeViaRename(c.laneAbs, c.bytes, path.dirname(c.laneAbs));
      writeViaRename(c.dstAbs, c.bytes, path.dirname(c.dstAbs));
    } catch (err) {
      throw new FeatureError(
        `agc feature finish ${h.verb}: harvest of ${escapeSegmentForDisplay(c.rel)} into the primary checkout failed ` +
          `(${err && err.message ? err.message : String(err)}) — worktree and branch left in place (re-running finish is safe)`
      );
    }
    process.stdout.write(
      `agc feature finish — harvested knowledge file ${escapeSegmentForDisplay(c.rel)} -> primary ` +
        `${escapeSegmentForDisplay(c.dst)} (fs copy, not committed — the lane created or changed it)\n`
    );
  }
  if (h.unchanged > 0) {
    process.stdout.write(
      `agc feature finish — ${h.unchanged} seeded knowledge file(s) unchanged in the lane — not copied back\n`
    );
  }
}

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

function applyKnowledgeNumbering(n) {
  const { alloc, plan, lane } = n;
  printSkipped(lane, plan.skipped);
  const ids = plan.allocated.map((t) => t.id);
  if (ids.length > 0 && !n.backlogViaHarvest) atomicWriteFile(n.backlogAbs, plan.newBacklogText);
  atomicWriteFile(n.pendingAbs, newPendingText(alloc, plan));
  if (ids.length > 0) {
    process.stdout.write(
      `agc feature finish — appended ${ids.join(", ")} to ${BACKLOG_REL} in the primary checkout ` +
        `(not committed — knowledge files stay out of git)\n`
    );
  }
  printAppliedSummary(plan.allocated);
  printTargetRepoListing(lane, plan.external);
}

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

const PRIMARY_STATUS_SNAPSHOT = "agc-primary-status";

function primaryStatusSnapshotPath(lanePath) {
  return path.resolve(lanePath, git(lanePath, ["rev-parse", "--git-path", PRIMARY_STATUS_SNAPSHOT]).trim());
}

function primaryStatusBytes(repoRoot) {
  return execFileSync(
    "git",
    ["--no-optional-locks", "status", "--porcelain", "-z", "--untracked-files=all"],
    { cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"], maxBuffer: BLOB_MAX_BUFFER }
  );
}

function gitErrorReason(err) {
  const first = String(err?.stderr ?? "").trim().split("\n")[0];
  if (first) return first;
  return err && err.message ? err.message : String(err);
}

function isFinishOwnPath(p, ticketId, laneRelPrefix) {
  const segs = p.split("/");
  if (segs.length > 4 && segs[0] === ".current" && segs[1] === "history" && segs[3] === ticketId) return true;
  return laneRelPrefix !== null && p.startsWith(laneRelPrefix);
}

function warnPrimaryNewPaths({ repoRoot, lanePath, ticketId }) {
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
  process.stderr.write(
    `agc feature finish — warning: ${fresh.length} path(s) in the primary checkout's git status are new ` +
      `since agc feature start (a lane session may have written here by mistake; nothing was changed — ` +
      `check them by hand):\n` +
      fresh.map((p) => `  ${escapeSegmentForDisplay(p)}\n`).join("")
  );
}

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
    process.stderr.write(
      `agc feature finish — warning: the lane launcher's record does not say lane ${lane}'s window ${windowId} ` +
        `is closed — close that window before the worktree is removed (lane-launch --close-finished, or by hand)\n`
    );
  }
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function ticketTokenRe(ticketId) {
  return new RegExp(`(?:^|[_.-])${escapeRegExp(ticketId)}(?:[_.-]|$)`, "i");
}

function planAbandonEvidence(lanePath, ticketId) {
  const tokenRe = ticketTokenRe(ticketId);
  const trackedSet = new Set(
    git(lanePath, ["ls-files", "-z", "--", ...ABANDON_EVIDENCE_DIRS])
      .split("\0")
      .filter((p) => p.length > 0)
  );

  const reports = [];
  for (const dir of ABANDON_EVIDENCE_DIRS) {
    let entries;
    try {
      entries = fs.readdirSync(path.join(lanePath, dir), { withFileTypes: true });
    } catch {
      continue;
    }
    for (const d of entries) {
      if (!d.isFile() || !tokenRe.test(d.name)) continue;
      reports.push(`${dir}/${d.name}`);
    }
  }

  const evidence = new Set(reports);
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
  const tracked = reports.filter((p) => trackedSet.has(p)).sort();
  const dirtySet = new Set(dirty);
  const dirtyTracked = tracked.filter((p) => dirtySet.has(p));
  if (dirtyTracked.length > 0) {
    throw new FeatureError(
      `agc feature finish --abandoned: ${lanePath} has uncommitted changes to tracked ${ticketId} ` +
        `reports — commit or discard them first (nothing removed):\n` +
        dirtyTracked.map((p) => `  ${p}`).join("\n")
    );
  }
  const untrackedKept = reports
    .filter((p) => !trackedSet.has(p) && gitTry(lanePath, ["check-ignore", "-q", "--", p]).status === 1)
    .sort();
  return { tracked, untrackedKept };
}

function applyAbandonEvidence({ lanePath, ticketId, branch, reports, specs }) {
  const removal = { reports: reports.tracked, specs };
  const rels = [...removal.reports, ...removal.specs];
  if (rels.length === 0) return;
  const failed =
    `agc feature finish --abandoned: removing the tracked ${removalWhat(removal)} of ${ticketId} on ${branch} ` +
    `failed — files restored, nothing removed; worktree left in place`;
  if (!gitRmReports(lanePath, rels)) throw new FeatureError(failed);
  const staged = git(lanePath, ["diff", "--cached", "--name-only", "-z"]);
  if (!staged.split("\0").some((p) => p.length > 0)) return;
  const c = gitTry(lanePath, ["commit", "-m", `chore(lane): abandon ${ticketId} — reports and specs removed`]);
  if (c.status !== 0) {
    restoreReportRemoval(lanePath, rels);
    process.stderr.write(c.stderr);
    throw new FeatureError(failed);
  }
  printReportRemoval(ticketId, branch, removal);
  process.stdout.write(`agc feature finish — committed the report and spec removal on ${branch}\n`);
}

function planAbandonCurrentHarvest({ lanePaths, lanePath, ticketId, branch, now }) {
  const laneRel = path.posix.join(".current", ticketId);
  const laneAbs = path.join(lanePath, ".current", ticketId);
  let st;
  try {
    st = fs.statSync(laneAbs);
  } catch {
    return null;
  }
  if (!st.isDirectory()) return null;
  if (isSafelyLinkedOutside(lanePath, laneAbs)) return null;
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
    throw new FeatureError(
      `agc feature finish --abandoned: .current/history/${bucket}/${ticketId}/ already exists in the ` +
        `primary checkout and is not a directory — move it aside first (nothing moved, worktree left in place)`
    );
  }
  if (ignored !== null) {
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
    srcAbs: fs.realpathSync(laneAbs),
    sourceIgnored: gitTry(lanePath, ["check-ignore", "-q", "--", laneRel]).status === 0,
  };
}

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

function executeAbandonCurrentHarvest(harvest, preserve) {
  const { ticketId, branch, bucket, histAbs, srcAbs, sourceIgnored } = harvest;
  if (harvest.files !== undefined) {
    const histRel = path.posix.join(".current", "history", bucket, ticketId);
    copyLaneIgnoredFiles({
      files: harvest.files,
      preserve,
      fail: ignoredCopyFail("--abandoned", ticketId, histRel),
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
    setAsideCollidingHistoryLinks(srcAbs, histAbs, asides);
    fs.cpSync(srcAbs, histAbs, { recursive: true, force: true, errorOnExist: false });
    if (derefPending) materializeFindingsCopy(preserve.dstAbs, preserve.bytes);
  } catch (err) {
    for (const { orig, aside } of asides.reverse()) {
      if (lstatOrNull(aside) === null) continue;
      try {
        fs.renameSync(aside, orig);
      } catch {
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
    }
  }
  const reason = sourceIgnored
    ? `the source path is git-ignored in this workspace`
    : `this lane never committed .current/${ticketId}/ on ${branch}, so there was nothing durable to keep`;
  process.stdout.write(
    `agc feature finish — harvested untracked .current/${ticketId}/ into .current/history/${bucket}/${ticketId}/ ` +
      `(fs copy, not committed — ${reason}; if your .gitignore ` +
      `does not also cover .current/history/, this copy will show up as untracked in \`git status\` here)\n`
  );
}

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

const MAILBOX_MESSAGE_FILES = new Set(["to-integrator.md", "to-lane.md"]);
const MAILBOX_WATCH_LOCK_RE = /^\..+\.watch-lock$/;

function isMailboxPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return Boolean(err) && err.code === "EPERM";
  }
}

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

const BACKLOG_REL = "docs/backlog.md";
const BLOB_MAX_BUFFER = 256 * 1024 * 1024;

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

function readBlob(cwd, rev, rel) {
  if (gitTry(cwd, ["cat-file", "-e", `${rev}:${rel}`]).status !== 0) return null;
  return execFileSync("git", ["show", `${rev}:${rel}`], {
    cwd,
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: BLOB_MAX_BUFFER,
  });
}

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
    const row = prov.get(entry.laneLocalId);
    if (row !== undefined) skipped.set(entry.laneLocalId, row);
    else if (entry.targetRepo !== undefined) external.push(entry);
    else toAllocate.push(entry);
  }
  let allocated = [];
  if (toAllocate.length > 0) {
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
    if (type !== "blob") continue;
    if (tokenRe.test(rel.slice(rel.indexOf("/") + 1))) rels.push(rel);
  }
  return rels.sort();
}

function planLaneReportRemoval({ repoRoot, base, branch, baseSha }) {
  if (baseSha === "unknown") return [];
  const dirs = ABANDON_EVIDENCE_DIRS.map((d) => `${d}/`);
  const log = gitTry(repoRoot, [
    "log", "--first-parent", "--no-merges", "--diff-filter=A", "--name-only", "--format=", "-z",
    `${baseSha}..refs/heads/${branch}`, "--", ...dirs,
  ]);
  if (log.status !== 0) return [];
  const firstLevel = (rel) => {
    const slash = rel.indexOf("/");
    return slash > 0 && ABANDON_EVIDENCE_DIRS.includes(rel.slice(0, slash)) && !rel.includes("/", slash + 1);
  };
  const added = new Set(log.stdout.split("\0").map((p) => p.trim()).filter(firstLevel));
  if (added.size === 0) return [];
  const out = git(repoRoot, ["ls-tree", "-z", `${base}^{commit}`, "--", ...dirs]);
  const rels = [];
  for (const entry of out.split("\0")) {
    const tab = entry.indexOf("\t");
    if (tab < 0) continue;
    const [, type] = entry.slice(0, tab).split(" ");
    const rel = entry.slice(tab + 1);
    if (type === "blob" && added.has(rel)) rels.push(rel);
  }
  return rels.sort();
}

function unionRels(a, b) {
  return [...new Set([...a, ...b])].sort();
}

function planLaneSpecRemoval({ repoRoot, base, branch, baseSha }) {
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

function restoreReportRemoval(repoRoot, removal) {
  gitTry(repoRoot, ["--literal-pathspecs", "checkout", "HEAD", "--", ...removal]);
}

function gitRmReports(repoRoot, removal) {
  const rm = gitTry(repoRoot, ["--literal-pathspecs", "rm", "--quiet", "--", ...removal]);
  if (rm.status === 0) return true;
  restoreReportRemoval(repoRoot, removal);
  process.stderr.write(rm.stderr);
  return false;
}

function removalWhat(removal) {
  if (removal.specs.length === 0) return "reports";
  return removal.reports.length === 0 ? "specs" : "reports and specs";
}

function commitReportRemoval({ repoRoot, base, ticketId, removal }) {
  const rels = [...removal.reports, ...removal.specs];
  if (rels.length === 0) return;
  const what = removalWhat(removal);
  const failed = `agc feature finish --shipped: removing the tracked ${what} of ${ticketId} on ${base} failed — ${what} restored, nothing removed`;
  if (!gitRmReports(repoRoot, rels)) throw new FeatureError(failed);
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
    ...plan.external.map((e) => e.laneLocalId),
  ]);
}

async function planPendingOnShipped({ lanePaths, repoRoot, base, lane }) {
  const pendingRel = path.posix.join(".current", lane, lanePaths.laneFile("pendingTickets").filename);
  const pendingText = readBlob(repoRoot, base, pendingRel);
  if (pendingText === null) return null;
  const alloc = await loadTicketAllocation();
  const plan = planPendingApply({
    alloc, repoRoot, pendingText, revLabel: base, base, lane, pendingRel, verb: "--shipped",
  });
  if (plan === null) return null;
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
      ...(plan.allocated.length > 0 ? [{ abs: backlogAbs, text: plan.backlogText }] : []),
      { abs: pendingAbs, text: plan.pendingText },
    ],
    `agc feature finish --shipped: git commit on ${base} failed — ` +
      `${rels.includes(BACKLOG_REL) ? `${BACKLOG_REL} and ` : ""}${pendingRel} restored; ` +
      `nothing applied, nothing removed`
  );
  printAppliedSummary(plan.allocated);
  printTargetRepoListing(lane, plan.external);
}

function displayField(s) {
  return escapeSegmentForDisplay(String(s).replace(/\s+/g, " ").trim());
}

function fileHasBytes(abs, buf) {
  try {
    const st = fs.lstatSync(abs);
    if (!st.isFile() || st.size !== buf.length) return false;
    return fs.readFileSync(abs).equals(buf);
  } catch {
    return false;
  }
}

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

function shippedFindingsTarget({ close, findings, repoRoot }) {
  if (close.alreadyClosed) {
    if (close.hist === null) {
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

function planFindingsPreserve({ findings, target, verb }) {
  const dstAbs = path.join(target.histAbs, findings.filename);
  const dstRel = path.posix.join(target.histRel, findings.filename);
  const n = findings.entries.length;
  if (
    target.carryAbs !== null &&
    lstatOrNull(target.carryAbs) !== null &&
    !fileHasBytes(target.carryAbs, findings.bytes)
  ) {
    throw new FeatureError(
      `agc feature finish --shipped: the primary checkout's untracked ${findings.pendingRel} differs ` +
        `from the lane's copy (${n} unallocated finding(s)), and the lane close would carry it into ` +
        `${target.histRel}/ — move it aside first (nothing applied, nothing removed)`
    );
  }
  if (!target.covered) {
    if (lstatOrNull(dstAbs) !== null && !fileHasBytes(dstAbs, findings.bytes)) {
      throw new FeatureError(
        `agc feature finish ${verb}: ${dstRel} already exists in the primary checkout and differs from ` +
          `the lane's ${findings.pendingRel} (${n} unallocated finding(s)) — move it aside first ` +
          `(nothing applied, nothing removed)`
      );
    }
  }
  return { ...findings, dstAbs, dstRel, verb, covered: target.covered };
}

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

function executeFindingsPreserve(p) {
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
    try {
      materializeFindingsCopy(p.dstAbs, p.bytes);
    } catch (err) {
      throw fail(msg(err));
    }
  }
  if (!fileHasBytes(p.dstAbs, p.bytes)) throw fail("a different file is already there");
  process.stderr.write(formatUnallocatedWarning(p));
}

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

function printTargetRepoListing(lane, external) {
  for (const e of external) {
    process.stderr.write(
      `agc feature finish — ${lane}/${displayField(e.laneLocalId)} "${displayField(e.title)}" names ` +
        `target_repo ${displayField(e.targetRepo)}: not allocated here, archived under ## Applied — ` +
        `needs a human ruling (file it in that repo)\n`
    );
  }
}

const TASKS_REL = "tasks.md";
const CLOSED_LANES_HEADING = "## Closed Lanes";
const CLOSED_LANES_HEADING_RE = /^##\s+Closed Lanes\s*$/;
const SECTION_OR_TITLE_RE = /^#{1,2}\s/;
const TASKS_MOVED_LANE_RE = /^<!-- tasks_moved: lane=([A-Za-z0-9_-]+) /;
const BASE_SHA_RE = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;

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

function laneIgnoredStateFiles(lanePaths, lanePath, laneRel, verb = "--shipped") {
  const baseShaRel = path.posix.join(laneRel, lanePaths.laneFile("baseSha").filename);
  const r = gitTry(lanePath, ["ls-files", "-z", "--others", "--ignored", "--exclude-standard", "--", laneRel]);
  if (r.status !== 0) {
    process.stderr.write(r.stderr);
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

function planLaneClose({ lanePaths, repoRoot, lanePath, ticketId, branch, pr, now }) {
  const tasksAbs = path.join(repoRoot, TASKS_REL);
  const tasksText = readFileOrNull(tasksAbs);
  const laneRel = path.posix.join(".current", ticketId);
  if (tasksText !== null && hasClosedLanePointer(tasksText, ticketId, branch)) {
    const atRisk = laneIgnoredStateFiles(lanePaths, lanePath, laneRel);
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
    sourceIgnored: gitTry(repoRoot, ["check-ignore", "-q", "--", laneRel]).status === 0,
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

function missingDirs(dir, stopAt) {
  const out = [];
  for (let d = dir; d !== stopAt && d.startsWith(stopAt) && !lstatOrNull(d); d = path.dirname(d)) {
    out.push(d);
  }
  return out;
}

const CLOSE_NOT_APPLIED =
  "lane close not applied, worktree and branch left in place (re-running finish is safe)";

function executeLaneClose({ repoRoot, base, close, removal = { reports: [], specs: [] } }) {
  const {
    ticketId, tracked, harvestSrc, sourceIgnored, tasksIgnored, laneRel, histRel, histAbs, bucket, tasksAbs, tasksText,
  } = close;
  const createdDirs = missingDirs(path.dirname(histAbs), path.join(repoRoot, ".current"));
  const out = [];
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

  const rels = [...(tasksIgnored ? [] : [TASKS_REL]), ...(tracked ? [laneRel, histRel] : [])];
  if (rels.length === 0) {
    out.push(
      `agc feature finish — lane ${ticketId} closed with no primary commit (nothing here is git-tracked: ` +
        `${TASKS_REL} and .current/${ticketId}/ are both git-ignored) — the fs-only writes above are ` +
        `this lane's only durable record\n`
    );
    process.stdout.write(out.join(""));
    return { reportsCommitted: false };
  }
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

function executeHarvestRefresh({ ticketId, refresh, preserve }) {
  copyLaneIgnoredFiles({
    files: refresh.files,
    preserve,
    fail: (reason) =>
      `agc feature finish --shipped: re-harvest of .current/${ticketId}/ into ${refresh.histRel}/ failed ` +
      `(${reason}) — worktree and branch left in place (re-running finish is safe)`,
    head:
      `agc feature finish — lane ${ticketId} was already closed, but ${refresh.files.length} git-ignored ` +
      `file(s) under .current/${ticketId}/ changed since its history copy; re-harvested into ` +
      `${refresh.histRel}/ before removing the worktree:\n`,
  });
}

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

function ignoredCopyFail(verb, ticketId, histRel) {
  return (reason) =>
    `agc feature finish ${verb}: copy of git-ignored .current/${ticketId}/ files into ${histRel}/ failed ` +
    `(${reason}) — worktree and branch left in place (re-running finish is safe)`;
}

function executeShippedIgnoredCopy({ close, preserve }) {
  const { ticketId, histRel, ignoredCopy } = close;
  if (ignoredCopy.length === 0) return;
  copyLaneIgnoredFiles({
    files: ignoredCopy,
    preserve,
    fail: ignoredCopyFail("--shipped", ticketId, histRel),
    head:
      `agc feature finish — copied ${ignoredCopy.length} git-ignored file(s) under .current/${ticketId}/ ` +
      `into ${histRel}/ (fs copy, not committed — git mv carries tracked files only):\n`,
  });
}

async function applyPendingOnAbandoned({ lanePaths, repoRoot, lanePath, branch, base, lane, ticketId }) {
  const pendingRel = path.posix.join(".current", lane, lanePaths.laneFile("pendingTickets").filename);
  const branchRef = `refs/heads/${branch}`;
  const pendingText = readBlob(repoRoot, branchRef, pendingRel);
  if (pendingText === null) return null;
  resolveBaseCommit(repoRoot, base, "finish");
  const alloc = await loadTicketAllocation();
  const plan = planPendingApply({
    alloc, repoRoot, pendingText, revLabel: branch, base, lane, pendingRel, verb: "--abandoned",
  });
  if (plan === null) return null;
  const reports = planAbandonEvidence(lanePath, ticketId);
  const onBase = plan.toAllocate.length > 0;
  if (onBase) assertPrimaryWritable(repoRoot, base, [BACKLOG_REL, pendingRel], "--abandoned");

  printSkipped(lane, plan.skipped);
  const ids = plan.allocated.map((t) => t.id);
  if (onBase) {
    const backlogAbs = path.join(repoRoot, BACKLOG_REL);
    atomicWriteFile(backlogAbs, plan.newBacklogText);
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
  return reports;
}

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
  if (opts.pr !== undefined) {
    if (!/^\d+$/.test(opts.pr)) {
      throw usageError(`agc feature finish: invalid --pr ${JSON.stringify(opts.pr)} (expected a number)`);
    }
    if (!opts.shipped) {
      throw usageError("agc feature finish: --pr applies only to --shipped");
    }
  }

  const repoRoot = resolvePrimaryRepoRoot(cwd, "finish");

  const lanePaths = await loadLanePaths();
  const raw = positionals[0];
  const ticketId = raw.toLowerCase();
  if (raw !== raw.trim() || lanePaths.resolveLaneName(raw) !== ticketId) {
    throw usageError(
      `agc feature finish: ${JSON.stringify(raw)} is not a bare ticket id (expected e.g. e73)`
    );
  }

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
  warnPrimaryNewPaths({ repoRoot, lanePath, ticketId });
  warnOpenLaneWindows(repoRoot, ticketId);
  const knowledge = readKnowledgeMode(repoRoot);

  if (opts.shipped) {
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
    const pending = await planPendingOnShipped({ lanePaths, repoRoot, base, lane: ticketId });
    const close = planLaneClose({
      lanePaths, repoRoot, lanePath, ticketId, branch, pr: opts.pr ?? "none", now: new Date(),
    });
    const knowledgeHarvest = planKnowledgeHarvest({
      knowledge, repoRoot, lanePath, lanePaths, ticketId, verb: "--shipped",
    });
    const findings = await readUnallocatedFindings({
      lanePaths, repoRoot, lanePath, lane: ticketId, revs: [base, `refs/heads/${branch}`], revLabel: base,
    });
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
    const baseSha = readLaneBaseSha(lanePaths, lanePath, ticketId);
    const specPlan = planLaneSpecRemoval({ repoRoot, base, branch, baseSha });
    const removal = {
      reports: unionRels(
        planShippedReportRemoval(repoRoot, base, ticketId),
        planLaneReportRemoval({ repoRoot, base, branch, baseSha })
      ),
      specs: specPlan.rels,
    };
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
      process.stdout.write(
        `agc feature finish — no spec removed: the fork point of lane ${ticketId} is unknown ` +
          `(no .current/${ticketId}/base-sha record)\n`
      );
    }
    if (preserve) executeFindingsPreserve(preserve);
    removeWorktreeNoForce(repoRoot, lanePath);
    process.stdout.write(`agc feature finish — removed worktree ${lanePath}\n`);
    removeLaneMailbox(lanePath, ticketId);
    const del = gitTry(repoRoot, ["branch", "-d", branch]);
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

  const now = new Date();
  const currentHarvest = planAbandonCurrentHarvest({
    lanePaths, lanePath, ticketId, branch, now,
  });
  const baseSha = readLaneBaseSha(lanePaths, lanePath, ticketId);
  const specPlan = planLaneSpecRemoval({ repoRoot, base: `refs/heads/${branch}`, branch, baseSha });
  const laneReports = planLaneReportRemoval({ repoRoot, base: `refs/heads/${branch}`, branch, baseSha });
  const knowledgeHarvest = planKnowledgeHarvest({
    knowledge, repoRoot, lanePath, lanePaths, ticketId, verb: "--abandoned",
  });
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
  const plannedReports = await applyPendingOnAbandoned({
    lanePaths,
    repoRoot,
    lanePath,
    branch,
    base: opts.base ?? "main",
    lane: ticketId,
    ticketId,
  });
  const named = plannedReports ?? planAbandonEvidence(lanePath, ticketId);
  const reports = { ...named, tracked: unionRels(named.tracked, laneReports) };
  applyAbandonEvidence({ lanePath, ticketId, branch, reports, specs: specPlan.rels });
  if (specPlan.unknown) {
    process.stdout.write(
      `agc feature finish — no spec removed: the fork point of lane ${ticketId} is unknown ` +
        `(no .current/${ticketId}/base-sha record)\n`
    );
  }
  const hint =
    reports.untrackedKept.length > 0
      ? `untracked report(s) git does not ignore stay in the worktree: ${reports.untrackedKept.join(", ")} — ` +
        `git add + commit them in the lane and re-run, or remove the worktree by hand`
      : null;
  if (knowledgeHarvest) applyKnowledgeHarvest(knowledgeHarvest);
  if (numbering) applyKnowledgeNumbering(numbering);
  if (currentHarvest !== null) executeAbandonCurrentHarvest(currentHarvest, preserve);
  if (preserve) executeFindingsPreserve(preserve);
  removeWorktreeNoForce(repoRoot, lanePath, hint);
  process.stdout.write(`agc feature finish — removed worktree ${lanePath}\n`);
  removeLaneMailbox(lanePath, ticketId);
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

const STR_USAGE_EJECT =
  "  eject [--yes] [--purge-knowledge]\n" +
  "          Print (default) or execute (--yes) the removal plan for agc's own\n" +
  "          runtime artifacts, process evidence, and host traces. --purge-knowledge\n" +
  "          additionally offers to remove design/, specs/ and docs/backlog.md (never\n" +
  "          by default). Never interactive. See docs/install.md in agc's repository.\n";

const KNOWLEDGE_RULES = ["/design/", "/specs/", `/${BACKLOG_REL}`];

const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/;
const STR_EJECT_CONTROL_CHAR_NOTE =
  "note: one or more of the path(s) above contain a control character and cannot be pasted into a command safely — remove it by hand.";

function parseEjectArgs(argv) {
  const opts = { yes: false, purgeKnowledge: false };
  for (const a of argv) {
    if (a === "--yes") opts.yes = true;
    else if (a === "--purge-knowledge") opts.purgeKnowledge = true;
    else throw usageError(`agc eject: unknown option ${a}`);
  }
  return opts;
}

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

function workspaceDisplay(workspace, rel) {
  return workspace.prefix === "" ? rel : `${workspace.prefix}/${rel}`;
}

function isWorkspaceFileTracked(ctx, rel) {
  if (ctx.repoRoot === null) return false;
  const target = workspaceDisplay(ctx.workspace, rel);
  return trackedArtifactPaths(ctx.repoRoot, [{ display: target, target }]).length > 0;
}

function claudeBlockRemoval(abs) {
  if (!fs.existsSync(abs)) return null;
  const existing = fs.readFileSync(abs, "utf-8");
  const beginIdx = existing.indexOf(CLAUDE_BEGIN);
  const endIdx = existing.indexOf(CLAUDE_END);
  if (beginIdx === -1 || endIdx === -1 || endIdx < beginIdx) return { rest: null };
  return { rest: existing.slice(0, beginIdx) + existing.slice(endIdx + CLAUDE_END.length) };
}

function localAdapterFileSurvivesEject(ctx) {
  const removal = claudeBlockRemoval(path.join(ctx.cwd, ADAPTER_PLACEMENTS.local));
  return removal !== null && (removal.rest === null || removal.rest.trim() !== "");
}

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
    if (declared === "local" && tracked.some((p) => !p.knowledge)) {
      header.push("  note: local mode was not in effect for the tracked path(s) listed below");
    }
  }
  if (entries.some((e) => e.untrackedDelete)) {
    header.push("  untracked paths marked DELETE have no git recovery — once deleted they are gone");
  }
  process.stdout.write(header.join("\n") + "\n");

  for (const e of entries) {
    if (yes && e.apply !== null) e.apply();
    process.stdout.write(`${e.line(yes)}\n`);
  }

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

const STR_USAGE_CONDUCTOR =
  "  conductor        run the conductor's script with the arguments that follow, passed on unchanged\n";

async function runConductorCommand(cwd, argv) {
  let conductor;
  try {
    conductor = await import(new URL("../dist/tools/conductor.js", import.meta.url).href);
  } catch (err) {
    const why = err && err.message ? err.message : String(err);
    throw new FeatureError(
      `agc conductor: cannot load dist/tools/conductor.js from the agc install ` +
        `(${why.split("\n")[0]}) — run \`npm run build\``
    );
  }
  return conductor.runConductorCli(argv, conductor.createConductorHostDeps(), cwd);
}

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
  case "conductor":
    runConductorCommand(process.cwd(), process.argv.slice(3)).then(
      (code) => {
        process.exitCode = code;
      },
      (err) => {
        const msg = err && err.message ? err.message : String(err);
        process.stderr.write(err instanceof FeatureError ? `${msg}\n` : `agc conductor: ${msg}\n`);
        process.exit(err instanceof FeatureError ? err.exitCode : 1);
      }
    );
    break;
  case "check":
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
    process.stderr.write(STR_USAGE + STR_USAGE_FEATURE + STR_USAGE_EJECT + STR_USAGE_CONDUCTOR);
    process.exit(sub === undefined ? 1 : 2);
}
