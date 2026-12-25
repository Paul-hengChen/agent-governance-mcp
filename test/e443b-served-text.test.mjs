import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
const count = (hay, needle) => hay.split(needle).length - 1;
const BARE_TICKET_RE = /\bE\d{2,4}[a-z]?\b/;

const COPY = {
  coord03: "**Usage limit**: a usage-limit or rate-limit error is not tool unavailability: never take the `tw_switch_role` Fallback, end the session, switch the model or run the role in-context. After automatic continue, re-dispatch the cut-off subagent once with the same pin via this protocol; on a second failure, checkpoint, record the pause reason and stop. Only a human `dispatch_pins` changes a model.",
  overview3: "| 3. Dispatch | Check every premise the prompts rely on; create and watch the mailbox; render one prompt per lane, or start the wave's lanes with the lane launcher |",
  lifecycle4: "| 4 | the lane launcher opens one session per lane, one per ticket of a multi-ticket batch lane (a wave it refuses: the human opens N sessions and pastes the prompts); integrator talks to each lane over the mailbox | each lane runs its own `/teamwork` chain to the judge's `(code-reviewer, PASS)` |",
  launcher: "**Lane launcher**: when the manifest has the `波次` column and checks 1–3 hold, run `node <agc install>/scripts/lane-launch.mjs <manifest>` as a background process instead of handing out prompts: it starts each batch lane of the current wave in its own terminal window with `render --batch`'s output, at most `laneLaunchLimit` (a `.current/.config.json` key) open at once, lists every lane it leaves unstarted with the reason, and polls until every ticket of each started lane has settled (`done` or `stopped — …`, a report arriving after the last one) — a multi-ticket lane gets a fresh session in the same worktree for each next ticket — or is paused. It wakes a lane it printed as `paused <lane> — weekly limit, no automatic wake` only when re-run with `--wake-weekly`, once the human says the limit has reset. Re-run it after each `波次`'s pull request has merged and local `<target>` is pulled (Stage 6 step 5), to start the next `波次`. **Under a conductor** — `agc-conductor.json` in the directory `git rev-parse --git-common-dir` prints exists, its `step` is not `done`, and it names this manifest or, for the first wave, the discussion record of your `fan-out` line; its mailbox is the folder `agc-conductor/` beside that file — the conductor opens you with `fan-out <record>` (first wave) or `接手 <manifest>，開始第 <n> 波次` (after *Take-over* passes, run Stage 3 checks 1–3, then start wave `<n>` with the launcher), and you carry the wave through Stage 6 in this session (no `fan-in` line comes). At the moment `waveDoneAt` (`.current/.config.json`) names — the wave's pull request merged (`merged`, the default: after Stage 6 step 6) or opened (`pr-open`: after Stage 6 step 3) — report wave-done to the conductor's mailbox: one `type: report` sent with `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type report --re \"wave-done <n>\" --body …` in the session-report format of agc's generic `docs/lane-protocol.md` §5, its first item reading `- 做了什麼：wave <n> of <manifest>, pull request #<number>[, #<number>…]`; it replaces the re-run above and Stage 6 step 7's (the next integrator starts the next `波次`). Then watch `<mailbox>/to-integrator.md`: a reply names an unmet fact — fix it and report again; the conductor closes this session once every fact holds. Under `pr-open`, when your launcher run lists lanes waiting on the earlier wave's pull request, watch that pull request (`gh pr view <number> --json state`) — on another host, the state command in Stage 6 step 3's host list; when it merges, run Stage 6 steps 5–6 for it and re-run the launcher — your own wave is not done until those waiting lanes finish. Without a conductor, a wave it refuses stays hand-started: render and hand out the prompts as above. Under a conductor, a refusal stops you: send its reasons and their fixes to the conductor's mailbox as one `type: question`, change no wave the human approved, never propose or start hand-started lanes, and re-run the launcher once the human answers; hand-start a wave only when the human says so in this session, with a Decisions row decided by `人類`.",
  nextWave: "The integrator never proposes the next wave — no next-wave plan, no offer to start one; a later `波次` of this approved manifest is not a next wave: re-run the lane launcher for it (Stage 3).",
};
const OLD_NEXT_WAVE = "The integrator never proposes the next wave — no next-wave plan, no offer to start one. The human";

function section(lines, name) {
  const at = lines.findIndex((l) => l.startsWith(`## ${name}`));
  assert.ok(at >= 0, `section ## ${name} present`);
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

test("A2-19: content/skill-integrator.md names the launcher's re-run moment after the merge (the usage-limit moment moved to the conductor); Work overview, Lifecycle and Stage 3 say it replaces hand-opened sessions and a refused wave stays hand-started", () => {
  const sop = read("content/skill-integrator.md");
  const lines = sop.split("\n");

  const overview = section(lines, "Work overview");
  assert.deepEqual(overview.filter((l) => l.startsWith("| 3. Dispatch |")), [COPY.overview3], "Work overview row 3 is sop.overview-3");

  const lifecycle = section(lines, "Lifecycle");
  assert.deepEqual(lifecycle.filter((l) => l.startsWith("| 4 |")), [COPY.lifecycle4], "Lifecycle row 4 is sop.lifecycle-4");

  const stage3 = section(lines, "Stage 3");
  const render = stage3.filter((l) => l.startsWith("**Render**"));
  assert.equal(render.length, 1, "one Stage 3 Render line");
  assert.ok(render[0].endsWith(" " + COPY.launcher), "sop.launcher appended to the Render line after one space");
  assert.equal(count(sop, COPY.launcher), 1, "sop.launcher once");

  const stage6 = section(lines, "Stage 6");
  const step7 = stage6.filter((l) => l.startsWith("7. Final report:"));
  assert.equal(step7.length, 1, "one Stage 6 step 7");
  assert.ok(step7[0].includes(COPY.nextWave), "Stage 6 step 7 carries sop.next-wave");
  assert.equal(count(sop, OLD_NEXT_WAVE), 0, "the old next-wave sentence is replaced, not kept beside it");
});

test("A2-20: the composed coordinator SOP opens the Crash-Resume Protocol with the usage-limit line (no fallback, no model switch, one re-dispatch, then checkpoint and stop)", async () => {
  const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
  const { stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
  const readContent = (f) => fs.readFileSync(path.join(ROOT, "content", f), "utf8");
  for (const host of ["claude-code", "cursor"]) {
    const composed = stripOriginTags(composeSkill("skill-coordinator.md", hostCapabilitiesFor(host), readContent));
    const lines = composed.split("\n");
    const at = lines.findIndex((l) => l.startsWith("## Crash-Resume Protocol"));
    assert.ok(at >= 0, `${host}: Crash-Resume Protocol section present`);
    assert.equal(lines[at + 1], "", `${host}: blank line after the heading`);
    assert.equal(lines[at + 2], COPY.coord03, `${host}: Copy coord03.usage-limit directly under the heading`);
    assert.equal(lines[at + 3], "", `${host}: then one blank line`);
    assert.ok(lines[at + 4].startsWith("Constitution §3 requires"), `${host}: before the existing first paragraph`);
    assert.equal(count(composed, COPY.coord03), 1, `${host}: once`);
  }
  assert.ok(!BARE_TICKET_RE.test(COPY.coord03));
});
