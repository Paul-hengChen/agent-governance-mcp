# e472-close-before-finish

## Problem Statement
In the conductor's real run, `agc feature finish` removed both lane worktrees while the lane sessions were still open in them (one still held a mailbox watch); both windows then showed no git repository. The integrator SOP's finish step (Stage 6 step 1) says nothing about the lane windows, and finish itself never looks at the lane launcher's record of them. The order should be: close the lane windows with the launcher's close-only run (`--close-finished`, made reliable by the shared close routine), then finish. As a safety net, finish warns when the launcher's record says a lane window has not been closed.

## User Stories
- As an integrator tearing down a wave the lane launcher started, I want the SOP to tell me to run the launcher's close-only run before `agc feature finish`, so that no lane session is left open in a worktree that finish deletes.
- As a human running `agc feature finish` for a lane, I want a warning naming the lane and its window when the launcher's record does not say that window is closed, so that I close it before its worktree goes.
- As a human whose lane windows are closed (or were never opened by the launcher), I want finish to print no window warning, so that the warning means something when it appears.

## Acceptance Criteria
Ticket: docs/tickets/E473.md

- **S1** — The integrator SOP closes windows before finishing.
  proof: `node --test test/e473-*.test.mjs` (the S1 test, qa-engineer names it)
- **S2** — Finish warns about a window not recorded closed.
  proof: `node --test test/e473-*.test.mjs` (the S2 test, qa-engineer names it)
- **S3** — No warning when the window is recorded closed or never opened.
  proof: `node --test test/e473-*.test.mjs` (the S3 test, qa-engineer names it)
- **S4** (`## Added during build`, the planner, 2026-11-30) — No warning when the launcher's record says the window is gone, or the record cannot be read.
  proof: `node --test test/e473-*.test.mjs` (the S4 test, qa-engineer names it)

S1 is read from the composed `integrator` prompt (`buildPromptForRole("skill-integrator.md", …)`), not only the raw content file. S2–S4 run the real `agc feature finish` (`bin/agc-init.mjs`) against a temporary repository with a linked lane worktree and a hand-written launcher record.

### The launcher's record, as finish reads it (read-only; the format is not changed)
- **Path**: `<git common dir>/agc-lane-launch.json`, the git common dir resolved from the primary checkout with `git rev-parse --git-common-dir` (the same resolution `readSharedExclude` in `bin/agc-init.mjs` uses). Name and shape are the launcher's (`LAUNCH_STATE_FILE`, `LaunchState` in `tools/lane-launch.ts`); `bin/agc-init.mjs` ships standalone, so it reads the JSON itself and imports nothing from `tools/` or `dist/`.
- **Shape**: `{ "version": 1, "manifests": { "<manifest key>": { "lanes": { "<lane>": { "status": …, "windowId": "<id>", "windowClosed"?: true, … } } } } }`.
- **Which entries**: every `manifests.*.lanes[<lane>]` whose key equals finish's lane name (the lower-cased ticket id finish already resolves). finish does not know the manifest, so it looks under every manifest key.
- **Warn (S2)** for an entry whose `windowId` is a non-empty string, whose `windowClosed` is not `true`, and whose `status` is not `window-gone`. One line per such entry, deduplicated by window id.
- **No warning (S3, S4)**: `windowClosed: true`; `status: "window-gone"`; no entry for the lane; no record file; a record that cannot be read or does not parse as `{version: 1, manifests: {…}}` (silently: no new line, no new refusal, exit code unchanged); `git rev-parse --git-common-dir` failing.
- **When**: once per run, right after the existing primary new-path check (`warnPrimaryNewPaths`) — after the lane's worktree is identified, before every check and mutation, so it is printed before `git worktree remove` on both `--shipped` and `--abandoned`, and still printed when finish later refuses. It never changes what finish does or its exit code.

## Copy / Strings

### `bin/agc-init.mjs` — the warning (stderr)

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e473.finish-window-warning | ``agc feature finish — warning: the lane launcher's record does not say lane ${lane}'s window ${windowId} is closed — close that window before the worktree is removed (lane-launch --close-finished, or by hand)`` followed by `\n` | ticket E473 S2 ("a warning naming the lane and the window id"); authored-here — wording follows the existing `agc feature finish — warning: …` lines (e205.finish-check-skip) |

