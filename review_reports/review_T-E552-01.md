# Review — T-E552-01

covers: T-E552-01, T-E552-02, T-E552-03, T-E552-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- Adds `--resume-ruled <lane> <ticket>` to the lane launcher (`tools/lane-launch.ts`, rebuilt `dist/tools/lane-launch.*`): checks 1-6 in spec order, the shared close routine on the old window, a new session in the lane worktree with the recorded base, and a prompt that ends with the ruling paragraph. The paragraph quotes the last matching `人類` `裁決 <ticket>：` Decisions row byte for byte.
- Adds the optional `ruling` record field. `probeFinished` counts only reports above the floor for a resumed one-ticket lane, and a window-gone resume rebuilds the ruling paragraph.
- Rules text: `e552.sop` paragraph in `content/skill-integrator.md` 5a, C-IN1 / C-IN3 replaced, `e552.lp` bullet and `e552.lp-side` sentence in `docs/lane-protocol.md` §3, and the `scripts/lane-launch.mjs` header lines.
- Tests: new `test/e552-resume-ruled-ticket.test.mjs` (S1, S1a, S2, S3, S3a plus refusals, argv, finishing, window-gone and state compatibility) and `test/e552-rules-text.test.mjs` (S4). Re-baselines in e465 / e550 (S6) and e425 (S7) change expected text only.
- Scope held: every changed file is in the lane's owned set or is the re-baseline S6 names (`test/e550-relaunch-after-sendback.test.mjs`, a test file, expected text only). `tools/fanout-render*` is untouched. Verdict: APPROVED.

## AC Completeness
S1 — implemented — tools/lane-launch.ts `resumeRuled` (close before `session`, recorded `baseSha`, `ruling` ref, `OUT.ruled`)
S1a — implemented — tools/lane-launch.ts `rulingParagraph`, `rulingRow` (last match, manifest line byte for byte), listed / `skipTickets` in `resumeRuled`
S2 — implemented — tools/lane-launch.ts `rulingRow` (decider `人類`, `startsWith("裁決 <ticket>：")`), `OUT.refRulingNone`; mail is never read
S3 — implemented — the resumed record is `running`; B's session comes through the existing `observe` → `nextTicket` path
S3a — implemented — the lock is taken in `runLaneLaunch` before `LaunchRun.run()`; the busy reason is unchanged
S4 — implemented — content/skill-integrator.md 5a paragraph after the send-back paragraph, C-IN1 / C-IN3; docs/lane-protocol.md §3 bullet and side sentence
S5 — implemented — docs/lane-protocol.md `- **裁決後重開**` directly after `- **怎麼停**`; the S5 command exits 0
S6 — implemented — `LANE_LAUNCH_USAGE` = e552.usage; scripts/lane-launch.mjs line 5 = e552.header-usage, line 8 = e552.header-resume
S7 — implemented — content/skill-integrator.md C-IN1 / C-IN3 = e552.c-in1 / e552.c-in3

## Correctness
- Tests (step 4 / 4a): every scenario with a named test has that exact title in the named file, and its assertions check the scenario. S1 checks /exit to the old window before the new `open`, the `launchCommand(worktree, lane)`, the record (`running`, recorded base, `ruling`) and the ruled line, then finishing on a new report; a separate test covers the not-closed refusal. S1a compares the prompt byte for byte against an independently rendered batch prompt plus the ruling paragraph, using the last of two matching rows, with done, other-stopped and multi-id-waiting tickets skipped. S2 covers no row, a mention-only row, prefix ids `T10` / `T1B`, an `整合者` row, a non-leading `裁決 T1：`, and a `type: reply` in `to-lane.md`; it asserts exit 1, the reason, no window opened or closed, the state unchanged and the ticket file unchanged. S3 asserts B's session through `OUT.nextTicket`, exactly one `ruled` line, the same worktree and the later wave not started. S3a holds the lock with a live pid and asserts the busy reason. The assertions are tight; none would pass on a wrong result.
- Implementation: checks run in spec order 1-6 and reuse the three E550 reasons verbatim. `isQuestionStop` excludes `stopped — waiting on …`. The listed-ticket filter (`id === ticket || status === waiting || !isSettled`) matches the spec's set. `ruling` is preserved through `session` / `update`. `probeFinished`'s `relaunched` input is true for `ruling`; the multi-ticket path is unchanged. At the start of a multi-ticket resume, A is still `stopped`, so the floor does not rise; `reportFloor` is the report count at start, so nothing fires before a new report.
- optional — tools/lane-launch.ts `resumeRuled`: the `render failed` return comes after `closeWindow`, so if it ever fired, a window would already be closed on a refusal (the spec says nothing is closed). It cannot be reached in practice: the lane is a dispatchable lane of a manifest that already parsed, and `resume` / `nextTicket` follow the same render-after-close order.
- optional — `resume` (window-gone) on a multi-ticket resumed lane whose window vanished before the session reset the statuses lists every ticket (the existing "none left" rule). The ruling paragraph still tells the session its first step, so the behaviour is acceptable.

## Quality
- Naming and structure follow the E550 relaunch code (`withRuling` mirrors `withSendBack`, `OUT.ruled` mirrors `OUT.relaunched`).
- Comment check (5d): `agc check` warns that the `scripts/lane-launch.mjs` header is 8 lines (limit 7). Kept: the added line is spec-mandated (`e552.header-resume`) and pinned by `test/e465-config.test.mjs` S7; the header is the script's usage documentation. The test-file header warnings (`test/e552-resume-ruled-ticket.test.mjs` 20 lines, `test/e552-rules-text.test.mjs` 10 lines) are kept: they carry the scenario WHY and the open interface decisions, in the same style as the e550 test headers. Both warnings are advisory only.

## Architecture
No architecture spec (`specs/e552-resume-ruled-ticket-architecture.md` absent). The change stays in the launcher core with the CLI wrapper thin. It reuses `closeWindow`, `renderPrompt`, `session` and the probe paths. `LAUNCH_STATE_VERSION` stays 1.

## Security
- No new trust boundary is crossed unsafely. Argv values are rejected when they start with `-`; the lane and ticket ids are checked against the parsed manifest before use, and the ticket id is matched with `startsWith`, never a regex built from input.
- The manifest row line is passed verbatim to the session prompt. The integrator-recorded `人類` row is the intended authority, and the manifest is the integrator's own file. No secrets.
- `content/**` cites no repo-only path. `e552.sop` names `<agc install>/scripts/lane-launch.mjs` and agc's `docs/lane-protocol.md` (the existing convention), with no bare ticket id (S4 test asserts it).

## Performance
No findings. A resume reads the manifest text once (it is already in memory) and the lane's ticket files once. No new work in the poll loop beyond one boolean in `probe`.

## Verdict
APPROVED — every scenario S1-S7 is implemented and tested on the public interface, the S5 command exits 0, the full suite is green with every expected-red entry now passing, and the scope cut and keep-unchanged items held.
