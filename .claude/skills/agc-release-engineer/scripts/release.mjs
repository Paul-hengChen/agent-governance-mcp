#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as path from "node:path";
import * as os from "node:os";
import { GH_LOOKUP_ATTEMPTS, GH_LOOKUP_RETRY_SECONDS, ghVersionProblem, isPrNotFound } from "./gh-compat.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");
const VERIFY_RELEASE = ".claude/skills/agc-release-engineer/scripts/verify-release.mjs";
const PHASE_OF = { s: "start", p: "prepare", u: "publish" };

export const EXIT_CLASSES = Object.freeze([
  [1, "INTERNAL", "spu"], [2, "USAGE", "spu"], [10, "WRONG_BRANCH", "spu"], [11, "STALE_BASE", "p"],
  [12, "VERSION_INCOHERENT", "sp"], [13, "UNRELATED_CHANGES", "p"], [14, "GH_UNAVAILABLE", "spu"],
  [21, "DRIFT_BASELINE", "p"], [22, "DONE_MARK", "sp"],
  [23, "BOOKKEEPING_CHECK", "p"], [24, "ADAPTER_STAMP", "p"], [30, "STAGING_INCOMPLETE", "p"],
  [31, "CHANGELOG_CITATION", "p"], [32, "SPEC_REQUIRE", "p"], [33, "SPEC_UNCLASSIFIABLE", "p"],
  [34, "PUSH_REJECTED", "pu"], [35, "MUTATION_FAILED", "spu"], [40, "TAG_EXISTS", "u"],
  [41, "CI_GATE_FAILED", "u"], [42, "PR_CANNOT_MERGE", "u"], [43, "MERGE_WAIT_TIMEOUT", "u"],
  [44, "MAIN_DIVERGED", "su"], [45, "SELF_CHECK_FAILED", "u"], [51, "LANE_UNRESOLVED", "s"],
  [60, "PRECONDITION_NOT_PASS", "s"], [63, "PREFLIGHT_CI_RED", "s"], [64, "RELEASE_BRANCH_EXISTS", "s"], [70, "CHANGELOG_ENTRY_MISSING", "s"],
  [71, "LOCKFILE_DRIFT", "s"], [72, "BUILD_FAILED", "s"], [73, "TEST_FAILED", "s"], [74, "AUDIT_FAILED", "s"],
  [75, "ADVISORY_UNDISPOSED", "s"],
].map(([code, id, ph]) => Object.freeze({ code, id, phases: Object.freeze([...ph].map((k) => PHASE_OF[k])) })));
export const RUNNER_PHASES = Object.freeze(["start"]);

export class ReleaseStop extends Error {
  constructor(classId, detail) {
    const row = EXIT_CLASSES.find((c) => c.id === classId) ?? EXIT_CLASSES[0];
    const text = String(detail ?? "").replace(/\s*[\r\n]+\s*/g, " ").trim();
    super(`${row.id}: ${text}`);
    Object.assign(this, { classId: row.id, code: row.code, detail: text });
  }
}

export const STAGE_PATHS = Object.freeze({
  featureDirs: Object.freeze(("lib/ tools/ schema/ guards/ gates/ prompts/ bin/ transport/ scripts/ content/ templates/"
    + " specs/ test/ qa_reports/ review_reports/ docs/ research/ .github/").split(" ")),
  metadataPaths: Object.freeze(("tsconfig.json package.json package-lock.json index.ts CHANGELOG.md README.md CONTRIBUTING.md"
    + " dist/ .current/.config.json docs/backlog.md tasks.md .current/_primary/tasks.md CLAUDE.md AGENTS.md .antigravityrules").split(" ")),
});

const STAGE_MEMBERS = Object.freeze([...STAGE_PATHS.featureDirs, ...STAGE_PATHS.metadataPaths]);
const STAGE_FILES = Object.freeze(STAGE_MEMBERS.filter((m) => !m.endsWith("/")));
const under = (p, member) => (member.endsWith("/") ? p.startsWith(member) : p === member);

const SEMVER = /^\d+\.\d+\.\d+$/, TAG = /^v\d+\.\d+\.\d+$/, REL = /^release\/[A-Za-z0-9._-]+$/;
const any = () => true;
const exact = (...want) => (a) => a.length === want.length + 1
  && want.every((w, i) => (w instanceof RegExp ? w.test(a[i + 1]) : w === a[i + 1]));
const either = (...ms) => (a, ctx) => ms.some((m) => m(a, ctx));
const rule = (cmd, verb, mutates, text, match) => Object.freeze({ cmd, verb, mutates, rule: text, match });
const reads = (cmd, verbs) => verbs.map((v) => rule(cmd, v, false, `${v} (read-only)`, any));

export const ALLOWED = Object.freeze([
  rule("git", "add", true, "add -- <paths> | add --update -- <paths>",
    (a) => (a[1] === "--" && a.length > 2) || (a[1] === "--update" && a[2] === "--" && a.length > 3)),
  rule("git", "commit", true, "commit -F <file> | -m <msg>, never --amend", either(exact("-F", /./), exact("-m", /./))),
  rule("git", "tag", true, "tag -a vX.Y.Z -m <msg>", exact("-a", TAG, "-m", /./)),
  rule("git", "push", true, "push -u origin release/* | push origin vX.Y.Z", either(exact("-u", "origin", REL), exact("origin", TAG))),
  rule("git", "switch", true, "switch -c release/* | switch main", either(exact("-c", REL), exact("main"))),
  rule("git", "branch", true, "branch -d release/*", exact("-d", REL)),
  rule("git", "pull", true, "-c pull.rebase=false pull --ff-only, on main only", (a, ctx) => ctx.branch === "main" && exact("--ff-only")(a)),
  rule("git", "fetch", true, "fetch origin; recorded, not run, under --dry-run", exact("origin")),
  ...reads("git", ["diff", "log", "status", "show", "ls-tree", "ls-files", "rev-parse", "rev-list", "describe", "ls-remote"]),
  ...reads("gh", ["auth status", "release view", "pr view", "run list", "run view"]),
  rule("gh", "--version", false, "--version, no other argument (read-only)", exact()),
  rule("gh", "pr create", true, "pr create --base main", (a) => a.includes("--base") && a[a.indexOf("--base") + 1] === "main"),
  rule("gh", "pr merge", true, "pr merge <n> --auto --merge", exact(/^\d+$/, "--auto", "--merge")),
  rule("gh", "release create", true, "release create vX.Y.Z", (a) => TAG.test(a[1] ?? "")),
  ...["scripts/check-version.mjs", "scripts/check-bookkeeping.mjs"].map((s) => rule("node", s, false, "no arguments", exact())),
  rule("node", "scripts/check-transitions-sync.mjs", false, "no arguments", exact()),
  rule("node", VERIFY_RELEASE, false, "--ci-check [--strict --sha <sha>] | vX.Y.Z",
    either(exact("--ci-check"), exact("--ci-check", "--strict", "--sha", /^[0-9a-f]{40}([0-9a-f]{24})?$/), exact(TAG))),
  rule("node", "bin/agc-init.mjs", false, "check", exact("check")),
  rule("npm", "install", true, "install --package-lock-only", exact("--package-lock-only")),
  rule("npm", "test", false, "test, no arguments; always deferred", exact()),
  rule("npm", "audit", false, "audit --audit-level=high --json", exact("--audit-level=high", "--json")),
  rule("npx", "tsc", false, "tsc, no arguments; always deferred", exact()),
]);

const REFUSED_VERBS = new Set(["reset", "rebase", "clean", "checkout", "stash", "update-ref", "merge"]);
const REFUSED_FLAGS = new Set(["-f", "-D", "-d", "--delete", "--squash", "--rebase", "--admin", "--amend"]);
const VALUE_FLAGS = new Set(["-m", "-F", "--title", "--body", "--notes"]);
const splitVerb = (cmd, args) => (cmd === "gh" ? (args[0] === "--version" ? [args[0], args] : [`${args[0]} ${args[1]}`, args.slice(1)])
  : cmd === "git" && args[0] === "-c" ? [args[1] === "pull.rebase=false" ? args[2] : null, args.slice(2)] : [args[0], args]);
const ruleFor = (cmd, args) => ALLOWED.find((r) => r.cmd === cmd && r.verb === splitVerb(cmd, args)[0]);
export function isAllowed(cmd, args, { branch } = {}) {
  if (!Array.isArray(args) || args.length === 0 || !args.every((a) => typeof a === "string")) return false;
  const [verb, rest] = splitVerb(cmd, args);
  if (cmd === "git" && REFUSED_VERBS.has(verb)) return false;
  for (let i = 1; i < rest.length; i++) {
    const a = rest[i];
    if (VALUE_FLAGS.has(rest[i - 1])) continue;
    if (a.startsWith("--force") || (REFUSED_FLAGS.has(a) && !(verb === "branch" && a === "-d"))) return false;
    if (cmd === "git" && verb === "push" && (a === "main" || a.includes(":"))) return false;
  }
  const entry = ruleFor(cmd, args);
  return Boolean(entry && entry.match(rest, { branch }));
}
function assertAllowed(cmd, args, kind, branch) {
  if (isAllowed(cmd, args, { branch }) && ruleFor(cmd, args).mutates === (kind === "mutate")) return;
  throw new ReleaseStop("INTERNAL", `runner refused ${cmd} ${show(args ?? [])} as ${kind} — not on the allow-list`);
}
const show = (args) => args.map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(" ");
const writer = (stream) => (s) => stream.write(s);

const SCRUBBED = (k) => k === "GH_TOKEN" || k === "GITHUB_TOKEN" || k.startsWith("AGC_");
function childEnv(base, overlay, cmd) {
  const scrub = cmd === "npm" || cmd === "npx";
  if (!overlay && !scrub) return base;
  const env = { ...base, ...overlay };
  if (scrub) for (const k of Object.keys(env)) if (SCRUBBED(k)) delete env[k];
  return env;
}

