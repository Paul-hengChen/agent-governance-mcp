import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { syncBuiltinESMExports } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startSession, closeWindow } from "../dist/tools/lane-launch.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAND_IN = path.join(ROOT, "test", "fixtures", "e727", "stand-in.mjs");
const BUILT_TOOLS = path.join(ROOT, "dist", "tools");
const DRIVER_FILE = "window-tmux.js";
const ID_FORM = /^agc-[0-9a-f]{8}$/;
const SOME_ID = "agc-3f9c12ab";
const READY_LINE = "⏵⏵ bypass permissions on (shift+tab to cycle)";
const CTRL_Z_LINE = "Ctrl+Z is off in an agc window";
const TEN = ["HOME", "USER", "LOGNAME", "SHELL", "PATH", "TMPDIR", "LANG", "LC_ALL", "LC_CTYPE", "SSH_AUTH_SOCK"];
const ACTIONS = {
  open: (driver) => driver.open("true"),
  contents: (driver, id) => driver.contents(id),
  writeText: (driver, id) => driver.writeText(id, "text", true),
  exists: (driver, id) => driver.exists(id),
  close: (driver, id) => driver.close(id),
};
const WITH_ID = ["contents", "writeText", "exists", "close"];
const LIMIT = { timeout: 90_000 };
const WAIT_MS = 15_000;

const loadDriver = () => import(pathToFileURL(path.join(BUILT_TOOLS, DRIVER_FILE)).href);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const quote = (word) => `'${word.replaceAll("'", "'\\''")}'`;

async function until(what, probe) {
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    const got = await probe();
    if (got) return got;
    if (Date.now() >= deadline) assert.fail(`not within ${WAIT_MS / 1000} s: ${what}`);
    await pause(25);
  }
}

function outsideTmux() {
  const { TMUX, TMUX_PANE, TMUX_TMPDIR, ...env } = process.env;
  return env;
}

function tmuxRun(socket, ...args) {
  return spawnSync("tmux", ["-S", socket, "-f", "/dev/null", "-u", ...args], { encoding: "utf8", timeout: 20_000, env: outsideTmux() });
}

function tmux(socket, ...args) {
  const run = tmuxRun(socket, ...args);
  assert.equal(run.status, 0, `tmux ${args[0]}: ${run.error?.message ?? run.stderr}`);
  return run.stdout;
}

const serverEnded = (socket) => /no server running|No such file or directory/.test(tmuxRun(socket, "list-sessions").stderr ?? "");

function scratch(t) {
  const dir = fs.mkdtempSync("/tmp/e727-");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 }));
  return dir;
}

async function realTmux(t) {
  const probe = spawnSync("tmux", ["-V"], { encoding: "utf8", timeout: 20_000 });
  if (probe.status !== 0) assert.fail(`tmux is not installed: ${probe.error?.message ?? probe.stderr}`);
  const { createTmuxDriver } = await loadDriver();

  const dir = fs.mkdtempSync("/tmp/e727-");
  const sockets = [];
  t.after(async () => {
    for (const socket of sockets) tmuxRun(socket, "kill-server");
    for (const socket of sockets) await until(`the server of ${socket} has ended`, () => serverEnded(socket));
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  });

  const home = path.join(dir, "home");
  fs.mkdirSync(home);
  const env = { HOME: home, SHELL: "/bin/sh", PATH: process.env.PATH };
  const socketAt = (name) => {
    const socket = path.join(dir, name);
    sockets.push(socket);
    return socket;
  };
  const socket = socketAt("a");
  const driver = createTmuxDriver({ socketPath: socket, env });

  let programs = 0;
  const program = ({ prints, obeysExit } = {}) => {
    const own = path.join(dir, `program-${programs++}`);
    fs.mkdirSync(own);
    if (prints !== undefined) fs.writeFileSync(path.join(own, "prints"), prints);
    if (obeysExit) fs.writeFileSync(path.join(own, "obeys-exit"), "");
    const read = (name) => JSON.parse(fs.readFileSync(path.join(own, name), "utf8"));
    const has = (name) => fs.existsSync(path.join(own, name));
    const received = () => (has("received") ? fs.readFileSync(path.join(own, "received")) : Buffer.alloc(0));
    return {
      command: [process.execPath, STAND_IN, own].map(quote).join(" "),
      started: async () => { await until("the stand-in program has started", () => has("started.json")); return read("started.json"); },
      ended: async () => { await until("the stand-in program has ended", () => has("ended.json")); return read("ended.json").why; },
      end: () => fs.writeFileSync(path.join(own, "end"), ""),
      received,
      receivedUpTo: async (marker) => {
        await until(`the stand-in program received ${marker}`, () => received().includes(marker));
        return received();
      },
    };
  };
  const openWith = async (by, options) => {
    const running = program(options);
    const id = await by.open(running.command);
    const facts = await running.started();
    return { id, program: running, facts };
  };
  const goneFor = (by, id) => until(`exists of ${id} is false`, async () => (await by.exists(id).catch(() => true)) === false);
  return { createTmuxDriver, dir, home, env, socketAt, socket, driver, program, openWith, goneFor };
}

