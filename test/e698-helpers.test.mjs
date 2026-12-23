import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import {
  FakeDriver, alivePids, branchOf, gitOk, laneRecord, laneReport, loadManifestTools, makeDeps, makeEnv, runCli, setTicketStatus,
  writeJson,
} from "./fixtures/e443b/harness.mjs";

export const INTEG = "integ/e443b-fixture";
export const AWAITING = "stopped — awaiting manual verification";
export const QUESTION = "stopped — the scenario needs a ruling on the export format";
export const SECOND_QUESTION = "stopped — the scenario needs a ruling on the header row";
export const UNATTENDED = { unattendedAfterMinutes: 30 };
export const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
export const NO_REPLY = (lane, n) => `the integrator has not answered ${lane}'s last report (to-integrator#${n}) with type: reply`;
export const FINISHED = (lane, how) => `finished ${lane} — ${how}`;
export const RULED = (lane, id, ticket, row) => `ruled ${lane} — window ${id} (resumed ${ticket}, Decisions row ${row})`;

export const oneLane = (tickets = ["T1"]) => [{ lane: "t1", tickets, wave: 1 }];

export const humanRow = (content, source = "integrator session") => ["人類", content, source];
export const humanRuling = (ticket, what, source) => humanRow(`裁決 ${ticket}：${what}`, source);
export const agentRuling = (ticket, what, source = "unattended ruling 1") => [
  "代理",
  `裁決 ${ticket}：${what}；依據：src/keep.ts:1；改回：用新的 commit 改回；起因：票沒寫；檢查：無`,
  source,
];
export const rowLine = ([decider, content, source]) => `| 2026-12-23 | ${decider} | ${content} | ${source} |`;

export function editFile(file, edit) {
  const before = fs.readFileSync(file, "utf8");
  const next = edit(before);
  assert.notEqual(next, before, `fixture: the edit of ${path.basename(file)} changes it`);
  fs.writeFileSync(file, next);
}
export const editManifest = (env, edit) => editFile(env.manifest, edit);

export function addRows(env, rows, { first = false } = {}) {
  const added = rows.map(rowLine).join("\n");
  editManifest(env, (text) =>
    first ? text.replace(/^\| 2026-11-27 \| 人類 \|.*$/m, (line) => `${line}\n${added}`) : `${text.trimEnd()}\n${added}\n`);
}

export function setCell(env, lane, column, value) {
  editManifest(env, (text) => {
    const lines = text.split("\n");
    const columns = lines.find((l) => l.startsWith("| lane | ")).split(" | ").map((c) => c.replace(/^\| | \|$/g, ""));
    const at = lines.findIndex((l) => l.startsWith(`| ${lane} | `));
    const cells = lines[at].slice(1, -1).split("|");
    assert.ok(columns.includes(column), `fixture: column ${column}`);
    cells[columns.indexOf(column)] = ` ${value} `;
    lines[at] = `|${cells.join("|")}|`;
    return lines.join("\n");
  });
}

export function removeLane(env, lane) {
  editManifest(env, (text) =>
    text.split("\n").filter((l) => !l.startsWith(`| ${lane} | `)).join("\n")
      .replace(/^- .*：無 pin。$/m, (line) => `- ${line.slice(2, -"：無 pin。".length).split("、").filter((l) => l !== lane).join("、")}：無 pin。`));
}

export const setBase = (env, sha) => editManifest(env, (text) => text.replace(/^base: \S+/m, `base: ${sha}`));
export const head = (env, ref = "HEAD") => gitOk(["rev-parse", ref], env.primary);

export function commitAll(env, message) {
  gitOk(["add", "-A"], env.primary);
  gitOk(["commit", "-q", "-m", message], env.primary);
  return head(env);
}

export function commitOn(env, branch, message, change) {
  const back = gitOk(["rev-parse", "--abbrev-ref", "HEAD"], env.primary);
  if (back !== branch) gitOk(["checkout", "-q", branch], env.primary);
  change();
  const sha = commitAll(env, message);
  if (back !== branch) gitOk(["checkout", "-q", back], env.primary);
  return sha;
}

export const ticketPath = (root, id) => path.join(root, "docs", "tickets", `${id.toLowerCase()}.md`);
export const amendTicket = (root, id, note) => editFile(ticketPath(root, id), (text) => text.replace("- Then it reports", `- Then it reports ${note}`));