export function createRunner({ root = ROOT, dryRun = false, spawn = spawnSync, env = process.env, out, err } = {}) {
  const [say, warn] = [out ?? writer(process.stdout), err ?? writer(process.stderr)];
  const inside = (rel) => {
    const abs = path.resolve(root, rel), r = path.relative(root, abs);
    if (path.isAbsolute(rel) || r === "" || r.startsWith("..")) throw new ReleaseStop("INTERNAL", `runner refused a path outside the repository: ${rel}`);
    return abs;
  };
  const exec = (cmd, args, step, kind, overlay) => {
    runner.actions.push({ step, kind, cmd, args: [...args], executed: true });
    say(`release: [${step}] $ ${cmd} ${show(args)}\n`);
    const [bin, argv] = cmd === "node" ? [process.execPath, [path.join(root, args[0]), ...args.slice(1)]] : [cmd, args];
    const res = spawn(bin, argv, { cwd: root, env: childEnv(env, overlay, cmd), encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 });
    const result = { status: res.status ?? -1, stdout: res.stdout ?? "", stderr: res.error ? String(res.error.message) : res.stderr ?? "" };
    if (result.stdout) say(result.stdout.replace(/\0/g, "\n").replace(/\n?$/, "\n"));
    if (result.stderr) warn(result.stderr.replace(/\n?$/, "\n"));
    return result;
  };
  const record = (action, text) => (runner.actions.push({ ...action, executed: !dryRun }), say(`release: ${dryRun ? "DRY-RUN " : ""}[${action.step}] ${text}\n`));
  const fsAct = (op, step, rel, run) => (record({ step, kind: "fs", op, path: rel }, `${op} ${rel}`), dryRun || run());
  const runner = {
    actions: [], branch: null, dryRun, root,
    read(cmd, args, { step, env: overlay }) { assertAllowed(cmd, args, "read", runner.branch); return exec(cmd, args, step, "read", overlay); },
    mutate(cmd, args, { step }) {
      assertAllowed(cmd, args, "mutate", runner.branch);
      if (dryRun) record({ step, kind: "mutate", cmd, args: [...args] }, `${cmd} ${show(args)}`);
      const res = dryRun ? { status: 0, stdout: "", stderr: "" } : exec(cmd, args, step, "mutate");
      if (cmd === "git" && args[0] === "switch" && res.status === 0) runner.branch = args[args.length - 1];
      return res;
    },
    deferred(cmd, args, { step, env: overlay }) {
      assertAllowed(cmd, args, "read", runner.branch);
      return dryRun ? (record({ step, kind: "deferred", cmd, args: [...args] }, `${cmd} ${show(args)}`), null) : exec(cmd, args, step, "deferred", overlay);
    },
    writeFile(rel, content, { step }) { const abs = inside(rel); fsAct("write", step, rel, () => writeFileSync(abs, content)); },
    mkdir(rel, { step }) { const abs = inside(rel); fsAct("mkdir", step, rel, () => mkdirSync(abs, { recursive: true })); },
    remove(rel, { step }) { const abs = inside(rel); fsAct("remove", step, rel, () => rmSync(abs)); },
  };
  return runner;
}

const USAGE_TEXT = `Usage:
  node .claude/skills/agc-release-engineer/scripts/release.mjs start   --bump <patch|minor|major> --tickets <E1[,E2…]|none> --work-dir <dir> [--dry-run]
  node .claude/skills/agc-release-engineer/scripts/release.mjs prepare --version X.Y.Z --state <file> --tickets <E1[,E2…]|none> --message-file <file> [--no-push] [--dry-run]
  node .claude/skills/agc-release-engineer/scripts/release.mjs publish --version X.Y.Z [--dry-run]
  node .claude/skills/agc-release-engineer/scripts/release.mjs --help
`;
const FLAGS = {
  start: ["--bump", "--tickets", "--work-dir"], prepare: ["--version", "--state", "--tickets", "--message-file"],
  publish: ["--version"],
};
const BUMPS = ["patch", "minor", "major"];
const usage = (detail) => new ReleaseStop("USAGE", detail);
function parseTickets(raw) {
  const tickets = raw === undefined || raw === "none" ? raw : raw.split(",");
  if (Array.isArray(tickets) && !tickets.every((t) => /^[A-Z]+\d+[A-Za-z0-9]*$/.test(t))) throw usage(`--tickets must be backlog ids or none (got ${raw})`);
  return tickets;
}
export function parseArgs(argv) {
  if (argv.includes("--help") || argv.includes("-h")) return { phase: "help" };
  const [phase, ...rest] = argv;
  if (!Object.hasOwn(FLAGS, phase ?? "")) throw usage(`unknown or missing phase ${JSON.stringify(phase ?? null)} — expected start, prepare or publish`);
  const seen = {};
  let dryRun = false, noPush = false;
  for (let i = 0; i < rest.length; i++) {
    const flag = rest[i];
    if (flag === "--dry-run" && !dryRun) { dryRun = true; continue; }
    if (flag === "--no-push" && phase === "prepare" && !noPush) { noPush = true; continue; }
    if (!FLAGS[phase].includes(flag) || Object.hasOwn(seen, flag)) throw usage(`unknown or repeated flag ${flag} for ${phase}`);
    const value = rest[++i];
    if (value === undefined || value.startsWith("--")) throw usage(`${flag} requires a value`);
    seen[flag] = value;
  }
  if (noPush && dryRun) throw usage("--no-push and --dry-run exclude each other");
  const missing = FLAGS[phase].find((f) => (phase === "start" || f !== "--tickets") && !Object.hasOwn(seen, f));
  if (missing) throw usage(`${phase} requires ${missing}`);
  if (phase === "start") {
    if (!BUMPS.includes(seen["--bump"])) throw usage(`--bump must be patch, minor or major (got ${seen["--bump"]})`);
    return { phase, bump: seen["--bump"], tickets: parseTickets(seen["--tickets"]), workDir: seen["--work-dir"], dryRun };
  }
  if (!SEMVER.test(seen["--version"])) throw usage(`--version must be X.Y.Z without a leading v (got ${seen["--version"]})`);
  if (phase !== "prepare") return { phase, version: seen["--version"], dryRun };
  return { phase, version: seen["--version"], dryRun, noPush, statePath: seen["--state"], tickets: parseTickets(seen["--tickets"]), messageFile: seen["--message-file"] };
}

export function checkScope(statusPaths) {
  const ok = (p) => p === "tasks.md" || p.startsWith(".current/") || STAGE_MEMBERS.some((m) => under(p, m));
  const bad = statusPaths.find((p) => !ok(p));
  return bad === undefined ? null : `Pre-existing uncommitted changes found in ${bad} — this path is unrelated to the active feature. Commit or stash it first.`;
}

function readInput(root, file, label) {
  const abs = path.resolve(file);
  if (!existsSync(abs)) throw usage(`${label} ${file} does not exist`);
  const rel = path.relative(realpathSync(root), realpathSync(abs));
  if (rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel))) throw usage(`${label} ${file} is inside the repository — keep it outside the repository root`);
  try { return readFileSync(abs, "utf-8"); } catch (e) { throw usage(`${label} ${file} is unreadable: ${e.message}`); }
}
const releaseSubject = (version) => new RegExp(`^chore\\(release\\): v${version.replace(/\./g, "\\.")} — .+$`);
const lastLine = (text) => String(text).trim().split("\n").filter(Boolean).pop() ?? "";
const reEscape = (t) => t.replace(/[.*+?^$()|[\]{}\\]/g, "\\$&");
const pinsTag = (text, tag) => new RegExp(`#${reEscape(tag)}(?!\\w|\\.\\d)`).test(text);
const gitOut = (r, args, step) => { const res = r.read("git", args, { step }); return res.status === 0 ? res.stdout.trim() : null; };
const headIsReleaseCommit = (r, version, step) => {
  const head = gitOut(r, ["log", "-1", "--format=%s"], step);
  return head !== null && releaseSubject(version).test(head);
};

const READ_VIEW_MARKER = "⟦agc read-view⟧";
const readViewTruncated = (state) => "pending_notes_truncated" in state || "completed_tasks_truncated" in state
  || (Array.isArray(state.pending_notes) && state.pending_notes.some((n) => typeof n === "string" && n.startsWith(READ_VIEW_MARKER)));
