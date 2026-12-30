import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import {
  loadConductor, makeDeps, cleanup, dump, git, gitOk, makeStartEnv, startRecordText, writeIn, commitAll, fromAnotherClone, recordRun, command, start,
  CONDUCTOR_SLASH, USAGE, NOT_READY, START, CLOSED, NOT_CLOSED, SCRIPT,
} from "./fixtures/e466/harness.mjs";

after(cleanup);

const RECORD = "docs/discussions/r1.md";
const TARGET = "target main (origin default branch)";
const FALLBACK = (why) => `target main (default — origin default branch not found: ${why})`;
const BAD_ID = 'conductor: record-of takes a ticket id of 1 to 64 letters, digits, ".", "_" and "-"';
const ONLY_NOT_STARTED = "a run is started only for a ticket that is not started";
const NO_RECORD = (id) => `no approved record holds ticket ${id}`;
const SEVERAL = (id, n) => `ticket ${id} is in ${n} approved records; name one of them`;
const FETCH_FAILED = (branch, why) => `git fetch origin ${branch} failed: ${why}`;

const ticketText = (id, status) =>
  ["---", `id: ${id}`, `title: Look-up fixture ${id}`, ...(status === undefined ? [] : [`status: ${status}`]), "---", "", "## Context", "", "A fixture ticket.", ""].join("\n");
const ticketFiles = (statuses) => Object.fromEntries(Object.entries(statuses).map(([id, status]) => [`docs/tickets/${id}.md`, ticketText(id, status)]));
const recordOf = (...ids) => startRecordText({ rows: ids.map((id) => ["1", id, "—"]) });
const approved = (key, ...tickets) => [`record ${key}`, ...tickets.map(([id, wave, status]) => `ticket ${id} — wave ${wave}, ${status}`)];

function writeFiles(checkout, files) {
  for (const [key, text] of Object.entries(files)) writeIn(checkout, key, text);
}

function makeLookEnv(files, options) {
  const env = makeStartEnv(options);
  for (const key of [env.recordKey, env.otherKey, "docs/tickets"]) fs.rmSync(path.join(env.primary, key), { recursive: true });
  writeFiles(env.primary, typeof files === "function" ? files(env) : files);
  commitAll(env.primary, "the records and tickets of the look-up", env.branch);
  return env;
}

async function look(C, env, args, options) {
  const h = await command(C, env, ["record-of", ...(typeof args === "string" ? ["--ticket", args] : args)], options);
  return { ...h, answer: [h.code, h.out.flatMap((l) => l.split("\n")), h.err.flatMap((l) => l.split("\n"))] };
}

function assertFound(h, lines, what) {
  assert.deepEqual(h.answer, [0, lines, []], `${what}: exit 0 and these lines\n${dump(h)}`);
}

function assertNotReady(h, reason, what, out = [TARGET]) {
  assert.deepEqual(h.answer, [1, out, [`${NOT_READY}${reason}`]], `${what}: exit 1 and one reason\n${dump(h)}`);
}

function watchGit(calls, answer) {
  return (deps) => {
    const run = deps.git;
    deps.git = (args, cwd) => {
      calls.push(args);
      return answer?.(args, calls.length - 1) ?? run(args, cwd);
    };
  };
}

function contentsUnder(place) {
  if (!fs.statSync(place).isDirectory()) return fs.readFileSync(place, "utf8");
  return Object.fromEntries(fs.readdirSync(place).sort().map((name) => [name, contentsUnder(path.join(place, name))]));
}
const conductorFiles = (env) =>
  Object.fromEntries(fs.readdirSync(env.gitCommonDir).filter((n) => n.startsWith("agc-")).sort().map((n) => [n, contentsUnder(path.join(env.gitCommonDir, n))]));
const checkoutOf = (env) => ({
  head: gitOk(["rev-parse", "HEAD"], env.primary),
  branch: gitOk(["rev-parse", "--abbrev-ref", "HEAD"], env.primary),
  branches: gitOk(["for-each-ref", "--format=%(refname) %(objectname)", "refs/heads"], env.primary),
  changes: git(["status", "--porcelain"], env.primary).stdout,
});
const windowActs = (h) => h.timeline.filter((e) => ["open", "write", "close"].includes(e.kind));
const firstLineOfGit = (args, cwd) => {
  const r = git(args, cwd);
  assert.notEqual(r.status, 0, `git ${args[0]} fails in the fixture`);
  return r.stderr.split("\n")[0];
};

