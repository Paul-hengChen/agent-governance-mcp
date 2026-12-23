import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FakeDriver,
  loadLaunch,
  loadManifestTools,
  makeEnv,
  makeDeps,
  runCli,
  cleanup,
  gitOk,
  branchOf,
  writeJson,
  laneRecord,
  laneStatus,
  sha256,
  laneReport,
  progressReport,
  setTicketStatus,
} from "./fixtures/e443b/harness.mjs";

after(cleanup);

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LANE = "t1";
const AWAITING = "stopped — awaiting manual verification";
const QUESTION = "stopped — the scenario needs a ruling on the export format";

const REFUSED = (reason) => `lane-launch: refused — ${reason}`;
const REF_STOPPED = (lane) =>
  `${lane} has a stopped ticket; --relaunch restarts only a lane whose tickets are all done, or whose every stopped ticket is awaiting manual verification and accepted by a 人類 Decisions row whose 內容 begins 驗收 <id>`;
const ACCEPTED = (lane, id, tickets) => `relaunched ${lane} — window ${id} (accepted ${tickets})`;
const ACCEPT_PARAGRAPH = (tickets, manifestAbs, rowLines) =>
  [
    `驗收：人類已驗收停在 \`stopped — awaiting manual verification\` 的票 ${tickets}，記在 ${manifestAbs} 的 Decisions 表；這個 session 以下面各列的全文為準，不以 worktree 裡的清單副本或信箱的信為準：`,
    ...rowLines,
    `這個 session 只做這件事：先 tw_get_state，只把 ${tickets} 票檔的 \`status:\` 那一行改成 \`done\`，不改其他東西，commit；再照 lane protocol §6 送一份收工回報，點名那個 commit，然後結束 session，不等 close。`,
  ].join("\n");
const SOP_ACCEPT =
  "**Relaunch after the human accepts a ticket awaiting manual verification**: when the human accepts, in your session, a batch-lane ticket at `stopped — awaiting manual verification`, record it as a `人類` row of the manifest's Decisions table whose `內容` begins `驗收 <ticket id>` followed by `：` or a space, and run `node <agc install>/scripts/lane-launch.mjs <manifest> --relaunch <lane>` as a background process; no `type: reply` is needed, and a `type: close` on the lane's last report does not block it. Once every stopped ticket of the lane is accepted this way, the launcher reads the rows from the manifest in the primary checkout, closes the lane's old window and starts a new session in the same worktree with the base it recorded, its prompt carrying each acceptance row's full text; the session only sets those tickets' status to `done`, commits and sends one lane report, which finishes the lane. A lane with any other stopped ticket is refused as before.";
const RESUME_PREFIX = "**Resume after a ruling on a stopped batch ticket**: ";
const LP_BEFORE =
  "- **待人工驗收**：票上有任何 `device-or-person` 情境時，照常跑到 code-reviewer PASS，然後把 `status` 改成 `stopped — awaiting manual verification`、commit，在收工回報寫明；整合者不 merge 這條 lane，等人驗收。";
const LP_ACCEPT =
  "人類驗收後，整合者把驗收記成清單 Decisions 表的一列 `人類` 列，`內容` 以 `驗收 <票號>` 接 `：` 或空格開頭，再帶 `--relaunch <lane>` 重跑啟動器，不必先寄 `reply`；lane 裡每張停票都這樣驗收過，啟動器才從 primary 的清單讀出那些列，關掉舊視窗，在同一個 worktree、用記錄的 base 開新的 session，prompt 帶每一列的全文；新 session 只把那些票的 `status` 改成 `done`、commit，送一份收工回報（§6）就結束。其他停票照舊拒絕。";
const FINISHED = (lane, how) => `finished ${lane} — ${how}`;

const ZERO_SIGNALS = { weekly: 0, continuing: 0, stopped: 0, enter: 0, unknown: 0 };
const rowLine = ([decider, content]) => `| 2026-12-12 | ${decider} | ${content} | integrator session |`;
const accept = (content) => ["人類", content];

function toLane(env, lane, { seq, type, re, body = "noted" }) {
  const file = path.join(env.mailbox, lane, "to-lane.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(
    file,
    ["--- msg", `seq: ${seq}`, "from: integrator", `type: ${type}`, `re: ${re}`, "time: 2026-12-12T10:00:00Z", "---", body, ""].join("\n"),
  );
}