async function parseHandoffCopy(ctx, text) {
  const { root, deps } = ctx, load = deps.importHandoffParse ?? (() => import(pathToFileURL(path.join(root, "dist/tools/handoff-parse.js")).href));
  let parseHandoff;
  try { ({ parseHandoff } = await load()); } catch (e) { throw usage(`--state is a handoff copy, but dist/tools/handoff-parse.js cannot be loaded (run npm run build) — ${e?.message ?? e}`); }
  const tmp = mkdtempSync(path.join(os.tmpdir(), "release-state-"));
  try {
    mkdirSync(path.join(tmp, ".current"));
    writeFileSync(path.join(tmp, ".current", "handoff.md"), text);
    let state;
    try { state = parseHandoff(tmp); } catch (e) { throw usage(`--state handoff copy cannot be parsed: ${e?.message ?? e}`); }
    if (state === null || typeof state !== "object") throw usage("--state handoff copy cannot be parsed: the parser returned no state");
    return state;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
async function readState(ctx) {
  const text = readInput(ctx.root, ctx.opts.statePath, "--state");
  if (text.replace(/^\uFEFF/, "").startsWith("---")) return parseHandoffCopy(ctx, text);
  try { return JSON.parse(text); } catch (e) { throw usage(`--state is neither a handoff copy nor JSON: ${e.message}`); }
}
const RELEASE_JUDGE = "code-reviewer";
async function preInputs(ctx) {
  const { opts, root } = ctx;
  const state = await readState(ctx);
  const judge = RELEASE_JUDGE;
  const pass = state?.last_agent === judge && state.status === "PASS" && typeof state.active_feature === "string" && state.active_feature;
  if (!pass) throw usage(`--state must be a (${judge}, PASS) snapshot with an active_feature (got ${state?.last_agent}, ${state?.status})`);
  if (readViewTruncated(state)) throw usage("--state is a truncated read view (notes or task ids were omitted, so a release-scope note may be hidden) — pass a verbatim copy of the lane's handoff.md (start's state.md)");
  if (!safeSegment(state.active_feature)) throw usage(`--state active_feature ${JSON.stringify(state.active_feature)} cannot name a spec file`);
  const message = readInput(root, opts.messageFile, "--message-file");
  if (!releaseSubject(opts.version).test(message.split("\n")[0])) throw usage(`--message-file first line must be "chore(release): v${opts.version} — <summary>"`);
  if (opts.tickets === undefined && existsSync(path.join(root, "docs/backlog.md"))) throw usage("--tickets is required while docs/backlog.md exists (pass none when the feature has no row)");
  Object.assign(ctx, { state, message });
}
function preGh(ctx) {
  const version = ctx.runner.read("gh", ["--version"], { step: "pre-2" });
  const problem = ghVersionProblem(version);
  if (problem) throw new ReleaseStop("GH_UNAVAILABLE", problem);
  const res = ctx.runner.read("gh", ["auth", "status"], { step: "pre-2" });
  if (res.status !== 0) throw new ReleaseStop("GH_UNAVAILABLE", `gh auth status exited ${res.status} — ${lastLine(res.stderr) || "gh unavailable"}`);
}
function requireBranch(ctx, allowed, want) {
  const r = ctx.runner, branch = gitOut(r, ["rev-parse", "--abbrev-ref", "HEAD"], "pre-3"), head = gitOut(r, ["rev-parse", "HEAD"], "pre-3");
  if (branch === null || head === null) throw new ReleaseStop("WRONG_BRANCH", "cannot read the current branch and HEAD");
  r.branch = branch;
  if (!allowed(branch, head)) throw new ReleaseStop("WRONG_BRANCH", `on ${branch} at ${head}, expected ${want}`);
  return { branch, head };
}
const sleepOf = (ctx) => ctx.deps.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
async function viewPr(ctx, branch, step = "pre-3", how = "read") {
  const wait = envSeconds(ctx.deps.env ?? process.env, "AGC_RELEASE_GH_RETRY_SECONDS", GH_LOOKUP_RETRY_SECONDS);
  for (let attempt = 1; ; attempt++) {
    const res = ctx.runner[how]("gh", ["pr", "view", branch, "--json", "number,state,mergeable,mergeStateStatus,statusCheckRollup,mergeCommit,headRefOid"], { step });
    if (res === null) return null;
    if (res.status === 0) {
      try { return JSON.parse(res.stdout); } catch { throw new ReleaseStop("INTERNAL", `gh pr view ${branch} printed non-JSON output`); }
    }
    if (isPrNotFound(res.stderr)) return null;
    if (attempt >= GH_LOOKUP_ATTEMPTS) {
      throw new ReleaseStop("GH_UNAVAILABLE", `gh pr view ${branch} failed ${attempt} times (last: exit ${res.status} — ${lastLine(res.stderr) || "no output"}) — a failed lookup, not a missing pull request; re-run ${ctx.opts.phase} once gh answers`);
    }
    ctx.out(`release: [${step}] gh pr view ${branch} failed (exit ${res.status}); attempt ${attempt} of ${GH_LOOKUP_ATTEMPTS}, retrying in ${wait}s\n`);
    await sleepOf(ctx)(wait * 1000);
  }
}
function readStatusEntries(r, step) {
  const st = r.read("git", ["status", "--porcelain=v1", "-z", "--untracked-files=all"], { step });
  if (st.status !== 0) throw new ReleaseStop("INTERNAL", `git status exited ${st.status}`);
  const f = st.stdout.split("\0"), entries = [];
  for (let i = 0; i < f.length; i++) {
    if (!f[i]) continue;
    entries.push({ path: f[i].slice(3), untracked: f[i].startsWith("??") });
    if (/^[RC]/.test(f[i]) && f[i + 1]) entries.push({ path: f[++i], untracked: false });
  }
  return entries;
}
const readStatusPaths = (r, step) => readStatusEntries(r, step).map((e) => e.path);
function prePrepare(ctx) {
  const { opts, root, runner: r } = ctx, v = opts.version, rel = `release/v${v}`;
  requireBranch(ctx, (b) => b === rel, rel);
  const fetched = r.mutate("git", ["fetch", "origin"], { step: "pre-4" });
  if (fetched.status !== 0) throw new ReleaseStop("STALE_BASE", `git fetch origin exited ${fetched.status} — the base cannot be verified`);
  const behind = gitOut(r, ["rev-list", "--count", "HEAD..origin/main"], "pre-4");
  if (behind !== "0") throw new ReleaseStop("STALE_BASE", behind === null ? "cannot count HEAD..origin/main" : `origin/main has ${behind} commit(s) HEAD lacks — re-baseline on a new branch`);
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf-8"));
  if (pkg.version !== v) throw new ReleaseStop("VERSION_INCOHERENT", `--version ${v} ≠ package.json version ${pkg.version}`);
  ctx.prevTag = gitOut(r, ["describe", "--tags", "--abbrev=0"], "pre-5") || null;
  const readme = existsSync(path.join(root, "README.md")) ? readFileSync(path.join(root, "README.md"), "utf-8") : "";
  if (!pinsTag(readme, `v${v}`)) throw new ReleaseStop("VERSION_INCOHERENT", `README.md has no #v${v} install pin`);
  if (ctx.prevTag && ctx.prevTag !== `v${v}` && pinsTag(readme, ctx.prevTag)) throw new ReleaseStop("VERSION_INCOHERENT", `README.md still pins #${ctx.prevTag}`);
  const install = existsSync(path.join(root, "docs/install.md")) ? readFileSync(path.join(root, "docs/install.md"), "utf-8") : "";
  if (!pinsTag(install, `v${v}`)) throw new ReleaseStop("VERSION_INCOHERENT", `docs/install.md has no #v${v} install pin`);
  if (ctx.prevTag && ctx.prevTag !== `v${v}` && pinsTag(install, ctx.prevTag)) throw new ReleaseStop("VERSION_INCOHERENT", `docs/install.md still pins #${ctx.prevTag}`);
  const cv = r.read("node", ["scripts/check-version.mjs"], { step: "pre-5" });
  if (cv.status !== 0) throw new ReleaseStop("VERSION_INCOHERENT", `check-version.mjs exited ${cv.status} — ${lastLine(cv.stderr)}`);
  ctx.statusPaths = readStatusPaths(r, "pre-6");
  const unrelated = checkScope(ctx.statusPaths);
  if (unrelated) throw new ReleaseStop("UNRELATED_CHANGES", unrelated);
}
async function prePublish(ctx) {
  const rel = `release/v${ctx.opts.version}`, pr = await viewPr(ctx, rel);
  if (!pr || pr.state === "CLOSED") throw new ReleaseStop("PR_CANNOT_MERGE", `no open or merged pull request for ${rel}${pr ? ` (#${pr.number} is CLOSED)` : ""}`);
  if (pr.state === "OPEN") requireBranch(ctx, (b, h) => b === rel && h === pr.headRefOid, `${rel} at ${pr.headRefOid}`);
  else requireBranch(ctx, (b) => b === "main" || b === rel, `main or ${rel}`);
  ctx.pr = pr;
}

const REPORT_TREES = Object.freeze(["qa_reports", "review_reports"]);
const safeSegment = (s) => typeof s === "string" && s !== "" && s !== "." && s !== ".." && !/[\\/\0]/.test(s);
const isRootReport = (p) => REPORT_TREES.some((t) => p.startsWith(`${t}/`) && safeSegment(p.slice(t.length + 1)));
const rootFileNames = (abs) => readdirSync(abs, { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name).sort();

function stagedRemovals(r, pathspecs, step) {
  const res = r.read("git", ["diff", "--cached", "--name-only", "-z", "--diff-filter=D", "--", ...pathspecs], { step });
  if (res.status !== 0) throw new ReleaseStop("INTERNAL", `git diff --cached exited ${res.status}`);
  return nulList(res.stdout);
}

function step7a(ctx) {
  const { root, runner: r, state } = ctx, step = "7a";
  const named = safeSegment(state?.active_feature) && !headIsReleaseCommit(r, ctx.opts.version, step);
  const spec = named ? `specs/${state.active_feature}.md` : null;
  const onDisk = REPORT_TREES.flatMap((tree) => {
    const abs = path.join(root, tree);
    return existsSync(abs) && statSync(abs).isDirectory() ? rootFileNames(abs).map((n) => `${tree}/${n}`) : [];
  });
  const pathspecs = [...REPORT_TREES.map((t) => `${t}/`), ...(spec ? [`:(literal)${spec}`] : [])];
  const listed = r.read("git", ["ls-files", "-z", "--", ...pathspecs], { step });
  if (listed.status !== 0) throw new ReleaseStop("INTERNAL", `git ls-files exited ${listed.status}`);
  const names = nulList(listed.stdout);
  const specTracked = spec !== null && names.includes(spec);
  const staged = stagedRemovals(r, pathspecs, step).filter((p) => !names.includes(p));
  const specStaged = spec !== null && !specTracked && staged.includes(spec);
  const toStage = [...names.filter(isRootReport), ...(specTracked ? [spec] : [])].sort();
  const tracked = [...toStage, ...staged.filter(isRootReport), ...(specStaged ? [spec] : [])].sort();
  for (const p of onDisk) r.remove(p, { step });
  if (specTracked && existsSync(path.join(root, spec))) r.remove(spec, { step });
  if (toStage.length > 0) {
    const add = r.mutate("git", ["add", "--update", "--", ...toStage.map((p) => `:(literal)${p}`)], { step });
    if (add.status !== 0) throw new ReleaseStop("MUTATION_FAILED", `git add --update exited ${add.status} — ${lastLine(add.stderr)}`);
  }
  ctx.removedReports = tracked;
  ctx.removedSpec = specTracked || specStaged ? spec : null;
}

const CONFIG_REL = ".current/.config.json";
export function appendDriftBaseline(configText, ids) {
  let obj = {};
  if (configText !== null) {
    try { obj = JSON.parse(configText); } catch (e) { throw new ReleaseStop("DRIFT_BASELINE", `${CONFIG_REL} is not JSON: ${e.message}`); }
  }
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) throw new ReleaseStop("DRIFT_BASELINE", `${CONFIG_REL} is not a JSON object`);
  const have = obj.driftBaselineIds ?? [];
  if (!Array.isArray(have)) throw new ReleaseStop("DRIFT_BASELINE", `${CONFIG_REL} driftBaselineIds is not an array`);
  const seen = new Set(have), added = [];
  for (const id of ids) if (!seen.has(id)) { seen.add(id); added.push(id); }
  obj.driftBaselineIds = [...have, ...added];
  return { text: `${JSON.stringify(obj, null, 2)}\n`, added };
}

function step7b(ctx) {
  const { root, runner: r } = ctx, ids = ctx.state.completed_tasks ?? [];
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string" && id !== "")) throw usage("--state completed_tasks must be an array of task ids");
  const abs = path.join(root, CONFIG_REL);
  const { text, added } = appendDriftBaseline(existsSync(abs) ? readFileSync(abs, "utf-8") : null, ids);
  if (added.length === 0) { ctx.out(`release: [7b] driftBaselineIds already holds all ${ids.length} completed task id(s)\n`); return; }
  if (!existsSync(path.dirname(abs))) r.mkdir(path.posix.dirname(CONFIG_REL), { step: "7b" });
  r.writeFile(CONFIG_REL, text, { step: "7b" });
  ctx.out(`release: [7b] driftBaselineIds gains ${added.join(",")}\n`);
}

const BACKLOG_REL = "docs/backlog.md";
const rowCells = (line) => {
  const cells = line.split(/(?<!\\)\|/).map((c) => c.trim());
  return cells.slice(1, cells.at(-1) === "" ? -1 : undefined);
};
const versionToken = (version) => new RegExp(`(?<![\\w.])v${version.replace(/\./g, "\\.")}(?!\\w|\\.\\d)`);

export function checkDoneMarks({ backlogText, diffLines, tickets, version }) {
  const ids = Array.isArray(tickets) ? tickets : [], problems = [], lines = String(backlogText ?? "").split("\n");
  const token = versionToken(version);
  for (const id of ids) {
    const rows = lines.filter((l) => l.startsWith(`| ${id} |`));
    if (rows.length !== 1) { problems.push(`${id} has ${rows.length} ticket rows in ${BACKLOG_REL}, expected exactly one`); continue; }
    const desc = rowCells(rows[0])[1] ?? "";
    if (!desc.startsWith("**DONE")) problems.push(`${id} row desc does not start with **DONE`);
    if (!token.test(desc)) problems.push(`${id} row does not name v${version}`);
    if (/not yet released/i.test(desc)) problems.push(`${id} row still says "not yet released" — amend that phrase in place`);
  }
  for (const d of diffLines) {
    const body = d.slice(1), cells = body.startsWith("|") ? rowCells(body) : [];
    if (!cells.slice(0, 2).some((c) => ids.includes(c))) problems.push(`${BACKLOG_REL} changes a line that is not a done-marked ticket row: ${d.slice(0, 80)}`);
  }
  return problems;
}

function diffContentLines(diffText) {
  const out = [];
  let inHunk = false;
  for (const l of diffText.split("\n")) {
    if (l.startsWith("diff --git ")) inHunk = false;
    else if (l.startsWith("@@")) inHunk = true;
    else if (inHunk && (l.startsWith("+") || l.startsWith("-"))) out.push(l);
  }
  return out;
}

function step7c(ctx) {
  const { root, runner: r, opts } = ctx, abs = path.join(root, BACKLOG_REL);
  if (opts.tickets !== undefined) {
    const diff = r.read("git", ["diff", "-U0", "HEAD", "--", BACKLOG_REL], { step: "7c" });
    if (diff.status !== 0) throw new ReleaseStop("INTERNAL", `git diff HEAD -- ${BACKLOG_REL} exited ${diff.status}`);
    const problems = checkDoneMarks({
      backlogText: existsSync(abs) ? readFileSync(abs, "utf-8") : "", diffLines: diffContentLines(diff.stdout),
      tickets: opts.tickets, version: opts.version,
    });
    if (problems.length > 0) throw new ReleaseStop("DONE_MARK", problems.join("; "));
  }
  const res = r.read("node", ["scripts/check-bookkeeping.mjs"], { step: "7c" });
  if (res.status !== 0) {
    const why = (res.stderr.trim() || lastLine(res.stdout)).slice(0, 1000);
    throw new ReleaseStop("BOOKKEEPING_CHECK", `check-bookkeeping.mjs exited ${res.status} — ${why}`);
  }
}

export const ADAPTER_STAMPS = Object.freeze([
  { path: "CLAUDE.md", line: /^<!--\s*agc-version:\s*\S+\s*-->\s*$/, render: (v) => `<!-- agc-version: ${v} -->` },
  { path: "AGENTS.md", line: /^#\s*agc-version:\s*\S+\s*$/, render: (v) => `# agc-version: ${v}` },
  { path: ".antigravityrules", line: /^#\s*agc-version:\s*\S+\s*$/, render: (v) => `# agc-version: ${v}` },
].map((s) => Object.freeze(s)));

export function bumpAdapterStamp(file, text, version) {
  const spec = ADAPTER_STAMPS.find((s) => s.path === file);
  if (!spec) throw new ReleaseStop("INTERNAL", `${file} is not an adapter with an agc-version stamp`);
  const lines = String(text).split("\n"), at = [];
  lines.forEach((l, i) => { if (spec.line.test(l.replace(/\r$/, ""))) at.push(i); });
  if (at.length !== 1) throw new ReleaseStop("ADAPTER_STAMP", `${file} has ${at.length} agc-version stamp lines, expected exactly one`);
  const [i] = at;
  lines[i] = spec.render(version) + (lines[i].endsWith("\r") ? "\r" : "");
  return lines.join("\n");
}

function step7d(ctx) {
  const { root, runner: r, opts } = ctx;
  const writes = ADAPTER_STAMPS.flatMap(({ path: rel }) => {
    const abs = path.join(root, rel);
    if (!existsSync(abs)) throw new ReleaseStop("ADAPTER_STAMP", `${rel} does not exist`);
    const text = readFileSync(abs, "utf-8"), next = bumpAdapterStamp(rel, text, opts.version);
    return next === text ? [] : [[rel, next]];
  });
  for (const [rel, next] of writes) r.writeFile(rel, next, { step: "7d" });
  const wrote = writes.length > 0;
  const args = ["bin/agc-init.mjs", "check"];
  const res = wrote ? r.deferred("node", args, { step: "7d" }) : r.read("node", args, { step: "7d" });
  if (res && res.status !== 0) {
    throw new ReleaseStop("ADAPTER_STAMP", `agc-init.mjs check exited ${res.status} — ${lastLine(res.stderr) || lastLine(res.stdout)}`);
  }
}

const nulList = (text) => String(text).split("\0").filter(Boolean);

export function planStage({ changed, exists }) {
  return STAGE_MEMBERS.filter((m) => exists(m) && changed.some((p) => under(p, m)));
}

export function checkStagingCompleteness({ changed, staged, unstaged = [], untracked = [], unplanned = [] }) {
  const missing = STAGE_PATHS.featureDirs.filter((d) => changed.some((p) => p.startsWith(d)) && !staged.some((p) => p.startsWith(d)));
  const problems = [];
  if (missing.length > 0) problems.push(`feature dir(s) with changes absent from the index: ${missing.join(" ")}`);
  if (unstaged.length > 0) problems.push(`tracked file(s) left unstaged: ${unstaged.join(" ")}`);
  if (untracked.length > 0) problems.push(`untracked file(s) never staged: ${untracked.join(" ")}`);
  return { pass: problems.length === 0, missing, problems, warnings: [...unplanned] };
}

function planNamedPaths(ctx) {
  const { state } = ctx, notes = Array.isArray(state.pending_notes) ? state.pending_notes.filter((n) => typeof n === "string") : [];
  const specs = [state.active_feature, ...(multiFeatureNames(notes) ?? [])].filter(safeSegment).map((n) => `specs/${n}.md`);
  return new Set([...STAGE_FILES, ...specs]);
}

function step8aStage(ctx) {
  const { root, runner: r, opts } = ctx, step = "8a-1";
  const entries = readStatusEntries(r, step);
  const tracked = new Set(entries.filter((e) => !e.untracked).map((e) => e.path));
  const untracked = new Set(entries.filter((e) => e.untracked).map((e) => e.path));
  const gone = new Set(), standIns = [];
  if (r.dryRun) {
    for (const a of r.actions) {
      if (a.kind !== "fs" || a.op === "mkdir") continue;
      if (a.op === "remove") {
        if (untracked.delete(a.path)) gone.add(a.path); else tracked.add(a.path);
        continue;
      }
      standIns.push(a.path);
      if (!untracked.has(a.path)) (existsSync(path.join(root, a.path)) ? tracked : untracked).add(a.path);
    }
  }
  const removed = new Set(ctx.removedReports ?? []);
  const named = planNamedPaths(ctx);
  const plan = planStage({ changed: [...tracked].filter((p) => !removed.has(p)), exists: (m) => existsSync(path.join(root, m)) || standIns.some((p) => under(p, m)) });
  const paths = [...untracked].filter((p) => named.has(p)).sort();
  const changed = [...tracked, ...paths];
  ctx.stagePlan = plan;
  if (plan.length > 0) {
    const add = r.mutate("git", ["add", "--update", "--", ...plan], { step });
    if (add.status !== 0) throw new ReleaseStop("MUTATION_FAILED", `git add --update exited ${add.status} — ${lastLine(add.stderr)}`);
  }
  if (paths.length > 0) {
    const add = r.mutate("git", ["add", "--", ...paths], { step });
    if (add.status !== 0) throw new ReleaseStop("MUTATION_FAILED", `git add exited ${add.status} — ${lastLine(add.stderr)}`);
  }
  if (plan.length === 0 && paths.length === 0 && removed.size === 0) {
    if (!headIsReleaseCommit(r, opts.version, step)) {
      throw new ReleaseStop("STAGING_INCOMPLETE", `nothing to commit — no STAGE_PATHS member has a change and HEAD is not the v${opts.version} release commit`);
    }
    ctx.commitMade = true;
    ctx.out(`release: [${step}] nothing to stage — HEAD is already the v${opts.version} release commit\n`);
  }
  const added = new Set(paths), covered = (p) => added.has(p) || removed.has(p) || (tracked.has(p) && plan.some((m) => under(p, m)));
  const cached = r.deferred("git", ["diff", "--cached", "--name-only", "-z", "--no-renames"], { step });
  if (cached && cached.status !== 0) throw new ReleaseStop("INTERNAL", `git diff --cached exited ${cached.status}`);
  const staged = cached ? nulList(cached.stdout) : changed.filter(covered);
  const leftovers = (args) => {
    const res = r.read("git", args, { step });
    if (res.status !== 0) throw new ReleaseStop("INTERNAL", `git ${args[0]} exited ${res.status}`);
    return nulList(res.stdout).filter((p) => !r.dryRun || !(covered(p) || gone.has(p)));
  };
  const unstaged = leftovers(["diff", "--name-only", "-z", "--", ".", ":!.current"]);
  const others = leftovers(["ls-files", "--others", "--exclude-standard", "-z", "--", ".", ":!.current"]);
  const verdict = checkStagingCompleteness({
    changed, staged, unstaged,
    untracked: others.filter((p) => named.has(p)),
    unplanned: others.filter((p) => !named.has(p)),
  });
  for (const p of verdict.warnings) ctx.err(`release: [${step}] warning: untracked ${p} is named by no release plan entry — left out of the release commit\n`);
  if (!verdict.pass) throw new ReleaseStop("STAGING_INCOMPLETE", `${verdict.problems.join("; ")} — stage them and re-run`);
  ctx.staged = staged;
}

export function extractChangelogEntry(changelogText, version) {
  const lines = String(changelogText ?? "").split("\n"), start = lines.findIndex((l) => l.startsWith(`## [${version}] - `));
  if (start < 0) return null;
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  return lines.slice(start, end < 0 ? undefined : end).join("\n");
}

const CITATION_RE = /^[A-Za-z0-9_.-]+(\/[A-Za-z0-9_.*-]+)*\/?(:\d+)?$/;
const CITED_EXT_RE = /\.(md|mjs|js|ts|json|yml|txt)$/;
export function extractCitations(entry) {
  const out = [], seen = new Set();
  for (const m of String(entry ?? "").matchAll(/`([^`\n]+)`(\s*\(context, not changed\))?/g)) {
    const span = m[1].trim();
    if (span.includes("*") || !CITATION_RE.test(span)) continue;
    const cited = span.replace(/:\d+$/, ""), context = m[2] !== undefined, key = `${context}:${cited}`;
    if ((cited.includes("/") || CITED_EXT_RE.test(cited)) && !seen.has(key)) { seen.add(key); out.push({ path: cited, context }); }
  }
  return out;
}

export function checkChangelogCitations({ citations, union, exists }) {
  const files = [...union];
  return citations.flatMap(({ path: cited, context }) => {
    if (context) return exists(cited) ? [] : [`\`${cited}\` (context, not changed) does not exist on disk`];
    const hit = cited.endsWith("/") ? files.some((f) => f.startsWith(cited)) : files.includes(cited);
    return hit ? [] : [`\`${cited}\` is cited but not changed in PREV_TAG..HEAD or the stage plan`];
  });
}

function step8aCitations(ctx) {
  const { root, runner: r, opts, prevTag } = ctx, step = "8a-2", abs = path.join(root, "CHANGELOG.md");
  const entry = extractChangelogEntry(existsSync(abs) ? readFileSync(abs, "utf-8") : "", opts.version);
  if (entry === null) throw new ReleaseStop("CHANGELOG_CITATION", `CHANGELOG.md has no "## [${opts.version}] - " entry`);
  let range = [];
  if (prevTag) {
    const res = r.read("git", ["diff", "--name-only", "-z", "--no-renames", `${prevTag}..HEAD`], { step });
    if (res.status !== 0) throw new ReleaseStop("INTERNAL", `git diff ${prevTag}..HEAD exited ${res.status}`);
    range = nulList(res.stdout);
  }
  const union = new Set([...range, ...ctx.staged]);
  const exists = (rel) => {
    const a = path.resolve(root, rel), back = path.relative(root, a);
    return !back.startsWith("..") && !path.isAbsolute(back) && existsSync(a);
  };
  const problems = checkChangelogCitations({ citations: extractCitations(entry), union, exists });
  if (problems.length > 0) {
    for (const p of problems) ctx.err(`release: [${step}] ${p}\n`);
    throw new ReleaseStop("CHANGELOG_CITATION", `${problems.length} citation(s) in the v${opts.version} entry fail: ${problems.join("; ")}`);
  }
  Object.assign(ctx, { changelogEntry: entry, rangeFiles: range, unionFiles: [...union].sort() });
}

export const recordsMiniChain = (why) => typeof why === "string"
  && /mini-chain/i.test(why) && /pm(\s*\/\s*|\s+)?arch(itect)?\s*(skip|skipped)/i.test(why);

export function deriveRangeSpecs(files) {
  const list = typeof files === "string" ? files.split("\n") : [...files];
  return list.map((l) => l.trim()).filter((l) => /^specs\/[^/]+\.md$/.test(l) && !/^specs\/(fanout-.*|.*-architecture)\.md$/.test(l));
}

const SPEC_UNCLASSIFIABLE_TEXT = "AC4 unclassifiable: no specs/<active_feature>.md in the tree, pending_notes does not record a multi-feature release, and scope_decision_why does not record a backlog-row-as-spec mini-chain — record the dispatch shape in scope_decision_why (or author specs/<active_feature>.md) and re-run.";
const specRequireText = (spec) => `Release commit incomplete: ${spec} is absent from the release range <prev-tag>..HEAD. Stage the missing files and re-run.`;
const removedSpecRequireText = (spec) => `Release commit incomplete: ${spec} is absent from the release range <prev-tag>..HEAD. Step 7a removes this spec, so staging an edit to it is not enough: commit a change to ${spec} on the release branch, then re-run.`;

export function multiFeatureNames(pendingNotes) {
  const m = [pendingNotes].flat().join("\n").match(/^Multi-feature release:\s*(.+?)\.?\s*$/m);
  return m ? m[1].split(",").map((s) => s.replace(/\s*\([^)]*\)\s*$/, "").trim()).filter(Boolean) : null;
}

export function classifySpecCheck({ feature, unionFiles, specExists, scopeWhy = "", pendingNotes = [], prevTag = "<prev-tag>" }) {
  const files = new Set(typeof unionFiles === "string" ? unionFiles.split("\n") : unionFiles);
  const own = `specs/${feature}.md`, rangeDerived = deriveRangeSpecs([...files]), logs = [], range = `${prevTag}..HEAD`;
  const R = rangeDerived.some((p) => p !== own);
  const m = multiFeatureNames(pendingNotes);
  const done = (branch, classId = null, errorMsg = null) => ({ pass: classId === null, branch, classId, errorMsg, rangeDerived, logs });
  const skipLog = `AC4: SKIP branch — no ${own} in tree; scope_decision_why records backlog-row-as-spec mini-chain`;
  if (m || R) {
    logs.push(`AC4: MULTI-FEATURE branch — range-derived: ${rangeDerived.join(", ") || "none"} present in ${range}`);
    if (!m) {
      if (specExists(feature)) { if (!files.has(own)) return done("MULTI-FEATURE", "SPEC_REQUIRE", specRequireText(own)); }
      else if (recordsMiniChain(scopeWhy)) logs.push(skipLog);
      else return done("MULTI-FEATURE", "SPEC_UNCLASSIFIABLE", SPEC_UNCLASSIFIABLE_TEXT);
      return done("MULTI-FEATURE");
    }
    for (const n of m) {
      const spec = `specs/${n}.md`;
      if (!specExists(n)) { logs.push(`AC4: MULTI-FEATURE branch — ${n} has no ${spec}; logged and skipped by design (mini-chain convention)`); continue; }
      if (!files.has(spec)) return done("MULTI-FEATURE", "SPEC_REQUIRE", specRequireText(spec));
      logs.push(`AC4: MULTI-FEATURE branch — ${spec} present in ${range}`);
    }
    return done("MULTI-FEATURE");
  }
  if (specExists(feature)) {
    if (!files.has(own)) return done("REQUIRE", "SPEC_REQUIRE", specRequireText(own));
    logs.push(`AC4: REQUIRE branch — ${own} present in ${range}`);
    return done("REQUIRE");
  }
  if (recordsMiniChain(scopeWhy)) { logs.push(skipLog); return done("SKIP"); }
  return done("UNCLASSIFIABLE", "SPEC_UNCLASSIFIABLE", SPEC_UNCLASSIFIABLE_TEXT);
}

function step8aSpecs(ctx) {
  const { root, state } = ctx, step = "8a-3", removed = ctx.removedSpec ?? null;
  if (ctx.commitMade) {
    ctx.out(`release: [${step}] spec check skipped — HEAD is already the v${ctx.opts.version} release commit\n`);
    return;
  }
  const range = new Set(ctx.rangeFiles ?? []);
  const unionFiles = (ctx.unionFiles ?? []).filter((p) => p !== removed || range.has(p));
  const verdict = classifySpecCheck({
    feature: state.active_feature, unionFiles, prevTag: ctx.prevTag ?? "<prev-tag>",
    scopeWhy: typeof state.scope_decision_why === "string" ? state.scope_decision_why : "",
    pendingNotes: Array.isArray(state.pending_notes) ? state.pending_notes.filter((n) => typeof n === "string") : [],
    specExists: (n) => safeSegment(n) && (`specs/${n}.md` === removed || existsSync(path.join(root, "specs", `${n}.md`))),
  });
  for (const l of verdict.logs) ctx.out(`release: [${step}] ${l}\n`);
  if (!verdict.pass) {
    const own = removed !== null && verdict.classId === "SPEC_REQUIRE" && verdict.errorMsg === specRequireText(removed);
    throw new ReleaseStop(verdict.classId, own ? removedSpecRequireText(removed) : verdict.errorMsg);
  }
}

function failedAt(ctx, what, res, step) {
  const head = gitOut(ctx.runner, ["rev-parse", "HEAD"], step) ?? "<unknown>";
  return `${what} exited ${res.status} on ${ctx.runner.branch} at ${head} — ${lastLine(res.stderr) || "no output"}`;
}

async function step8aCommitPushPr(ctx) {
  const { runner: r, opts } = ctx, v = opts.version, rel = `release/v${v}`;
  if (ctx.commitMade) ctx.out(`release: [8a-4] commit skipped — HEAD is already the v${v} release commit\n`);
  else {
    const res = r.mutate("git", ["commit", "-F", path.resolve(opts.messageFile)], { step: "8a-4" });
    if (res.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, "git commit", res, "8a-4"));
  }
  if (opts.noPush) { ctx.okSuffix = " — committed, not pushed"; return; }
  const head = ctx.commitMade ? gitOut(r, ["rev-parse", "HEAD"], "8a-5") : null;
  const upstream = head && gitOut(r, ["rev-parse", "--verify", "--quiet", "@{u}"], "8a-5");
  if (head && head === upstream) ctx.out(`release: [8a-5] push skipped — the upstream of ${rel} is already at ${head}\n`);
  else {
    const res = r.mutate("git", ["push", "-u", "origin", rel], { step: "8a-5" });
    if (res.status !== 0) throw new ReleaseStop("PUSH_REJECTED", failedAt(ctx, `git push -u origin ${rel}`, res, "8a-5"));
  }
  const pr = await viewPr(ctx, rel, "8a-6");
  if (pr?.state === "OPEN") {
    ctx.out(`release: [8a-6] pull request #${pr.number} for ${rel} is already open\n`);
    ctx.okSuffix = ` — pull request #${pr.number}`;
    return;
  }
  const title = ctx.message.split("\n")[0];
  const res = r.mutate("gh", ["pr", "create", "--base", "main", "--head", rel, "--title", title, "--body", ctx.changelogEntry], { step: "8a-6" });
  if (res.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, "gh pr create", res, "8a-6"));
  if (r.dryRun) return;
  const number = /\/pull\/(\d+)\s*$/.exec(res.stdout.trim())?.[1] ?? (await viewPr(ctx, rel, "8a-6"))?.number;
  ctx.okSuffix = ` — pull request #${number ?? "?"}`;
}

