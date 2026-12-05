// Coded by @qa-engineer
// E513 (docs/tickets/E513.md, specs/e513-trial-scratch-copy.md) S1-S8: `agc trial` copies a commit into a scratch
// directory, edits the named files there, runs a command in it without a shell and removes the copy in Node, so a
// lane never needs a shell `rm` on a computed path (the host stops and asks before one, and nobody answers in a
// batch lane). One test per scenario S1-S8.
//
// Fixture repositories are scratch git repos under os.tmpdir(); agc runs as the CLI (bin/agc-init.mjs trial). Each
// run gets its own empty TMPDIR, so "the scratch copy is gone" is checked as "that TMPDIR is empty again" — the copy
// is made by fs.mkdtempSync(os.tmpdir()), which honours TMPDIR. Content checks copy the edited file to an absolute
// path outside the copy, so nothing here depends on what agc trial itself prints on stdout.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const AGC = path.join(ROOT, "bin", "agc-init.mjs");

// Copy / Strings (specs/e513-trial-scratch-copy.md).
const TRIAL_USAGE =
  "agc trial: usage: agc trial --file <path> [--file <path>]... [--delete-line <text>] [--insert-after-h1 <text>] [--append <text>] [--ref <ref>] -- <command> [<arg>...]";
const STR_USAGE_LINE = "  trial            run a command in an edited scratch copy of a commit, then remove the copy";
const HEADER_LINE =
  "//   agc trial --file <path>... [edits] [--ref <ref>] -- <command>  run it in an edited scratch copy, then remove the copy.";

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

const git = (cwd, args) => execFileSync("git", args, { cwd, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });

/** A scratch git repository with `files` ({ rel: text }) committed as one commit; returns its path. */
function repo(files, prefix = "e513-repo-") {
  const dir = mkTmp(prefix);
  git(dir, ["init", "-q"]);
  git(dir, ["config", "user.email", "qa@example.invalid"]);
  git(dir, ["config", "user.name", "qa"]);
  git(dir, ["config", "commit.gpgsign", "false"]);
  commit(dir, files, "fixture");
  return dir;
}
function commit(dir, files, message) {
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", message]);
  return git(dir, ["rev-parse", "HEAD"]).trim();
}

/**
 * Runs `agc trial <args>` in `cwd` with a fresh empty TMPDIR. NODE_TEST_CONTEXT is dropped so a `node --test` the
 * trial runs is a top-level run, not a child of this one. `node` is first on PATH so the command `node` resolves.
 */
