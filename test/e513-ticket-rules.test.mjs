// Coded by @qa-engineer
// E513 (docs/tickets/E513.md, specs/e513-trial-scratch-copy.md) S9-S12: the full-suite verification becomes one plain
// command (`node scripts/check-scenario-tests.mjs --run`, which makes and removes its result file in Node), the ticket
// checker refuses a command verification that runs `rm` or `rmdir` (the host stops before a shell removal and a batch
// lane cannot answer), and the twelve E511 lines that carried a shell `rm` are rewritten to `agc trial` / `--run`.
// One test per scenario S9, S10 and S12.
//
// S9 runs `--run` in a scratch workspace with its own small test/ and ticket directory, never on this repository's
// suite.

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECKER = path.join(ROOT, "scripts", "check-scenario-tests.mjs");
const REPORTER = path.join(ROOT, "scripts", "scenario-results-node.mjs");
const CHECK_TICKETS = path.join(ROOT, "scripts", "check-tickets.mjs");

// Copy / Strings (specs/e513-trial-scratch-copy.md).
const P = "check-scenario-tests:";
const CST_USAGE = `${P} usage: node scripts/check-scenario-tests.mjs (--results <file> [--adapter <module>] | --run) [--tickets <dir>]`;
const noRm = (id) => `scenario ${id} has a command verification that runs rm or rmdir; use agc trial for a check on an edited scratch copy`;

const TMP_DIRS = [];
function mkTmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}
after(() => {
  for (const d of TMP_DIRS) fs.rmSync(d, { recursive: true, force: true });
});

/** Env for a child that may itself run `node --test`: not a child of this run, `node` first on PATH, own TMPDIR. */
function childEnv(tmpdir) {
  const env = { ...process.env, PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH ?? ""}` };
  delete env.NODE_TEST_CONTEXT;
  if (tmpdir) env.TMPDIR = tmpdir;
  return env;
}
function node(cwd, args, { tmpdir, timeout = 300000 } = {}) {
  const r = spawnSync(process.execPath, args, { cwd, encoding: "utf-8", env: childEnv(tmpdir), timeout, maxBuffer: 64 * 1024 * 1024 });
  const lines = (s) => (s ?? "").split("\n").map((l) => l.replace(/\r$/, "")).filter((l) => l !== "");
  return { code: r.status, out: lines(r.stdout), err: lines(r.stderr), raw: `exit ${r.status}\nstdout:\n${r.stdout}\nstderr:\n${r.stderr}` };
}

/** A ticket file in the docs/ticket-format.md format; `scenarios` is a list of [id, verification text]. */
function ticket(id, status, scenarios) {
  const body = scenarios
    .map(([sid, v]) => `### ${sid} — scenario ${sid}\n\n- Given a starting point\n- When something happens\n- Then a result shows\n- Verification: ${v}\n`)
    .join("\n");
  return ["---", `id: ${id}`, `title: fixture ticket ${id}`, "priority: P2", "depends on: []", "allowed paths: [src/fixture.ts]",
    "needs device or person: no", `status: ${status}`, "---", "", "## Scenarios", "", body].join("\n");
}

/** Every file under `dir`, relative, sorted. */
function listing(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const abs = path.join(d, e.name);
      if (e.isDirectory()) walk(abs);
      else out.push(path.relative(dir, abs));
    }
  };
  walk(dir);
  return out.sort();
}

const passing = (title) => `import test from "node:test";\ntest(${JSON.stringify(title)}, () => {});\n`;
const failing = (title) => `import test from "node:test";\ntest(${JSON.stringify(title)}, () => { throw new Error("red"); });\n`;