const FAILED_CONCLUSIONS = new Set(["FAILURE", "CANCELLED", "TIMED_OUT", "ACTION_REQUIRED"]);
function cannotMergeReason(pr) {
  if (pr.state === "CLOSED") return `#${pr.number} is CLOSED`;
  if (pr.mergeable === "CONFLICTING") return `#${pr.number} has merge conflicts`;
  if (pr.mergeStateStatus === "BEHIND" || pr.mergeStateStatus === "DIRTY") return `#${pr.number} merge state is ${pr.mergeStateStatus}`;
  const bad = [...new Set((pr.statusCheckRollup ?? []).map((c) => c?.conclusion).filter((c) => FAILED_CONCLUSIONS.has(c)))];
  return bad.length > 0 ? `#${pr.number} has checks concluded ${bad.join(", ")}` : null;
}
export function classifyPr(pr) {
  if (pr?.state === "MERGED") return "MERGED";
  return !pr || cannotMergeReason(pr) !== null ? "CANNOT_MERGE" : "OPEN";
}

export function buildReleaseNotes({ changelogEntry, readmeText, version }) {
  const body = String(changelogEntry ?? "").split("\n").slice(1).join("\n").trim();
  const pinRe = new RegExp(`#${versionToken(version).source}`);
  const pin = String(readmeText ?? "").split("\n").find((l) => pinRe.test(l));
  if (!body) throw new ReleaseStop("INTERNAL", `CHANGELOG.md has no "## [${version}] - " entry body for the release notes`);
  if (!pin) throw new ReleaseStop("INTERNAL", `README.md has no line pinning #v${version} for the release notes`);
  return `${body}\n\n## Install\n\n\`\`\`\n${pin.trim()}\n\`\`\``;
}