export function reply(env, lane, { seq = 1, type = "reply", report }) {
  const file = path.join(env.mailbox, lane, "to-lane.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(
    file,
    ["--- msg", `seq: ${seq}`, "from: integrator", `type: ${type}`, `re: to-integrator#${report}`, "time: 2026-12-23T10:00:00Z", "---", "fix it", ""]
      .join("\n"),
  );
}

export async function finishedLanes(L, { lanes = oneLane(), statuses, rows = [], config = {}, record = {}, approval, report = true }) {
  const env = makeEnv({ lanes, config, approval });
  if (rows.length > 0) {
    addRows(env, rows);
    commitAll(env, "record rulings");
  }
  const driver = new FakeDriver();
  const baseSha = head(env);
  const records = {};
  const oldId = {};
  for (const [lane, tickets] of Object.entries(statuses)) {
    gitOk(["worktree", "add", "-q", "-b", branchOf(lane), env.worktree(lane), env.baseSha], env.primary);
    for (const [id, status] of Object.entries(tickets)) setTicketStatus(env, lane, id, status);
    if (report) laneReport(env, lane);
    oldId[lane] = await driver.open(L.launchCommand(env.worktree(lane), lane));
    records[lane] = {
      status: "finished",
      wave: lanes.find((l) => l.lane === lane).wave,
      windowId: oldId[lane],
      baseSha,
      signals: { weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 },
      reportFloor: 0,
      updatedAt: "2026-12-23T09:00:00.000Z",
      ...record,
    };
  }
  writeJson(env.statePath, { version: 1, manifests: { [env.manifestKey]: { lanes: records } } });
  return { env, driver, oldId, baseSha, manifestAbs: fs.realpathSync(env.manifest) };
}

export async function launch(L, f, args = [], { onPoll, maxPolls = 8 } = {}) {
  const h = makeDeps(f.env, { driver: f.driver, onPoll, maxPolls });
  alivePids.add(h.deps.pid);
  try {
    const r = await runCli(L, [f.env.manifest, ...args], h.deps);
    return { ...h, ...r, said: `out:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}` };
  } finally {
    alivePids.delete(h.deps.pid);
  }
}

export const resumeArgs = (ticket = "T1", ...rest) => ["--resume-ruled", "t1", ticket, ...rest];
export const relaunchArgs = ["--relaunch", "t1"];

export async function queue(L, f, args) {
  const h = makeDeps(f.env, { driver: new FakeDriver(), maxPolls: 1 });
  const r = await runCli(L, [f.env.manifest, ...args], h.deps);
  assert.equal(r.code, 0, `the request is queued: ${h.out.join("\n")}\n${h.err.join("\n")}`);
  assert.equal(h.driver.opens.length, 0, "the queuing call opens no window");
  assert.equal(h.out.length, 1, h.out.join("\n"));
  return h.out[0];
}

export const lastWindow = (f, lane = "t1") => f.driver.of(lane).at(-1);
export function promptOf(f, lane = "t1") {
  const texts = (lastWindow(f, lane)?.writes ?? []).map(([text]) => text).filter((text) => text.includes("\n"));
  assert.equal(texts.length, 1, `the last window of ${lane} got one prompt`);
  return texts[0];
}

export async function rendered(env, lane, base, skipTickets) {
  const { parseManifest, renderPrompt } = await loadManifestTools();
  const r = renderPrompt(parseManifest(fs.readFileSync(env.manifest, "utf8")), lane, { batch: true, base, primary: env.primary, skipTickets });
  assert.ok(r.ok, `fixture render: ${JSON.stringify(r.errors ?? [])}`);
  return r.prompt;
}

const FIRST_STEP = (ticket) =>
  `這個 session 第一步：先 tw_get_state，把 ${ticket} 的票檔 status 改回 \`not started\`，這條 lane 裡 status 是 \`stopped — waiting on ${ticket}\` 的票也改回 \`not started\`，commit；然後照那一列的裁決做 ${ticket}。`;