async function atHome(home, act) {
  const saved = process.env.HOME;
  process.env.HOME = home;
  try {
    return await act();
  } finally {
    if (saved === undefined) delete process.env.HOME;
    else process.env.HOME = saved;
  }
}

test("S1: record-of names the one approved record that holds the ticket and every ticket of its wave table, in the order of the table, each with its wave and status", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({
    [RECORD]: startRecordText({ rows: [["2", "T3", "—"], ["1", "T1", "—"], ["2", "T2", "T1"], ["3", "T6", "—"], ["3", "T4", "T2, T3"], ["3", "T5", "—"]] }),
    ...ticketFiles({ T1: "not started", T2: "not started", T3: "done", T4: "stopped — vendor firmware late", T6: "" }),
  });
  const h = await look(C, env, "T1");
  assertFound(h, [
    TARGET,
    "record docs/discussions/r1.md",
    "ticket T3 — wave 2, done",
    "ticket T1 — wave 1, not started",
    "ticket T2 — wave 2, not started",
    "ticket T6 — wave 3, no status",
    "ticket T4 — wave 3, stopped — vendor firmware late",
    "ticket T5 — wave 3, no file",
  ], "one approved record");
  assert.equal((await start(C, env, { record: RECORD })).out[0], h.out[0], "the target line is the one that start prints");
});

test("S2: record-of reads the ticket files and the records on origin's default branch and not in the checkout, which stays as it is", async () => {
  const C = await loadConductor();
  const env = makeLookEnv(ticketFiles({ T1: "not started" }), { branch: "trunk" });
  const trunk = "target trunk (origin default branch)";
  const merged = "docs/discussions/merged.md";
  fromAnotherClone(env, (clone) => writeFiles(clone, { [merged]: recordOf("T20"), ...ticketFiles({ T20: "not started", T40: "not started" }) }));
  writeFiles(env.primary, { "docs/discussions/mine.md": recordOf("T30", "T40"), ...ticketFiles({ T30: "not started" }) });
  const before = checkoutOf(env);
  assert.equal(before.branch, "trunk");
  assert.notEqual(before.changes, "", "the working tree holds files of its own");

  const found = [trunk, ...approved(merged, ["T20", 1, "not started"])];
  assertFound(await look(C, env, "T20"), found, "a record that was merged since the last fetch");
  assertNotReady(await look(C, env, "T30"), START.noTicketFile("T30"), "a ticket file in the working tree only", [trunk]);
  assertNotReady(await look(C, env, "T40"), NO_RECORD("T40"), "a record in the working tree only", [trunk]);
  assert.deepEqual(checkoutOf(env), before, "HEAD, the branch, every local branch and the changes are what they were");

  gitOk(["switch", "-q", "-c", "other"], env.primary);
  const beside = checkoutOf(env);
  assertFound(await look(C, env, "T20"), found, "the checkout is on another branch");
  assert.deepEqual(checkoutOf(env), beside, "the other branch stays as it is");
});

test("S3: record-of opens no window, sends no key and writes none of the conductor's files, whether it finds the record or answers not ready", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({ [RECORD]: recordOf("T1", "T3"), ...ticketFiles({ T1: "not started", T3: "done" }) }, { config: { conductorEvents: true } });
  const before = checkoutOf(env);
  const answers = {
    T1: (h) => assertFound(h, [TARGET, ...approved(RECORD, ["T1", 1, "not started"], ["T3", 1, "done"])], "T1"),
    T3: (h) => assertNotReady(h, `ticket T3 has status done; ${ONLY_NOT_STARTED}`, "T3"),
  };
  for (const [id, assertAnswer] of Object.entries(answers)) {
    const h = await look(C, env, id);
    assertAnswer(h);
    assert.deepEqual(windowActs(h), [], `${id}: no window is opened or closed and no key is sent`);
    assert.deepEqual(conductorFiles(env), {}, `${id}: git's directory holds no file of the conductor`);
    assert.deepEqual(checkoutOf(env), before, `${id}: the checkout is as it was`);
  }
});

test("S4: record-of answers not ready for a ticket without a file, also when a record names it or its id begins with a hyphen", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({ [RECORD]: recordOf("T1", "T9"), ...ticketFiles({ T1: "not started" }) });
  for (const id of ["T9", "T99", "-x"]) {
    assertNotReady(await look(C, env, id), `ticket ${id} has no file in docs/tickets`, id);
  }
});