function envSeconds(env, name, fallback) {
  const raw = env?.[name], n = raw === undefined || raw === "" ? NaN : Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}
function failLines(res) {
  const fails = `${res.stderr}\n${res.stdout}`.split("\n").filter((l) => l.startsWith("FAIL:"));
  return (fails.join("; ") || lastLine(res.stderr) || lastLine(res.stdout) || "no output").slice(0, 1000);
}
export function classifyCiState({ status, stdout, stderr } = {}) {
  const fails = `${stderr ?? ""}\n${stdout ?? ""}`.split("\n").filter((l) => l.startsWith("FAIL:"));
  if (status === 0 && String(stdout ?? "").includes("CI-CHECK PASSED")) return "passed";
  if (fails.some((l) => l.includes(' concluded "'))) return "red";
  if (fails.some((l) => l.includes("no completed CI run for "))) return "pending";
  return "unverified";
}

function tagCommits(ctx, tag) {
  const r = ctx.runner, step = "8b-1", ref = `refs/tags/${tag}`;
  const local = gitOut(r, ["rev-parse", "-q", "--verify", `${ref}^{commit}`], step) || null;
  const res = r.read("git", ["ls-remote", "--tags", "origin", ref, `${ref}^{}`], { step });
  if (res.status !== 0) throw new ReleaseStop("INTERNAL", `git ls-remote --tags origin exited ${res.status} — cannot tell whether origin has ${tag}`);
  const oids = new Map(res.stdout.split("\n").filter(Boolean).map((l) => l.split("\t").reverse()));
  return { local, origin: oids.get(`${ref}^{}`) ?? oids.get(ref) ?? null };
}

