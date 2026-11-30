# e472-origin-main-reads

## Problem Statement
The conductor and the integrator share one primary checkout. In the conductor's real run the integrator switched that checkout through docs and integration branches and back to `main`, while the conductor script read the fan-out manifest (`nextWave`, the report's manifest check) and `.current/.config.json` (`waveDoneAt`, via `resolveWaveDoneAt(ctx.primary)`) straight from the working tree. Both files exist only on some of those branches before their pull requests merge, so what the conductor decided depended on where the integrator happened to be. The conductor script should fetch `origin/main` and read both files from there, refuse a manifest that is not on `origin/main`, and the conductor SOP should say so.

## User Stories
- As a human running a conductor, I want the conductor script to take the wave list and `waveDoneAt` from `origin/main`, so that the integrator switching the shared checkout between branches never changes what the conductor decides.
- As a human opening a wave with `conductor.mjs open --manifest`, I want a manifest that is not on `origin/main` refused by name with no window opened, so that an unmerged manifest never starts a wave.
- As a conductor session, I want the SOP to say the manifest and workspace config are read only through the script, from `origin/main`, so that I never read them from the working tree myself.

## Acceptance Criteria
Ticket: docs/tickets/E476.md

- **S1** — origin/main wins over the working tree.
  proof: `node --test test/e476-*.test.mjs` (the S1 test, qa-engineer names it)
- **S2** — A file missing on origin/main is refused, not read from the working tree.
  proof: `node --test test/e476-*.test.mjs` (the S2 test, qa-engineer names it)
- **S3** — The conductor SOP says where it reads.
  proof: `node --test test/e476-*.test.mjs` (the S3 test, qa-engineer names it)
- **S4** (`## Added during build`) — No workspace config on origin/main means the default waveDoneAt.
  proof: `node --test test/e476-*.test.mjs` (the S4 test, qa-engineer names it)

S1, S2 and S4 run `runConductorCli(argv, deps, cwd)` (the core behind `scripts/conductor.mjs`) over the stand-in deps of `test/fixtures/e466/harness.mjs`, whose `git` seam is real git, against a temporary primary checkout with a local bare `origin`. S3 reads the composed `conductor` prompt (`buildPromptForRole("skill-conductor.md", …)`) and the raw file; composed prompts replace the placeholder `<agc install>` with the real install root (the parent of the compiled `dist/`), so a test comparing composed text with the Copy below fills the placeholder the same way first (as `test/e466-prompt.test.mjs` `served()` does).

### Build contract (S1, S2, S4)
- **Fetch**: `deps.git(["fetch", "-q", "origin", "main"], ctx.primary)`. A non-zero status → `conductor: refused — git fetch origin main failed: <first line of its stderr>` on `deps.err`, exit 1; no window opened or closed, no state or mailbox write, no other seam (`prState`, `handoffCheck`, `closeFinished`) called.
- **Read**: a file is read from `origin/main` only, through `deps.git` (`git show origin/main:<key>` or `git cat-file`), with `<key>` the primary-relative, `/`-separated path (`toPrimaryKey`). The working-tree copy of the manifest or of `.current/.config.json` is never read for its content.
- **`open --manifest <m> --wave <n>`** (S2): after the existing argv check (an unreadable path stays a usage error, exit 2, as today) and the context resolution, and before the state file is read for opening or any window opens: fetch, then check `origin/main:<key>` exists. A key outside the primary (starting `..`) or absent on `origin/main` → `conductor: refused — <key> is not on origin/main`, exit 1, `driver.open` never called, no state write. Otherwise `open` behaves as today (state records the same primary-relative key, the take-over line is unchanged). `open --record` is unchanged (no fetch; it reads no manifest or config).
- **`wave-done`** (S1, S4): fetch once at the start, after the existing step refusal and before the report is read or any seam runs. Then:
  - the report's manifest names a key that is valid as today (relative, inside the primary) **and** exists on `origin/main`, else the existing report-fact unmet path (reply to the integrator, `wave <n> not done — the wave-done report does not read …`) — the stat on the working tree is replaced by the `origin/main` check;
  - `waveDoneAt` comes from `origin/main:.current/.config.json` with the same rules `resolveWaveDoneAt` applies to a file (missing `waveDoneAt` or no file → `merged`; an invalid value → the existing `LAUNCH_OUT.waveDoneInvalid` line and the default). No file on `origin/main` → the default, never the working-tree copy (S4). `tools/config.ts` is not in the allowed paths and stays unchanged: reuse `resolveWaveDoneAt` (e.g. on a temporary directory holding the `origin/main` text as `.current/.config.json`, removed afterwards) or apply the same rules in `tools/conductor.ts`;
  - the next wave (`nextWave`) is computed from the `origin/main` manifest text;
  - the next wave's integrator opens through the same `open --manifest` path (its fetch and check may run again).
