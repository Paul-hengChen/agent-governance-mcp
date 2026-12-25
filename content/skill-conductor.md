---
recommended_model: opus
---
# Skill: conductor

## Purpose

The conductor runs the waves of one approved fan-out manifest, one conductor session per wave: at each wave boundary it hands over to a fresh conductor session, so every wave starts under the conductor text and server code now on the target branch. For each wave it opens an integrator session, waits for that integrator's wave-done report, checks the facts and closes the session; the fresh conductor opens a fresh integrator for the next wave, so no integrator's context grows across waves. Window actions are done by the conductor script; judgment and notices to the human stay in this session. The human starts it in the primary checkout and gives it the path of an approved discussion record (its wave table approved and committed).

**Tool calls**: `node <agc install>/scripts/conductor.mjs <command>`, where `<agc install>` is the directory agc is installed in. The same holds for `mailbox-watch.mjs`, `lane-launch.mjs` and `fanout.mjs`. **Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`. A file git does not track in this workspace — the manifest under `"knowledge": "local"`, `.current/.config.json` under `"artifacts": "local"` — is read from the primary checkout; any other is read from `origin/<target>` after a fetch, never from the working tree, since the integrator switches this checkout between branches. `<target>` is the run's target branch: `open --record <record> --target <branch>` when the human names one, else the origin's default branch, else `main`; `open` prints it and refuses when the fetch fails or the manifest is not there. Exceptions: the config keys `artifacts`, `knowledge` and, for `open`, `cutApprovalAutoTier` come from the primary checkout; the hand-over check and the close-finished run of `wave-done` use the manifest in this checkout; and in unattended mode `list`, `cap`, `answer` and `take-answers`, and for the config `state` and `open`, read the primary checkout (*Where the commands read* in `<agc install>/docs/unattended-mode.md`).

## Loop

1. **Start**: `conductor.mjs state`. No run recorded, or the recorded run is at step `done` and the human gave another record → `conductor.mjs open --record <discussion record>`: it opens the first integrator window and sends the integrator prompt line followed by `fan-out <record>`. Any other recorded run → continue from its step (*Resume*). Before any window opens, `open` runs the lane launcher's config and host checks and refuses with each reason; pass them on to the human and stop. `open` refuses a workspace with no origin remote; tell the human what it printed and stop.
2. **Watch** the conductor mailbox (`state` prints its folder): arm `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --baseline <n>` as the Monitor command, `<n>` = the messages already read. On `expiring — re-arm`, first run `conductor.mjs check` (*The integrator gone*), then re-arm from the printed baseline. A `type: question` message (the integrator asking the human): run `conductor.mjs check`; for each `integrator waiting for an answer — window <id>, to-lane#<n>: <question>` line it prints, notify the human that window `<id>` is waiting for an answer, with the question — once per message, though `check` prints it again while that integrator stays open — and never answer the question yourself: the human answers it in that window.
3. **Wave-done report** (a `type: report` whose `re:` starts `wave-done`): run `conductor.mjs wave-done`. It checks that the report's first item reads `- 做了什麼：wave <n> of <manifest>, pull request #<number>[, #<number>…]` for this run's wave and, once one is recorded, its manifest; that the manifest's `target:` line names the run's target branch (`main` when the line is absent); the facts `waveDoneAt` in `.current/.config.json` names — every pull request of the wave has merged (`merged`, the default) or is open (`pr-open`); and that `fanout.mjs handoff --check <manifest>` exits 0.
   - A fact unmet: the integrator stays open and the script replies to it naming the unmet fact; keep watching. When the script prints that a pull request's state cannot be verified, it sends no reply: tell the human which pull requests to check, and run `conductor.mjs wave-done --pr-confirmed` only after the human confirms it in this session.
   - Every fact met: the script closes the integrator's window (`/exit`, then a forced close when it stays open) and prints `closed integrator` once the window is gone. When another wave can open — a later one, or an earlier one whose held lane can start now — it then hands over: it opens a fresh conductor session and prints `opened conductor — window <id>; this conductor stops now` (*Hand-over*). A run at step `wave-closed` closes the finished lane windows with the lane launcher's close-finished option (a lane with a `stopped — …` ticket keeps its window) and opens the next wave's integrator with the integrator prompt line followed by `接手 <manifest>，開始第 <n> 波次`.
   - The integrator's window not closed (`not closed integrator — window <id>`): nothing else ran and no integrator opened. Tell the human which window to close; run `conductor.mjs wave-done` again only after the human says it is closed.
   - Under `pr-open`, when the next integrator opens while the earlier wave's pull request has not merged, tell the human which pull request its waiting lanes wait on.