function trial(cwd, args) {
  const tmp = mkTmp("e513-tmpdir-");
  const env = { ...process.env, TMPDIR: tmp, PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH ?? ""}` };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, [AGC, "trial", ...args], { cwd, encoding: "utf-8", env, timeout: 120000 });
  const leftover = fs.readdirSync(tmp);
  return { code: r.status, out: r.stdout ?? "", err: r.stderr ?? "", tmp, leftover, raw: `exit ${r.status}\nstdout:\n${r.stdout}\nstderr:\n${r.stderr}` };
}

/** A command (argv after `--`) that copies `rel` from the copy to the absolute path `dest`. */
const copyOut = (rel, dest) => ["node", "-e", "require('fs').copyFileSync(process.argv[1], process.argv[2])", rel, dest];
/** A command that writes a marker file at the absolute path `marker`: if it exists afterwards, the command ran. */
const touch = (marker) => ["node", "-e", "require('fs').writeFileSync(process.argv[1], 'ran')", marker];

const DOC = "intro line\n## Not the title\n# Title\nbody\n# Second heading\nend\n";

test("S1: trial runs the command on an edited copy of the committed tree — doc.md in the copy is the committed bytes plus the inserted line after the first heading line and the appended section; the working tree is unchanged; the exit status is the command's", () => {
  // WHY: this is the one-command replacement for the E511 scratch-copy shell line; it must produce the same bytes
  // that line produced (insert right after the first line starting with `# `, then "\n## Trial section\n\ntrial text\n"
  // after the current content), never touch the working tree, and hand back the command's own exit status.
  const checkTest = [
    'import test from "node:test";',
    'import assert from "node:assert/strict";',
    'import fs from "node:fs";',
    'test("doc", () => assert.equal(fs.readFileSync("doc.md", "utf8"), fs.readFileSync("expected.txt", "utf8")));',
    "",
  ].join("\n");
  const expected = "intro line\n## Not the title\n# Title\ntrial line\nbody\n# Second heading\nend\n" + "\n## Trial section\n\ntrial text\n";
  const dir = repo({ "doc.md": DOC, "expected.txt": expected, "check.test.mjs": checkTest, "stale.txt": DOC });
  const stale = checkTest.replace("expected.txt", "stale.txt");
  commit(dir, { "stale.test.mjs": stale }, "stale test");
  const edits = ["--file", "doc.md", "--insert-after-h1", "trial line", "--append", "## Trial section\\n\\ntrial text"];

  const ok = trial(dir, [...edits, "--", "node", "--test", "check.test.mjs"]);
  assert.equal(ok.code, 0, `a passing test in the copy makes agc trial exit 0\n${ok.raw}`);

  const out = path.join(mkTmp("e513-out-"), "doc.md");
  const shown = trial(dir, [...edits, "--", ...copyOut("doc.md", out)]);
  assert.equal(shown.code, 0, shown.raw);
  assert.equal(fs.readFileSync(out, "utf-8"), expected, "the copy's doc.md is byte-equal to the committed doc.md with the two edits");

  const failing = trial(dir, [...edits, "--", "node", "--test", "stale.test.mjs"]);
  assert.equal(failing.code, 1, `a failing test in the copy makes agc trial exit with the command's status 1\n${failing.raw}`);

  assert.equal(fs.readFileSync(path.join(dir, "doc.md"), "utf-8"), DOC, "the working-tree doc.md is unchanged");
  assert.equal(git(dir, ["status", "--porcelain"]), "", "the working tree has no change at all");
});

test("S2: delete-line removes every line holding the substring — in each named file both RULE-X lines are gone and every other line is unchanged, in order", () => {
  // WHY: --delete-line is how a reverse check removes a rule sentence from a scratch copy; it must remove every
  // matching line (not just the first) and leave the rest of the file byte-for-byte in order. Edits apply to every
  // named file, and --delete-line runs before --append, so appended text holding the substring survives.
  const a = "# A\nkeep one\nthe RULE-X first\nkeep two\nalso RULE-X here\nkeep three\n";
  const b = "RULE-X at the top\n# B\nb keep\n";
  const dir = repo({ "a.md": a, "sub/b.md": b });
  const outDir = mkTmp("e513-out-");
  const outA = path.join(outDir, "a.md");
  const outB = path.join(outDir, "b.md");
  const cmd = ["node", "-e", "const fs=require('fs');fs.copyFileSync('a.md',process.argv[1]);fs.copyFileSync('sub/b.md',process.argv[2])", outA, outB];
  const r = trial(dir, ["--file", "a.md", "--file", "sub/b.md", "--delete-line", "RULE-X", "--", ...cmd]);
  assert.equal(r.code, 0, r.raw);
  assert.equal(fs.readFileSync(outA, "utf-8"), "# A\nkeep one\nkeep two\nkeep three\n");
  assert.equal(fs.readFileSync(outB, "utf-8"), "# B\nb keep\n");

  const ordered = trial(dir, ["--file", "a.md", "--delete-line", "RULE-X", "--append", "tail RULE-X", "--", ...copyOut("a.md", outA)]);
  assert.equal(ordered.code, 0, ordered.raw);
  assert.equal(fs.readFileSync(outA, "utf-8"), "# A\nkeep one\nkeep two\nkeep three\n\ntail RULE-X\n", "--delete-line runs before --append");
});