function attachClient(k, id, columns, rows) {
  const outer = k.socketAt("outer");
  tmux(outer, "new-session", "-d", "-s", "person", "-x", String(columns), "-y", String(rows),
    "/usr/bin/env", "-u", "TMUX", "TERM=screen", "tmux", "-S", k.socket, "-f", "/dev/null", "-u", "attach-session", "-t", `=${id}`);
  return {
    screen: () => tmux(outer, "capture-pane", "-p", "-t", "=person:"),
    type: (key) => tmux(outer, "send-keys", "-t", "=person:", key),
    leave: () => tmux(outer, "kill-server"),
  };
}

function recorder() {
  const calls = [];
  const run = (args, options) => {
    calls.push({ args: [...args], env: Object.fromEntries(Object.entries(options.env).filter(([, v]) => v !== undefined)), timeout: options.timeout });
    return "";
  };
  return { calls, run };
}

function globalFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "-u") flags["-u"] = true;
    else if (["-L", "-S", "-f"].includes(args[i])) flags[args[i]] = args[(i += 1)];
    else break;
  }
  return flags;
}

function shellCallOf(calls, command) {
  const found = calls.flatMap(({ args }) => args.flatMap((arg, i) => (arg === command ? [args.slice(i - 4, i + 1)] : [])));
  assert.equal(found.length, 1, `the command is one argument of one tmux call: ${JSON.stringify(calls.map((c) => c.args))}`);
  return found[0];
}

function startDirectoryOf(calls, command) {
  const { args } = calls.find((call) => call.args.includes(command));
  return args[args.indexOf("-c") + 1];
}

function withAccount(t, read) {
  const userInfo = t.mock.method(os.default, "userInfo", read);
  syncBuiltinESMExports();
  t.after(() => { userInfo.mock.restore(); syncBuiltinESMExports(); });
  return userInfo.mock;
}

const unreadable = () => { throw new Error("the account cannot be read"); };