export const humanParagraph = (f, ticket, n, row) =>
  [
    `裁決：人類已裁決停下的票 ${ticket}，記在 ${f.manifestAbs} 的 Decisions 表第 ${n} 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    rowLine(row),
    FIRST_STEP(ticket),
  ].join("\n");
export const agentParagraph = (f, ticket, n, row) =>
  [
    `裁決：人類沒有及時回答停下的票 ${ticket} 的問題，由代理裁決，人類之後可能推翻；裁決記在 ${f.manifestAbs} 的 Decisions 表第 ${n} 列；這個 session 以下面這一列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    rowLine(row),
    FIRST_STEP(ticket),
  ].join("\n");

export function assertResumed(f, run, n, paragraph) {
  assert.deepEqual(run.err, [], run.said);
  const windows = f.driver.of("t1");
  const [before, now] = windows.slice(-2);
  assert.ok(run.out.includes(RULED("t1", now.id, "T1", n)), `the ruled line names row ${n}\n${run.said}`);
  assert.equal(before.exists, false, "the old window is closed");
  const at = (kind, id, text) => run.timeline.findIndex((e) => e.kind === kind && e.id === id && (text === undefined || e.text === text));
  assert.ok(at("write", before.id, "/exit") >= 0 && at("write", before.id, "/exit") < at("open", now.id), "it is closed before the new one opens");
  assert.equal(now.command, before.command, "the session starts in the same worktree");
  assert.ok(promptOf(f).endsWith(`\n\n${paragraph}`), `the prompt ends with the ruling paragraph:\n${promptOf(f).slice(-900)}`);
}

export function assertRefused(f, run, windows, reason) {
  assert.equal(run.code, 1, run.said);
  assert.deepEqual(run.err, [REFUSED(reason)], run.said);
  assertNoNewWindow(f, windows);
}

export function assertNoNewWindow(f, windows) {
  assert.equal(f.driver.of("t1").length, windows, "no window opens");
  assert.equal(lastWindow(f).exists, true, "the old window stays open");
  assert.ok(!lastWindow(f).writes.some(([text]) => text === "/exit"), "the old window is not asked to exit");
}

export const stopAgain = (f, status = SECOND_QUESTION) => (n) => {
  if (n === 1) setTicketStatus(f.env, "t1", "T1", "not started");
  if (n === 2) {
    setTicketStatus(f.env, "t1", "T1", status);
    laneReport(f.env, "t1");
  }
};

export async function resumeAndStop(L, f, { args = resumeArgs(), status } = {}) {
  const run = await launch(L, f, args, { onPoll: stopAgain(f, status) });
  assert.equal(run.code, 0, run.said);
  assert.equal(laneRecord(f.env, "t1").status, "finished", run.said);
  return run;
}

export function freshLanes(options) {
  const env = makeEnv(options);
  return { env, driver: new FakeDriver() };
}

export async function runAll(L, f, args = []) {
  const reported = new Set();
  const run = await launch(L, f, args, {
    onPoll: () => {
      for (const [id, w] of f.driver.windows) {
        if (w.exists && !reported.has(id)) laneReport(f.env, w.lane);
        reported.add(id);
      }
    },
  });
  assert.equal(run.stopped, false, `the run ends by itself\n${run.said}`);
  return run;
}

export const linesOf = (run, lane) => run.out.filter((l) => l.startsWith(`not started ${lane} — `) || l.startsWith(`waiting ${lane} — `));
export const openedLanes = (f) => f.driver.opens.map((o) => o.lane);

export function assertNotStarted(f, run, lane, line) {
  assert.ok(!openedLanes(f).includes(lane), `${lane} does not open\n${run.said}`);
  assert.equal(laneRecord(f.env, lane), undefined, `${lane} has no launch record`);
  const lines = linesOf(run, lane);
  assert.equal(lines.length, 1, `one line about ${lane}\n${run.said}`);
  if (typeof line === "string") assert.equal(lines[0], line);
  else assert.match(lines[0], line);
}

export async function assertStartedFrom(f, run, lane, sha) {
  assert.ok(openedLanes(f).includes(lane), `${lane} opens\n${run.said}`);
  assert.equal(laneRecord(f.env, lane).baseSha, sha, `the record names the commit ${lane} started from\n${run.said}`);
  assert.equal(gitOk(["rev-parse", "HEAD"], f.env.worktree(lane)), sha, "the worktree is at that commit");
  assert.equal(promptOf(f, lane), await rendered(f.env, lane, sha), "the prompt names it as the base");
}