test("S5: record-of names no record for a ticket that is not `not started` and gives the status as the file has it", async () => {
  const C = await loadConductor();
  const statuses = {
    D1: "done", M1: "stopped — awaiting manual verification", V1: "stopped — vendor firmware late", N1: undefined, D2: "done", D3: "done",
  };
  const env = makeLookEnv({
    [RECORD]: recordOf("D1", "M1", "V1", "N1", "D2"), "docs/discussions/r2.md": recordOf("D2"), ...ticketFiles(statuses),
  });
  for (const [id, status] of Object.entries(statuses)) {
    const has = status === undefined ? "no status" : `status ${status}`;
    assertNotReady(await look(C, env, id), `ticket ${id} has ${has}; ${ONLY_NOT_STARTED}`, `${id}, ${has}`);
  }
});

test("S6: a file that names the ticket and is no approved record of it is not found", async () => {
  const C = await loadConductor();
  const env = makeLookEnv(ticketFiles({ T1: "not started" }));
  const waves = ["", "## More waves", "", "| wave | ticket | depends on |", "|---|---|---|", "| 1 | T1 | — |", ""].join("\n");
  const files = {
    "an approval table without a row": [RECORD, startRecordText({ approvals: [] })],
    "an approval row decided by an agent only": [RECORD, startRecordText({ approvals: ["代理"] })],
    "two wave tables": [RECORD, `${startRecordText()}${waves}`],
    "a wave table with a row that cannot be read": [RECORD, startRecordText({ rows: [["1", "T1", "—"], ["x", "T2", "—"]] })],
    "a wave table with T10 and T1 in the other text": [RECORD, `${recordOf("T10")}\nThis record says a word on T1 too.\n`],
    "no wave table and T1 in another table": [RECORD, `${startRecordText({ rows: null })}\n| ticket | note |\n|---|---|\n| T1 | later |\n`],
    "a path that start does not take": ["docs/my records/r1.md", recordOf("T1")],
    "a name that does not end in .md": ["docs/discussions/r1.txt", recordOf("T1")],
  };
  for (const [what, [key, text]] of Object.entries(files)) {
    const file = writeIn(env.primary, key, text);
    commitAll(env.primary, what, env.branch);
    assertNotReady(await look(C, env, "T1"), "no approved record holds ticket T1", what);
    fs.rmSync(file);
  }
  writeIn(env.primary, RECORD, recordOf("T1"));
  commitAll(env.primary, "an approved record", env.branch);
  assertFound(await look(C, env, "T1"), [TARGET, ...approved(RECORD, ["T1", 1, "not started"])], "an approved record in the same place");
});

test("S7: with several approved records of the ticket record-of names each of them with its tickets, in the order of their paths, and chooses none", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({
    "notes/a.md": recordOf("T1"),
    "docs/discussions/b.md": recordOf("T1", "T2"),
    "docs/discussions/a-draft.md": startRecordText({ approvals: null }),
    "docs/discussions/c.md": recordOf("T2"),
    ...ticketFiles({ T1: "not started", T2: "done" }),
  });
  assertNotReady(await look(C, env, "T1"), "ticket T1 is in 2 approved records; name one of them", "two approved records, a draft and a record of another ticket", [
    TARGET,
    "record docs/discussions/b.md",
    "ticket T1 — wave 1, not started",
    "ticket T2 — wave 1, done",
    "record notes/a.md",
    "ticket T1 — wave 1, not started",
  ]);
});

test("S8: record-of answers a wrong command line with the usage line, and an id of another form with one sentence, with exit 2 and before it runs git", async () => {
  const C = await loadConductor();
  assert.ok(USAGE.endsWith(" | take-answers [--manifest <manifest>] | record-of --ticket <id>"), "the usage line names record-of last");
  const env = makeLookEnv({ [RECORD]: recordOf("T1"), ...ticketFiles({ T1: "not started" }) });
  assertFound(await look(C, env, "T1"), [TARGET, ...approved(RECORD, ["T1", 1, "not started"])], "the right command line");

  async function assertAnswered(line, args) {
    const calls = [];
    const h = await look(C, env, args, { patch: watchGit(calls) });
    const what = `record-of ${JSON.stringify(args)}`;
    assert.deepEqual([h.code, h.out, h.err], [2, [], [line]], what);
    assert.deepEqual(calls, [], `${what}: git is not run`);
  }
  for (const args of [
    [], ["--ticket"], ["--record", "T1"], ["--ticket", "T1", "--ticket", "T2"], ["--ticket", "T1", "extra"], ["--ticket", "T1", "--by", "somebody"],
    ["--ticket", "T1", "--target", "main"],
  ]) await assertAnswered(USAGE, args);
  for (const id of ["", "a".repeat(65), "T 1", "T/1", "T:1", "T1\n"]) await assertAnswered(BAD_ID, ["--ticket", id]);
});