`${lane}` is finish's lane name (e.g. `t1`), `${windowId}` the record's `windowId` text as stored. Written with `process.stderr.write`. No other output of `agc feature finish`, `agc init`, `agc check` or any other `agc` command changes (the ~45 test files that read `bin/agc-init.mjs` stay green and are not edited).

### `content/skill-integrator.md` — Stage 6 step 1

One sentence pair is inserted **in place, on the same single line** of Stage 6 step 1 (the file keeps its 269 lines), between `… since every lane report is already closed by then.` and ` finish also removes the default-location mailbox …`. Every other byte of the file is unchanged.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.s6-step1.anchor | ``Before running finish for the lanes, stop the mailbox watch (TaskStop, or let it expire), since every lane report is already closed by then.`` | current base text (kept; the insert follows it after one space) |
| sop.s6-step1.close | ``Also before finish, when the lane launcher started the wave's lanes, close their windows: run `node <agc install>/scripts/lane-launch.mjs <manifest> --close-finished` (its close-only run), which prints `closed <lane> — window <id>` or `not closed <lane> — window <id>` for each lane; finish a lane it reports `not closed` only after the human has closed that window. finish warns when the launcher's record does not say a lane's window is closed.`` | ticket E473 S1; output lines quoted from the launcher's existing `closed` / `notClosed` output |

The resulting line contains `… already closed by then. ` + `sop.s6-step1.close` + ` finish also removes the default-location mailbox …` (one space on each side).

