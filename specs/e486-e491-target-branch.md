# e486-e491-target-branch

Ticket E491, lane e486 (fourth of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S7) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Rulings R4, R22, R23 and R35 of `docs/discussions/2026-11-30-conductor-launcher-precheck.md`, summarized in the ticket's Context and Decisions, and the manifest's Decisions are not reopened here.

Base: HEAD `0b1e1dcd` (the E495 tree: E495 PASS at `81de75cd`, `review_reports/review_T-E495-01.md`). Since the stopped cut (base `e2cf84fa`), E495 changed `content/skill-integrator.md` line 94 (Stage 1 step 6, `sop.deps`, in place), `tools/fanout-manifest.ts` and its `dist/`, the e428 `IN_FILE` sha, and the e443a fixtures and tests; ruling R35 (`46fa86c9`) added `test/e494-launcher-refusal.test.mjs` to E491's allowed paths. Every line number, re-pin, sha and budget number below is re-taken from this base.

**History.** First cut (base `e2cf84fa`, commit `5fc2ae7e`): stopped because `test/e494-launcher-refusal.test.mjs` freezes the `:107` prefix. **Resolved by R35** (option (a): the file joins the allowed paths, only to re-pin `BEFORE_PREFIX` with a one-line history comment, no assertion change). Its task rows T-E491-01 and T-E491-02 are **voided** (`tw_void_task`, ids not reused).

**Status at this cut: STOPPED again.** The PM probe on the E495 tree finds one red test outside the ticket's allowed paths, `test/e495-same-wave-deps.test.mjs` S5 (see *PM probe*, finding 2, and *Stop*). Under the batch-lane rule (agc's generic `docs/lane-protocol.md` §3 *批次 lane*: a need outside the ticket's allowed paths stops the ticket) the chain does not start; no fresh task rows are added (adding them would block the next ticket's PASS in the lane ledger, as T-E491-01/02 blocked E495's); the cut below is the plan to resume from once the human rules.

## Problem Statement

E487 lets a manifest name its target branch with a `target:` line, but nothing writes that line, and the integrator SOP merges every wave into `main`: Stage 5b pulls `main` and cuts the integration branch from it, Stage 6 opens the pull request against `main`, waits for `origin/main`, catches a `BEHIND` branch up from `main` and pulls `main`; the launcher re-run, the git grant, the lane checks (`main..<branch>`, `fanout.mjs check … --base main`) and the Work overview / Lifecycle rows all say `main`; and the constitution's base list allows `pull --ff-only` only on `main`. An integrator whose fan-out targets another branch (say `release/2.3`) would have to stop at Stage 6 step 5. E491 makes Stage 1 write `target: <branch>` (R4), uses `<target>` wherever the SOP named `main` as the branch the wave merges into or the branch a lane is compared against (R22), and lets the constitution's base list pull the fan-out's target branch (R23).

## User Stories

- As an integrator writing a manifest at Stage 1, I want the SOP to tell me which branch to write on the `target:` line and in what order to choose it, so that the manifest names the branch the wave really merges into and never the branch I happen to have checked out.
- As an integrator at Stages 5b and 6, I want every pull, branch cut, pull request base and merge wait to name `<target>`, so that a fan-out into a non-`main` branch runs end to end without a stop.
- As any role pulling the fan-out's target branch, I want the constitution's base list to allow `pull --ff-only` on it, so that the integrator's Stage 5b / 6 pulls stay inside the base list.

## Acceptance Criteria

Ticket: docs/tickets/E491.md

Scenarios: S1, S2, S3, S4, S5, S6, S7. Nothing appended under `## Added during build` at the cut.

## Copy / Strings