test("S9: record-of says when it is outside a repository and when origin does not answer, and takes main where origin names no default branch", async () => {
  const C = await loadConductor();
  const files = { [RECORD]: recordOf("T1"), ...ticketFiles({ T1: "not started" }) };
  const found = approved(RECORD, ["T1", 1, "not started"]);

  const outside = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "e750-outside-"));
  try {
    assertNotReady(await look(C, { primary: outside }, "T1"), "this directory is not inside a git repository", "outside a repository", []);
  } finally {
    fs.rmSync(outside, { recursive: true, force: true });
  }

  const cut = makeLookEnv(files);
  gitOk(["remote", "set-url", "origin", path.join(cut.dir, "nowhere.git")], cut.primary);
  const noAnswer = firstLineOfGit(["ls-remote", "--symref", "origin", "HEAD"], cut.primary);
  const noFetch = firstLineOfGit(["fetch", "-q", "--", "origin", "main"], cut.primary);
  assertNotReady(await look(C, cut, "T1"), FETCH_FAILED("main", noFetch), "an origin that cannot be reached", [FALLBACK(noAnswer)]);

  const headless = makeLookEnv(files);
  gitOk(["--git-dir", headless.origin, "symbolic-ref", "HEAD", "refs/heads/nowhere"], headless.dir);
  assertFound(await look(C, headless, "T1"), [FALLBACK("origin names no HEAD"), ...found], "an origin that names no default branch");

  const silent = makeLookEnv(files, { branch: "trunk" });
  const patch = watchGit([], (args) => (args[0] === "fetch" ? { status: 128, stdout: "", stderr: "" } : undefined));
  assertNotReady(await look(C, silent, "T1", { patch }), "git fetch origin trunk failed: exit 128", "a fetch that prints nothing", ["target trunk (origin default branch)"]);
});

test("S10: with local knowledge files record-of reads the tickets and the records in the working tree, without the files that git ignores, and with local artifacts alone it reads the target branch", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({ [RECORD]: startRecordText({ rows: [["1", "L1", "—"], ["2", "L2", "L1"]], approvals: [] }) }, { config: { artifacts: "local", knowledge: "local" } });
  fs.appendFileSync(path.join(env.gitCommonDir, "info", "exclude"), "/docs/tickets/\n/private/\n");
  writeFiles(env.primary, { [RECORD]: startRecordText({ rows: [["1", "L1", "—"], ["2", "L2", "L1"]] }), ...ticketFiles({ L1: "not started", L2: "done" }) });
  assert.equal(checkoutOf(env).changes, ` M ${RECORD}\n`, "the approval row is in no commit, and git ignores the ticket files");
  const first = approved(RECORD, ["L1", 1, "not started"], ["L2", 2, "done"]);
  assertFound(await look(C, env, "L1"), [TARGET, ...first], "a record with its approval row in the working tree");

  writeIn(env.primary, "private/second.md", recordOf("L1"));
  assertFound(await look(C, env, "L1"), [TARGET, ...first], "a second record that git ignores");

  writeIn(env.primary, "notes/second.md", recordOf("L1"));
  assert.match(checkoutOf(env).changes, /^\?\? notes\/$/m, "git neither tracks nor ignores the second record");
  assertNotReady(await look(C, env, "L1"), SEVERAL("L1", 2), "a second record that is not tracked", [
    TARGET, ...first, ...approved("notes/second.md", ["L1", 1, "not started"]),
  ]);

  const artifacts = makeLookEnv({}, { config: { artifacts: "local" } });
  writeFiles(artifacts.primary, { [RECORD]: recordOf("L1"), ...ticketFiles({ L1: "not started" }) });
  assertNotReady(await look(C, artifacts, "L1"), "ticket L1 has no file in docs/tickets", "local artifacts and no local knowledge files");
});