test("S9: check-scenario-tests runs the suite itself with --run — in a scratch workspace it runs every test/*.test.mjs with the sibling reporter into a Node-made temp file, gives the same report and exit status as --results, leaves no file behind, works with --tickets, and rejects --run with --results or --adapter (or neither) with exit 2 and the usage line", () => {
  // WHY: the full-suite verification line needed `r=$(mktemp) … rm -f "$r"` in the shell; --run makes and removes
  // the result file in Node so the line is one plain command. It must check exactly what --results checks on the
  // same run — only test/*.test.mjs (not test/helper.mjs, not a *.test.mjs outside test/), reporter found next to the
  // script (this workspace has no scripts/ directory) — and a failing suite still yields the report, not a crash.
  const ws = mkTmp("e513-cst-ws-");
  fs.mkdirSync(path.join(ws, "test"));
  fs.mkdirSync(path.join(ws, "other"));
  fs.mkdirSync(path.join(ws, "tix"));
  fs.writeFileSync(path.join(ws, "test", "a.test.mjs"), passing("S1: alpha"));
  fs.writeFileSync(path.join(ws, "test", "b.test.mjs"), passing("S2: beta") + `test("S3: gamma", () => { throw new Error("red"); });\n`);
  fs.writeFileSync(path.join(ws, "test", "helper.mjs"), failing("S4: helper"));
  fs.writeFileSync(path.join(ws, "other", "c.test.mjs"), failing("S5: outside"));

  // The reference: the suite run by hand over test/*.test.mjs with the same reporter, checked with --results.
  const refDir = mkTmp("e513-cst-ref-");
  const results = path.join(refDir, "results.xml");
  const ref = node(ws, ["--test", `--test-reporter=${REPORTER}`, `--test-reporter-destination=${results}`, "test/a.test.mjs", "test/b.test.mjs"]);
  assert.equal(ref.code, 1, `the reference suite has one failing test\n${ref.raw}`);
  assert.ok(fs.existsSync(results), "the reference results file was written");

  const cases = [
    { label: "every named test passed", tix: ticket("T1", "done", [["S1", "test test/a.test.mjs — S1: alpha"], ["S2", "test test/b.test.mjs — S2: beta"]]), code: 0 },
    {
      label: "a failing test, a non-suite file and a file outside test/",
      tix: ticket("T2", "done", [["S1", "test test/b.test.mjs — S3: gamma"], ["S2", "test test/helper.mjs — S4: helper"], ["S3", "test other/c.test.mjs — S5: outside"]]),
      code: 1,
    },
  ];
  for (const c of cases) {
    for (const f of fs.readdirSync(path.join(ws, "tix"))) fs.rmSync(path.join(ws, "tix", f));
    fs.writeFileSync(path.join(ws, "tix", "t.md"), c.tix);
    const before = listing(ws);
    const viaResults = node(ws, [CHECKER, "--results", results, "--tickets", "tix"]);
    assert.equal(viaResults.code, c.code, `${c.label}: --results\n${viaResults.raw}`);
    const tmp = mkTmp("e513-cst-tmp-");
    const viaRun = node(ws, [CHECKER, "--run", "--tickets", "tix"], { tmpdir: tmp });
    assert.equal(viaRun.code, viaResults.code, `${c.label}: --run exits as --results does\n${viaRun.raw}`);
    assert.deepEqual(viaRun.out, viaResults.out, `${c.label}: --run prints the same report as --results\n${viaRun.raw}`);
    assert.deepEqual(fs.readdirSync(tmp), [], `${c.label}: the temporary result file is removed`);
    assert.deepEqual(listing(ws), before, `${c.label}: --run leaves no file behind in the workspace`);
  }

  for (const args of [["--run", "--results", results], ["--run", "--adapter", REPORTER], ["--tickets", "tix"], []]) {
    const r = node(ws, [CHECKER, ...args]);
    assert.equal(r.code, 2, `${JSON.stringify(args)}\n${r.raw}`);
    assert.ok(r.err.includes(CST_USAGE), `${JSON.stringify(args)}: stderr carries the usage line cst.usage\n${r.raw}`);
  }
});

test("S10: the ticket checker rejects shell rm in a command verification — rm or rmdir as a command word (start, after whitespace, ;, &, |, ( or a quote, before whitespace or the end, inside bash -c too) is a problem naming agc trial; format and --rm are not", () => {
  // WHY: a ticket command that runs rm stops a batch lane at the host's permission prompt; the checker is where a
  // new ticket is caught before it is merged. Only the command word counts — a word or flag that merely contains
  // the letters rm (format, --rm, rm-tool, charm) is not a removal.
  const reported = [
    ["R1", "command rm -rf build"],
    ["R2", "command make clean && rm -f out.txt"],
    ["R3", "command true;rm x"],
    ["R4", "command true&rm x"],
    ["R5", "command ls|rm x"],
    ["R6", "command (rm x)"],
    ["R7", `command bash -c 'rm -rf "$d"'`],
    ["R8", `command sh -c "rmdir d"`],
    ["R9", "command rmdir empty-dir"],
    ["R10", "command echo done; rm"],
    ["R11", `command d=$(mktemp -d) && node x.mjs "$d"; s=$?; rm -rf "$d"; exit $s`],
    ["R12", "command node x.mjs\trm y"],
  ];
  const clean = [
    ["N1", "command node tools/format.mjs --check"],
    ["N2", "command docker run --rm image true"],
    ["N3", "command node scripts/x.mjs rm-tool"],
    ["N4", "command grep -l charm notes.txt"],
    ["N5", "command node --test test/rmx.test.mjs"],
  ];
  const dir = mkTmp("e513-tickets-");
  fs.writeFileSync(path.join(dir, "T9.md"), ticket("T9", "not started", [...reported, ...clean]));
  const r = node(dir, [CHECK_TICKETS, "T9.md"]);
  assert.equal(r.code, 1, r.raw);
  const problems = r.out.filter((l) => l.startsWith("check-tickets: T9.md: "));
  assert.deepEqual(
    problems,
    reported.map(([id]) => `check-tickets: T9.md: ${noRm(id)}`),
    `exactly the rm/rmdir scenarios are reported, each with tickets.no-rm\n${r.raw}`,
  );
  for (const [id] of clean) assert.ok(!r.raw.includes(`scenario ${id} `), `${id} is not reported\n${r.raw}`);

  fs.writeFileSync(path.join(dir, "T8.md"), ticket("T8", "not started", clean));
  const ok = node(dir, [CHECK_TICKETS, "T8.md"]);
  assert.equal(ok.code, 0, `a ticket whose commands only contain rm inside a word or flag passes\n${ok.raw}`);
});