Served-text rules (the file ships to every adopter): the inserted text carries no bare ticket id (`/\bE\d{2,4}[a-z]?\b/` finds nothing) and no path that exists only in this repository (`<agc install>/scripts/lane-launch.mjs` is the install form the SOP's *Tool calls* defines).

Mapping to S1: "run the launcher's close-only run for the manifest" → ``run `node <agc install>/scripts/lane-launch.mjs <manifest> --close-finished` (its close-only run)``; "before `agc feature finish`" → `Also before finish` (inside step 1, ahead of the finish loop's teardown); "finish a lane whose window is reported not closed only after the human has closed it" → ``finish a lane it reports `not closed` only after the human has closed that window``.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any change to the launcher (`tools/lane-launch.ts`, `dist/tools/lane-launch.*`, `scripts/lane-launch.mjs`) or its record format; finish never writes the record and never closes a window itself.
- Refusing finish when a window is open: S2 is a warning only.
- Picking the one manifest a lane belongs to: finish warns for every manifest entry under that lane name (a lane name reused across manifests with a stale, never-closed record warns too; the warning names the window id so the human can check).
- The conductor's own close-finished call (`tools/conductor.ts`), `content/skill-conductor.md`, `docs/lane-protocol.md`, `docs/config.md`.
- E474, E476 (later tickets of this lane, separate cuts).

## Dependencies / Prerequisites
- E466 and E468 merged into `main` (they are; this lane branches from it). E473 depends on E466 only because both change `content/skill-integrator.md`.
- No `design/e472-close-before-finish.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: the ticket's only external reference is the conductor's real run it describes — no URL, no Figma, no tracker link. `external_refs` omitted (zero external hits).
- Question Batch: zero clarifications. The `window-gone` / unreadable-record case is appended to the ticket as S4 (it extends what the launcher's own record already decides; no new behaviour).

### Test pins, goldens and budget caps this cut moves
- **`test/e428-tracker-mirror.test.mjs`**: `BASE[IN_FILE].sha` hashes `content/skill-integrator.md` with C-IN1 removed — goes red on the insert. Re-pinned by qa-engineer in T-E473-01 (human ruling, `specs/fanout-conductor-s9.md` Decisions 2026-11-30: re-pin the base hash only, every other assertion unchanged), with a comment line `Re-pinned by E473 (specs/e472-close-before-finish.md): … was fa3ce3bdda6e429d37f907f44679d55bfc98e91674961022146dc1b8ae6e8279.`, the new value computed from this spec's Copy applied to the current file.
- **Line count**: `test/e466-integrator-sop.test.mjs` and `test/e472-integrator-merge.test.mjs` pin `SOP_LINES = 269` — held (in-place insert on one line); no re-pin. Both files are outside E473's allowed paths and must stay green unedited.
- **Pins that must stay green and are not edited** (forbidden readers): `test/e226-integrator-sop-portable.test.mjs` AC-E226-3 (step 1 still starts ``1. Per lane, on primary, on `integ/<feature>`, one after another:`` and holds `sop.stage6-finish` once), `test/e246-mailbox-teardown.test.mjs` (fragments `stop the mailbox watch`, `removes the default-location mailbox` kept), `test/e329-integrator-sop-followups.test.mjs` (step 1 sub-bullets unchanged and still under step 1), `test/e297`, `test/e296`, `test/e407`, `test/e443b-served-text.test.mjs`, `test/e430`, `test/e410` (TaskStop alias scan — the insert adds no `Task…` word), and every test reading `bin/agc-init.mjs` output.
- **Compose goldens** (`test/fixtures/compose-golden/**`): none contains the integrator SOP — no regeneration.
- **`test/context-budget.test.mjs`**: caps no integrator prompt — no cap moves.
- **New**: `test/e473-*.test.mjs` (qa-engineer names it).

### PM probe (lane HEAD `e49ea8a6`, before any change)
`node scripts/test-lock.mjs -- npm test` → exit 0; `# tests 5059`, `# pass 5056`, `# fail 0`, `# skipped 3`. Red test files: none. Expected red after the build: `test/e428-tracker-mirror.test.mjs` AC6/AC12 between the qa re-pin and the SOP insert (a reader-table file, cleared by T-E473-02), plus the new `test/e473-*` tests until their task lands; nothing else.

## Allowed files
`bin/agc-init.mjs`, `content/skill-integrator.md`, `test/e473-*.test.mjs` (new), `test/e428-tracker-mirror.test.mjs` (only `BASE[IN_FILE].sha` and its re-pin comment), and — only if the full suite shows a red reader — `test/fixtures/compose-golden/**`, `test/context-budget.test.mjs`. Bookkeeping: `specs/e472-*.md`, `.current/e472/**`, `qa_reports/`, `review_reports/`, and `docs/tickets/E473.md` implicit lane bookkeeping (`status:`, `Verification:`, `## Open question`, `## Added during build`, `## Decisions made during the work`).

## Gate Summary

Visual State-Count Split, Geometric-Density Split — not triggered (no design). Parallel-Lane Cut — not applicable (one ticket of a batch lane). Scope Decision — single-feature. Resource Audit — zero external refs. Question Batch — zero. Ambiguity — none. Cut-Approval — manifest tier (`specs/fanout-conductor-s9.md`, e472 `approval` column empty), coordinator attests.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E473 | Integrator Stage 6 step 1: run the launcher's close-only run before `agc feature finish`, finish a lane reported `not closed` only after the human closes it (S1); `agc feature finish` warns on stderr, naming lane and window id, when the launcher's record does not say the lane's window is closed (S2), and stays silent when it is recorded closed, gone, absent or unreadable (S3, S4) | E466 | 4 | `bin/agc-init.mjs`, `content/skill-integrator.md`, `test/e473-*.test.mjs`, `test/e428-tracker-mirror.test.mjs` | — |

## Tasks

- `T-E473-01` qa-engineer — S1–S4 tests in `test/e473-*.test.mjs` + `qa_reports/expected-red_e472-close-before-finish.txt`; re-pin `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha` only.
- `T-E473-02` sr-engineer — S1: insert `sop.s6-step1.close` into Stage 6 step 1 in place.
- `T-E473-03` sr-engineer — S2: the record read and `e473.finish-window-warning` in `runFeatureFinish`.
- `T-E473-04` sr-engineer — S3, S4: the no-warning cases; full suite; nothing outside the allowed files.