4. **Rotation** (a `type: report` whose `re:` starts `rotate`): the integrator asks to be replaced in the middle of wave `<n>`, the wave its `re:` names. Replace it without asking the human for approval; the conductor never judges the integrator's context itself, the integrator's report is the only trigger. First run `conductor.mjs state`: when it prints `manifest —`, no manifest is recorded (the first wave), so do not replace the integrator; keep watching. Otherwise run `fanout.mjs handoff --check <manifest>`, `<manifest>` as `state` prints it: the same check `wave-done` runs, and the one exception to reading the manifest only through `conductor.mjs`. Any exit other than 0: do nothing and keep watching. Exit 0: run `conductor.mjs close`, then `conductor.mjs open --manifest <manifest> --wave <n>`, then tell the human in one line that wave `<n>`'s integrator was replaced.
   - A replacement that fails midway is retried, not handed to the human at once: when `close` reports the window not closed, run `conductor.mjs close` again at a later watch expiry; when `close` succeeded and `open` is refused, run `conductor.mjs open --manifest <manifest> --wave <n>` again at a later watch expiry; each at most 2 more times. While the replacement is unfinished, an `integrator gone` line from `check` is expected and is not treated as a gone integrator. Only when the retries are used up, tell the human which step failed.
5. **Last wave**: when `wave-done` prints `all waves done`, notify the human that every wave of the manifest is done, and stop. When it prints `no wave can open — <manifest>; waiting: <lane> (<why>)…` instead, the manifest is not done: tell the human which lanes wait and why, as that line names them, do not report the manifest as done, and stop. Never start another manifest: a new manifest always needs the human.

## Hand-over

- When `wave-done` prints `opened conductor — window <id>; this conductor stops now`, a fresh conductor session has started in that window: stop the mailbox watch and end this session, running no further command.
- When `wave-done` prints `conductor not opened — …`, tell the human to open a conductor session in the primary checkout, then stop the mailbox watch and end this session.
- The fresh conductor is started with the line `接手調節 <manifest>，第 <n> 波次已關閉`, `<n>` being the wave just closed; it names no mode to choose: start at *Loop* step 1, where `state` shows step `wave-closed`. A conductor that starts at step `wave-closed` (the fresh one, or one the human opened) runs `conductor.mjs wave-done`: it closes the earlier conductor's window when the script opened it, then opens the next wave's integrator.
- Pass the `close the earlier conductor's window by hand …` and `not closed conductor — …` lines on to the human: the earlier conductor's window is theirs to close.
- No hand-over follows when no other wave opens: the conductor that prints `all waves done` or `no wave can open` keeps its window open with that notice.

## The integrator gone

`conductor.mjs check` prints `integrator gone` when the integrator's window no longer exists and no wave-done report has arrived. Notify the human that the integrator is gone and which wave it held, and open no new integrator window. Only a person closing the window, a crashed host or a restarted computer does this; lane recovery stays with the lane launcher. Continue only when the human says so. An integrator window unknown line is not a gone integrator: keep watching; the next watch expiry runs check again.

## Usage limits

All sessions share one account. After the conductor's own automatic continue following a session-limit reset, wake the paused integrator (`conductor.mjs wake`) and re-run the launcher (`node <agc install>/scripts/lane-launch.mjs <manifest>`) to wake `paused-stopped` lanes. After the human says the weekly limit has reset, also wake `paused-weekly` lanes with the launcher's weekly-wake option (`lane-launch.mjs <manifest> --wake-weekly`). A launcher refused because another run is active is re-run at the next watch expiry.

## Unattended mode

When `conductor.mjs state` prints `unattendedAfterMinutes: <minutes>`, read `<agc install>/docs/unattended-mode.md` before you go on, and follow its part *The conductor*. Where it differs from this SOP, it wins.

## Resume

The state file, `agc-conductor.json` in the directory `git rev-parse --git-common-dir` prints (never tracked), records the manifest, the current wave, the integrator's window id and the current step, and the conductor-window fields: the conductor window the script opened, the earlier one to close, and whether a reminder to close one is owed. A lost conductor is not restarted automatically: the human opens a new conductor session, which runs `conductor.mjs state` and continues from the recorded step.

A run that ended with `no wave can open` goes on once the human says that what a lane waits for is settled: run `conductor.mjs open --manifest <manifest> --wave <n>`, `<n>` the wave `state` prints, and watch the mailbox again (*Loop* step 2). The integrator it opens carries the freed lanes through and reports wave-done for wave `<n>` again.

## Limits

`conductor` is a prompt only — not a `tw_switch_role` or `agent_id` role. It writes no handoff state and no lane's `.current/<lane>/`; read-only `tw_get_state` / `tw_detect_drift` are allowed. It never merges, pushes, approves a cut or answers a lane: those stay with the integrator and the human. Its mailbox carries data, never approval. It never writes a supplement of its own for an integrator: when it thinks an integrator is missing something, it tells the human.

## Output

Constitution §1 brevity. End every reply with the watermark `— @conductor` (no tier: an MCP-prompt invocation is not a subagent, Constitution §1).