- **Unchanged**: `state`, `close`, `wake`, `check` (no fetch); every output line and refusal already in `CONDUCTOR_OUT`; `handoffCheck(manifestAbs, primary)` and `closeFinished(manifestAbs)` still receive `path.join(ctx.primary, key)` (`test/e466-wave-done.test.mjs` asserts it), since they are the fan-out and launcher scripts' own reads (Out of Scope); `scripts/conductor.mjs` and `CONDUCTOR_USAGE`.

### The e466 harness (fixture move)
`test/fixtures/e466/harness.mjs` `makeEnv` builds a primary checkout with no remote, so once the script fetches `origin`, every `open --manifest` and `wave-done` in `test/e466-*.test.mjs` and `test/e474-*.test.mjs` would be refused. qa-engineer extends `makeEnv` only: after its last commit, create a bare repository beside `primary` (e.g. `<dir>/origin.git`), `git remote add origin <it>`, `git push -q origin main`, so `origin/main` holds exactly the committed manifest, record and `.current/.config.json`. No other harness export, no `OUT` line, and no assertion in `test/e466-*.test.mjs` changes (human ruling 2026-11-30: fixtures under `test/fixtures/e466/` may only follow the new SOP or output; this move follows the script's new read of `origin/main` and leaves every e466 assertion as it is). The harness change is green before and after the build (the current script ignores the remote).

## Copy / Strings

### `tools/conductor.ts` — refusal lines (stderr of `conductor.mjs`, through `CONDUCTOR_OUT.refused`)

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e476.refused-not-on-main | ``${key} is not on origin/main`` | ticket E476 S2 ("naming the manifest path as not on `origin/main`"); authored-here — form follows `CONDUCTOR_OUT.refusedWindowGone`; added as `CONDUCTOR_OUT.refusedNotOnMain(key)` |
| e476.refused-fetch | ``git fetch origin main failed: ${why}`` | ticket E476 Context ("reads both files from `origin/main` after a fetch"); authored-here — `${why}` = first line of git's stderr, or `exit <status>` when empty; added as `CONDUCTOR_OUT.refusedFetch(why)` |

Printed lines: `conductor: refused — specs/fanout-e476-fixture.md is not on origin/main` (example key), `conductor: refused — git fetch origin main failed: <why>`.

### `content/skill-conductor.md` — Tool calls line

One sentence is appended **in place, on the same single line** (line 10, the `**Tool calls**` paragraph), after `The same holds for `mailbox-watch.mjs`, `lane-launch.mjs` and `fanout.mjs`.` and one space. The file keeps its 41 lines; every other byte is unchanged.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.reads.anchor | ``The same holds for `mailbox-watch.mjs`, `lane-launch.mjs` and `fanout.mjs`.`` | current base text, end of line 10 (kept) |
| sop.reads | ``**Where it reads**: the conductor reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs`, which fetches `origin/main` and reads both from there, never from the working tree, since the integrator switches this checkout between branches; `open` refuses a manifest that is not on `origin/main`.`` | ticket E476 S3; authored-here for the reason clause (ticket Context) |

Mapping to S3: "reads the manifest and workspace config only through its script" → ``reads the fan-out manifest and `.current/.config.json` only through `conductor.mjs` ``; "which reads them from `origin/main`" → ``which fetches `origin/main` and reads both from there``; "never from the working tree" → `never from the working tree`.

Why line 10 and not Loop step 2 or 3: `test/e474-question-relay.test.mjs` (not in the allowed paths) pins Loop step 2 to end with the question rule and the file to 41 lines; line 10 is the paragraph that says how the conductor reaches its tools, and `test/e466-prompt.test.mjs` only needs it to still contain `node <install>/scripts/conductor.mjs <command>`.

Served-text rules (`content/**` ships to every adopter): the inserted text carries no bare ticket id (`/\bE\d{2,4}[a-z]?\b/` finds nothing), no path that exists only in this repository (`.current/.config.json` and `origin/main` exist in every adopter; `conductor.mjs` is the short form the SOP already uses), and no `Task…` word (`test/e410*` alias scan).

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `fanout.mjs handoff --check` and the launcher's close-finished run: they keep receiving the working-tree manifest path; their own reads are not the conductor script's (ticket: "the conductor script reads both files").
- The discussion record of `open --record` (not a manifest or workspace config).
- `state`, `close`, `wake`, `check`; the state file format; `scripts/conductor.mjs`; `tools/config.ts`; `tools/lane-launch.ts`.
- A repository whose `.current/.config.json` is untracked (`artifacts: local`): `origin/main` has no config, so the conductor runs on the default `waveDoneAt` (`merged`, the later of the two moments) — the consequence of S1 and S4, no extra handling.
- Fetching a remote or branch other than `origin` / `main`.

## Dependencies / Prerequisites
- E466 merged into `main` (this lane branches from it). E472, E473 and E474 are PASS on this lane.
- No `design/e472-origin-main-reads.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: the ticket's only external reference is the conductor's real run it describes (in-repo record) — no URL, no Figma, no tracker link. `external_refs` omitted.
- Question Batch: zero clarifications. A config missing on `origin/main` is decided by existing behaviour (no config file → default) plus S1, appended as S4 under the ticket's `## Added during build`. A failed fetch is refused: reading `origin/main` without a successful fetch is not what the ticket's Context describes.

### Human ruling (allowed paths, 2026-11-30)
`test/fixtures/e466/**` is in E476's allowed paths with the ruling that fixtures may only follow the new SOP or output and the assertions in `test/e466-*.test.mjs` stay unchanged. This cut moves two fixtures there: `skill-conductor.expected.md` (re-pinned to the SOP with `sop.reads` applied) and `harness.mjs` (`makeEnv` gains an `origin` with `main` pushed, above). Checked and not moved: `integrator-relaunch.expected.md`, `wave-done-report.md`, `discussion-record.md`.

### Test pins, goldens and budget caps this cut moves
- **`test/fixtures/e466/skill-conductor.expected.md`**: re-pinned by qa-engineer in T-E476-01 to `content/skill-conductor.md` with `sop.reads` applied; `test/e466-prompt.test.mjs` itself unchanged.
- **`test/fixtures/e466/harness.mjs`**: `makeEnv` only, as above (T-E476-01).
- **Line counts**: the conductor SOP keeps 41 lines (`test/e474-question-relay.test.mjs` `CONDUCTOR_SOP_LINES`).
- **Pins that must stay green and are not edited**: `test/e474-question-relay.test.mjs` (Loop step 2 ends with the question rule; 41 lines; its `open --manifest` runs on the harness), `test/e466-prompt.test.mjs` S2 paragraphs and `node <install>/scripts/conductor.mjs <command>`, S7 Usage limits, `test/e466-wave-done.test.mjs` (`handoffCheck` / `closeFinished` get the manifest path; report-fact, pr-open and S6 outputs), `test/e466-window-state.test.mjs` (usage exit 2 on bad argv; state file untracked; `git status`), `test/e466-rotation.test.mjs`, `test/e469-install-path.test.mjs`, `test/e410*`, `test/skill-frontmatter.test.mjs`.
- **Compose goldens** (`test/fixtures/compose-golden/**`): none contains the conductor SOP — no regeneration.
- **`test/context-budget.test.mjs`**: caps no conductor prompt — no cap moves.
- **New**: `test/e476-*.test.mjs` (qa-engineer names it); `test/fixtures/e476/**` only if qa-engineer needs a frozen fixture.

### PM probe
Lane HEAD `ea222e66`, before any change: `node scripts/test-lock.mjs -- npm test` → exit 0; `# tests 5066`, `# pass 5063`, `# fail 0`, `# skipped 3`. Red test files: none (no reader-table file, no new finding). Expected red after the build: `test/e466-prompt.test.mjs` S2 between the fixture re-pin (T-E476-01) and the SOP insert (T-E476-04); the new `test/e476-*` tests until their task lands; nothing else (the harness move is green before and after).

## Allowed files
`tools/conductor.ts`, `content/skill-conductor.md`, `dist/tools/conductor.*` (rebuilt by `npm run build`), `test/e476-*.test.mjs` (new), `test/fixtures/e476/**` (new, optional), `test/fixtures/e466/harness.mjs` (`makeEnv` only), `test/fixtures/e466/skill-conductor.expected.md` (re-pin only). `scripts/conductor.mjs` needs no change. Bookkeeping: `specs/e472-*.md`, `.current/e472/**`, `qa_reports/`, `review_reports/`, and `docs/tickets/E476.md` implicit lane bookkeeping (`status:`, `Verification:`, `## Open question`, `## Added during build`, `## Decisions made during the work`).

## Gate Summary

Visual State-Count Split, Geometric-Density Split — not triggered (no design). Parallel-Lane Cut — not applicable (one ticket of a batch lane). Scope Decision — single-feature. Resource Audit — zero external refs. Question Batch — zero questions (S4 appended from existing behaviour). Ambiguity — none. Cut-Approval — the e466 fixture ruling (2026-11-30) covers both fixture moves; no open needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E476 | The conductor script fetches `origin/main` and reads the manifest's wave list and `waveDoneAt` from there, never the working tree (S1); `open --manifest` refuses a manifest not on `origin/main` by name and opens no window (S2); the conductor SOP says it reads both only through its script, from `origin/main` (S3); no config on `origin/main` → default `waveDoneAt` (S4) | E466 | 7 | `tools/conductor.ts`, `content/skill-conductor.md`, `dist/tools/conductor.*`, `test/e476-*.test.mjs`, `test/fixtures/e476/**`, `test/fixtures/e466/harness.mjs`, `test/fixtures/e466/skill-conductor.expected.md` | — |

## Tasks

- `T-E476-01` qa-engineer — S1–S4 tests in `test/e476-*.test.mjs` (+ `test/fixtures/e476/**` if needed) + `qa_reports/expected-red_e472-origin-main-reads.txt`; `test/fixtures/e466/harness.mjs` `makeEnv` gains a bare `origin` with `main` pushed; re-pin `test/fixtures/e466/skill-conductor.expected.md` with `sop.reads` applied.
- `T-E476-02` sr-engineer — S2: fetch + `origin/main` read helper and the `open --manifest` refusal (`refusedNotOnMain`, `refusedFetch`); `npm run build`.
- `T-E476-03` sr-engineer — S1, S4: `wave-done` fetches once, checks the report's manifest on `origin/main`, takes `waveDoneAt` and `nextWave` from `origin/main`; `npm run build` (`dist/tools/conductor.*`).
- `T-E476-04` sr-engineer — S3: append `sop.reads` to the conductor SOP's Tool calls line in place; full suite; nothing outside the allowed files.