Fixed verbatim by the ticket's `## Copy / Strings`; copied here byte for byte.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.target-line | Add a `target: <branch>` line under `base:`, naming the branch the wave merges into (`<target>` below): under a conductor, the `target` in `agc-conductor.json`; otherwise the branch the human names in this session, else the branch `git ls-remote --symref origin HEAD` names, else `main` — never the checked-out branch; show it with the manifest at Stage 2. | docs/tickets/E491.md Copy / Strings, `sop.target-line` |
| sop.target-rule | on the lines listed in Context (`:30`, `:64`, `:107`, `:155`, `:156`, `:168`, `:181`, `:182`, `:204`, `:211`, `:212`, `:213`, `:231`, `:262`), every `main` or `origin/main` that names the branch the wave merges into, or the branch a lane is compared against, reads `<target>` or `origin/<target>` (in the two table rows `:30` and `:64`, which come before `<target>` is defined: "the target branch"). Each edit stays on its line. In particular: Stage 5b step 1 starts `1. `git fetch`, then on `<target>` (the manifest's `target:`; `main` when it has none) `git -c pull.rebase=false pull --ff-only``; Stage 5b step 2 reads `2. `git switch -c integ/<feature> <target>`.`; the *out of bounds* row runs `fanout.mjs check <manifest> <lane>` with no `--base`, so it checks against the manifest's `target:`; the Stage 6 intro sentence reads `` `<target>` moves only by pull request merge, never by a push from this role. `` | docs/tickets/E491.md Copy / Strings, `sop.target-rule` |
| const.pull | in `content/const-15-core-tail.md` line 14, `` `git -c pull.rebase=false pull --ff-only` on `main` is on the base list `` becomes `` `git -c pull.rebase=false pull --ff-only` on `main` or the fan-out's target branch is on the base list ``; the rest of the line is unchanged. | docs/tickets/E491.md Copy / Strings, `const.pull` |

### SOP line edits (`content/skill-integrator.md`, located by current text)

The ticket's line numbers predate E486 / E494 / E495; at HEAD `0b1e1dcd` every listed line sits at the same number (E486 changed lines 129 and 208 in place, E494 line 107, E495 line 94; the file is 269 lines). Each edit replaces the quoted text only, on its own line; no line is added or removed. `sop.target-line` is the one insertion and it is in-line too.