function withProcessEnv(t, changes) {
  for (const [name, value] of Object.entries(changes)) {
    const before = process.env[name];
    t.after(() => { if (before === undefined) delete process.env[name]; else process.env[name] = before; });
    if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
}

function programNamedTmux(t, lines) {
  const bin = scratch(t);
  if (lines !== undefined) fs.writeFileSync(path.join(bin, "tmux"), ["#!/bin/sh", ...lines, ""].join("\n"), { mode: 0o755 });
  return { HOME: bin, SHELL: "/bin/sh", PATH: bin };
}

const failingWith = (line) => [`printf '%s\\n' ${quote(line)} >&2`, "exit 1"];

function timingOutDriver(t, { createTmuxDriver, runTmux }) {
  return createTmuxDriver({
    socketPath: "/tmp/e727-never-made",
    env: programNamedTmux(t, ["exec /bin/sleep 30"]),
    run: (args, options) => runTmux(args, { ...options, timeout: 300 }),
  });
}

test("S1: open makes one tmux session of 200 by 50 named agc- and eight hex digits, in the home directory, runs the command and types nothing", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program, facts } = await k.openWith(k.driver);
  assert.match(id, ID_FORM);
  assert.deepEqual(tmux(k.socket, "list-sessions", "-F", "#{session_name}").trim().split("\n"), [id]);
  assert.deepEqual([facts.columns, facts.rows], [200, 50]);
  assert.equal(fs.realpathSync(facts.cwd), fs.realpathSync(k.home));
  assert.equal(await k.driver.exists(id), true);
  await k.driver.writeText(id, "<first>", false);
  assert.equal((await program.receivedUpTo("<first>")).toString("utf8"), "<first>", "no byte came before the first text");
});

test("S2: a window whose command has ended is gone without close, also when it was the only one on the socket", LIMIT, async (t) => {
  const k = await realTmux(t);
  const first = await k.openWith(k.driver);
  const last = await k.openWith(k.driver);
  assert.equal(await k.driver.exists(first.id), true);
  first.program.end();
  assert.equal(await first.program.ended(), "end file");
  await k.goneFor(k.driver, first.id);
  assert.equal(await k.driver.exists(last.id), true);

  last.program.end();
  assert.equal(await last.program.ended(), "end file");
  await until("the server has ended with its last window", () => serverEnded(k.socket));
  assert.equal(await k.driver.exists(last.id), false);
});

test("S3: the program of a window gets HOME, PATH and SSH_AUTH_SOCK of the caller and none of the variables outside the ten", LIMIT, async (t) => {
  const k = await realTmux(t);
  const own = path.join(k.dir, "own-bin");
  fs.mkdirSync(own);
  const others = { CLAUDE_CODE_SESSION_ID: "session-of-the-caller", CLAUDE_EFFORT: "high", TMUX_TMPDIR: k.dir, E727_ONE_MORE: "one more" };
  const caller = {
    ...k.env, ...others,
    PATH: `${own}${path.delimiter}${process.env.PATH}`, LC_CTYPE: "C", SSH_AUTH_SOCK: path.join(k.dir, "agent"),
  };
  withProcessEnv(t, others);
  assert.ok(serverEnded(k.socket), "no server runs on the socket yet");
  const { facts } = await k.openWith(k.createTmuxDriver({ socketPath: k.socket, env: caller }));
  assert.equal(facts.env.HOME, caller.HOME);
  assert.equal(facts.env.SSH_AUTH_SOCK, caller.SSH_AUTH_SOCK);
  const got = facts.env.PATH.split(path.delimiter);
  assert.deepEqual(caller.PATH.split(path.delimiter).filter((d) => d !== "" && !got.includes(d)), [], "directories of the caller's PATH that are missing");
  assert.deepEqual(Object.keys(others).filter((name) => name in facts.env), [], "variables that must not arrive");
});

test("S4: writeText without newline delivers each text byte for byte and nothing after it", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program } = await k.openWith(k.driver);
  const texts = {
    "a semicolon at the end": "abc;",
    "a semicolon alone": ";",
    "a backslash and a semicolon at the end": "abc\\;",
    "words that look like options": "-x --y",
    "Chinese with full-width punctuation": "請先讀票檔，再寫測試；完成後「回報」！",
    "two lines": "first line\nsecond line",
    "characters a shell reads": "$HOME `id` \"double\" 'single' \\ ~ ! # {a,b} *",
    "20 000 semicolons": ";".repeat(20_000),
    "6 000 Chinese characters": "視窗".repeat(3_000),
  };
  let before = 0;
  for (const [what, text] of Object.entries(texts)) {
    const marker = `<after ${what}>`;
    await k.driver.writeText(id, text, false);
    await k.driver.writeText(id, marker, false);
    const all = await program.receivedUpTo(marker);
    const got = all.subarray(before);
    before = all.length;
    assert.ok(got.equals(Buffer.from(text + marker, "utf8")),
      `${what}: expected ${Buffer.byteLength(text + marker)} bytes, got ${got.length}: ${JSON.stringify(got.subarray(0, 120).toString("utf8"))}`);
  }
});

