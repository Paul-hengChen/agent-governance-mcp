# Manual verification — e466-conductor (S9)

Scenario S9 (device-or-person): a real two-wave run rotates the integrator. A person runs this once on macOS with
iTerm2, after code-reviewer PASS, and records the result in the lane's stop record. No automated test stands in for it.

## Setup

- [x] macOS with iTerm2 installed; `gh` authenticated for the repository; the lane launcher's host checks pass
      (trust entry for the primary checkout, no fallback model, automatic continue on).
- [x] This repository (or a small project) on `main`, with `npm run build` done and `dist/tools/conductor.js` present.
- [x] An approved discussion record whose wave table has at least two waves (or an approved fan-out manifest with
      at least two `波次`), committed. Note its path: ______________________
- [x] `.current/.config.json` `waveDoneAt`: `merged` (default) / `pr-open` (circle one). Run once with `merged`;
      a second run with `pr-open` is optional.
- [x] No `agc-conductor.json` in the directory `git rev-parse --git-common-dir` prints (or it says `step done`).

## Run

1. [x] Open a new Claude Code session in the primary checkout and invoke `/mcp__agent-governance-mcp__conductor`;
       give it the discussion record path.
2. [x] The conductor runs `node scripts/conductor.mjs state` (prints `step none`), then `open --record <record>`.
       Seen: one new iTerm2 window (integrator 1) receives `/mcp__agent-governance-mcp__integrator`, then
       `fan-out <record>`. Window id printed: ______
3. [x] The conductor arms a Monitor on `<git common dir>/agc-conductor/to-lane.md` with `mailbox-watch.mjs`.
4. [x] Integrator 1 plans, starts wave 1 with the lane launcher, and carries wave 1 through Stage 6.
5. [x] At the `waveDoneAt` moment, integrator 1 writes a `type: report` (`re: wave-done 1`) to the conductor's
       `to-lane.md`, first item `- 做了什麼：wave 1 of <manifest>, pull request #<n>`.
6. [x] The conductor runs `conductor.mjs wave-done`. If a fact is unmet: integrator 1 stays open, a reply appears in
       `to-integrator.md` naming the fact; after the fix and a new report, run again.
7. [x] **Integrator 1 closed after wave 1**: its window receives `/exit` and the session ends, the window disappears,
       and only then is `closed integrator — window <id>` printed.
8. [x] **Finished lane windows closed**: each wave-1 lane window whose lane finished receives `/exit` and closes; a
       lane whose ticket reads `stopped — …` keeps its window.
9. [x] **Integrator 2 takes over wave 2**: a new window receives `/mcp__agent-governance-mcp__integrator` then
       `接手 <manifest>，開始第 2 波次`; integrator 2 runs *Take-over*, Stage 3 checks 1–3, then starts wave 2 with
       the launcher (`opened integrator — wave 2, window <id>` printed). Window id: ______
10. [x] Integrator 2 carries wave 2 to its wave-done report; the conductor closes it and the finished lane windows.
11. [x] On the last wave, `wave-done` prints `all waves done — <manifest>`; the conductor notifies the human and
        stops; no further integrator window opens and no other manifest is started.
12. [x] `node scripts/conductor.mjs state` prints `step done`; `git status` in the primary shows no conductor file.

## Amendment checks (S10–S12, re-run 2026-11-30)

Watch these during the same run (steps 2, 7, 9 and 10 above):

- [x] **S12 — window ends with its session**: each integrator window is opened with the launcher's session command
      (the iTerm2 session shows `cd '<primary>' && claude --permission-mode bypassPermissions -n integrator; exit`);
      when that Claude Code session ends, the window closes too — no window is left at a shell prompt.
- [ ] **S12 — slash fallback**: if the integrator window shows `Unknown command` for
      `/mcp__agent-governance-mcp__integrator`, it then receives `/agent-governance-mcp:integrator` and the
      take-over / fan-out line; the integrator prompt loads.
- [x] **S10 — closed means gone**: at each wave-done with every fact met, the integrator window disappears from the
      screen **before** `closed integrator — window <id>` is printed (if Claude Code asks *Background work is
      running*, the window receives `1`); the window id printed matches the one recorded at open.
- [x] **S10 — order**: the next wave's integrator window opens only **after** the `closed integrator` line
      (never two integrator windows for the manifest at once).
- [ ] **S11 (optional) — not closed stops the rotation**: if a window will not close, `wave-done` prints
      `not closed integrator — window <id>` (exit 1), no next integrator opens and no lane window is closed; the
      conductor tells the human which window to close and runs `wave-done` again only after the human says it is
      closed, which then continues (closed line, close-finished, next integrator).

## Optional checks

- [ ] Close the integrator window by hand mid-wave (before its report): at the next watch expiry `conductor.mjs check`
      prints `integrator gone — wave <n> of …; no new window opened`, the conductor tells the human, and no window opens.
- [ ] Close the conductor session mid-run, open a new one: `conductor.mjs state` shows the same manifest, wave, window
      id and step, and the new conductor continues from there.

## Result

- Date / person: 2026-11-30, the human operator (ruling "S9 通過" given in the e466 lane coordinator session);
  frame-by-frame comparison of the run's screen recordings by the lane coordinator.
- Build under test: `feat/e466-conductor` @ `3ae00080`, served to Claude Code for the run; `waveDoneAt` = `merged`.
- Project: the disposable two-wave test repository from the first S9 run; new approved record with tickets T3
  (wave 1) and T4 (wave 2, depends on T3), merged before the run.
- **Pass.** Steps 1–12 and the S10/S12 amendment checks were seen:
  - Integrator 1 opened (window 4970) with the integrator prompt line plus `fan-out <record>`; conductor watch
    armed at baseline 2 (the earlier run's messages skipped).
  - Wave 1 lane window (t3) closed by the integrator's close-finished run; the launcher state records it closed.
  - After the wave-done 1 report, integrator 1 received `/exit`, showed *Background work is running* (it held a
    monitor), was answered `1`, the session ended and the window disappeared; only then did a new window open.
  - Integrator 2 (window 5059) opened with the session command ending in `; exit` and received
    `接手 <manifest>，開始第 2 波次`; never two integrator windows at once.
  - Wave 2 lane window (t4) closed; integrator 2 received `/exit` and its window disappeared while `wave-done`
    was still running; the conductor then reported every wave done and stopped; state reads `step done`.
  - No window was left at a shell prompt.
- Not exercised: the S12 slash fallback (the first slash form was accepted) and S11 (every window closed); both are
  covered by the automated tests. The `closed integrator` line itself was in a collapsed tool output, so its
  print order is covered by the automated S10 test, not by the recording.
- Side notes (no ticket): the wave 1 pull request could not take auto-merge because its checks had already
  finished, so the human merged it (a known case with a separate ticket); the integrator's first watch on the
  conductor mailbox failed on a wrong baseline and was re-armed by the integrator itself.