async function acceptedLane(L, opts = {}) {
  const { tickets = ["T1"], statuses = { T1: AWAITING }, rows = [accept("驗收 T1 S1：通過，外接螢幕上看過。")], answer = "close" } = opts;
  const env = makeEnv({ lanes: [{ lane: LANE, tickets, wave: 1 }] });
  const recordedBase = gitOk(["rev-parse", "HEAD"], env.primary);
  assert.notEqual(recordedBase, env.baseSha, "fixture: recorded base differs from the manifest base");
  if (rows.length > 0) {
    const text = fs.readFileSync(env.manifest, "utf8").split("\n");
    const at = text.findIndex((l) => l.startsWith("| 2026-11-27 | 人類 |"));
    assert.ok(at > 0, "fixture: the Decisions approval row");
    text.splice(at + 1, 0, ...rows.map(rowLine));
    fs.writeFileSync(env.manifest, text.join("\n"));
    gitOk(["add", "-A"], env.primary);
    gitOk(["commit", "-q", "-m", "record acceptances"], env.primary);
  }
  const wt = env.worktree(LANE);
  gitOk(["worktree", "add", "-q", "-b", branchOf(LANE), wt, env.baseSha], env.primary);
  for (const [id, s] of Object.entries(statuses)) setTicketStatus(env, LANE, id, s);
  progressReport(env, LANE, 5);
  laneReport(env, LANE);
  if (answer) toLane(env, LANE, { seq: 1, type: answer, re: "to-integrator#2" });
  const driver = new FakeDriver();
  const oldId = await driver.open(L.launchCommand(wt, LANE));
  writeJson(env.statePath, {
    version: 1,
    manifests: {
      [env.manifestKey]: {
        lanes: {
          [LANE]: {
            status: "finished",
            wave: 1,
            windowId: oldId,
            baseSha: recordedBase,
            signals: { ...ZERO_SIGNALS },
            reportFloor: 0,
            updatedAt: "2026-12-12T09:00:00.000Z",
          },
        },
      },
    },
  });
  return { env, driver, oldId, recordedBase, wt, manifestAbs: fs.realpathSync(env.manifest) };
}

async function expectedPrompt(f, tickets, rowLines) {
  const { parseManifest, renderPrompt } = await loadManifestTools();
  const m = parseManifest(fs.readFileSync(f.env.manifest, "utf8"));
  const r = renderPrompt(m, LANE, { batch: true, base: f.recordedBase, primary: f.env.primary });
  assert.ok(r.ok, `fixture render: ${JSON.stringify(r.errors ?? [])}`);
  return `${r.prompt}\n\n${ACCEPT_PARAGRAPH(tickets, f.manifestAbs, rowLines)}`;
}

const relaunchArgv = (env) => [env.manifest, "--relaunch", LANE];
const statSha = (env) => (fs.existsSync(env.statePath) ? sha256(env.statePath) : "absent");

async function assertStoppedRefusal(L, f) {
  const before = statSha(f.env);
  const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
  const r = await runCli(L, relaunchArgv(f.env), h.deps);
  assert.equal(r.code, 1, `exit 1:\nout:\n${h.out.join("\n")}\nerr:\n${h.err.join("\n")}`);
  assert.ok(h.err.includes(REFUSED(REF_STOPPED(LANE))), `the stopped-ticket refusal (e575.ref-stopped):\n${h.err.join("\n")}`);
  assert.equal(f.driver.opens.length, 1, "no window opened");
  assert.deepEqual(f.driver.closes, [], "no window force-closed");
  assert.equal(f.driver.of(LANE)[0].writes.length, 0, "nothing typed into the old window (no /exit)");
  assert.equal(f.driver.of(LANE)[0].exists, true, "the old window is still open");
  assert.equal(statSha(f.env), before, "the launch state is not written");
  assert.ok(!h.out.some((l) => l.startsWith(`relaunched ${LANE}`)), h.out.join("\n"));
  return h;
}