test("S11: record-of finds the ticket's file by its id field in the configured ticket directory, takes ids of any script, and hands no id to git", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({});
  const composed = String.fromCodePoint(0x65, 0x301);
  assert.notEqual(composed.normalize("NFC"), composed, "the letter and its mark are two characters that have a composed form");
  const ids = { a: "v2.1_a-b", b: `票${String.fromCodePoint(0x967)}`, c: `caf${composed}-1`, d: "L".padEnd(64, "x"), e: "7" };
  assert.equal(ids.d.length, 64);
  fromAnotherClone(env, (clone) => writeFiles(clone, {
    ".current/.config.json": `${JSON.stringify({ schema_version: 2, ticketDir: "work/tickets" })}\n`,
    [RECORD]: recordOf("T1", ...Object.values(ids)),
    "work/tickets/first.md": ticketText("T1", "not started"),
    "work/tickets/T9.md": ticketText("T8", "not started"),
    ...Object.fromEntries(Object.entries(ids).map(([name, id]) => [`work/tickets/${name}.md`, ticketText(id, "not started")])),
  }));

  const found = [TARGET, ...approved(RECORD, ...["T1", ...Object.values(ids)].map((id) => [id, 1, "not started"]))];
  for (const id of ["T1", ...Object.values(ids)]) {
    const calls = [];
    assertFound(await look(C, env, id, { patch: watchGit(calls) }), found, id);
    if (id === ids.e) continue;
    const given = calls.flat().filter((arg) => arg.normalize("NFC").includes(id.normalize("NFC")));
    assert.deepEqual(given, [], `${id}: no argument of git holds the id`);
  }
  assertNotReady(await look(C, env, "T9"), "ticket T9 has no file in work/tickets", "a file named T9.md whose id is T8");
  assertNotReady(await look(C, env, "T8"), NO_RECORD("T8"), "the ticket of the file named T9.md");
});

test("S12: record-of prints one line for each item, with one blank for a line break, <primary> for the primary checkout's path and ~ for the home directory", async () => {
  const C = await loadConductor();
  const env = makeLookEnv(({ primary, dir }) => ({
    [RECORD]: recordOf("T1", "T2"), ...ticketFiles({ T1: "not started", T2: `"stopped — see ${primary}/log\\nand ${dir}/notes"` }),
  }));
  const shown = "stopped — see <primary>/log and ~/notes";

  await atHome(env.dir, async () => {
    const h = await look(C, env, "T1");
    assertFound(h, [TARGET, ...approved(RECORD, ["T1", 1, "not started"], ["T2", 1, shown])], "the line of T2");
    assertNotReady(await look(C, env, "T2"), `ticket T2 has status ${shown}; ${ONLY_NOT_STARTED}`, "the reason of T2");

    for (const [place, marked] of [[path.join(env.primary, "nowhere.git"), "<primary>/nowhere.git"], [path.join(env.dir, "nowhere.git"), "~/nowhere.git"]]) {
      gitOk(["remote", "set-url", "origin", place], env.primary);
      const [noAnswer, noFetch] = [["ls-remote", "--symref", "origin", "HEAD"], ["fetch", "-q", "--", "origin", "main"]].map((args) => {
        const line = firstLineOfGit(args, env.primary);
        assert.ok(line.includes(place), `git names the address it cannot reach\n${line}`);
        return line.replace(place, marked);
      });
      assertNotReady(await look(C, env, "T1"), FETCH_FAILED("main", noFetch), `an origin at ${marked}`, [FALLBACK(noAnswer)]);
    }
  });
});

test("S13: a fetch that throws is one not-ready line with the error's text and its paths marked, and no exception leaves record-of", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({ [RECORD]: recordOf("T1"), ...ticketFiles({ T1: "not started" }) });
  const patch = watchGit([], (args) => {
    if (args[0] === "fetch") throw new Error(`EACCES: cannot start git in ${env.primary}/src\nsee the log`);
  });
  assertNotReady(await look(C, env, "T1", { patch }), "EACCES: cannot start git in <primary>/src see the log", "a fetch that throws");
});