test("S5: newline true sends one carriage return after the text, and one alone for an empty text", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program } = await k.openWith(k.driver);
  const long = "0123456789".repeat(1_000);
  await k.driver.writeText(id, "abc;", true);
  await k.driver.writeText(id, "<one>", false);
  await k.driver.writeText(id, "", true);
  await k.driver.writeText(id, "<two>", false);
  await k.driver.writeText(id, long, true);
  await k.driver.writeText(id, "<three>", false);
  assert.equal((await program.receivedUpTo("<three>")).toString("utf8"), `abc;\r<one>\r<two>${long}\r<three>`);
});

test("S6: a text and an Enter reach the program of a pane that was left in copy mode", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program } = await k.openWith(k.driver);
  const enterCopyMode = () => {
    tmux(k.socket, "copy-mode", "-t", `=${id}:`);
    assert.equal(tmux(k.socket, "display-message", "-p", "-t", `=${id}:`, "#{pane_in_mode}").trim(), "1", "the pane is in copy mode");
  };
  enterCopyMode();
  await k.driver.writeText(id, "typed in copy mode", false);
  enterCopyMode();
  await k.driver.writeText(id, "", true);
  await k.driver.writeText(id, "<end>", false);
  assert.equal((await program.receivedUpTo("<end>")).toString("utf8"), "typed in copy mode\r<end>");
});

test("S7: contents holds the printed lines, also outside ASCII, and does not end with a line break", LIMIT, async (t) => {
  const k = await realTmux(t);
  const chinese = "整合者視窗已開啟，等待第一則訊息。";
  const { id } = await k.openWith(k.driver, { prints: `${READY_LINE}\n${chinese}\n` });
  const text = await until("both lines are on the screen", async () => {
    const now = await k.driver.contents(id);
    return now.includes(chinese) && now;
  });
  assert.deepEqual(text.split("\n").slice(0, 2), [READY_LINE, chinese]);
  assert.doesNotMatch(text, /[\r\n]$/);
});

test("S8: exists is false on an unused socket, for an ended window beside an open one, and for an id that only begins a session's name", LIMIT, async (t) => {
  const k = await realTmux(t);
  assert.equal(await k.driver.exists(SOME_ID), false, "nothing was ever started on the socket");

  const ending = await k.openWith(k.driver);
  const staying = await k.openWith(k.driver);
  ending.program.end();
  await k.goneFor(k.driver, ending.id);
  assert.equal(await k.driver.exists(ending.id), false);
  assert.equal(await k.driver.exists(staying.id), true);

  tmux(k.socket, "new-session", "-d", "-s", `${SOME_ID}0`, "/bin/sleep", "60");
  assert.equal(tmuxRun(k.socket, "has-session", "-t", `=${SOME_ID}0`).status, 0, "the session with the longer name is open");
  assert.equal(await k.driver.exists(SOME_ID), false);
});

test("S9: contents, writeText, exists and close refuse an id of another form before tmux is called", async () => {
  const { createTmuxDriver } = await loadDriver();
  const { calls, run } = recorder();
  const driver = createTmuxDriver({ env: { HOME: "/home/of-caller", PATH: "/bin" }, run });
  for (const id of ["7341", "", "agc-3f9c12a", "agc-3f9c12ab0", `${SOME_ID}:0`]) {
    for (const action of WITH_ID) {
      await assert.rejects(ACTIONS[action](driver, id), { message: `not a tmux window id: ${id}` }, `${action} of "${id}"`);
    }
  }
  assert.deepEqual(calls, []);
});

