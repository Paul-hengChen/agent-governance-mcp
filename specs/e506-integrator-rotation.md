# e506-integrator-rotation

## Problem Statement
A wave's integrator whose context has grown long cannot be replaced in the middle of the wave by any written
procedure: the conductor SOP never names `conductor.mjs close` or `conductor.mjs open --manifest`, and the integrator
SOP's *Take-over* section covers only the new session's side. Rulings R1, R2, R3, R9, R12, R13 and R14
(`docs/discussions/2026-12-05-e505-e510.md`) decide the procedure: the integrator triggers it with a checked handoff
and a `rotate <n>` report; the conductor checks the handoff, closes and reopens the integrator without human
approval, retries a failed step, and never rotates in wave 1. SOP text only.

## User Stories
- As a conductor session, I want a *Loop* step for a `rotate` report, so that I replace a mid-wave integrator the
  same way every time and never judge its context myself.
- As an integrator under a conductor, I want a *Rotation* section, so that I hand my wave to a fresh session with a
  checked handoff and know when to give up and finish the wave myself.
- As the new integrator, I want to know the lane launcher re-run only takes over polling, so that no lane is
  dispatched twice.

## Acceptance Criteria
Ticket: docs/tickets/E506.md

Scenarios: S1, S2, S7, S6, S3, S4, S5, and S8 (`## Added during build`, added at this cut: the re-baseline of
`test/e466-integrator-sop.test.mjs` S8).

## Design decisions (no architect hop; binding on qa-engineer and sr-engineer)
1. **Conductor placement (S1, S7)** — `content/skill-conductor.md` `## Loop` gains step `4. **Rotation**` (one line,
   string `conductor.rotation`) with one sub-bullet (string `conductor.rotation.retry`), inserted directly after
   step 3's last sub-bullet (the `Under pr-open, …` bullet). The current `4. **Last wave**` line becomes
   `5. **Last wave**`; its text after the number is unchanged. No other line of the conductor SOP changes.
2. **Integrator placement (S2, S6, S3, S4)** — `content/skill-integrator.md` gains a `## Rotation (under a conductor)`
   section directly before `## Take-over (`接手 <manifest>`)`: the heading, a blank line, `integrator.rotation.intro`,
   a blank line, the three numbered steps `integrator.rotation.step1`..`step3` (one line each, no blank line between
   them), a blank line, then `integrator.rotation.wave1`, `integrator.rotation.retry` and
   `integrator.rotation.launcher` as three paragraphs separated by blank lines, then a blank line before
   `## Take-over`. No other line of the integrator SOP changes.
3. **Test placement** — all new tests go in `test/e506-integrator-rotation.test.mjs`. Each scenario test reads the
   served SOP (the composed prompt, as `test/e507-iterm-timeout.test.mjs` does) or the raw file, locates the section
   by heading (`## Loop`, `## Rotation (under a conductor)`) and the conductor step by its opening
   `4. **Rotation**`, and asserts the Copy / Strings below. S5 checks every string in Copy / Strings against: no
   `http://` / `https://`, no bare ticket id (`/\bE\d{2,4}[a-z]?\b/`), no version label (`/\bv\d+\.\d+/`), and none
   of the repo-only paths `docs/discussions/`, `docs/tickets/`, `specs/`, `tools/`, `scripts/` except as
   `<agc install>/scripts/…`.
4. **Re-baseline (S8)** — in `test/e466-integrator-sop.test.mjs` change only the assertion at the
   `no new conductor heading` line (currently line 56): the headings matching `/^#{2,3} .*[Cc]onductor/` are exactly
   `["## Rotation (under a conductor)"]`. The S8 test title stays byte-for-byte; no other line of that file changes.

### Constraints (integrator's pre-dispatch test-impact findings, mailbox to-lane#1)
- C1: only `test/e466-integrator-sop.test.mjs` S8 (around :56, asserts no heading containing `conductor`) goes red
  from the required `## Rotation (under a conductor)` heading; change only that assertion (decision 4), keep the S8
  title verbatim.
- C2: `test/e513-ticket-rules.test.mjs` S12 goes red only until the fix is committed (it runs `agc trial` on the
  committed tree); do not edit it. `test/context-budget.test.mjs` caps and the compose goldens do not move.
- C3: the integrator SOP keeps *Rotation* before *Take-over*, *Take-over* directly before *Status* and its steps
  unchanged (e285 :55-67, e292 :86); add no pull command (e336 :38); no `npm test`, no bare ticket ids, the W3–W8
  strings once each (e355 :37-52); no `Escalation Routes` heading (e425 :290); no gate code in backticks (e453).
- C4: new conductor step lines must not start with `3. **Wave-done report**` or `   - A fact unmet:`
  (e505 :268-278); keep *The integrator gone* first paragraph and its keep-watching sentence verbatim
  (e466-wave-done :197, e507 :204-216); add no skill file (skill-frontmatter :108); do not copy the
  `**Where it reads**:` bold marker (e488 :23); do not duplicate the single-occurrence anchors in e476 :181
  (`The same holds for …`), e490 :546 (`1. **Start**` / no-remote sentence), e493 :217 (precheck sentence),
  e474 :195 (`then re-arm from the printed baseline.`).
- C5: `test/fixtures/e466/skill-conductor.expected.md` no longer exists (deleted in wave 1): do not recreate it.
- C6: new tests must not freeze the conductor SOP's `## Limits` section (manifest reminder, ticket review A2), nor
  any other section's full text beyond the strings below.
- C7: `content/**` ships to adopters: no URL, no agc-repo-only path, no bare ticket id, no version label in new text
  (S5). The strings below meet this.
- C8: if the build or a trial run turns any test outside the ticket's allowed paths red, that is a batch-lane stop
  condition (report it, do not edit the file).