test("S3: the copy is removed whatever the outcome — after a command exiting 0, one exiting 1 and a command name that does not exist, no scratch directory is left and agc trial exits 0, 1 and non-zero", () => {
  // WHY: the whole point of agc trial is that the removal happens in Node, in a finally, so no shell rm is ever
  // needed — a failing or unstartable command must not leak the copy.
  const dir = repo({ "doc.md": DOC });
  const printCwd = (code) => ["node", "-e", `console.log(process.cwd()); process.exit(${code})`];
  for (const code of [0, 1]) {
    const r = trial(dir, ["--file", "doc.md", "--append", "x", "--", ...printCwd(code)]);
    assert.equal(r.code, code, r.raw);
    const ran = r.out.split("\n").map((l) => l.trim()).find((l) => l.startsWith(fs.realpathSync(r.tmp)));
    assert.ok(ran, `the command ran in a directory under the run's TMPDIR\n${r.raw}`);
    assert.ok(!fs.existsSync(ran), `the copy ${ran} is gone`);
    assert.deepEqual(r.leftover, [], `no scratch directory left after exit ${code}`);
  }
  const missing = trial(dir, ["--file", "doc.md", "--append", "x", "--", "e513-no-such-command-qa"]);
  assert.notEqual(missing.code, 0, missing.raw);
  assert.notEqual(missing.code, null, `agc trial exits with a status, not a crash by signal\n${missing.raw}`);
  assert.deepEqual(missing.leftover, [], "no scratch directory left when the command cannot start");
});

test("S4: an edit that matches nothing stops before the command runs — each case exits 2 naming the file and the edit (or printing the usage line), never runs the command and leaves no scratch directory", () => {
  // WHY: a trial whose edit silently did nothing would run the tests on an unedited copy and pass for the wrong
  // reason; it must stop with exit 2 before running anything. A path outside the committed tree (including one that
  // climbs out with ..) is never copied or edited.
  const dir = repo({ "doc.md": DOC, "plain.md": "no heading here\n## only level two\n" });
  fs.writeFileSync(path.join(dir, "untracked.md"), "# Untracked\n");
  const markerDir = mkTmp("e513-marker-");
  let n = 0;
  const cases = [
    { label: "insert-after-h1 on a file with no `# ` heading", args: ["--file", "plain.md", "--insert-after-h1", "x"], names: ["plain.md", "--insert-after-h1"] },
    { label: "delete-line found in no line of one named file", args: ["--file", "doc.md", "--file", "plain.md", "--delete-line", "body"], names: ["plain.md", "--delete-line"] },
    { label: "--file not in the committed tree (untracked)", args: ["--file", "untracked.md", "--append", "x"], names: ["untracked.md"] },
    { label: "--file that climbs out of the tree", args: ["--file", "../outside.md", "--append", "x"], names: ["../outside.md"] },
  ];
  for (const c of cases) {
    const marker = path.join(markerDir, `m${++n}`);
    const r = trial(dir, [...c.args, "--", ...touch(marker)]);
    assert.equal(r.code, 2, `${c.label}\n${r.raw}`);
    for (const name of c.names) assert.ok(r.err.includes(name), `${c.label}: stderr names ${name}\n${r.raw}`);
    assert.ok(!fs.existsSync(marker), `${c.label}: the command never ran`);
    assert.deepEqual(r.leftover, [], `${c.label}: no scratch directory left`);
  }
  const usageCases = [
    { label: "no --file", args: ["--append", "x", "--", ...touch(path.join(markerDir, "u1"))], marker: "u1" },
    { label: "no --", args: ["--file", "doc.md", "--append", "x", ...touch(path.join(markerDir, "u2"))], marker: "u2" },
    { label: "nothing after --", args: ["--file", "doc.md", "--append", "x", "--"], marker: null },
  ];
  for (const c of usageCases) {
    const r = trial(dir, c.args);
    assert.equal(r.code, 2, `${c.label}\n${r.raw}`);
    assert.ok(r.err.split("\n").includes(TRIAL_USAGE), `${c.label}: stderr carries the usage line trial.usage\n${r.raw}`);
    if (c.marker) assert.ok(!fs.existsSync(path.join(markerDir, c.marker)), `${c.label}: the command never ran`);
    assert.deepEqual(r.leftover, [], `${c.label}: no scratch directory left`);
  }
  assert.equal(fs.readFileSync(path.join(dir, "doc.md"), "utf-8"), DOC, "the working tree is untouched");
});