test("S1 — an accepted ticket's lane is relaunched", async () => {
  const L = await loadLaunch();
  const row = accept("驗收 T1 S1：通過，外接螢幕上看過。");
  const f = await acceptedLane(L, { rows: [row] });
  let midRecord;
  const h = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 5,
    onPoll: (n) => {
      if (n === 2) {
        midRecord = structuredClone(laneRecord(f.env, LANE));
        laneReport(f.env, LANE);
      }
    },
  });
  const r = await runCli(L, relaunchArgv(f.env), h.deps);
  assert.deepEqual(h.err, [], "no refusal");
  assert.equal(r.code, 0, `the run ends once the relaunched lane reports again:\n${h.out.join("\n")}`);

  const wins = f.driver.of(LANE);
  assert.equal(wins.length, 2, "exactly one new window");
  const [oldWin, newWin] = wins;
  assert.equal(oldWin.id, f.oldId);
  assert.equal(oldWin.exists, false, "the old window is closed");
  assert.equal(newWin.command, L.launchCommand(f.wt, LANE), "the new window opens in the lane's worktree for the lane");
  const exitAt = h.timeline.findIndex((e) => e.kind === "write" && e.id === f.oldId && e.text === "/exit");
  const openAt = h.timeline.findIndex((e) => e.kind === "open" && e.id === newWin.id);
  assert.ok(exitAt >= 0, "the shared close routine sent /exit to the old window");
  assert.ok(openAt > exitAt, "the old window was closed before the new one opened");

  const want = await expectedPrompt(f, "T1", [rowLine(row)]);
  const sends = f.driver.writes.filter((w) => w.id === newWin.id && w.text === want);
  assert.equal(
    sends.length,
    1,
    `the prompt is byte-equal to the batch render at the recorded base + the acceptance paragraph; sent:\n${f.driver.writes
      .filter((w) => w.id === newWin.id)
      .map((w) => JSON.stringify(w.text).slice(-400))
      .join("\n")}`,
  );
  assert.ok(want.includes(`\n${rowLine(row)}\n`), "the row's manifest line appears byte for byte on a line of its own");

  assert.ok(h.out.includes(ACCEPTED(LANE, newWin.id, "T1")), `the accepted line (e575.out-accepted):\n${h.out.join("\n")}`);
  assert.ok(midRecord, "the run polled the relaunched lane");
  assert.equal(midRecord.status, "running", "the old final report alone did not finish the relaunched lane");
  assert.equal(midRecord.windowId, newWin.id, "the record names the new window");
  assert.equal(midRecord.baseSha, f.recordedBase, "the record keeps the recorded base");
  assert.ok(h.out.includes(FINISHED(LANE, "lane report")), `the new lane report finishes it:\n${h.out.join("\n")}`);
  assert.equal(laneStatus(f.env, LANE), "finished");
});

test("S2 — the acceptance prefix is a whole id followed by a colon or a space", async () => {
  const L = await loadLaunch();
  for (const content of ["驗收 T1：通過。", "驗收 T1 S1：通過。"]) {
    const row = accept(content);
    const f = await acceptedLane(L, { rows: [row] });
    const h = makeDeps(f.env, { driver: f.driver, maxPolls: 2 });
    await runCli(L, relaunchArgv(f.env), h.deps);
    assert.deepEqual(h.err, [], `${content}: no refusal\n${h.err.join("\n")}`);
    const wins = f.driver.of(LANE);
    assert.equal(wins.length, 2, `${content}: relaunched — one new window`);
    assert.ok(h.out.includes(ACCEPTED(LANE, wins[1].id, "T1")), `${content}: accepted line\n${h.out.join("\n")}`);
    const want = await expectedPrompt(f, "T1", [rowLine(row)]);
    assert.equal(f.driver.writes.filter((w) => w.id === wins[1].id && w.text === want).length, 1, `${content}: the prompt carries the row`);
  }
  const f = await acceptedLane(L, { rows: [accept("驗收 T10：通過。")] });
  await assertStoppedRefusal(L, f);
});

test("S3 — no acceptance row, no relaunch", async () => {
  const L = await loadLaunch();
  const nearMisses = [accept("裁決 T1：照選項 B 做。"), ["整合者", "驗收 T1：通過。"]];
  const closed = await acceptedLane(L, { rows: nearMisses });
  await assertStoppedRefusal(L, closed);
  const replied = await acceptedLane(L, { rows: nearMisses, answer: "reply" });
  await assertStoppedRefusal(L, replied);
});

test("S4 — another stopped ticket keeps the refusal", async () => {
  const L = await loadLaunch();
  const f = await acceptedLane(L, {
    tickets: ["T1", "T2"],
    statuses: { T1: AWAITING, T2: QUESTION },
    rows: [accept("驗收 T1：通過。")],
  });
  await assertStoppedRefusal(L, f);
  const both = await acceptedLane(L, {
    tickets: ["T1", "T2"],
    statuses: { T1: AWAITING, T2: QUESTION },
    rows: [accept("驗收 T1：通過。"), accept("驗收 T2：通過。")],
  });
  await assertStoppedRefusal(L, both);
});

