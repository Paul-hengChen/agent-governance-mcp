# e574-e577-queue

## Problem Statement
One lane-launch run holds `agc-lane-launch.lock` in the git common dir, and a second invocation is refused at once with the busy reason (`tools/lane-launch.ts:83` `refusedBusy`, raised at `:1013-1017`). The integrator SOP (`content/skill-integrator.md:165,167`) and the lane protocol (`docs/lane-protocol.md:68`) tell the integrator to wait for that run to exit and run again; in wave 1 that cost about 56 minutes for one `--resume-ruled` and 44 for one `--relaunch`. This ticket makes a `--relaunch <lane>` or `--resume-ruled <lane> <ticket>` made while a run for the same manifest holds the lock a queued request that the running run handles on its next poll with the same checks, never loses one at exit, keeps today's busy refusal for a run of another manifest (or an old lock with no manifest recorded), and rewrites the three "wait and rerun" sentences (rulings R8, R16 of `docs/discussions/2026-12-12-wave1-observations.md`).

## User Stories
- As the integrator, I want a relaunch or resume I make while the launcher is polling to be handled by that run, so that I do not wait up to an hour for the run to exit before the lane gets its new session.
- As the integrator, I want a request aimed at another manifest refused at once, so that one run never acts on a lane of a manifest it does not handle.

## Acceptance Criteria
Ticket: docs/tickets/E577.md

- S1 — a `--relaunch` during a run exits 0 queued; the running run closes the old window and starts the relaunched session on its next poll.
  proof: `node --test --test-name-pattern="S1:" test/e577-launcher-request-queue.test.mjs`
- S2 — a `--resume-ruled` during a run exits 0 queued; the running run starts the ruled session on its next poll.
  proof: `node --test --test-name-pattern="S2:" test/e577-launcher-request-queue.test.mjs`
- S3 — a queued request that fails its checks: the running run prints the direct invocation's refusal reason, opens no window, keeps running.
  proof: `node --test --test-name-pattern="S3:" test/e577-launcher-request-queue.test.mjs`
- S4 — a request queued before a run whose lanes all settled exits is handled before exit; no request file is left.
  proof: `node --test --test-name-pattern="S4:" test/e577-launcher-request-queue.test.mjs`
- S5 — no run holds the lock: both flags behave as today.
  proof: `node --test --test-name-pattern="S5:" test/e577-launcher-request-queue.test.mjs` plus the unchanged `test/e550-relaunch-after-sendback.test.mjs` and `test/e552-resume-ruled-ticket.test.mjs` direct-invocation tests
- S5b — a run holding the lock for manifest A (or an old-shape lock with no manifest): a second invocation for manifest B exits 1 with today's busy refusal and writes no request.
  proof: `node --test --test-name-pattern="S5b:" test/e577-launcher-request-queue.test.mjs`
- S6 — the SOP's send-back and resume paragraphs say the request is queued for the active run; neither says to run it again once that run exits.
  proof: `node --test test/e550-rules-text.test.mjs test/e552-rules-text.test.mjs` and `! grep -q 'run it again once that run exits' content/skill-integrator.md`