function releaseText(ctx, commit, step) {
  if (ctx.release) return ctx.release;
  const { root, opts } = ctx, v = opts.version, prefix = `chore(release): v${v} — `;
  const subject = gitOut(ctx.runner, ["log", "-1", "--format=%s", commit], step);
  if (!subject?.startsWith(prefix)) throw new ReleaseStop("INTERNAL", `${commit} is not the v${v} release commit (subject: ${subject ?? "unreadable"})`);
  const read = (rel) => (existsSync(path.join(root, rel)) ? readFileSync(path.join(root, rel), "utf-8") : "");
  const notes = buildReleaseNotes({ changelogEntry: extractChangelogEntry(read("CHANGELOG.md"), v), readmeText: read("README.md"), version: v });
  return (ctx.release = { title: `v${v} — ${subject.slice(prefix.length)}`, notes });
}

async function waitMerged(ctx, rel, pr, step) {
  const env = ctx.deps.env ?? process.env, sleep = sleepOf(ctx);
  const budget = envSeconds(env, "AGC_RELEASE_MERGE_WAIT_SECONDS", 900), poll = Math.max(1, envSeconds(env, "AGC_RELEASE_POLL_SECONDS", 15));
  const deadline = Date.now() + budget * 1000;
  for (;;) {
    const seen = await viewPr(ctx, rel, step, "deferred");
    if (ctx.runner.dryRun) return { ...pr, state: "MERGED", mergeCommit: { oid: "<merge-commit>" } };
    if (seen && classifyPr(seen) === "MERGED") return seen;
    const why = seen && cannotMergeReason(seen);
    if (why) throw new ReleaseStop("PR_CANNOT_MERGE", `${why} while waiting for the merge — never update the branch or merge with --admin`);
    const left = deadline - Date.now();
    if (left <= 0) throw new ReleaseStop("MERGE_WAIT_TIMEOUT", `#${pr.number} not merged within ${budget}s (AGC_RELEASE_MERGE_WAIT_SECONDS)${seen ? "" : "; the last gh pr view found no pull request"} — re-run ${ctx.opts.phase} to keep waiting`);
    ctx.out(`release: [${step}] #${pr.number} not merged yet; polling again in ${Math.round(Math.min(poll * 1000, left) / 1000)}s\n`);
    await sleep(Math.min(poll * 1000, left));
  }
}

async function autoMerge(ctx, rel, pr, step, waitStep = step) {
  const why = cannotMergeReason(pr);
  if (why) throw new ReleaseStop("PR_CANNOT_MERGE", `${why} — never update the branch or merge with --admin`);
  if (pr.number === undefined) ctx.out(`release: DRY-RUN [${step}] gh pr merge <new pull request> --auto --merge\n`);
  else {
    const merge = ctx.runner.mutate("gh", ["pr", "merge", String(pr.number), "--auto", "--merge"], { step });
    if (merge.status !== 0) throw new ReleaseStop("PR_CANNOT_MERGE", failedAt(ctx, `gh pr merge ${pr.number} --auto --merge`, merge, step));
  }
  return waitMerged(ctx, rel, pr, waitStep);
}
function pullMain(ctx, step) {
  const r = ctx.runner;
  if (r.branch !== "main") {
    const sw = r.mutate("git", ["switch", "main"], { step });
    if (sw.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, "git switch main", sw, step));
  }
  const pull = r.mutate("git", ["-c", "pull.rebase=false", "pull", "--ff-only"], { step });
  if (pull.status !== 0) throw new ReleaseStop("MAIN_DIVERGED", failedAt(ctx, "git pull --ff-only", pull, step));
}
function deleteMergedBranch(ctx, rel, step, known = false) {
  const r = ctx.runner;
  if (!known && gitOut(r, ["rev-parse", "-q", "--verify", `refs/heads/${rel}`], step) === null) return;
  const res = r.mutate("git", ["branch", "-d", rel], { step });
  if (res.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, `git branch -d ${rel}`, res, step));
}

async function stepPublish(ctx) {
  const { runner: r, opts } = ctx, tag = `v${opts.version}`, rel = `release/${tag}`;
  let pr = ctx.pr;
  const tags = tagCommits(ctx, tag);
  const stray = [["locally", tags.local], ["on origin", tags.origin]]
    .filter(([, oid]) => oid !== null && !(pr.state === "MERGED" && oid === pr.mergeCommit?.oid));
  if (stray.length > 0) {
    const want = pr.state === "MERGED" ? `merge commit ${pr.mergeCommit?.oid} of #${pr.number}` : `a merge commit (#${pr.number} is not merged)`;
    throw new ReleaseStop("TAG_EXISTS", `${tag} exists ${stray.map(([where, oid]) => `${where} at ${oid}`).join(" and ")}, not at ${want} — never delete or move a tag`);
  }
  if (pr.state === "OPEN") {
    releaseText(ctx, pr.headRefOid, "8b-2");
    const ci = r.read("node", [VERIFY_RELEASE, "--ci-check", "--strict", "--sha", pr.headRefOid],
      { step: "8b-2", env: r.dryRun ? { AGC_VERIFY_CI_WAIT_SECONDS: "0" } : undefined });
    const seen = r.dryRun ? classifyCiState(ci) : null;
    if (seen !== null && seen !== "red") {
      const text = seen === "passed" ? "passed" : seen === "pending" ? "not completed yet" : `unverified — ${failLines(ci)}`;
      ctx.out(`release: DRY-RUN [8b-2] CI state of ${pr.headRefOid}: ${text} — not waited for under --dry-run\n`);
    } else if (ci.status !== 0 || !ci.stdout.includes("CI-CHECK PASSED")) {
      throw new ReleaseStop("CI_GATE_FAILED", `verify-release.mjs --ci-check --strict exited ${ci.status} for ${pr.headRefOid} — ${failLines(ci)}`);
    }
    pr = await autoMerge(ctx, rel, pr, "8c-1", "8c-2");
  }
  const oid = pr.mergeCommit?.oid;
  if (!oid) throw new ReleaseStop("INTERNAL", `#${pr.number} is MERGED but gh reports no merge commit`);
  const [onLocal, onOrigin] = [tags.local === oid, tags.origin === oid];

  pullMain(ctx, "8c-3");
  const head = onLocal || onOrigin ? null : r.deferred("git", ["rev-parse", "HEAD"], { step: "8c-3" });
  if (head && head.stdout.trim() !== oid) {
    throw new ReleaseStop("MAIN_DIVERGED", `main is at ${head.stdout.trim() || "<unknown>"} after pull --ff-only, not at merge commit ${oid} — never tag another commit`);
  }
  const { title, notes } = releaseText(ctx, pr.headRefOid, "8c-4");

  if (onLocal || onOrigin) ctx.out(`release: [8c-4] tag skipped — ${tag} is already at ${oid}${onLocal ? "" : " on origin"}\n`);
  else {
    const res = r.mutate("git", ["tag", "-a", tag, "-m", title], { step: "8c-4" });
    if (res.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, `git tag -a ${tag}`, res, "8c-4"));
  }
  if (onOrigin) ctx.out(`release: [8c-5] push skipped — origin already has ${tag} at ${oid}\n`);
  else {
    const res = r.mutate("git", ["push", "origin", tag], { step: "8c-5" });
    if (res.status !== 0) throw new ReleaseStop("PUSH_REJECTED", failedAt(ctx, `git push origin ${tag}`, res, "8c-5"));
  }
  deleteMergedBranch(ctx, rel, "8c-6");

  if (r.read("gh", ["release", "view", tag, "--json", "tagName"], { step: "9" }).status === 0) ctx.out(`release: [9] release skipped — ${tag} already has a GitHub release\n`);
  else {
    const res = r.mutate("gh", ["release", "create", tag, "--verify-tag", "--title", title, "--notes", notes], { step: "9" });
    if (res.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, `gh release create ${tag}`, res, "9"));
  }
  const check = r.deferred("node", [VERIFY_RELEASE, tag], { step: "9a" });
  if (check && check.status !== 0) throw new ReleaseStop("SELF_CHECK_FAILED", `verify-release.mjs ${tag} exited ${check.status} — ${failLines(check)}`);
  ctx.okSuffix = ` — tag at ${oid}`;
}