test("S10: exists rejects on a protocol mismatch, on a time-out with the code ETIMEDOUT, and when tmux cannot be found", LIMIT, async (t) => {
  const T = await loadDriver();
  const withTmux = (env) => T.createTmuxDriver({ socketPath: "/tmp/e727-never-made", env });
  const mismatch = "protocol version mismatch (client 8, server 7)";
  await assert.rejects(withTmux(programNamedTmux(t, failingWith(mismatch))).exists(SOME_ID), (err) => err.message.includes(mismatch));
  await assert.rejects(timingOutDriver(t, T).exists(SOME_ID), { code: "ETIMEDOUT" });
  await assert.rejects(withTmux(programNamedTmux(t)).exists(SOME_ID), Error);
});

test("S11: close ends one window and leaves the other, and closing a window that is gone is not an error", LIMIT, async (t) => {
  const k = await realTmux(t);
  const first = await k.openWith(k.driver);
  const second = await k.openWith(k.driver);
  await k.driver.close(first.id);
  assert.equal(await k.driver.exists(first.id), false);
  assert.equal(await k.driver.exists(second.id), true);
  await k.driver.close(first.id);
  assert.equal(await k.driver.exists(second.id), true);

  await k.driver.close(second.id);
  await until("the server has ended with its last window", () => serverEnded(k.socket));
  await k.driver.close(first.id);
});

test("S12: a driver for another socket sees no window of the first and cannot close it", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id } = await k.openWith(k.driver);
  const other = k.createTmuxDriver({ socketPath: k.socketAt("b"), env: k.env });
  assert.equal(await other.exists(id), false, "no server runs on the other socket");
  await other.close(id);
  const theirs = await k.openWith(other);
  assert.equal(await other.exists(id), false, "a server runs on the other socket");
  await other.close(id);
  assert.equal(await other.exists(theirs.id), true);
  assert.equal(await k.driver.exists(id), true);
});

test("S13: the launcher's startSession and closeWindow work on a tmux window", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program } = await k.openWith(k.driver, { prints: `${READY_LINE}\n`, obeysExit: true });
  const clock = { now: () => Date.now(), sleep: (ms) => pause(ms / 50) };
  const prompt = "First paragraph of the prompt.\nSecond paragraph; it ends here.";
  const started = await startSession(k.driver, clock, id, prompt, "integrator");
  assert.equal(started.ok, true, JSON.stringify(started));
  assert.equal(await closeWindow(k.driver, clock, id), "closed");
  assert.equal(await k.driver.exists(id), false);
  assert.equal(await program.ended(), "exit message", "the window ended by /exit, not by force");
  assert.equal(program.received().toString("utf8"), `/mcp__agent-governance-mcp__integrator\r${prompt}\r/exit\r`);
});

test("S19: a command of 6 000 bytes runs after a slow start file, the window ends with it, and an escaped semicolon as the last word arrives", LIMIT, async (t) => {
  const k = await realTmux(t);
  fs.writeFileSync(path.join(k.home, ".profile"), "sleep 1\nE727_START_FILE=was-read\nexport E727_START_FILE\n");
  const long = k.program();
  const filler = "x".repeat(6_000 - long.command.length - 1);
  const command = `${long.command} ${filler}`;
  assert.equal(Buffer.byteLength(command), 6_000);
  const id = await k.driver.open(command);
  const facts = await long.started();
  assert.equal(facts.env.E727_START_FILE, "was-read");
  assert.deepEqual(facts.extra, [filler]);
  long.end();
  await long.ended();
  await k.goneFor(k.driver, id);

  const semicolon = k.program();
  await k.driver.open(`${semicolon.command} last \\;`);
  assert.deepEqual((await semicolon.started()).extra, ["last", ";"]);
});

