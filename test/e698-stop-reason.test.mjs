import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { parseTicketFile } from "../dist/tools/ticket-file.js";
import { ROOT, cleanup, laneRecord, loadLaunch, progressReport, setTicketStatus } from "./fixtures/e443b/harness.mjs";
import { FINISHED, QUESTION, assertResumed, finishedLanes, humanParagraph, humanRuling, launch, resumeArgs } from "./e698-helpers.test.mjs";

const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e698-")));
after(() => {
  cleanup();
  fs.rmSync(TMP, { recursive: true, force: true });
});

const COLON = "stopped — cut not auto-approvable: handoff schema change";
const RULING = humanRuling("T1", "schema 變更可以做。");

const ticket = (statusLines, eol = "\n") =>
  [
    "---",
    "id: T1",
    "title: Stop reason",
    "priority: P2",
    "depends on: []",
    "allowed paths: [src/t1.ts]",
    "needs device or person: no",
    ...statusLines,
    "source:",
    "---",
    "",
    "## Scenarios",
    "",
    "### S1 — one",
    "",
    "- Given a",
    "- When b",
    "- Then c",
    "- Verification: automated test",
    "",
  ].join(eol);

const READ = [
  ["a colon", [`status: ${COLON}`], COLON],
  ["a colon, # and an apostrophe", ["status: stopped — see PR #12: the vendor's fix is late #blocked"], "stopped — see PR #12: the vendor's fix is late #blocked"],
  ["a # only", ["status: stopped — waits on the owner #2"], "stopped — waits on the owner #2"],
  ["extra blanks, brackets and a colon", ["status:   stopped — it's [open]: a, b   "], "stopped — it's [open]: a, b"],
  ["single quotes with a colon", ["status: 'stopped — vendor''s firmware: late'"], "stopped — vendor's firmware: late"],
  ["single quotes and a comment", ["status: 'stopped — vendor: late' # noted"], "stopped — vendor: late"],
  ["double quotes", ['status: "stopped — vendor: late"'], "stopped — vendor: late"],
  ["no special character", ["status: stopped — waiting on T2"], "stopped — waiting on T2"],
  ["a value folded over two lines", ["status: stopped — waiting for", "  the vendor"], "stopped — waiting for the vendor"],
  ["not started", ["status: not started"], "not started"],
  ["not started with a comment", ["status: not started # yet"], "not started"],
  ["done", ["status: done"], "done"],
];

test("E698 S8: an unquoted stop reason with a colon is read as it stands", async (t) => {
  await t.test("--resume-ruled starts the session, and the lane counts as finished when it stops again with such a reason", async () => {
    const L = await loadLaunch();
    const f = await finishedLanes(L, { statuses: { t1: { T1: QUESTION } }, rows: [RULING] });
    setTicketStatus(f.env, "t1", "T1", COLON);
    const run = await launch(L, f, resumeArgs(), {
      onPoll: (n) => {
        if (n === 1) setTicketStatus(f.env, "t1", "T1", "not started");
        if (n === 2) {
          setTicketStatus(f.env, "t1", "T1", "stopped — needs a file outside the allowed paths: src/keep.ts");
          progressReport(f.env, "t1");
        }
      },
    });
    assertResumed(f, run, 2, humanParagraph(f, "T1", 2, RULING));
    assert.ok(run.out.includes(FINISHED("t1", "batch stop")), run.said);
    assert.equal(laneRecord(f.env, "t1").status, "finished");
  });

  for (const [name, lines, status] of READ) {
    await t.test(`check-tickets accepts the file and the whole status is read: ${name}`, () => {
      for (const eol of ["\n", "\r\n"]) {
        const text = ticket(lines, eol);
        const read = parseTicketFile(text);
        assert.deepEqual(read.problems, []);
        assert.equal(read.fields.status, status);
        assert.equal(read.fields.title, "Stop reason", "the other fields are read");
        const file = path.join(TMP, "t1.md");
        fs.writeFileSync(file, text);
        const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "check-tickets.mjs"), file], { cwd: TMP, encoding: "utf8" });
        assert.equal(r.status, 0, r.stdout + r.stderr);
      }
    });
  }

  await t.test("a stop without a reason and an unknown status stay problems", () => {
    for (const line of ["status: stopped", "status: stopped —", "status: stopped: no dash", "status: stoppedly — x", "status: paused"]) {
      assert.notDeepEqual(parseTicketFile(ticket([line])).problems, [], line);
    }
  });
});