| # | line (HEAD) | located by | old text | new text |
|---|---|---|---|---|
| 1 | 94 (Stage 1 step 6) | `Branch naming `feat/<ticket-id>-<slug>`; the lane name resolves from the branch.` | that sentence | that sentence + one space + `sop.target-line` (the rest of the line, from `When the wave depends on work in a repo declared in `sisterRepos`` on, unchanged — it still ends with the **Wave and dependency columns** sentences, including E495's `each in an earlier wave — a lane never depends on a lane of its own wave`, which this edit does not touch: the insertion sits before them on the same line, per S1) |
| 2 | 30 (Work overview, row `6. Bookkeeping, main, teardown`) | `pull `main`, prune` | `pull `main`, prune` | `pull the target branch, prune` (the row label `6. Bookkeeping, main, teardown` unchanged) |
| 3 | 64 (Lifecycle, row `6`) | `integration branch landed on `main` by pull request` | `landed on `main` by` | `landed on the target branch by` |
| 4 | 107 (Stage 3 launcher paragraph) | `and local `main` is pulled (Stage 6 step 5)` | `local `main` is pulled` | `local `<target>` is pulled` |
| 5 | 155 (*HEAD and commits* row) | `` `git log --oneline main..<branch>` `` | `main..<branch>` | `<target>..<branch>` |
| 6 | 156 (*out of bounds* row) | `` check <manifest> <lane> --base main` `` | ` --base main` | removed (the call ends `check <manifest> <lane>`) |
| 7 | 168 (lane report list) | `the `main..<branch>` commit list` | `main..<branch>` | `<target>..<branch>` |
| 8 | 181 (Stage 5b step 1) | `1. `git fetch`, then on `main`` | whole line | `` 1. `git fetch`, then on `<target>` (the manifest's `target:`; `main` when it has none) `git -c pull.rebase=false pull --ff-only` — `<target>` moves only by pull request merge, so a local `<target>` behind `origin/<target>` is the normal state after any merged pull request; bring it up to date before branching. A pull that is not a fast-forward means local `<target>` has diverged — stop and report, never force it. `` |
| 9 | 182 (Stage 5b step 2) | `` 2. `git switch -c integ/<feature> main`. `` | whole line | `` 2. `git switch -c integ/<feature> <target>`. `` |
| 10 | 204 (Stage 6 intro) | `` `main` is a protected branch: it moves only by pull request merge, never by a push from this role. `` | that sentence | `` `<target>` moves only by pull request merge, never by a push from this role. `` (the next sentence, `Everything below runs on …`, unchanged) |
| 11 | 211 (Stage 6 step 3) | `` `gh pr create` with base `main`, `` | `base `main`` | `base `<target>`` |
| 12 | 212 (Stage 6 step 4) | seven spans | `` `origin/main` contains `` · `` cannot reach `main` under `` · `` by hand on `main` `` · `` `main` moved after `` · `` bring local `main` up to date — `git switch main`, `` · `` merge `origin/main` instead `` · `` `git merge --no-ff main` into `` | the same spans with `main` → `<target>` and `origin/main` → `origin/<target>` |
| 13 | 213 (Stage 6 step 5) | `` 5. `git switch main`, then `` | `` 5. `git switch main`, `` · `` (local `main` has diverged; `` | `` 5. `git switch <target>`, `` · `` (local `<target>` has diverged; `` |
| 14 | 231 (*Git operations*) | four spans | `` pull --ff-only` on `main` (5b-1, 6-5) `` · `` `main` itself is never pushed `` · `` `merge --no-ff main` into `` · `` `switch main` (never `` | the same spans with `main` → `<target>` |
| 15 | 262 (*Status*, read-only) | `` `git log main..<branch>` `` | `main..<branch>` | `<target>..<branch>` |

Not edited (outside the ticket's line list, or kept by name): line 38 (*Permissions*, `Pushing `main` directly …`), line 202 (`## Stage 6 — `main` and teardown`), line 218 (`never local `main``), the row label `6. Bookkeeping, main, teardown` on line 30. After the edit the remaining `main` words are exactly: line 30's label, line 38, line 94 (`else `main``, inside `sop.target-line`), line 181 (`` `main` when it has none ``), line 202 and line 218.

`content/const-15-core-tail.md` line 14: `const.pull` exactly as the ticket words it; nothing else in the file changes.

Adopter portability (content/** ships to every adopter): `sop.target-line`, the `sop.target-rule` spans and `const.pull` cite no repo-only path and no bare ticket id. `agc-conductor.json` is the conductor state file the SOP already names; `git ls-remote --symref origin HEAD` is a plain git command; `<target>` is defined by `sop.target-line`. Checked in the probe (`grep -nE '\bE[0-9]{2,4}[a-z]?\b'` on the 16 changed lines: no hit outside the pre-existing `(E177a)` origin fences on lines 94 and 107, which the prompt build strips; the only path-like spans on the changed lines are the pre-existing `specs/fanout-<feature>.md` and `docs/lane-protocol.md` placeholders).

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Azure DevOps steps and the `az` grant (E492); the wait for checks to start (E496); the section names `## Stage 6 — `main` and teardown` and `6. Bookkeeping, main, teardown` (kept, per the ticket).
- Any tool, gate, server, `dist/` or schema change: E487 (on `main`) already parses `target:` (`tools/fanout-manifest.ts` `TARGET_RE`) and makes `fanout.mjs check` default to it when `--base` is absent (`CheckBaseSource` `target-line`).
- Any other `content/**` file; any line of `content/skill-integrator.md` not listed above.
- Assertion changes in re-pinned tests: only pinned literals, hashes and budget caps move, each with a one-line history comment.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- In-lane base: E494 (PASS, `review_reports/review_T-E494-01.md`) and E495 (PASS, `review_reports/review_T-E495-01.md`); base = HEAD `0b1e1dcd`. Ticket dependency E487 is on `main` (wave 1).
- Chain: qa-engineer writes S1–S6 tests, the re-pins, regenerates the goldens and writes `qa_reports/expected-red_e486-e491-target-branch.txt` first; sr-engineer applies the content edits without editing qa's tests; code-reviewer judges. **No architect hop**: in-line text edits in two content files, no module, data model or API.
- **E495 coexistence (S1)**: E495 edited the end of Stage 1 step 6 (`sop.deps`, inside the **Wave and dependency columns** sentences); `sop.target-line` is inserted earlier on the same line, right after the branch-naming sentence. The two spans do not overlap; after the edit the step still ends with `… while the `波次` column is present, `validate` refuses any other `相依` value.` (probe: the edit applies to the E495 line with the branch-naming sentence found exactly once, and e495 S5's served-text assertions — `sop.deps` once, the old phrase absent — stay green; only its byte-frozen whole-line assertion goes red, finding 2).
- **Line count**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270); e410, e473, e474, e430 pin it and are forbidden. Probe: 269 after the edit, `git diff --numstat` = 15 lines changed in place.
- **`pull --ff-only` count (S4)**: `git -c pull.rebase=false pull --ff-only` occurs 4 times before and 4 times after the edit (lines 181, 212, 213, 231).
- **Golden regeneration (S7)**, in the lane worktree after the content edit: `npm run build && node scripts/capture-constitution-golden.mjs`, then in the four `build-full-*` goldens replace every spelling of the worktree root (its path as the shell reports it and its `realpath`, which differ on a system whose temp or home directory is a symlink) with the stand-in `<AGC_INSTALL_ROOT>` — the capture script writes the install root expanded into `<agc install>` and does not stand it in; `test/compose-equivalence.test.mjs` compares with the same stand-in (its `AGC_INSTALL_STAND_IN`), and the E469 recapture did the same. Then a grep of `test/fixtures/compose-golden/*` for any absolute home-directory, system-temp-directory or per-user cache-directory prefix prints nothing, and `node --test test/compose-equivalence.test.mjs test/e469-install-path.test.mjs` passes. Probe: 11 of 12 goldens move by exactly one line (const-15 line 14; `skill-coordinator-monolith.txt` unchanged); after the stand-in, no absolute path; both tests green.
- **Budget caps (S7)**, `test/context-budget.test.mjs`, recomputed on the E495 tree (E495 changed no constitution or coordinator fragment, so the numbers equal the first cut's), each to the exact probe measure, zero headroom, with one history line `// E491 re-baseline: const.pull, the const-15 base-list pull names the fan-out's target branch (no coord-* change), +N ~tok (measured M); was W, zero headroom.` above its assertion:
  1. AC2 lean always-on: 6074 → 6082 (+8) (the `lean <= 6074` assertion and the test title).
  2. AC8 stripped design-arm constitution: 9541 → 9548 (+7) (the `stripped <= 9541` assertion, title, and the `design-arm path: 9541` comment in the non-design test).
  3. AC8 teamwork coordinator bundle: 20005 → 20013 (+8) (the `bundle <= 20005` assertion and title).
  4. AC8 non-design constitution: 7629 → 7636 (+7) (the `nonDesign <= 7629` assertion, title, and the `non-design path: 7629` comment). The design-only saving stays 1912 (9548 − 7636).
  qa re-measures rather than trusting these numbers.
- **Re-pins (S7), qa-engineer, one-line history comment each, no assertion change** (all in the ticket's allowed paths):
  1. `test/e428-tracker-mirror.test.mjs`: `BASE[IN_FILE].sha` → sha256 of the post-E491 file with `C_IN1` removed (probe `156a45c9e91297c409aa061961f6be658489a4708f4b718ef8540e2730310b40`; was `652d0bb1…6bd0`, E495's pin).
  2. `test/e443b-served-text.test.mjs`: `COPY.launcher` — `local `main` is pulled` → `local `<target>` is pulled`.
  3. `test/e466-integrator-sop.test.mjs` and `test/fixtures/e466/integrator-relaunch.expected.md`: the `integrator.relaunch` sentence's `local `main`` → `local `<target>`` (the fixture is one line, so the history comment sits above the `RELAUNCH` read in the test).
  4. `test/e472-integrator-merge.test.mjs`: `sop.s6-step3.new` literal and the `startsWith` prefix, `base `main`` → `base `<target>``.
  5. `test/e297-main-protected-sop.test.mjs`: AC7's const-15 literal → `const.pull`; AC10's `cannot reach `main`` → `cannot reach `<target>``.
  6. `test/e295-hop-cap-and-sop-halves.test.mjs`: AC7's `cannot reach `main`` count literal → `<target>`.
  7. `test/e296-manifest-tier.test.mjs` and `test/e226-integrator-sop-portable.test.mjs`: the step-4 range end `5. `git switch main`` → `5. `git switch <target>``; e296's `cannot reach `main`` literal → `<target>`.
  8. `test/e178a-integrator-role.test.mjs`: AC13's `branch sha + the `main..<branch>` commit list` → `<target>..<branch>`.
  9. **`test/e494-launcher-refusal.test.mjs` (R35)**: `BEFORE_PREFIX` — `local `main` is pulled` → `local `<target>` is pulled`, one-line history comment naming R35, no assertion change.
  The other allowed paths (`test/e336-portable-pull.test.mjs`, `test/e286-integrator-trust-and-git.test.mjs`) stay green and need no change.
- **Test titles**: when qa replaces S1–S6's `Verification: automated test` with `Verification: test <file> — <title>`, the title must not contain `"` or `&`. S7 keeps `Verification: command npm test`.
- **Interface details left to qa-engineer**: the new test file name(s) under `test/e491-*.test.mjs`; how S1 reads "the SOP served by the `integrator` prompt"; how S1 freezes the "wave and dependency sentences it ended with before" (from the E495 tree, which already carries `sop.deps`).
- Resource Audit: the ticket names `docs/discussions/2026-11-30-conductor-launcher-precheck.md` (in-repo, context only; R4, R22, R23, R35 summarized in the ticket, not reopened) — no external reference to fetch.

### PM probe (2026-12-03, E495 tree)

Scratch clone of the lane branch at HEAD `0b1e1dcd` in the system temp directory (outside the repo, node_modules linked). Applied: `sop.target-line` and the 14 `sop.target-rule` lines exactly as the table above, `const.pull`; `npm run build`; goldens regenerated and stood in as above; then `node scripts/test-lock.mjs -- npm test`.

- `content/skill-integrator.md`: 269 lines; 15 lines changed in place; `git -c pull.rebase=false pull --ff-only` count 4. Copy portable: the added spans cite no repo-only path and no bare ticket id (the only path-like or id-like tokens on the changed lines are pre-existing: the `(E177a)` origin fences the prompt build strips, `<agc install>/scripts/*` and `.current/.config.json` placeholders, `docs/lane-protocol.md`, `specs/fanout-*`).
- **Run 1, before re-pins**: 5153 tests, 5132 pass, 19 fail, 2 skipped, exit 1. The 19 reds:
  1–4. `test/context-budget.test.mjs` — AC2 lean (measured 6082 > 6074), AC8 stripped design-arm (9548 > 9541), AC8 teamwork bundle (20013 > 20005), AC8 non-design (7636 > 7629). Allowed.
  5. `test/e178a-integrator-role.test.mjs` — AC13. Allowed.
  6. `test/e226-integrator-sop-portable.test.mjs` — AC-E226-5. Allowed.
  7. `test/e295-hop-cap-and-sop-halves.test.mjs` — AC7. Allowed.
  8. `test/e296-manifest-tier.test.mjs` — AC6. Allowed.
  9–10. `test/e297-main-protected-sop.test.mjs` — AC7, AC10. Allowed.
  11–12. `test/e428-tracker-mirror.test.mjs` — AC6, AC12 (`IN_FILE` sha: actual `156a45c9…0b40`, expected `652d0bb1…6bd0`). Allowed.
  13. `test/e443b-served-text.test.mjs` — A2-19. Allowed.
  14. `test/e466-integrator-sop.test.mjs` — S8. Allowed.
  15–17. `test/e472-integrator-merge.test.mjs` — S1, S2, `S1, S2 in-place`. Allowed.
  18. `test/e494-launcher-refusal.test.mjs` — S1 (`BEFORE_PREFIX`). Allowed since R35.
  19. **`test/e495-same-wave-deps.test.mjs` — `S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase, and the file keeps 269 lines`** (assertion `step 6 is the old line with only sop.deps swapped in`). **Newly found; NOT in E491's allowed paths.**
- **Run 2, with every allowed re-pin applied (items 1–9 above, caps, goldens)**: 5153 tests, 5150 pass, **1 fail**, 2 skipped, exit 1. The one red is finding 2 (`test/e495-same-wave-deps.test.mjs` S5). Green: `test/compose-equivalence.test.mjs`, `test/e469-install-path.test.mjs`, the line-count pins e410 / e473 / e474 / e430, and every other forbidden file.
- **Run 3, worked example for option (a) only (scratch, not part of this cut)**: run 2 plus `BEFORE_STEP6` in `test/e495-same-wave-deps.test.mjs` re-pinned (`sop.target-line` inserted after the branch-naming sentence, one history line): 5153 tests, 5151 pass, 0 fail, 2 skipped, exit 0 (`node --test test/e495-same-wave-deps.test.mjs` alone: 5 pass, 0 fail).
- **Finding 2 (stop)**: E495's S5 test (written in this lane after E491's ticket and after R35) freezes the whole pre-E495 Stage 1 step 6 line as `BEFORE_STEP6` and asserts the current line equals it with only `sop.deps` swapped in. `sop.target-line` (S1) is inserted in that same line, so the equality fails. The file is in the lane's 擁有 cell (`test/e495-*.test.mjs`) but not in E491's `allowed paths`; S7 (suite exits 0) cannot hold without editing it.

## Stop

Ticket file changes (lane bookkeeping, the two sections a lane may write):
- `docs/tickets/E491.md` `status: stopped — test/e495-same-wave-deps.test.mjs (outside allowed paths) freezes the Stage 1 step 6 line that sop.target-line changes`.
- `## Open question` (written in the ticket file): whether E491's allowed paths gain `test/e495-same-wave-deps.test.mjs` to re-pin its frozen `BEFORE_STEP6` literal, with the worked example and options; PM recommends (a), the same shape as R35.
- E492 (`depends on: [E489, E491, E496, E498]`) → `status: stopped — waiting on E491`. E496 and E497 do not depend on E491 and run.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E491 | Integrator SOP: Stage 1 step 6 writes the manifest's `target:` line (`sop.target-line`, in-line, before E495's wave and dependency sentences); Stage 5b, Stage 6, the launcher re-run, the lane checks, the git grant, the read-only commands and the Work overview / Lifecycle Stage 6 rows name `<target>` / "the target branch" (`sop.target-rule`, 14 lines in place, 269 lines kept, `pull --ff-only` count 4); constitution §6 base list pulls the fan-out's target branch (`const.pull`); new S1–S6 tests; goldens regenerated with the `<AGC_INSTALL_ROOT>` stand-in; four budget caps re-baselined; eleven test files re-pinned incl. e494 `BEFORE_PREFIX` (R35) (S1–S7) | E495 | 16 | `content/skill-integrator.md`, `content/const-15-core-tail.md`, `test/e491-*.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e472-integrator-merge.test.mjs`, `test/e297-main-protected-sop.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/e296-manifest-tier.test.mjs`, `test/e226-integrator-sop-portable.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e466-integrator-sop.test.mjs`, `test/fixtures/e466/integrator-relaunch.expected.md`, `test/fixtures/compose-golden/*`, `test/context-budget.test.mjs`, `test/e494-launcher-refusal.test.mjs` | — |

## Tasks

| id | role | scenarios | files | state |
|---|---|---|---|---|
| T-E491-01 | qa-engineer | — | — | **voided** (row of the first, stopped cut; written before R35) |
| T-E491-02 | sr-engineer | — | — | **voided** (same) |
| T-E491-03 | qa-engineer | S1–S6 tests; S7 re-pins, goldens, caps | `test/e491-*.test.mjs` (new), re-pins 1–9 above (incl. `test/e494-launcher-refusal.test.mjs` `BEFORE_PREFIX`), `test/fixtures/compose-golden/*` (the 11 goldens the probe moved, each with `const.pull` on its one line; red until T-E491-04), `test/context-budget.test.mjs` (four caps + history lines), `qa_reports/expected-red_e486-e491-target-branch.txt`, ticket `Verification:` lines S1–S6 | planned — added with `tw_add_task` on resume, not before (finding 2) |
| T-E491-04 | sr-engineer | S1–S7 | `content/skill-integrator.md` (15 in-place edits, 269 lines, `pull --ff-only` count 4), `content/const-15-core-tail.md` line 14; then regenerate the goldens with the stand-in (command above) and confirm `git diff test/fixtures/compose-golden/` is empty against qa's; full suite exits 0 | planned — same |

Scenario coverage: S1–S6 → T-E491-03 (tests) and T-E491-04 (implementation); S7 → T-E491-03 (re-pins, goldens, caps) and T-E491-04 (suite exits 0). If the ruling adds a re-pin of `test/e495-same-wave-deps.test.mjs` `BEFORE_STEP6`, it joins T-E491-03's re-pin list and the Cut's `touches`.

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, serial fourth in the lane.
- Scope Decision: `single-feature` (in-line edits to two content files and their pins).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: the Copy, placement, re-pins, goldens and caps are fixed by the ticket; the one open item is the stop (finding 2), a need outside the allowed paths, not a choice this cut can make.
- Cut-Approval: batch lane; not set by PM (Task-dispatched). The ticket is stopped, so no manifest-tier approval applies.
manifest-tier: not eligible — the ticket is stopped: test/e495-same-wave-deps.test.mjs, outside E491's allowed paths, turns red and needs a human ruling