function preWorkDir(ctx) {
  const { opts, root } = ctx, abs = path.resolve(opts.workDir), realRoot = realpathSync(root);
  const outside = (real) => { const rel = path.relative(realRoot, real); return rel === ".." || rel.startsWith(`..${path.sep}`) || path.isAbsolute(rel); };
  let probe = abs;
  while (!existsSync(probe)) probe = path.dirname(probe);
  if (!outside(path.join(realpathSync(probe), path.relative(probe, abs)))) throw usage(`--work-dir ${opts.workDir} is inside the repository — keep it outside the repository root`);
  try { mkdirSync(abs, { recursive: true }); } catch (e) { throw usage(`--work-dir ${opts.workDir} cannot be created: ${e.message}`); }
  if (!statSync(abs).isDirectory() || !outside(realpathSync(abs))) throw usage(`--work-dir ${opts.workDir} is not a directory outside the repository root`);
  ctx.workDir = abs;
}
function writeWorkFile(ctx, step, name, content) {
  writeFileSync(path.join(ctx.workDir, name), content);
  ctx.out(`release: [${step}] wrote ${path.join(ctx.opts.workDir, name)}\n`);
}
function preStart(ctx) {
  requireBranch(ctx, (b) => b === "main", "main");
  const up = gitOut(ctx.runner, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}"], "pre-3");
  if (up !== "origin/main") throw new ReleaseStop("WRONG_BRANCH", `main tracks ${up || "no upstream"}, expected origin/main`);
}
async function laneDir(ctx, step = "s1") {
  const { root, deps } = ctx, load = deps.importLanePaths ?? (() => import(pathToFileURL(path.join(root, "dist/tools/lane-paths.js")).href));
  let lane;
  try { lane = (await load()).resolveCurrentLane(root); } catch (e) {
    throw new ReleaseStop("LANE_UNRESOLVED", `cannot resolve the lane via dist/tools/lane-paths.js resolveCurrentLane — ${e?.message ?? e}`);
  }
  const dir = `.current/${lane}`, abs = path.join(root, dir);
  if (!safeSegment(lane) || !existsSync(abs) || !statSync(abs).isDirectory()) throw new ReleaseStop("LANE_UNRESOLVED", `lane ${JSON.stringify(lane)}: ${dir}/ does not exist`);
  ctx.out(`release: [${step}] lane ${lane}\n`);
  return dir;
}
async function stepPrecondition(ctx) {
  const handoff = `${await laneDir(ctx, "s1")}/handoff.md`, abs = path.join(ctx.root, handoff);
  const notPass = (why, judge = RELEASE_JUDGE) => new ReleaseStop("PRECONDITION_NOT_PASS", `${handoff} ${why} — commit the release gate's (${judge}, PASS) write to main first`);
  if (!existsSync(abs)) throw notPass("does not exist");
  const bytes = readFileSync(abs);
  let state;
  try { state = await parseHandoffCopy(ctx, bytes.toString("utf-8")); } catch (e) {
    if (e instanceof ReleaseStop) throw notPass(`cannot be parsed (${e.detail})`);
    throw e;
  }
  const judge = RELEASE_JUDGE;
  if (state.last_agent !== judge || state.status !== "PASS") throw notPass(`is (${state.last_agent ?? "absent"}, ${state.status ?? "absent"}), expected (${judge}, PASS)`, judge);
  if (!safeSegment(state.active_feature)) throw notPass(`active_feature ${JSON.stringify(state.active_feature ?? null)} cannot name a spec file`);
  writeWorkFile(ctx, "s1", "state.md", bytes);
  ctx.state = state;
}

export function deriveVersion(current, bump) {
  if (!SEMVER.test(String(current))) throw new ReleaseStop("VERSION_INCOHERENT", `package.json version ${JSON.stringify(current)} is not x.y.z`);
  const [x, y, z] = current.split(".").map(Number);
  if (bump === "patch") return `${x}.${y}.${z + 1}`;
  if (bump === "minor") return `${x}.${y + 1}.0`;
  if (bump === "major") return `${x + 1}.0.0`;
  throw usage(`--bump must be patch, minor or major (got ${bump})`);
}

const incoherent = (detail) => new ReleaseStop("VERSION_INCOHERENT", detail);
const jsonObject = (text) => { try { const o = JSON.parse(text); return o && typeof o === "object" && !Array.isArray(o) ? o : null; } catch { return null; } };
export function bumpVersionFiles({ packageText, indexText, readmeText, installText, oldVersion, newVersion }) {
  const pkg = jsonObject(packageText), old = reEscape(oldVersion);
  if (!pkg || typeof pkg.name !== "string") throw incoherent("package.json is not a JSON object with a name");
  const nextPackage = String(packageText).replace(new RegExp(`("version"\\s*:\\s*")${old}"`), `$1${newVersion}"`);
  if (!isDeepStrictEqual(jsonObject(nextPackage), { ...pkg, version: newVersion })) throw incoherent(`package.json: the first "version": "${oldVersion}" is not its top-level version`);
  const literal = new RegExp(`(name:\\s*"${reEscape(pkg.name)}",\\s*version:\\s*")${old}"`, "g");
  const hits = (String(indexText).match(literal) ?? []).length;
  if (hits !== 1) throw incoherent(`index.ts has ${hits} Server literal(s) with name "${pkg.name}" and version "${oldVersion}", expected exactly one`);
  const pin = new RegExp(`#v${old}(?!\\w|\\.\\d)`, "g");
  if ((String(readmeText).match(pin) ?? []).length === 0) throw incoherent(`README.md has no #v${oldVersion} install pin`);
  if ((String(installText ?? "").match(pin) ?? []).length === 0) throw incoherent(`docs/install.md has no #v${oldVersion} install pin`);
  return {
    packageText: nextPackage, indexText: String(indexText).replace(literal, `$1${newVersion}"`),
    readmeText: String(readmeText).replace(pin, `#v${newVersion}`),
    installText: String(installText).replace(pin, `#v${newVersion}`),
  };
}

const UNRELEASED = "## [Unreleased]";
function unreleasedSection(text) {
  const lines = String(text ?? "").split("\n"), at = lines.indexOf(UNRELEASED);
  if (at < 0) return null;
  const next = lines.findIndex((l, i) => i > at && l.startsWith("## ")), end = next < 0 ? lines.length : next;
  const blank = (l) => l.trim() === "";
  let [a, b] = [at + 1, end];
  while (a < b && blank(lines[a])) a++;
  while (b > a && blank(lines[b - 1])) b--;
  return { lines, at, end, body: lines.slice(a, b) };
}
export function unreleasedEntry(changelogText) {
  const s = unreleasedSection(changelogText);
  return s && s.body.length > 0 ? s.body.join("\n") : null;
}
const entryMissing = () => new ReleaseStop("CHANGELOG_ENTRY_MISSING", `CHANGELOG.md has no entry under "${UNRELEASED}" — commit the release's entry there first`);
export function moveUnreleased(changelogText, version, date) {
  const s = unreleasedSection(changelogText);
  if (!s || s.body.length === 0) throw entryMissing();
  if (s.lines.some((l) => l.startsWith(`## [${version}] - `))) throw incoherent(`CHANGELOG.md already has a "## [${version}] - " heading`);
  return [...s.lines.slice(0, s.at + 1), "", `## [${version}] - ${date}`, "", ...s.body, "", ...s.lines.slice(s.end)].join("\n");
}

export function checkLockfileParity({ before, after, oldVersion, newVersion }) {
  if (before === null || before === undefined) return null;
  const head = jsonObject(before), disk = jsonObject(after);
  if (!head) return "package-lock.json at HEAD is not a JSON object";
  if (!disk) return "package-lock.json is not a JSON object after npm install --package-lock-only";
  const want = structuredClone(head);
  want.version = newVersion;
  if (want.packages?.[""] && typeof want.packages[""] === "object") want.packages[""].version = newVersion;
  const key = [...new Set([...Object.keys(want), ...Object.keys(disk)])].find((k) => !isDeepStrictEqual(want[k], disk[k]));
  return key === undefined ? null
    : `npm install --package-lock-only (v${oldVersion} → v${newVersion}) changed package-lock.json "${key}" beyond the root version and packages[""].version`;
}

const readRepo = (ctx, rel) => { const abs = path.join(ctx.root, rel); return existsSync(abs) ? readFileSync(abs, "utf-8") : ""; };

const PRE_MARK = "not yet released";
const isTicketRow = (line, id) => line.startsWith(`| ${id} |`);
export function checkPreMarks({ backlogText, tickets }) {
  const lines = String(backlogText ?? "").split("\n");
  return (Array.isArray(tickets) ? tickets : []).flatMap((id) => {
    const rows = lines.filter((l) => isTicketRow(l, id));
    if (rows.length !== 1) return [`${id} has ${rows.length} ticket rows in ${BACKLOG_REL}, expected exactly one`];
    const desc = rowCells(rows[0])[1] ?? "";
    if (!desc.startsWith("**DONE")) return [`${id} row desc does not start with **DONE`];
    return desc.includes(PRE_MARK) ? [] : [`${id} row has no "${PRE_MARK}" pre-mark to amend`];
  });
}
export function applyDoneMarks({ backlogText, tickets, version }) {
  const ids = Array.isArray(tickets) ? tickets : [], diffLines = [];
  const text = String(backlogText ?? "").split("\n").map((l) => {
    if (!ids.some((id) => isTicketRow(l, id))) return l;
    const amended = l.split(PRE_MARK).join(`shipped v${version}`);
    if (amended !== l) diffLines.push(`-${l}`, `+${amended}`);
    return amended;
  }).join("\n");
  const problems = checkDoneMarks({ backlogText: text, diffLines, tickets, version });
  if (problems.length > 0) throw new ReleaseStop("DONE_MARK", problems.join("; "));
  return text;
}

const ADVISORIES_REL = "docs/dependency-advisories.md";
const GHSA_RE = /GHSA-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}/i;
export function auditFindings(stdout) {
  const report = jsonObject(stdout), vulns = report?.vulnerabilities;
  if (!report || "error" in report || !vulns || typeof vulns !== "object" || Array.isArray(vulns)) {
    throw new ReleaseStop("AUDIT_FAILED", `npm audit printed no usable report: ${String(stdout ?? "").trim().slice(0, 300) || "no output"}`);
  }
  const found = new Map();
  for (const [name, v] of Object.entries(vulns)) {
    for (const via of Array.isArray(v?.via) ? v.via : []) {
      if (!via || typeof via !== "object" || !["high", "critical"].includes(via.severity)) continue;
      const pkg = via.name ?? name, id = GHSA_RE.exec(String(via.url ?? ""))?.[0] ?? `npm-advisory-${via.source}`;
      if (!found.has(`${pkg}\0${id}`)) found.set(`${pkg}\0${id}`, { pkg, id, severity: via.severity });
    }
  }
  return [...found.values()];
}
export function classifyAdvisories({ findings, recordText }) {
  const text = String(recordText ?? ""), recorded = [], undisposed = [];
  for (const f of findings) (new RegExp(`(?<![\\w-])${reEscape(f.id)}(?![\\w-])`).test(text) ? recorded : undisposed).push(f);
  return { recorded, undisposed };
}
function stepAudit(ctx, step) {
  const res = ctx.runner.read("npm", ["audit", "--audit-level=high", "--json"], { step });
  let findings;
  try { findings = auditFindings(res.stdout); } catch (e) {
    const why = lastLine(res.stderr).slice(0, 300);
    throw new ReleaseStop("AUDIT_FAILED", `npm audit --audit-level=high --json exited ${res.status} — ${e?.detail ?? e?.message ?? e}${why ? ` (stderr: ${why})` : ""}`);
  }
  const { recorded, undisposed } = classifyAdvisories({ findings, recordText: readRepo(ctx, ADVISORIES_REL) });
  for (const f of recorded) ctx.out(`release: [${step}] advisory ${f.pkg} (${f.id}) recorded in ${ADVISORIES_REL}\n`);
  if (undisposed.length > 0) throw new ReleaseStop("ADVISORY_UNDISPOSED", undisposed.map((f) => `npm audit flagged ${f.pkg} (${f.id}) with no disposition in ${ADVISORIES_REL}`).join("; "));
}