test("S20: Ctrl+Z typed in an attached client does not reach the program, the next letter does, and the window goes on", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program } = await k.openWith(k.driver, { prints: "the program is on the screen\n" });
  const person = attachClient(k, id, 120, 40);
  await until("the attached client shows the window", () => person.screen().includes("the program is on the screen"));
  person.type("C-z");
  person.type("z");
  assert.deepEqual([...await program.receivedUpTo("z")], [..."z"].map((c) => c.charCodeAt(0)));
  assert.equal(await k.driver.exists(id), true);
  await k.driver.writeText(id, "typed afterwards", false);
  assert.equal((await program.receivedUpTo("typed afterwards")).toString("utf8"), "ztyped afterwards");
});

test("S21: every tmux call names -L agc, -f /dev/null and -u, passes the caller's ten variables alone and has a limit of 30 seconds", async () => {
  const { createTmuxDriver } = await loadDriver();
  const ten = Object.fromEntries(TEN.map((name) => [name, `/${name}/of-the-caller`]));
  const two = { HOME: ten.HOME, PATH: ten.PATH };
  for (const passed of [ten, two]) {
    const env = { ...passed, TMUX_TMPDIR: "/tmp/of-the-caller", CLAUDE_EFFORT: "high" };
    for (const [action, call] of Object.entries(ACTIONS)) {
      const { calls, run } = recorder();
      await call(createTmuxDriver({ env, run }), SOME_ID);
      assert.ok(calls.length > 0, `${action} calls tmux`);
      for (const { args, env: given, timeout } of calls) {
        assert.deepEqual(globalFlags(args), { "-L": "agc", "-f": "/dev/null", "-u": true }, `${action}: ${JSON.stringify(args)}`);
        assert.deepEqual(given, passed, `${action}: the environment of the call`);
        assert.equal(timeout, 30_000, `${action}: the time limit of the call`);
      }
    }
  }
});

test("S22: without SHELL the window runs the shell of the user's account with -l -i -c and the command", async (t) => {
  const { createTmuxDriver } = await loadDriver();
  const account = os.userInfo().shell;
  assert.ok(account, "the account of the user who runs the test has a shell");
  withProcessEnv(t, { SHELL: "/not/the/account/shell" });
  const { calls, run } = recorder();
  await createTmuxDriver({ env: { HOME: "/home/of-caller", PATH: "/bin" }, run }).open("the command");
  assert.deepEqual(shellCallOf(calls, "the command"), [account, "-l", "-i", "-c", "the command"]);
});

test("S23: a refused connection to the socket is an error for every action", LIMIT, async (t) => {
  const { createTmuxDriver } = await loadDriver();
  const socketPath = "/tmp/e727-never-made";
  const line = `error connecting to ${socketPath} (Permission denied)`;
  const driver = createTmuxDriver({ socketPath, env: programNamedTmux(t, failingWith(line)) });
  for (const [action, call] of Object.entries(ACTIONS)) {
    await assert.rejects(call(driver, SOME_ID), (err) => err.message.includes(line), action);
  }
});

test("S24: contents leaves out the lines that have scrolled off the screen", LIMIT, async (t) => {
  const k = await realTmux(t);
  const lines = Array.from({ length: 60 }, (_, i) => `further line ${i + 1}.`);
  const { id } = await k.openWith(k.driver, { prints: ["the marked first line", ...lines, ""].join("\n") });
  const text = await until("the last printed line is on the screen", async () => {
    const now = await k.driver.contents(id);
    return now.includes(lines.at(-1)) && now;
  });
  assert.ok(!text.includes("the marked first line"), text);
  assert.ok(text.split("\n").length <= 50, `the screen has 50 lines, contents has ${text.split("\n").length}`);
});