- S7 — `! grep -q '等它結束再重跑' docs/lane-protocol.md` (the ticket's command).
- S1b (Added during build, appended by the planner) — a queued relaunch of a lane outside the run's current wave is polled until it settles before the run exits.
  proof: `node --test --test-name-pattern="S1b:" test/e577-launcher-request-queue.test.mjs`

Scenario-to-test map (qa-engineer writes the S1–S5b tests first, red; test titles begin with the scenario id and a colon):

| scenario | test | where | task |
|---|---|---|---|
| S1, S1b, S2, S3, S4, S5, S5b | new tests titled `S<id>: …` | `test/e577-launcher-request-queue.test.mjs` (new; reuse the `makeDeps` / fake driver / fake clock / `alivePids` pattern of `test/e552-resume-ruled-ticket.test.mjs` and `test/fixtures/e443b/harness.mjs`, imported, not edited — the harness is outside allowed paths) | T-E577-01 |
| E552 S3a (changes) | today S3a writes an old-shape lock `{ pid, startedAt }` (`test/e552-resume-ruled-ticket.test.mjs:421-437`) and expects `REFUSED(BUSY(552552))`; under R16 an old-shape lock keeps meaning busy, so S3a stays green unedited. The ticket names S3a as the pin that "changes to the queued behaviour": qa-engineer rewrites S3a to write the lock with this manifest recorded and expect the queued exit 0, no window opened or closed, nothing typed, launch state not written, the live run's lock left alone, one request file beside the lock. Old-shape-lock = busy stays pinned by `test/e443b-scheduling.test.mjs:263-276` (unchanged) and by S5b. | `test/e552-resume-ruled-ticket.test.mjs` | T-E577-01 |
| S6 | move the pins: `test/e550-rules-text.test.mjs:22` (SOP literal) and `test/e552-rules-text.test.mjs:22` (SOP literal) to the new paragraphs; the statement at `test/e552-rules-text.test.mjs:62` to the new resume sentence; add a negative assertion that neither paragraph contains `run it again once that run exits` | `test/e550-rules-text.test.mjs`, `test/e552-rules-text.test.mjs` | T-E577-03 |
| S7 | ticket command; also move the frozen lane-protocol literal `test/e552-rules-text.test.mjs:31` and its statement `:87` to the new clause (they never read the document, so they do not go red; they are moved to stay true copies) | `docs/lane-protocol.md`, `test/e552-rules-text.test.mjs` | T-E577-03 |

### Facts verified at HEAD `def25b7d` (read, not inferred; the ticket's line numbers predate E575)
- `POLL_INTERVAL_MS = 15_000` at `tools/lane-launch.ts:31`; the poll loop is `:982-987` (`while (running())` sleeps, observes the current wave's lanes, fills); the run exits at `:972-976` (no unfinished wave) and `:988-989` (wave done); `--close-finished` returns at `:952-955`.
- Direct `--relaunch` / `--resume-ruled` dispatch: `run()` `:956-969` calls `relaunch()` (`:818-856`) / `resumeRuled()` (`:779-806`) and on a refusal prints `OUT.refused(reason)` to stderr and returns 1. A queued request runs the same two methods; on a refusal the running run prints the same `OUT.refused(reason)` and keeps running (S3).
- The lock: `acquireLaunchLock` `:301-316` writes `{ pid, startedAt }` at `:304` (O_EXCL, staleness = pid liveness); `lockPid` `:293-299` reads only `pid`; `runLaneLaunch` `:994-1029` acquires it at `:1012` and refuses busy at `:1013-1017`, after the manifest and host refusals (`:995-1011`); `launchStatePaths` `:255-257` puts the lock in the git common dir. `resolveLaunchContext` `:240-251` gives `manifestPath` (absolute) and `manifestKey` (repo-relative); one run handles one manifest (`runLaneLaunch` reads `ctx.manifestPath` at `:995`).
- A relaunched lane's wave: a direct `--relaunch` run polls the lane because, after the relaunch, the run's current wave (`:971`) is the first wave with an unfinished lane. A queued relaunch during a run whose current wave is later would not be observed by `running()` (`:981`, current wave only) — hence S1b ("exactly as a direct invocation would", which polls the lane until it reports again, `content/skill-integrator.md:165`).
- Pins of the rewritten text: `test/e550-rules-text.test.mjs:22`, `test/e552-rules-text.test.mjs:22,62` read `content/skill-integrator.md` and go red; `test/e552-rules-text.test.mjs:31,87` are frozen copies of `docs/lane-protocol.md:68` and do not read the document.
- `docs/agent-map.md` cites `docs/lane-protocol.md:68`, `content/skill-integrator.md:167` and `tools/lane-launch.ts` lines up to `:921`; `scripts/check-agent-map.mjs` checks only that a cited line exists. In-place sentence rewrites keep both docs' line counts, and `tools/lane-launch.ts` only grows, so `npm run check:agent-map` stays exit 0 (probe below). The map is not touched (E578 owns its citations).

### Build notes (derived from the ticket, no new behaviour)
- Same manifest = the lock's recorded manifest path equals this invocation's `ctx.manifestPath`; a lock without that field is a different manifest (R16).
- Only `--relaunch` and `--resume-ruled` queue; a plain run and `--close-finished` stay refused busy (ticket *Out of scope*). The queuing invocation still runs the manifest and host refusals first (they precede the lock today).
- "Beside the lock" = in the git common dir next to `agc-lane-launch.lock`; file name, field names and format are qa-engineer's interface choice.
- No request lost (S4): every exit path of the run that holds the lock handles queued requests before releasing it, including `--close-finished` and the no-unfinished-wave exit; a request whose relaunch or resume starts a session keeps the run polling. The window between the last drain and the lock release must not lose a request (e.g. drain again after release-time check, or have the queuing side re-check the lock holder after writing) — the build chooses the mechanism; S4 is the test.
- Requests are handled in the order they were queued.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| e577.queued | `lane-launch: queued ${flag} for the running lane-launch run (pid ${pid}); it handles the request on its next poll` (`${flag}` = `--relaunch <lane>` or `--resume-ruled <lane> <ticket>` as given) | authored-here — ticket S1/S2 require "exits 0 saying the request is queued"; wording authored; stdout |
| e577.sop-relaunch | replaces `While another launcher run is active, \`--relaunch\` is refused; run it again once that run exits.` at the end of `content/skill-integrator.md:165` with `While another launcher run for the same manifest is active, \`--relaunch\` is queued for that run, which handles it on its next poll with the same checks and prints any refusal in its own output; a run for another manifest refuses it as busy.` | docs/tickets/E577.md S6 (rulings R8, R16) — wording authored-here |
| e577.sop-resume | replaces `While another launcher run is active the resume is refused; run it again once that run exits.` in `content/skill-integrator.md:167` with `While another launcher run for the same manifest is active the resume is queued for that run, which handles it on its next poll with the same checks and prints any refusal in its own output; a run for another manifest refuses it as busy.` | docs/tickets/E577.md S6 (rulings R8, R16) — wording authored-here |
| e577.lp | replaces `另一個啟動器還在跑時，等它結束再重跑。` in `docs/lane-protocol.md:68` with `另一個啟動器正在跑同一份清單時，這次呼叫排進它的佇列、exit 0，由它下一次輪詢照同樣的檢查處理，拒絕理由印在它的輸出裡；跑的是別份清單就照舊拒絕。` | docs/tickets/E577.md S7 (rulings R8, R16) — wording authored-here |

The three prose sentences cite no repo-only path and no ticket id (served `content/**` text; `test/e550-rules-text.test.mjs` and `test/e552-rules-text.test.mjs` assert no bare ticket id).

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Queuing plain launcher runs or `--close-finished`; the acceptance relaunch's checks (E575); the agent map's citations (E578) (ticket *Out of scope*).
- Editing `test/fixtures/e443b/harness.mjs`, `test/e443b-scheduling.test.mjs` (in allowed paths but needs no change: its old-shape lock keeps meaning busy), `test/e507-iterm-timeout.test.mjs`, `test/e476-origin-main-reads.test.mjs`, `test/e550-relaunch-after-sendback.test.mjs` unless the build makes one red (then a re-baseline within allowed paths, recorded in the batch summary).
- Any change to `docs/agent-map.md`.

## Dependencies / Prerequisites
- E575 merged (wave 1, PR #352): the acceptance relaunch path `:833-841` is in the tree. Verified above.
- No external references (Resource Audit: the ticket cites only repo paths and the discussion record).
- No design file; mode = no-design.
- `docs/lane-protocol.md` must stay ≥ 177 lines (today 177); `npm run check:agent-map` must stay exit 0.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E577 | T-E577-01 — qa-engineer: S1–S5b + S1b tests red in a new `test/e577-launcher-request-queue.test.mjs`; rewrite E552 S3a to the queued behaviour (≈ 2 files, ≈ 280 lines). T-E577-02 — sr-engineer: the request queue in `tools/lane-launch.ts`, rebuild `dist/tools/lane-launch.*` (≈ 1 hand-edited file, ≈ 120 lines; dist is build output, not hand-edited). T-E577-03 — qa-engineer moves the S6/S7 pins red-first; sr-engineer rewrites `content/skill-integrator.md:165,167` and `docs/lane-protocol.md:68` in place (≈ 4 files, ≈ 25 lines) | none (E575 merged) | 7 (+ dist build output) | `tools/lane-launch.ts`, `dist/tools/lane-launch.*`, `test/e577-launcher-request-queue.test.mjs`, `test/e552-resume-ruled-ticket.test.mjs`, `test/e550-rules-text.test.mjs`, `test/e552-rules-text.test.mjs`, `content/skill-integrator.md`, `docs/lane-protocol.md` | — |

## Probe

- Baseline: `node scripts/test-lock.mjs -- npm test` on `b31f8d73` (this cut's first commit, clean tree, no untracked files) → exit 0, **5380/5383 passed, 0 failed, 3 skipped** (pretest build and `check:agent-map` passed).
- Text change (T-E577-03), tried with `agc trial`: `node bin/agc-init.mjs trial --file content/skill-integrator.md --file docs/lane-protocol.md --ref HEAD -- node <scratchpad>/run.mjs`. The script (outside the repo) swaps the three sentences for the e577.sop-relaunch, e577.sop-resume and e577.lp texts above, `git init`s the copy, then runs the checks. Results: `docs/lane-protocol.md` 177 lines; S7 command exit 0; `! grep -q 'run it again once that run exits' content/skill-integrator.md` exit 0; `node scripts/check-agent-map.mjs` exit 0. Every test file that names `skill-integrator.md` or `lane-protocol.md` was run (513 tests): **2 red, 507 pass**. The 2 reds are exactly the expected pins:

| file | red test | kind / re-baseline |
|---|---|---|
| `test/e550-rules-text.test.mjs` | `S3: the rules say a send-back after a batch lane's final report restarts its session …` | expected: the SOP literal at `:22`. qa-engineer moves it to e577.sop-relaunch in T-E577-03 (red first, before the text changes) |
| `test/e552-rules-text.test.mjs` | `S4: the rules say a mid-batch human ruling is recorded as a 人類 Decisions row …` | expected: the SOP literal at `:22` and the statement at `:62`. Moved to e577.sop-resume. `:31`/`:87` (the frozen lane-protocol copy) do not go red and are moved too |

- Code change (T-E577-01/02): estimated from reading, not tried (the queue is the whole build, so there is nothing cheap to trial):
  - `test/e552-resume-ruled-ticket.test.mjs` S3a: its old-shape lock keeps meaning busy, so the change does **not** turn it red. qa-engineer rewrites it to the queued behaviour (manifest recorded in the lock). It is red from T-E577-01 until T-E577-02, and goes on the expected-red manifest with the new e577 tests.
  - `test/e443b-scheduling.test.mjs:263-276` (old-shape lock → `REFUSED(BUSY(424242))`, exit 1): stays green unedited.
  - Whole-output comparisons: `test/e550-relaunch-after-sendback.test.mjs:188,367,431`, `test/e552-resume-ruled-ticket.test.mjs:217,274,403,489,565` and `test/e476-origin-main-reads.test.mjs:136` compare only `h.err`. `test/e507-iterm-timeout.test.mjs:138` compares `h.out` of a single osascript call, not a launcher run. With no request queued, polling prints nothing new (the queue prints only when it handles a request), so none is expected to go red. If one does, it is re-baselined within allowed paths and recorded in the batch summary.
  - Tests that read the lock read only `.pid` (`test/e552-resume-ruled-ticket.test.mjs:436`, `test/e443b-scheduling.test.mjs:272`), so a new manifest field moves nothing.
- Expected reds at PASS: 0. Expected reds in-chain: the new e577 tests and the rewritten S3a (T-E577-01 → green at T-E577-02), and the two text pins (T-E577-03, red-first).

## Gate Summary

- Resource Audit: 0 external references (no `external_refs`).
- Scope: single-feature (one ticket, one module plus three in-place sentences). Three tasks for `task_size` (each ≤ 5 hand-edited files / 300 lines; `dist/tools/lane-launch.*` is build output, not counted).
- Split gates: no design, not applicable. Parallel-lane cut: not applicable (batch lane of a fan-out manifest).
- Question Batch / Ambiguity: none. Request file name and format, lock field name, and the exact drain-at-exit mechanism are interface or build choices (qa-engineer / sr-engineer). S3a reading: the ticket says S3a "changes to the queued behaviour" and also that old-shape-lock tests "keep meaning busy". Both hold if S3a's lock records this manifest; old-shape busy stays pinned by e443b and S5b. That is not an option choice.
- Added during build: S1b (planner, 2026-12-13), which extends S1's "as a direct invocation would".
- `fanout check --cut`: `node scripts/fanout.mjs check --cut specs/fanout-wave1-observations.md e574 specs/e574-e577-queue.md` → exit 0 (`fanout check --cut: e574 — 1 ticket(s), 8 token(s), 0 out of bounds`).
- Cut-Approval: not set by pm (Task-dispatched); the coordinator attests.

manifest-tier: no option choice, no needs-human-ruling item