test("S19: in every state in which start answers not ready for the ticket's record, record-of still names it with the same lines and changes nothing", async () => {
  const C = await loadConductor();
  const states = {
    "a run that has not ended": {
      put: (env) => recordRun(env, { step: "integrator-open", windowId: "55" }),
      reason: (env) => START.underWay(env.runRecordKey, 2, "integrator-open"),
    },
    "a note of a start whose conductor window exists": {
      put: async (env, options) => assert.equal((await start(C, env, { record: RECORD, ...options })).code, 0, "the start before"),
      reason: () => START.earlierStart("100", RECORD),
    },
    "the run of this record has ended": { put: (env) => recordRun(env, { record: RECORD }), reason: () => START.sameRecord(RECORD) },
    "an ended run whose manifest is not closed": { status: NOT_CLOSED, put: (env) => recordRun(env), reason: (env) => START.notClosed(env.manifestKey) },
    "the launcher's conditions are not met": {
      put: () => {},
      patch: (deps) => { deps.launcherChecks = () => ["a condition of the launcher"]; },
      reason: () => "the lane launcher would refuse: a condition of the launcher",
    },
    "the checkout holds a commit of its own": {
      put: (env) => {
        writeIn(env.primary, "src/own.ts", "export {};\n");
        commitAll(env.primary, "a commit of this checkout only");
        fromAnotherClone(env, (clone) => { writeIn(clone, "src/moved.ts", "export {};\n"); });
      },
      reason: () => START.noFastForward("main"),
    },
  };
  const lines = [TARGET, ...approved(RECORD, ["T1", 1, "not started"])];
  for (const [what, { status = CLOSED, put, patch, reason }] of Object.entries(states)) {
    const env = makeLookEnv({ [RECORD]: recordOf("T1"), ...ticketFiles({ T1: "not started" }) }, { status });
    const { driver } = makeDeps();
    const options = { driver, patch };
    await put(env, { driver });
    const refused = await start(C, env, { record: RECORD, ...options });
    assert.deepEqual([refused.code, refused.reasons.length], [1, 1], `${what}: start is refused for one reason\n${dump(refused)}`);
    assert.ok(refused.reasons[0].startsWith(reason(env)), `${what}: start is refused for this state\n${dump(refused)}`);

    const before = [conductorFiles(env), checkoutOf(env), driver.opens.length];
    const h = await look(C, env, "T1", options);
    assertFound(h, lines, what);
    assert.deepEqual(windowActs(h), [], `${what}: no window is opened or closed and no key is sent`);
    assert.deepEqual([conductorFiles(env), checkoutOf(env), driver.opens.length], before, `${what}: the conductor's files and the checkout are what they were`);
  }
});

test("S21: an unexpected error at any call of git from the look for the target branch on is one not-ready line, exit 1 and no record", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({ [RECORD]: recordOf("T1"), ...ticketFiles({ T1: "not started" }) });
  const calls = [];
  assertFound(await look(C, env, "T1", { patch: watchGit(calls) }), [TARGET, ...approved(RECORD, ["T1", 1, "not started"])], "no error");
  const target = calls.findIndex(([name]) => name === "ls-remote");
  const fetched = calls.findIndex(([name]) => name === "fetch");
  assert.ok(target >= 0 && fetched > target && calls.length > fetched + 1, `git is called for the target branch, the fetch and the files\n${calls.map((c) => c.join(" ")).join("\n")}`);
  for (let at = target; at < calls.length; at++) {
    const patch = watchGit([], (_, n) => {
      if (n === at) throw new Error(`spawn failed in ${env.primary}\nat call ${at}`);
    });
    assertNotReady(await look(C, env, "T1", { patch }), `spawn failed in <primary> at call ${at}`, calls[at].join(" "), at < fetched ? [] : [TARGET]);
  }
});

test("S22: record-of finds a record that start takes whatever script its path is in, with CRLF line ends and a wave table without blanks, and under a person's own git settings", async () => {
  const C = await loadConductor();
  const key = "文件/討論-01.md";
  const text = recordOf("T1").replace(/^\| (wave|---|1) .*$/gm, (row) => row.replace(/ *\| */g, "|")).replace(/\n/g, "\r\n");
  assert.ok(text.includes("\r\n|wave|ticket|depends on|\r\n") && text.includes("\r\n|1|T1|—|\r\n"), "the wave table has no blanks");
  const settings = {
    "color.ui": "always", "core.quotePath": "true", "grep.lineNumber": "true", "grep.column": "true", "grep.fullName": "true", "status.showUntrackedFiles": "no",
  };
  const places = {
    "on the target branch": [{}, "fixed", (env) => fromAnotherClone(env, (clone) => writeFiles(clone, { [key]: text }))],
    "in the primary checkout, untracked": [{ knowledge: "local" }, "extended", (env) => writeFiles(env.primary, { [key]: text })],
  };
  for (const [what, [config, patternType, put]] of Object.entries(places)) {
    const env = makeLookEnv(ticketFiles({ T1: "not started" }), { config });
    for (const [name, value] of Object.entries({ ...settings, "grep.patternType": patternType })) gitOk(["config", name, value], env.primary);
    put(env);
    const h = await look(C, env, "T1");
    assertFound(h, [TARGET, ...approved(key, ["T1", 1, "not started"])], what);
    const started = await start(C, env, { record: h.out[1].slice("record ".length) });
    assert.equal(started.code, 0, `${what}: start takes the path as record-of prints it\n${dump(started)}`);
    assert.deepEqual(started.driver.opens.map(({ id }) => started.driver.win(id).writes[0]), [[CONDUCTOR_SLASH, false]], `${what}: one conductor window`);
  }
});