test("S25: a server that starts again gets the Ctrl+Z binding, once for two windows", LIMIT, async (t) => {
  const k = await realTmux(t);
  const only = await k.openWith(k.driver);
  only.program.end();
  await until("the server has ended with its only window", () => serverEnded(k.socket));
  await k.openWith(k.driver);
  await k.openWith(k.driver);
  const bound = tmux(k.socket, "list-keys", "-T", "root").split("\n").filter((l) => /\sC-z\s/.test(l));
  assert.equal(bound.length, 1, bound.join("\n"));
  const binding = bound[0].replace(/["'\\]/g, "").trim().split(/\s+/).join(" ");
  assert.ok(binding.includes("-T root C-z display-message ") && binding.endsWith(` ${CTRL_Z_LINE}`), bound[0]);
});

test("S26: the driver's socket can be given by its name or by the path of its file", async () => {
  const { createTmuxDriver } = await loadDriver();
  const env = { HOME: "/home/of-caller", PATH: "/bin" };
  for (const [given, flag] of [[{ socketName: "another" }, { "-L": "another" }], [{ socketPath: "/tmp/another/socket" }, { "-S": "/tmp/another/socket" }]]) {
    for (const [action, call] of Object.entries(ACTIONS)) {
      const { calls, run } = recorder();
      await call(createTmuxDriver({ ...given, env, run }), SOME_ID);
      assert.ok(calls.length > 0, `${action} calls tmux`);
      for (const { args } of calls) assert.deepEqual(globalFlags(args), { ...flag, "-f": "/dev/null", "-u": true }, `${action}: ${JSON.stringify(args)}`);
    }
  }
});

test("S27: a driver that is given no environment takes that of its own process, the shell included", async (t) => {
  const { createTmuxDriver } = await loadDriver();
  withProcessEnv(t, { SHELL: "/shell/of-this-process", SSH_AUTH_SOCK: "/agent/of-this-process", LC_ALL: undefined, CLAUDE_EFFORT: "high" });
  const { calls, run } = recorder();
  await createTmuxDriver({ run }).open("the command");
  assert.deepEqual(shellCallOf(calls, "the command"), ["/shell/of-this-process", "-l", "-i", "-c", "the command"]);
  const expected = Object.fromEntries(TEN.filter((name) => process.env[name] !== undefined).map((name) => [name, process.env[name]]));
  for (const { env } of calls) assert.deepEqual(env, expected);
});

test("S28: a long text of characters of four bytes arrives whole wherever it is cut into pieces", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program } = await k.openWith(k.driver);
  let expected = "";
  for (const lead of ["", "a", "ab", "abc"]) {
    const text = lead + "𠮷".repeat(4_000);
    await k.driver.writeText(id, text, false);
    await k.driver.writeText(id, `<${lead}>`, false);
    expected += `${text}<${lead}>`;
    const got = await program.receivedUpTo(`<${lead}>`);
    assert.ok(got.equals(Buffer.from(expected, "utf8")), `after "${lead}": expected ${Buffer.byteLength(expected)} bytes, got ${got.length}`);
  }
});

test("S29: a window takes the width of a terminal that attaches and keeps it when that terminal leaves", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id } = await k.openWith(k.driver);
  const width = () => tmux(k.socket, "display-message", "-p", "-t", `=${id}:`, "#{window_width}").trim();
  assert.equal(width(), "200");
  const person = attachClient(k, id, 100, 30);
  await until("the window has the width of the attached terminal", () => width() === "100");
  person.leave();
  await until("no client is attached", () => tmux(k.socket, "list-clients").trim() === "");
  assert.equal(width(), "100");
  assert.equal(await k.driver.exists(id), true);
});