### Test impact (measured at the cut)
Trial: every Copy / Strings entry applied in place per decisions 1–2 (then reverted), and the
suites that read `content/` run with `node --test` (e513 S12 excluded, C2): 1755 pass, 1 red — only
`test/e466-integrator-sop.test.mjs` S8, as C1 says.

### Expected-red set (for qa-engineer's manifest)
S1, S2, S3, S4, S6, S7 and S8 (the re-baselined `test/e466-integrator-sop.test.mjs` S8) are red before the build.
S5 may be green before the build if it checks only the spec's strings; qa-engineer records whichever holds.

## Copy / Strings
All `authored-here`: the ticket's scenarios fix the content, not the wording; the wording is frozen here so the tests
and the build share one string. Each is one line in the SOP file.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| conductor.rotation | ``4. **Rotation** (a `type: report` whose `re:` starts `rotate`): the integrator asks to be replaced in the middle of wave `<n>`, the wave its `re:` names. Replace it without asking the human for approval; the conductor never judges the integrator's context itself, the integrator's report is the only trigger. First run `conductor.mjs state`: when it prints `manifest —`, no manifest is recorded (the first wave), so do not replace the integrator; keep watching. Otherwise run `fanout.mjs handoff --check <manifest>`, `<manifest>` as `state` prints it: the same check `wave-done` runs, and the one exception to reading the manifest only through `conductor.mjs`. Any exit other than 0: do nothing and keep watching. Exit 0: run `conductor.mjs close`, then `conductor.mjs open --manifest <manifest> --wave <n>`, then tell the human in one line that wave `<n>`'s integrator was replaced.`` | authored-here — S1 |
| conductor.rotation.retry | ``   - A replacement that fails midway is retried, not handed to the human at once: when `close` reports the window not closed, run `conductor.mjs close` again at a later watch expiry; when `close` succeeded and `open` is refused, run `conductor.mjs open --manifest <manifest> --wave <n>` again at a later watch expiry; each at most 2 more times. While the replacement is unfinished, an `integrator gone` line from `check` is expected and is not treated as a gone integrator. Only when the retries are used up, tell the human which step failed.`` | authored-here — S7 |
| integrator.rotation.heading | `## Rotation (under a conductor)` | docs/tickets/E506.md S2 |
| integrator.rotation.intro | ``Under a conductor (Stage 3) only: when your context has grown too long to carry the wave on, ask the conductor to replace you, in this order:`` | authored-here — S2 |
| integrator.rotation.step1 | ``1. Write the handoff: `node <agc install>/scripts/fanout.mjs handoff <manifest>`, and write the printed section into the manifest as Stage 4's *Two-hour idle stop* does.`` | authored-here — S2 |
| integrator.rotation.step2 | ``2. Run `node <agc install>/scripts/fanout.mjs handoff --check <manifest>`; continue only on exit 0.`` | authored-here — S2 |
| integrator.rotation.step3 | ``3. Send one `type: report` to the conductor's mailbox: `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type report --re "rotate <n>" --body …`, `<n>` the current wave.`` | authored-here — S2 |
| integrator.rotation.wave1 | ``In wave 1, send no `rotate`: the new integrator could not be opened before the wave's pull request merges, since the conductor opens it from the manifest on `origin/<target>`.`` | authored-here — S6 |
| integrator.rotation.retry | ``Still open at your next watch expiry after sending `rotate`: re-run `handoff --check <manifest>`; on a non-zero exit, rewrite the handoff and send `rotate <n>` again. After two rotate reports that did not replace you, drop the rotation and finish the wave yourself.`` | authored-here — S3 |
| integrator.rotation.launcher | ``Your lane launcher run ends with this window. The new integrator, opened with `接手 <manifest>，開始第 <n> 波次`, re-runs the launcher after *Take-over* only to take over polling: a lane that already has a launch record is not started again, so no lane is dispatched again.`` | authored-here — S4 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any change to `conductor.mjs`, `fanout.mjs` or `mailbox-watch.mjs` (R9).
- *The integrator gone* handling (its paragraph stays byte-for-byte).
- The conductor SOP's `## Limits` section.
- Release bookkeeping (version bump, CHANGELOG, backlog marking) — release-engineer, post-PASS.

## Gate Summary
manifest-tier: no option choice, no needs-human-ruling item

## Dependencies / Prerequisites
- Base `b4fa27e7` (wave 5 merged: E505 and E507 text is in both SOP files). Manifest row e506 depends on e505, e507,
  e499 (all done).
- No `dist/` change: the SOP files are read at prompt-build time.
- Visual Structural Assertions omitted: no `design/e506-integrator-rotation.md`, mode = no-design.
- No external references (Resource Audit: the ticket and the discussion record cite only in-repo paths).

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E506-01 | qa-engineer: write `test/e506-integrator-rotation.test.mjs` — S1, S7 on the conductor *Loop* step 4 and its sub-bullet (between *Wave-done report* and *Last wave*), S2, S6, S3, S4 on the integrator *Rotation* section (directly before *Take-over*), S5 on every Copy / Strings entry; re-baseline `test/e466-integrator-sop.test.mjs` S8's heading assertion only (decision 4); record the expected-red list | none | 2 | `test/e506-integrator-rotation.test.mjs`, `test/e466-integrator-sop.test.mjs` | — |
| T-E506-02 | sr-engineer: add `conductor.rotation` + `conductor.rotation.retry` as Loop step 4 and renumber *Last wave* to 5 in the conductor SOP; add the `## Rotation (under a conductor)` section before `## Take-over` in the integrator SOP (decision 2), strings verbatim | T-E506-01 | 2 | `content/skill-conductor.md`, `content/skill-integrator.md` | — |
