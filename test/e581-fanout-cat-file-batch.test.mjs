// Coded by @qa-engineer
// Tests (T-E581-01) for docs/tickets/E581.md S1, S2 (specs/e581-fanout-cat-file-batch.md): `fanout.mjs check`
// reads a lane's ticket files through at most one `git cat-file --batch` process per revision read (the lane
// branch and the merge-base), never one `git show <rev>:<file>` per file, and prints and decides exactly what it
// did before (rulings R1, R5, R9 of docs/discussions/2026-12-14-wave1-review-followups.md).
// WHY: one child process per ticket file took this repository's `check` from about 0.3 s to about 2.6 s once
// every ticket file was read (E572; specs/fanout-wave1-observations.md:124). The speed-up must not move any
// verdict, so S2 pins stdout, stderr and exit status against a golden captured from the pre-change build.
// Public interface only: `node scripts/fanout.mjs check <manifest> <lane> --base main --repo <dir>` against
// throwaway git repos under os.tmpdir(), built with commit-tree (test/e572-own-ticket-unparsed.test.mjs style;
// test/fixtures/e471/** read only). S1 observes the git calls through a `git` stand-in first on PATH that logs
// its argv and execs the real git.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FANOUT = path.join(ROOT, "scripts", "fanout.mjs");
const FIX = path.join(ROOT, "test", "fixtures", "e471");
const MANIFEST_TEXT = fs.readFileSync(path.join(FIX, "manifest.md"), "utf8");
const TL = fs.readFileSync(path.join(FIX, "tickets", "TL.md"), "utf8");
const TO = fs.readFileSync(path.join(FIX, "tickets", "TO.md"), "utf8");
const DIR = "docs/tickets";
const TL_PATH = `${DIR}/TL.md`;
const TO_PATH = `${DIR}/TO.md`;
const TM_PATH = `${DIR}/TM.md`;
const TN_PATH = `${DIR}/TN.md`;
const LA_BRANCH = "feat/la-fixture";

const RAW_TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e581-cfb-"));
const TMP = fs.realpathSync(RAW_TMP);
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

/** Fixed identity and dates: commit ids, and so anything `check` prints about them, are stable across runs. */
const GIT_ENV = {
  ...process.env,
  GIT_AUTHOR_NAME: "t",
  GIT_AUTHOR_EMAIL: "a@b.c",
  GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z",
  GIT_COMMITTER_NAME: "t",
  GIT_COMMITTER_EMAIL: "a@b.c",
  GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z",
};

// ---------------------------------------------------------------------------------------------------------------
// Fixture text
// ---------------------------------------------------------------------------------------------------------------

/** Replace exactly one occurrence of `from` in `text` (fails loudly when the fixture drifted). */
function edit(text, from, to) {
  const i = text.indexOf(from);
  assert.ok(i >= 0 && text.indexOf(from, i + 1) < 0, `fixture holds exactly one ${JSON.stringify(from)}`);
  return text.slice(0, i) + to + text.slice(i + from.length);
}

const withId = (text, from, id) => edit(text, `id: ${from}`, `id: ${id}`);
/** TL changed outside its lane-writable parts (a Then line): the merge-base copy must be read to decide it. */
const TL_BEYOND = edit(TL, "- Then A works", "- Then A works and logs it");
const TM = withId(TL, "TL", "TM");
const TN = withId(TL, "TL", "TN");

/** 18 filler tickets owned by no lane: with TL and TO the ticket dir holds 20 ticket files. */
const FILLERS = Object.fromEntries(
  Array.from({ length: 18 }, (_, i) => {
    const id = `X${String(i + 1).padStart(2, "0")}`;
    return [`${DIR}/${id}.md`, withId(TO, "TO", id)];
  }),
);

/** Lane la's 票 cell names three tickets for S2 (TL, TM deleted on the branch, TN added on it). */
const MANIFEST_THREE = edit(MANIFEST_TEXT, "| la | TL |", "| la | TL、TM、TN |");

// ---------------------------------------------------------------------------------------------------------------
// Fixture helpers
// ---------------------------------------------------------------------------------------------------------------