test("S30: the driver's file runs without the launcher's and the conductor's", async (t) => {
  const dir = scratch(t);
  const tools = path.join(dir, "tools");
  fs.mkdirSync(tools);
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ type: "module" }));
  for (const name of fs.readdirSync(BUILT_TOOLS)) {
    if (name.endsWith(".js") && !["lane-launch.js", "conductor.js"].includes(name)) fs.copyFileSync(path.join(BUILT_TOOLS, name), path.join(tools, name));
  }
  const { createTmuxDriver } = await import(pathToFileURL(path.join(tools, DRIVER_FILE)).href);
  assert.match(await createTmuxDriver({ env: { HOME: "/home/of-caller", PATH: "/bin" }, run: recorder().run }).open("the command"), ID_FORM);
});

test("S31: a time-out is an error with the code ETIMEDOUT for every action", LIMIT, async (t) => {
  const driver = timingOutDriver(t, await loadDriver());
  for (const [action, call] of Object.entries(ACTIONS)) {
    await assert.rejects(call(driver, SOME_ID), { code: "ETIMEDOUT" }, action);
  }
});

test("S32: a text that is the name of a tmux key arrives as that text and not as the key", LIMIT, async (t) => {
  const k = await realTmux(t);
  const { id, program } = await k.openWith(k.driver);
  let expected = "";
  for (const name of ["Enter", "C-c", "C-z", "M-x", "Up", "Space", "Escape", "BSpace", "0x41"]) {
    await k.driver.writeText(id, name, false);
    await k.driver.writeText(id, name, true);
    await k.driver.writeText(id, `<after ${name}>`, false);
    expected += `${name}${name}\r<after ${name}>`;
    assert.equal((await program.receivedUpTo(`<after ${name}>`)).toString("utf8"), expected, name);
  }
});

test("S33: without SHELL the window runs /bin/sh when the user's account has no shell or cannot be read", async (t) => {
  const { createTmuxDriver } = await loadDriver();
  withProcessEnv(t, { SHELL: "/not/the/caller/shell" });
  const accounts = {
    "an account whose shell is null": () => ({ homedir: "/home/of-account", shell: null }),
    "an account whose shell is empty": () => ({ homedir: "/home/of-account", shell: "" }),
    "an account that cannot be read": unreadable,
  };
  const account = withAccount(t, unreadable);
  for (const [what, read] of Object.entries(accounts)) {
    account.mockImplementation(read);
    account.resetCalls();
    const { calls, run } = recorder();
    await createTmuxDriver({ env: { HOME: "/home/of-caller", PATH: "/bin" }, run }).open("the command");
    assert.ok(account.callCount() > 0, `${what}: the account was asked`);
    assert.deepEqual(shellCallOf(calls, "the command"), ["/bin/sh", "-l", "-i", "-c", "the command"], what);
    assert.equal(startDirectoryOf(calls, "the command"), "/home/of-caller", what);
  }
});

test("S34: without HOME the window opens in the home directory of the user's account, and in / when the account has none or cannot be read", async (t) => {
  const { createTmuxDriver } = await loadDriver();
  withProcessEnv(t, { HOME: "/not/the/caller/home" });
  const accounts = [
    ["an account with a home directory", () => ({ homedir: "/home/of-account", shell: "/shell/of-account" }), "/home/of-account"],
    ["an account without a home directory", () => ({ homedir: "", shell: "/shell/of-account" }), "/"],
    ["an account that cannot be read", unreadable, "/"],
  ];
  const account = withAccount(t, unreadable);
  const env = { SHELL: "/shell/of-caller", PATH: "/bin" };
  for (const [what, read, directory] of accounts) {
    account.mockImplementation(read);
    const { calls, run } = recorder();
    await createTmuxDriver({ env, run }).open("the command");
    assert.equal(startDirectoryOf(calls, "the command"), directory, what);
    assert.deepEqual(shellCallOf(calls, "the command"), ["/shell/of-caller", "-l", "-i", "-c", "the command"], what);
    for (const call of calls) assert.deepEqual(call.env, env, `${what}: the environment of the call`);
  }
});