test("S5: only the committed tree is copied — the copy starts from the committed doc.md without the uncommitted change, and with --ref from that older commit's doc.md", () => {
  // WHY: the copy is `git archive <ref>`, so a trial checks what is committed (what a reviewer and CI see), never
  // a half-edited working tree; --ref lets the same check run against an older commit.
  const older = "# Old\nold body\n";
  const dir = repo({ "doc.md": older });
  const oldSha = git(dir, ["rev-parse", "HEAD"]).trim();
  commit(dir, { "doc.md": DOC }, "newer doc");
  fs.writeFileSync(path.join(dir, "doc.md"), DOC + "UNCOMMITTED CHANGE\n");
  const out = path.join(mkTmp("e513-out-"), "doc.md");

  const head = trial(dir, ["--file", "doc.md", "--append", "x", "--", ...copyOut("doc.md", out)]);
  assert.equal(head.code, 0, head.raw);
  assert.equal(fs.readFileSync(out, "utf-8"), DOC + "\nx\n", "HEAD's doc.md plus the append, no uncommitted change");

  const atRef = trial(dir, ["--file", "doc.md", "--append", "x", "--ref", oldSha, "--", ...copyOut("doc.md", out)]);
  assert.equal(atRef.code, 0, atRef.raw);
  assert.equal(fs.readFileSync(out, "utf-8"), older + "\nx\n", "--ref copies that commit's doc.md");
  assert.equal(fs.readFileSync(path.join(dir, "doc.md"), "utf-8"), DOC + "UNCOMMITTED CHANGE\n", "the working tree keeps its change");
});

test("S6: the command runs without a shell — `$(echo hi)` after -- is printed literally", () => {
  // WHY: the arguments after -- are an argv, not a shell string; a shell would expand $(…) (and with it any
  // injected command), so the literal text proves no shell sits between agc trial and the command.
  const dir = repo({ "doc.md": DOC });
  const r = trial(dir, ["--file", "doc.md", "--append", "x", "--", "node", "-e", "console.log(process.argv[1])", "$(echo hi)"]);
  assert.equal(r.code, 0, r.raw);
  assert.ok(r.out.split("\n").includes("$(echo hi)"), `the command printed $(echo hi) literally\n${r.raw}`);
  assert.ok(!r.out.split("\n").includes("hi"), `no shell expanded it\n${r.raw}`);
});

test("S7: node_modules is reachable in the copy — the copy's node_modules is a symbolic link to the root's node_modules, and no link is made when the root has none", () => {
  // WHY: test commands in the copy need the repository's installed packages; git archive never carries
  // node_modules, so agc trial links it (and makes nothing up when there is none to link).
  const report = ["node", "-e", "const fs=require('fs');let s;try{s=fs.lstatSync('node_modules')}catch{s=null}console.log(JSON.stringify(s?{link:s.isSymbolicLink(),real:fs.realpathSync('node_modules')}:null))"];
  const parse = (r) => JSON.parse(r.out.trim().split("\n").filter((l) => l.startsWith("{") || l === "null").pop());

  const withModules = repo({ "doc.md": DOC, ".gitignore": "node_modules/\n" });
  fs.mkdirSync(path.join(withModules, "node_modules", "pkg"), { recursive: true });
  const r1 = trial(withModules, ["--file", "doc.md", "--append", "x", "--", ...report]);
  assert.equal(r1.code, 0, r1.raw);
  const seen = parse(r1);
  assert.ok(seen && seen.link === true, `node_modules in the copy is a symbolic link\n${r1.raw}`);
  assert.equal(seen.real, fs.realpathSync(path.join(withModules, "node_modules")), "it points at the root's node_modules");
  assert.ok(fs.existsSync(path.join(withModules, "node_modules", "pkg")), "removing the copy left the root's node_modules intact");

  const without = repo({ "doc.md": DOC });
  const r2 = trial(without, ["--file", "doc.md", "--append", "x", "--", ...report]);
  assert.equal(r2.code, 0, r2.raw);
  assert.equal(parse(r2), null, `no node_modules in the copy when the root has none\n${r2.raw}`);
});