function git(args, cwd) {
  return execFileSync("git", args, { cwd, env: GIT_ENV, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function mkRepo(name) {
  const root = path.join(TMP, name);
  fs.mkdirSync(root);
  execFileSync("git", ["-c", "init.defaultBranch=main", "init", "-q"], { cwd: root, env: GIT_ENV });
  git(["config", "user.email", "a@b.c"], root);
  git(["config", "user.name", "t"], root);
  git(["config", "commit.gpgsign", "false"], root);
  return root;
}

/** Wipe the tree, write exactly `files`, return a commit with `parents` (never checkout/commit). */
function commitTree(root, files, parents, message) {
  if (parents.length > 0) git(["rm", "-rq", "--ignore-unmatch", "-f", "."], root);
  for (const [p, content] of Object.entries(files)) {
    const full = path.join(root, p);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
  }
  git(["add", "-A"], root);
  const tree = git(["write-tree"], root);
  return git(["commit-tree", tree, ...parents.flatMap((p) => ["-p", p]), "-m", message], root);
}

/** `main` holds `baseFiles`; the lane-la branch holds `branchFiles` plus an owned change (src/a.ts). */
function laneRepo(name, baseFiles, branchFiles) {
  const root = mkRepo(name);
  const common = { "README.md": "x\n", "src/a.ts": "a\n", "src/b.ts": "b\n" };
  const base = commitTree(root, { ...common, ...baseFiles }, [], "base");
  git(["update-ref", "refs/heads/main", base], root);
  const tip = commitTree(root, { ...common, "src/a.ts": "a changed\n", ...branchFiles }, [base], "branch");
  git(["update-ref", `refs/heads/${LA_BRANCH}`, tip], root);
  return root;
}

function check(root, manifestText, manifestName, env = process.env) {
  const manifest = path.join(TMP, manifestName);
  fs.writeFileSync(manifest, manifestText);
  const r = spawnSync(process.execPath, [FANOUT, "check", manifest, "la", "--base", "main", "--repo", root], {
    cwd: ROOT,
    env,
    encoding: "utf8",
  });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

const show = (r) => `\n--- exit ${r.status} ---\n--- stdout ---\n${r.stdout}--- stderr ---\n${r.stderr}`;

/** The real git binary, resolved from PATH before the stand-in is put in front of it. */
function realGit() {
  for (const dir of (process.env.PATH ?? "").split(path.delimiter)) {
    if (dir === "") continue;
    const p = path.join(dir, "git");
    try {
      fs.accessSync(p, fs.constants.X_OK);
      if (fs.statSync(p).isFile()) return p;
    } catch {
      // not here
    }
  }
  throw new Error("no git on PATH");
}

const US = "\x1f"; // argument separator in the stand-in log; one invocation per line

/** A `git` stand-in in its own dir: appends its argv (US-separated, one line per call) to `log`, then execs git. */
function gitStandIn(log) {
  const dir = path.join(TMP, "standin");
  fs.mkdirSync(dir);
  const q = (s) => `'${s.replaceAll("'", `'\\''`)}'`;
  const script = `#!/bin/sh\nfor a in "$@"; do printf '%s\\037' "$a" >> ${q(log)}; done\nprintf '\\n' >> ${q(log)}\nexec ${q(realGit())} "$@"\n`;
  fs.writeFileSync(path.join(dir, "git"), script, { mode: 0o755 });
  return dir;
}

/** Each logged git invocation as its argv array. */
function invocations(log) {
  if (!fs.existsSync(log)) return [];
  return fs
    .readFileSync(log, "utf8")
    .split("\n")
    .filter((l) => l.length > 0)
    .map((l) => l.split(US).filter((a, i, all) => i < all.length - 1 || a !== ""));
}

/** The git subcommand of an argv: the first argument after any `-c <k=v>` / `-C <dir>` / leading options. */
function subcommand(argv) {
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-c" || a === "-C") {
      i++;
      continue;
    }
    if (a.startsWith("-")) continue;
    return { name: a, rest: argv.slice(i + 1) };
  }
  return { name: "", rest: [] };
}

// ---------------------------------------------------------------------------------------------------------------
// S1 — One batch process, no per-file git show
// ---------------------------------------------------------------------------------------------------------------

test("S1 — One batch process, no per-file git show", () => {
  // WHY: a git process per ticket file is what made `check` slow; the files of one revision must come from one
  // `cat-file --batch` process. TL changed beyond its bookkeeping parts forces the merge-base read too, so the
  // two revisions read (branch, merge-base) allow at most two such processes in all (argv names no revision).
  const ticketsBase = { [TL_PATH]: TL, [TO_PATH]: TO, ...FILLERS };
  const ticketsBranch = { ...ticketsBase, [TL_PATH]: TL_BEYOND };
  assert.equal(Object.keys(ticketsBranch).length, 20, "the branch's ticket dir holds 20 ticket files");
  const root = laneRepo("s1-repo", ticketsBase, ticketsBranch);

  const log = path.join(TMP, "s1-git.log");
  const env = { ...process.env, PATH: `${gitStandIn(log)}${path.delimiter}${process.env.PATH ?? ""}` };
  const r = check(root, MANIFEST_TEXT, "s1-manifest.md", env);

  // The run reached the ticket comparison: TL's change beyond bookkeeping is reported out of bounds.
  assert.equal(r.status, 1, `exit 1 (TL changed beyond bookkeeping)${show(r)}`);
  assert.ok(r.stdout.split("\n").includes(`OUT  ${TL_PATH}`), `TL reported out of bounds${show(r)}`);

  const calls = invocations(log).map(subcommand);
  assert.ok(calls.length > 0, `the stand-in logged check's git calls${show(r)}`);
  const batches = calls.filter((c) => c.name === "cat-file" && c.rest.some((a) => a === "--batch" || a.startsWith("--batch=")));
  const perFileShows = calls.filter((c) => c.name === "show" && c.rest.some((a) => /^[^-][^:]*:.+/.test(a)));
  const fmt = (cs) => cs.map((c) => `git ${c.name} ${c.rest.join(" ")}`).join("\n");
  assert.equal(perFileShows.length, 0, `no \`git show <rev>:<file>\` invocation; logged:\n${fmt(perFileShows)}`);
  assert.ok(batches.length <= 2, `at most one \`cat-file --batch\` per revision (branch, merge-base); logged ${batches.length}:\n${fmt(batches)}`);
});

// ---------------------------------------------------------------------------------------------------------------
// S2 — Output unchanged
// ---------------------------------------------------------------------------------------------------------------

// Golden captured from the pre-change build: branch feat/e581-fanout-cat-file-batch at
// a248cf509692df176bcbecc0a70392c5eeb7ef16 (tools/fanout-manifest.ts last changed at 23edc1e7), `npm run build`,
// then this test's fixture. The temp-dir prefix is replaced by <TMP> on capture and on every run.
const S2_EXPECTED_STATUS = 1;
const S2_EXPECTED_STDOUT = [
  "owned (from 擁有): src/a.ts, test/a-*.test.mjs",
  "implicit lane bookkeeping: .current/la/**, specs/la-*.md, qa_reports|review_reports/*la* (case-insensitive)",
  "implicit ticket-file bookkeeping: docs/tickets/TL.md, docs/tickets/TN.md (only the status: line, Verification: lines, ## Open question, ## Decisions made during the work, ## Added during build)",
  "OUT  docs/tickets/TL.md",
  "OUT  docs/tickets/TM.md",
  "OUT  docs/tickets/TN.md",
  "fanout check: la — 4 file(s) changed, 3 out of bounds",
  "note: only committed changes were checked (git diff --no-renames --name-only main...feat/la-fixture); uncommitted and untracked work in the worktree was NOT checked (E158).",
  "note: prose restrictions inside 擁有 (e.g. （只限 …）) are not machine-checked.",
]
  .map((l) => `${l}\n`)
  .join("");
const S2_EXPECTED_STDERR = "";

/** Replace the temp-dir prefix (real and as os.tmpdir() spells it) by a fixed placeholder. */
const normalize = (s) => s.replaceAll(TMP, "<TMP>").replaceAll(RAW_TMP, "<TMP>");

test("S2 — Output unchanged", () => {
  // WHY: the speed-up is internal; what `check` prints and decides is the integrator's verdict. The fixture covers
  // every read result the batch must reproduce: present on both revisions (TO, fillers), changed beyond
  // bookkeeping (TL, read at the merge-base and the branch), present at the base and deleted on the branch (TM),
  // added on the branch (TN).
  const ticketsBase = { [TL_PATH]: TL, [TO_PATH]: TO, [TM_PATH]: TM, ...FILLERS };
  const ticketsBranch = { [TL_PATH]: TL_BEYOND, [TO_PATH]: TO, [TN_PATH]: TN, ...FILLERS };
  const root = laneRepo("s2-repo", ticketsBase, ticketsBranch);
  const r = check(root, MANIFEST_THREE, "s2-manifest.md");
  const got = { status: r.status, stdout: normalize(r.stdout), stderr: normalize(r.stderr) };
  const capture = `\n--- observed (normalized) ---\n${JSON.stringify(got, null, 2)}`;
  assert.equal(got.stdout, S2_EXPECTED_STDOUT, `stdout equals the pre-change golden${capture}`);
  assert.equal(got.stderr, S2_EXPECTED_STDERR, `stderr equals the pre-change golden${capture}`);
  assert.equal(got.status, S2_EXPECTED_STATUS, `exit status equals the pre-change golden${capture}`);
});