test("S5 — the integrator SOP names the acceptance relaunch", async () => {
  const raw = fs.readFileSync(path.join(ROOT, "content", "skill-integrator.md"), "utf8");
  const count = (hay, needle) => hay.split(needle).length - 1;
  assert.equal(count(raw, SOP_ACCEPT), 1, "the acceptance paragraph occurs exactly once in content/skill-integrator.md");
  const lines = raw.split("\n");
  const at = lines.indexOf(SOP_ACCEPT);
  assert.ok(at >= 0, "the paragraph is a line of its own");
  const fiveA = lines.findIndex((l) => l.startsWith("### 5a. "));
  const next = lines.findIndex((l, i) => i > fiveA && l.startsWith("### "));
  assert.ok(fiveA >= 0 && at > fiveA && (next < 0 || at < next), "the paragraph sits inside ### 5a.");
  assert.equal(lines[at - 1], "", "a blank line before the paragraph");
  assert.equal(lines[at + 1], "", "a blank line after the paragraph");
  assert.ok(lines[at - 2].startsWith(RESUME_PREFIX), "directly after the resume-after-a-ruling paragraph");
  assert.ok(lines[at + 2].startsWith("**CI fallback and flake rule"), "before the CI fallback paragraph");
  const { stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  assert.equal(count(stripOriginTags(raw), SOP_ACCEPT), 1, "the paragraph is served verbatim");
  assert.ok(!/\bE\d{2,4}[a-z]?\b/.test(SOP_ACCEPT), "no bare ticket id in served text");
  for (const w of ["`人類`", "`驗收 <ticket id>` followed by `：` or a space", "--relaunch <lane>", "no `type: reply` is needed", "`done`"]) {
    assert.ok(SOP_ACCEPT.includes(w), `the SOP paragraph states: ${w}`);
  }
});

test("S6 — the lane protocol names the acceptance relaunch", () => {
  const line = `${LP_BEFORE}${LP_ACCEPT}`;
  assert.ok(!line.includes("\n"), "one line");
  assert.ok(line.startsWith("- **待人工驗收**"), "the same bullet");
  for (const w of ["`人類` 列", "`驗收 <票號>` 接 `：` 或空格開頭", "--relaunch <lane>", "改成 `done`、commit", "其他停票照舊拒絕"]) {
    assert.ok(LP_ACCEPT.includes(w), `the lane-protocol bullet states: ${w}`);
  }
});

test("E582 S1 — two accepted tickets relaunch the lane once", async () => {
  const L = await loadLaunch();
  const rowT1 = accept("驗收 T1 S1：通過，外接螢幕上看過。");
  const rowT2 = accept("驗收 T2 S2：通過，手機上看過。");
  const f = await acceptedLane(L, {
    tickets: ["T1", "T2"],
    statuses: { T1: AWAITING, T2: AWAITING },
    rows: [rowT1, rowT2],
  });
  const h = makeDeps(f.env, {
    driver: f.driver,
    maxPolls: 5,
    onPoll: (n) => {
      if (n === 2) laneReport(f.env, LANE);
    },
  });
  const r = await runCli(L, relaunchArgv(f.env), h.deps);
  assert.deepEqual(h.err, [], "no refusal");
  assert.equal(r.code, 0, `exit 0:\n${h.out.join("\n")}`);

  const wins = f.driver.of(LANE);
  assert.equal(wins.length, 2, "exactly one new window");
  const [oldWin, newWin] = wins;
  assert.equal(oldWin.id, f.oldId);
  assert.equal(oldWin.exists, false, "the old window is closed");
  const exitAt = h.timeline.findIndex((e) => e.kind === "write" && e.id === f.oldId && e.text === "/exit");
  const openAt = h.timeline.findIndex((e) => e.kind === "open" && e.id === newWin.id);
  assert.ok(exitAt >= 0, "the old window received /exit");
  assert.ok(openAt > exitAt, "the old window was closed before the new one opened");

  const want = await expectedPrompt(f, "T1, T2", [rowLine(rowT1), rowLine(rowT2)]);
  const sends = f.driver.writes.filter((w) => w.id === newWin.id && w.text === want);
  assert.equal(
    sends.length,
    1,
    `exactly one write is byte-equal to the batch render + the acceptance paragraph with both rows in ticket order; sent:\n${f.driver.writes
      .filter((w) => w.id === newWin.id)
      .map((w) => JSON.stringify(w.text).slice(-600))
      .join("\n")}`,
  );
  assert.ok(
    want.includes(`\n${rowLine(rowT1)}\n${rowLine(rowT2)}\n`),
    "both rows' manifest lines appear byte for byte, T1 before T2",
  );

  assert.ok(h.out.includes(ACCEPTED(LANE, newWin.id, "T1, T2")), `the accepted line lists both tickets:\n${h.out.join("\n")}`);
});