const UNCHECKED_STATUS = "stopped — awaiting manual verification";
function ticketDirOf(ctx) {
  const given = jsonObject(readRepo(ctx, CONFIG_REL))?.ticketDir;
  if (typeof given !== "string" || given.trim() === "" || path.isAbsolute(given)) return "docs/tickets";
  const rel = path.relative(ctx.root, path.resolve(ctx.root, given));
  return rel === "" || rel.split(path.sep)[0] === ".." ? "docs/tickets" : rel;
}
async function stopOnUncheckedTickets(ctx) {
  const rel = ticketDirOf(ctx), dir = path.join(ctx.root, rel);
  if (!existsSync(dir)) return;
  let parseTicketFile;
  try { ({ parseTicketFile } = await import(pathToFileURL(path.join(ROOT, "dist/tools/ticket-file.js")).href)); } catch (e) {
    throw new ReleaseStop("INTERNAL", `the tickets in ${rel} cannot be read: dist/tools/ticket-file.js cannot be loaded (run npm run build) — ${e?.message ?? e}`);
  }
  const unchecked = readdirSync(dir).sort().filter((name) => name.endsWith(".md") && name.toLowerCase() !== "readme.md" && statSync(path.join(dir, name)).isFile()).flatMap((name) => {
    const { fields } = parseTicketFile(readFileSync(path.join(dir, name), "utf-8"));
    return fields.status === UNCHECKED_STATUS ? [fields.id ?? name] : [];
  });
  if (unchecked.length > 0) throw new ReleaseStop("DONE_MARK", `${unchecked.join(", ")}: status is "${UNCHECKED_STATUS}" — a person has not checked it yet; that check comes before the release`);
}
async function stepHumanArtifacts(ctx) {
  if (unreleasedEntry(readRepo(ctx, "CHANGELOG.md")) === null) throw entryMissing();
  const problems = checkPreMarks({ backlogText: readRepo(ctx, BACKLOG_REL), tickets: ctx.opts.tickets });
  if (problems.length > 0) throw new ReleaseStop("DONE_MARK", `${problems.join("; ")} — pre-mark each named row "**DONE … ${PRE_MARK}" on main first`);
  await stopOnUncheckedTickets(ctx);
  stepAudit(ctx, "s3");
}
function stepPreflightCi(ctx) {
  const env = ctx.runner.dryRun ? { AGC_VERIFY_CI_WAIT_SECONDS: "0" } : undefined;
  const ci = ctx.runner.read("node", [VERIFY_RELEASE, "--ci-check"], { step: "s4", env });
  if (ci.status !== 0) throw new ReleaseStop("PREFLIGHT_CI_RED", `verify-release.mjs --ci-check exited ${ci.status} — ${failLines(ci)}`);
}
async function stepVersion(ctx) {
  const { runner: r, opts } = ctx;
  const fetched = r.mutate("git", ["fetch", "origin"], { step: "s5" });
  if (fetched.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, "git fetch origin", fetched, "s5"));
  pullMain(ctx, "s5");
  await stopOnUncheckedTickets(ctx);
  const pkg = jsonObject(readRepo(ctx, "package.json"));
  if (!pkg) throw incoherent("package.json is not a JSON object");
  opts.version = deriveVersion(pkg.version, opts.bump);
  ctx.oldVersion = pkg.version;
  ctx.out(`release: [s5] ${opts.bump} bump: v${pkg.version} → v${opts.version}\n`);
}
function stepReleaseBranch(ctx) {
  const r = ctx.runner, rel = `release/v${ctx.opts.version}`, ref = `refs/heads/${rel}`;
  const local = gitOut(r, ["rev-parse", "-q", "--verify", ref], "s6");
  const remote = r.read("git", ["ls-remote", "--heads", "origin", ref], { step: "s6" });
  if (remote.status !== 0) throw new ReleaseStop("INTERNAL", `git ls-remote --heads origin exited ${remote.status} — cannot tell whether origin has ${rel}`);
  const where = [local && "locally", remote.stdout.trim() && "on origin"].filter(Boolean);
  if (where.length > 0) throw new ReleaseStop("RELEASE_BRANCH_EXISTS", `${rel} exists ${where.join(" and ")} — never reuse or delete it`);
  const sw = r.mutate("git", ["switch", "-c", rel], { step: "s6" });
  if (sw.status !== 0) throw new ReleaseStop("MUTATION_FAILED", failedAt(ctx, `git switch -c ${rel}`, sw, "s6"));
}
function stepBumps(ctx) {
  const { runner: r, opts, oldVersion } = ctx, v = opts.version, step = "s7";
  const files = bumpVersionFiles({ packageText: readRepo(ctx, "package.json"), indexText: readRepo(ctx, "index.ts"), readmeText: readRepo(ctx, "README.md"), installText: readRepo(ctx, "docs/install.md"), oldVersion, newVersion: v });
  const changelog = moveUnreleased(readRepo(ctx, "CHANGELOG.md"), v, ctx.now().toISOString().slice(0, 10));
  for (const [rel, text] of [["package.json", files.packageText], ["index.ts", files.indexText], ["README.md", files.readmeText], ["docs/install.md", files.installText], ["CHANGELOG.md", changelog]]) r.writeFile(rel, text, { step });
  const install = r.mutate("npm", ["install", "--package-lock-only"], { step });
  if (install.status !== 0) throw new ReleaseStop("MUTATION_FAILED", `npm install --package-lock-only exited ${install.status} — ${lastLine(install.stderr) || "no output"}`);
  const head = r.deferred("git", ["show", "HEAD:package-lock.json"], { step });
  if (head === null || head.status !== 0) return;
  const drift = checkLockfileParity({ before: head.stdout, after: readRepo(ctx, "package-lock.json"), oldVersion, newVersion: v });
  if (drift) throw new ReleaseStop("LOCKFILE_DRIFT", drift);
}

const firstMatch = (res, re) => (`${res.stdout}\n${res.stderr}`.split("\n").map((l) => l.trim()).find((l) => re.test(l))
  ?? (lastLine(res.stderr) || lastLine(res.stdout) || "no output")).slice(0, 500);
function stepBuild(ctx) {
  for (const [cmd, args, id] of [["npx", ["tsc"], "BUILD_FAILED"], ["node", ["scripts/check-version.mjs"], "VERSION_INCOHERENT"],
    ["node", ["scripts/check-transitions-sync.mjs"], "BUILD_FAILED"]]) {
    const res = ctx.runner.deferred(cmd, args, { step: "s8" });
    if (res && res.status !== 0) throw new ReleaseStop(id, `${cmd} ${show(args)} exited ${res.status} — ${firstMatch(res, /error TS\d+/)}`);
  }
}
function stepTest(ctx) {
  const res = ctx.runner.deferred("npm", ["test"], { step: "s9" });
  if (res && res.status !== 0) {
    const lines = res.stdout.split("\n").map((l) => l.trim());
    const why = [lines.find((l) => /^(#|ℹ) fail \d+$/.test(l)), lines.find((l) => l.startsWith("not ok "))].filter(Boolean).join("; ");
    throw new ReleaseStop("TEST_FAILED", `npm test exited ${res.status} — ${why || lastLine(res.stderr) || lastLine(res.stdout) || "no output"}`);
  }
  stepAudit(ctx, "s9");
}
function stepDoneMark(ctx) {
  const { opts } = ctx;
  if (!Array.isArray(opts.tickets)) return;
  const text = applyDoneMarks({ backlogText: readRepo(ctx, BACKLOG_REL), tickets: opts.tickets, version: opts.version });
  ctx.runner.writeFile(BACKLOG_REL, text, { step: "s10" });
}
export function commitMessage({ version, oldVersion, bump, activeFeature, tickets, judge = RELEASE_JUDGE }) {
  const ids = Array.isArray(tickets) && tickets.length > 0 ? tickets.join(", ") : null;
  return [`chore(release): v${version} — ${activeFeature}${ids ? ` (${ids})` : ""}`, "",
    `Release gate: ${activeFeature} (${judge} PASS committed to main).`, `Tickets: ${ids ?? "none"}.`, `Bump: ${bump} from v${oldVersion}.`, ""].join("\n");
}
function stepMessage(ctx) {
  const { opts } = ctx, v = opts.version;
  writeWorkFile(ctx, "s11", "message.txt", commitMessage({ version: v, oldVersion: ctx.oldVersion, bump: opts.bump, activeFeature: ctx.state.active_feature, tickets: opts.tickets, judge: RELEASE_JUDGE }));
  writeWorkFile(ctx, "s11", "version", `${v}\n`);
  ctx.okSuffix = ` — release/v${v} bumped, built and tested`;
}

const PHASES = {
  prepare: [preInputs, preGh, prePrepare, stopOnUncheckedTickets, step7a, step7b, step7c, step7d, step8aStage, step8aCitations, step8aSpecs, step8aCommitPushPr],
  publish: [preGh, prePublish, stepPublish],
  start: [preWorkDir, preGh, preStart, stepPrecondition, stepHumanArtifacts, stepPreflightCi, stepVersion, stepReleaseBranch,
    stepBumps, stepBuild, stepTest, stepDoneMark, stepMessage],
};

export async function main(argv, deps = {}) {
  const [out, err] = [deps.out ?? writer(process.stdout), deps.err ?? writer(process.stderr)];
  try {
    const opts = parseArgs(argv);
    if (opts.phase === "help") { out(USAGE_TEXT); return 0; }
    const root = deps.root ?? ROOT, ctx = { opts, root, deps, out, err, now: deps.now ?? (() => new Date()) };
    ctx.runner = createRunner({ root, dryRun: opts.dryRun, spawn: deps.spawn, env: deps.env ?? process.env, out, err });
    for (const step of PHASES[opts.phase]) await step(ctx);
    const v = `v${opts.version}`;
    out(opts.dryRun ? `release: ${opts.phase} DRY-RUN OK (${v}) — nothing changed\n` : `release: ${opts.phase} OK (${v})${ctx.okSuffix ?? ""}\n`);
    return 0;
  } catch (e) {
    const stop = e instanceof ReleaseStop ? e : new ReleaseStop("INTERNAL", e?.stack?.split("\n")[0] ?? String(e));
    if (stop.classId === "USAGE") err(USAGE_TEXT);
    const line = `RELEASE_STOP ${stop.classId}: ${stop.detail}\n`, stopFile = (deps.env ?? process.env).AGC_RELEASE_STOP_FILE;
    if (stopFile) { try { writeFileSync(stopFile, line); } catch {} }
    err(line);
    return stop.code;
  }
}

const realOrNull = (p) => { try { return realpathSync(p); } catch { return null; } };
const isEntry = () => {
  const self = realOrNull(fileURLToPath(import.meta.url));
  return Boolean(process.argv[1]) && self !== null && realOrNull(process.argv[1]) === self;
};
if (isEntry()) process.exit(await main(process.argv.slice(2)));