// The six E511 tickets' S1 test files at the cut base (frozen fixture: the rewrite must keep the same files in the
// same order) and the three served files every S1 edits.
const E511_TESTS = {
  E511a: ["test/e474-question-relay.test.mjs", "test/e476-origin-main-reads.test.mjs", "test/e488-sop-reads.test.mjs", "test/e490-wave-done-host.test.mjs", "test/e493-launcher-precheck.test.mjs", "test/e466-prompt.test.mjs"],
  E511b: ["test/e410-task-alias-content-tail.test.mjs", "test/e443a-integrator-sop.test.mjs", "test/e466-integrator-sop.test.mjs", "test/e472-integrator-merge.test.mjs", "test/e473-close-before-finish.test.mjs"],
  E511c: ["test/e482-integrator-test-impact.test.mjs", "test/e486-insertion-lane.test.mjs", "test/e491-target-branch.test.mjs", "test/e492-stage6-any-host.test.mjs", "test/e494-launcher-refusal.test.mjs"],
  E511d: ["test/e495-same-wave-deps.test.mjs", "test/e496-checks-wait.test.mjs", "test/e497-raw-text-tests.test.mjs", "test/e428-tracker-mirror.test.mjs", "test/e430-mailbox-outside-lane.test.mjs"],
  E511e: ["test/e425-stop-ticket-batch.test.mjs", "test/e433-test-first-rules.test.mjs", "test/e443b-served-text.test.mjs", "test/e178a-integrator-role.test.mjs"],
  E511f: ["test/e285-integrator-session-handoff.test.mjs", "test/e286-integrator-trust-and-git.test.mjs", "test/e290-lane-protocol-generic.test.mjs"],
};
const SERVED = ["content/skill-integrator.md", "content/skill-conductor.md", "docs/lane-protocol.md"];
const s1Line = (tests) =>
  `- Verification: command node bin/agc-init.mjs trial ${SERVED.map((f) => `--file ${f}`).join(" ")} --insert-after-h1 "trial line" --append '## Trial section\\n\\ntrial text' -- node --test ${tests.join(" ")}`;

/** Splits a command line the way the shell would for plain words, "double" and 'single' quoted parts (no expansion). */
function words(cmd) {
  const out = [];
  let cur = null;
  for (let i = 0; i < cmd.length; i += 1) {
    const ch = cmd[i];
    if (ch === " ") {
      if (cur !== null) out.push(cur);
      cur = null;
    } else if (ch === "'" || ch === '"') {
      const close = cmd.indexOf(ch, i + 1);
      assert.ok(close > i, `unclosed quote in ${cmd}`);
      cur = (cur ?? "") + cmd.slice(i + 1, close);
      i = close;
    } else {
      cur = (cur ?? "") + ch;
    }
  }
  if (cur !== null) out.push(cur);
  return out;
}

test("S12: each rewritten E511 S1 command parses as the shell would — node first, the trial line and the trial section kept whole", () => {
  // WHY: the agc trial rewrite of each E511 S1 line must hand node the same words a shell would — node first, and
  // the quoted trial line and trial section each one argument — or the trial edits differ from the ones intended.
  const commands = [];
  for (const [id, tests] of Object.entries(E511_TESTS)) {
    commands.push([id, s1Line(tests).slice("- Verification: command ".length)]);
  }

  for (const [id, cmd] of commands) {
    const argv = words(cmd);
    assert.equal(argv[0], "node", cmd);
    assert.ok(argv.includes("trial line") && argv.includes("## Trial section\\n\\ntrial text"), `${id}: quoting parsed as the shell would`);
  }
});