test("S8: agc trial is documented — the agc-init.mjs comment header and STR_USAGE each have one agc trial line, and docs/install.md has one agc trial section between the pull-request host section and the Feature lanes section naming every option, the -- command, the exit statuses and the removal", () => {
  // WHY: a subcommand nobody can find is not a replacement for the shell line; the CLI's own header and help, and
  // the install guide, are where an agent looks. The init and pr-host lines stay as they were.
  const src = fs.readFileSync(AGC, "utf-8").split("\n");
  let end = 1;
  while (end < src.length && src[end].startsWith("//")) end += 1;
  const header = src.slice(1, end);
  const trialHeader = header.filter((l) => l.includes("agc trial"));
  assert.deepEqual(trialHeader, [HEADER_LINE], "the comment header has exactly one agc trial line, trial.header-line");
  const prHostAt = header.findIndex((l) => l.includes("agc pr-host"));
  assert.ok(prHostAt >= 0, "the header lists agc pr-host");
  assert.equal(header[prHostAt + 1], HEADER_LINE, "the agc trial line sits directly after the agc pr-host line");

  const ws = mkTmp("e513-help-");
  const help = spawnSync(process.execPath, [AGC, "init", "--help"], { cwd: ws, encoding: "utf-8" });
  assert.equal(help.status, 0, help.stderr);
  const lines = help.stdout.split("\n");
  assert.equal(lines.filter((l) => /^ {2}trial\b/.test(l)).length, 1, `STR_USAGE has one trial line\n${help.stdout}`);
  const prHostLine = lines.findIndex((l) => l.startsWith("  pr-host "));
  assert.ok(prHostLine >= 0, help.stdout);
  assert.equal(lines[prHostLine + 1], STR_USAGE_LINE, "the trial line (trial.str-usage-line) follows the pr-host line");

  const doc = fs.readFileSync(path.join(ROOT, "docs", "install.md"), "utf-8").split("\n");
  const trialHeadings = doc.map((l, i) => [l, i]).filter(([l]) => /^### /.test(l) && l.includes("agc trial"));
  assert.equal(trialHeadings.length, 1, "docs/install.md has exactly one ### section for agc trial");
  const at = trialHeadings[0][1];
  const prSection = doc.findIndex((l) => l.startsWith("### Recording the pull-request host"));
  const lanes = doc.findIndex((l) => l.startsWith("## Feature lanes"));
  assert.ok(prSection >= 0 && lanes >= 0, "both anchors exist");
  assert.ok(prSection < at && at < lanes, "the section sits after the pull-request host section and before ## Feature lanes");
  let stop = at + 1;
  while (stop < doc.length && !/^#{2,3} /.test(doc[stop])) stop += 1;
  const body = doc.slice(at, stop).join("\n");
  for (const opt of ["--file", "--delete-line", "--insert-after-h1", "--append", "--ref"]) {
    assert.ok(body.includes(opt), `the section names ${opt}`);
  }
  assert.ok(/(^|[\s`])--([\s`]|$)/m.test(body), "the section names the -- that starts the command");
  assert.ok(/exit/i.test(body) && /\b2\b/.test(body), "the section names the exit statuses (2 for a usage or edit error)");
  assert.ok(/remov/i.test(body) && /(every|always|whatever|each)/i.test(body), "the section says the copy is removed in every case");
});