test("S23: with local knowledge files a tracked record that is gone from the working tree is none", async () => {
  const C = await loadConductor();
  const env = makeLookEnv({ [RECORD]: recordOf("T1"), "docs/discussions/r2.md": recordOf("T1"), ...ticketFiles({ T1: "not started" }) }, { config: { knowledge: "local" } });
  fs.rmSync(path.join(env.primary, RECORD));
  assertFound(await look(C, env, "T1"), [TARGET, ...approved("docs/discussions/r2.md", ["T1", 1, "not started"])], "one of two records is gone");
  fs.rmSync(path.join(env.primary, "docs/discussions/r2.md"));
  assertNotReady(await look(C, env, "T1"), NO_RECORD("T1"), "both records are gone");
});

test("S24: a listing of the records that git ends with an error is one not-ready line with git's error, on the target branch and with local knowledge files, and never the answer that no approved record holds the ticket", async () => {
  const C = await loadConductor();
  const places = { "on the target branch": [{}, [128]], "with local knowledge files": [{ knowledge: "local" }, [128, 1]] };
  for (const [where, [config, statuses]] of Object.entries(places)) {
    const env = makeLookEnv({ [RECORD]: recordOf("T1"), ...ticketFiles({ T1: "not started" }) }, { config });
    const answers = [];
    const keep = (deps) => {
      const run = deps.git;
      deps.git = (args, cwd) => {
        const r = run(args, cwd);
        answers.push(r.stdout);
        return r;
      };
    };
    assertFound(await look(C, env, "T1", { patch: keep }), [TARGET, ...approved(RECORD, ["T1", 1, "not started"])], `${where}, no error`);
    const listings = answers.flatMap((stdout, at) => (stdout.includes(RECORD) ? [at] : []));
    assert.notEqual(listings.length, 0, `${where}: a call of git lists the record`);
    for (const at of listings) {
      for (const status of statuses) {
        for (const [printed, stdout] of Object.entries({ "nothing printed": "", "the list printed before the error": answers[at] })) {
          const patch = watchGit([], (_, n) => (n === at ? { status, stdout, stderr: `fatal: cannot read ${env.primary}/.git/index\n` } : undefined));
          assertNotReady(await look(C, env, "T1", { patch }), "fatal: cannot read <primary>/.git/index", `${where}, exit ${status}, ${printed}`);
        }
      }
    }
  }
});

test("S25: with local knowledge files the script finds the record in a checkout whose list of Markdown files is longer than 1 MiB", () => {
  const env = makeLookEnv({ [RECORD]: recordOf("T1"), ...ticketFiles({ T1: "not started" }) }, { config: { knowledge: "local" } });
  const folder = ["a", "b", "c"].map((c) => c.repeat(240)).join("/");
  fs.mkdirSync(path.join(env.primary, folder), { recursive: true });
  let listed = 0;
  for (let n = 0; listed <= 1.5 * 1024 * 1024; n++) {
    const key = `${folder}/${String(n).padStart(100, "0")}.md`;
    fs.writeFileSync(path.join(env.primary, key), "A note.\n");
    listed += key.length + 1;
  }
  const r = spawnSync(process.execPath, [SCRIPT, "record-of", "--ticket", "T1"], { cwd: env.primary, encoding: "utf8", timeout: 60_000 });
  assert.deepEqual([r.status, r.stdout.split("\n"), r.stderr], [0, [TARGET, ...approved(RECORD, ["T1", 1, "not started"]), ""], ""]);
});
