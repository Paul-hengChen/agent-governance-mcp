# e486-e491-target-branch

Ticket E491, lane e486 (fourth of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S7) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Rulings R4, R22 and R23 of `docs/discussions/2026-11-30-conductor-launcher-precheck.md`, summarized in the ticket's Context, and the manifest's Decisions are not reopened here.

Base: HEAD `e2cf84fa`. E495 is stopped (awaiting a human ruling) and changed no content, code or test file (`git diff --stat c100abdd e2cf84fa` touches only `.current/e486/**`, `docs/tickets/E495.md` and `specs/e486-e495-same-wave-deps.md`), so this ticket builds on the E494 tree: every re-pin below is taken from the current HEAD content, which equals the E494 content (`c100abdd`).

**Status at the cut: STOPPED.** The PM probe finds one red test file outside the ticket's allowed paths, `test/e494-launcher-refusal.test.mjs` (see *PM probe*, finding 1, and *Stop*). Under the batch-lane rule (agc's generic `docs/lane-protocol.md` §3 *批次 lane*: a need outside the ticket's allowed paths stops the ticket) the chain does not start; the cut below is the plan to resume from once the human rules.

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

The ticket's line numbers predate E486 / E494; at HEAD `e2cf84fa` every listed line sits at the same number (E486 changed lines 129 and 208 in place, E494 line 107 in place; the file is 269 lines). Each edit replaces the quoted text only, on its own line; no line is added or removed. `sop.target-line` is the one insertion and it is in-line too.

| # | line (HEAD) | located by | old text | new text |
|---|---|---|---|---|
| 1 | 94 (Stage 1 step 6) | `Branch naming `feat/<ticket-id>-<slug>`; the lane name resolves from the branch.` | that sentence | that sentence + one space + `sop.target-line` (the rest of the line, from `When the wave depends on work in a repo declared in `sisterRepos`` on, unchanged) |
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

- In-lane base: E494 (PASS, `review_reports/review_T-E494-01.md`); E495 stopped with no content change; base = HEAD `e2cf84fa` (content = `c100abdd`). Ticket dependency E487 is on `main` (wave 1).
- Chain: qa-engineer writes S1–S6 tests, the re-pins, regenerates the goldens and writes `qa_reports/expected-red_e486-e491-target-branch.txt` first; sr-engineer applies the content edits without editing qa's tests; code-reviewer judges. **No architect hop**: in-line text edits in two content files, no module, data model or API.
- **Line count**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270); e410, e473, e474, e430 pin it and are forbidden. Probe: 269 after the edit, diff = 15 lines changed in place.
- **`pull --ff-only` count (S4)**: `git -c pull.rebase=false pull --ff-only` occurs 4 times before and 4 times after the edit (lines 181, 212, 213, 231).
- **Golden regeneration (S7)**, in this lane's worktree after the content edit: `npm run build && node scripts/capture-constitution-golden.mjs`, then in the four `build-full-*` goldens replace every spelling of the worktree root (its path and its `realpath`) with the stand-in `<AGC_INSTALL_ROOT>` — the capture script writes the install root expanded into `<agc install>` and does not stand it in; `test/compose-equivalence.test.mjs` compares with the same stand-in (its `AGC_INSTALL_STAND_IN`), and the recapture of E469 did the same. Then a grep of `test/fixtures/compose-golden/*` for any home-directory or system-temp-directory prefix prints nothing, and `node --test test/compose-equivalence.test.mjs test/e469-install-path.test.mjs` passes. Probe: 11 of 12 goldens move by exactly one line (const-15 line 14; `skill-coordinator-monolith.txt` unchanged); after the stand-in, no absolute path; both tests green.
- **Budget caps (S7)**, `test/context-budget.test.mjs`, each to the exact probe measure, zero headroom, with one history line `// E491 re-baseline: const.pull, the const-15 base-list pull names the fan-out's target branch (no coord-* change), +N ~tok (measured M); was W, zero headroom.`:
  1. AC2 lean always-on: 6074 → 6082 (+8) (line 207 and the test title).
  2. AC8 stripped design-arm constitution: 9541 → 9548 (+7) (line 614, title, and the `9541` comment on line 973).
  3. AC8 teamwork coordinator bundle: 20005 → 20013 (+8) (line 653 and title).
  4. AC8 non-design constitution: 7629 → 7636 (+7) (its assertion, title, and the `7629` comment on line 974).
  qa re-measures rather than trusting these numbers.
- **Re-pins (S7), qa-engineer, one-line history comment each, no assertion change** (all in the ticket's allowed paths):
  1. `test/e428-tracker-mirror.test.mjs`: `BASE[IN_FILE].sha` → sha256 of the post-E491 file with `C_IN1` removed (probe `29ca7ba2f237e1c872e2c7d3237ae15970634424af0c9fafea7d9aaf1c7b4c5a`; was `65beb859…0733`).
  2. `test/e443b-served-text.test.mjs`: `COPY.launcher` — `local `main` is pulled` → `local `<target>` is pulled`.
  3. `test/e466-integrator-sop.test.mjs` and `test/fixtures/e466/integrator-relaunch.expected.md`: the `integrator.relaunch` sentence's `local `main`` → `local `<target>``.
  4. `test/e472-integrator-merge.test.mjs`: `sop.s6-step3.new` literal and the `startsWith` prefix, `base `main`` → `base `<target>``.
  5. `test/e297-main-protected-sop.test.mjs`: AC7's const-15 literal → `const.pull`; AC10's `cannot reach `main`` → `cannot reach `<target>``.
  6. `test/e295-hop-cap-and-sop-halves.test.mjs`: AC7's `cannot reach `main`` count literal → `<target>`.
  7. `test/e296-manifest-tier.test.mjs` and `test/e226-integrator-sop-portable.test.mjs`: the step-4 range end `5. `git switch main`` → `5. `git switch <target>``; e296's `cannot reach `main`` literal → `<target>`.
  8. `test/e178a-integrator-role.test.mjs`: AC13's `branch sha + the `main..<branch>` commit list` → `<target>..<branch>`.
  The other allowed paths (`test/e336-portable-pull.test.mjs`, `test/e286-integrator-trust-and-git.test.mjs`) were green in the probe and need no change.
- **Test titles**: when qa replaces S1–S6's `Verification: automated test` with `Verification: test <file> — <title>`, the title must not contain `"` or `&`. S7 keeps `Verification: command npm test`.
- **Interface details left to qa-engineer**: the new test file name(s) under `test/e491-*.test.mjs`; how S1 reads "the SOP served by the `integrator` prompt"; how S1 freezes the "wave and dependency sentences it ended with before".
- Resource Audit: the ticket names `docs/discussions/2026-11-30-conductor-launcher-precheck.md` (in-repo, context only; R4, R22, R23 summarized in the ticket, not reopened) — no external reference to fetch.

### PM probe (2026-12-03)

Scratch clone of the lane worktree at HEAD `e2cf84fa` (outside the repo, node_modules linked). Applied: `sop.target-line` and the 14 `sop.target-rule` lines exactly as the table above, `const.pull`; `npm run build`; goldens regenerated and stood in as above; then `node scripts/test-lock.mjs -- npm test`.

- `content/skill-integrator.md`: 269 lines; 15 lines changed in place; `git -c pull.rebase=false pull --ff-only` count 4.
- Suite: 5148 tests, 5128 pass, 18 fail, 2 skipped, exit 1. The 18 reds, by file:
  1. `test/context-budget.test.mjs` — `AC2: lean always-on bundle … (<= 6074 ~tok)` (measured 6082). Allowed.
  2. `test/context-budget.test.mjs` — `AC8/AC-P2-7: rationale-stripped (design-arm) constitution … (≤ 9541 ~tok)` (9548). Allowed.
  3. `test/context-budget.test.mjs` — `AC8/AC-P2-7: teamwork coordinator bundle … (≤ 20005 ~tok)` (20013). Allowed.
  4. `test/context-budget.test.mjs` — `AC8/AC-P2-7: non-design … constitution … (≤ 7629 ~tok)` (7636). Allowed.
  5. `test/e178a-integrator-role.test.mjs` — `AC13: SOP verification stage …` (`main..<branch>` commit list). Allowed.
  6. `test/e226-integrator-sop-portable.test.mjs` — `AC-E226-5: …` (step-4 range ends at `5. `git switch main``). Allowed.
  7. `test/e295-hop-cap-and-sop-halves.test.mjs` — `AC7: integration layer and Stage 6 use push + --ci-check; `cannot reach `main`` kept`. Allowed.
  8. `test/e296-manifest-tier.test.mjs` — `AC6: Stage 6-4 BEHIND remedy is CI-first …`. Allowed.
  9. `test/e297-main-protected-sop.test.mjs` — `AC7: Constitution section 6 — grant names …` (const-15 base-list literal). Allowed.
  10. `test/e297-main-protected-sop.test.mjs` — `AC10: Stage 6 tells the integrator it cannot reach main …`. Allowed.
  11. `test/e428-tracker-mirror.test.mjs` — `AC6: integrator ## Tracker items (C-IN1) sits after …` (`IN_FILE` sha). Allowed.
  12. `test/e428-tracker-mirror.test.mjs` — `AC12: every added or changed line in the four files …` (same sha). Allowed.
  13. `test/e443b-served-text.test.mjs` — `A2-19: … names the launcher's re-run moment …` (`COPY.launcher`). Allowed.
  14. `test/e466-integrator-sop.test.mjs` — `S8: the integrator SOP reports wave-done …` (`integrator.relaunch occurs exactly once`, the relaunch fixture). Allowed.
  15. `test/e472-integrator-merge.test.mjs` — `S1: under waveDoneAt pr-open …` (`sop.s6-step3.new`). Allowed.
  16. `test/e472-integrator-merge.test.mjs` — `S2: a 'Pull request is in clean status' refusal …`. Allowed.
  17. `test/e472-integrator-merge.test.mjs` — `S1, S2 in-place: …`. Allowed.
  18. **`test/e494-launcher-refusal.test.mjs` — `S1: the integrator prompt serves sop.refusal at the end of the Stage 3 launcher paragraph, the text before it is byte-identical to before the change, and the SOP keeps 269 lines`** (`the text before sop.refusal on the line is byte-identical to before the change`). **Newly found; NOT in E491's allowed paths.**
- Green: `test/compose-equivalence.test.mjs` and `test/e469-install-path.test.mjs` (after golden regeneration), the line-count pins e410 / e473 / e474 / e430, every forbidden file other than finding 1.
- **Finding 1 (stop)**: E494's S1 test (written in this lane after E491's ticket was filed) freezes the whole Stage 3 `**Render**` line up to `sop.refusal` as `BEFORE_PREFIX`, and that prefix holds `Re-run it after each `波次`'s pull request has merged and local `main` is pulled (Stage 6 step 5)`. `sop.target-rule` (line `:107`) and S4 require that sentence to read `local `<target>` is pulled`, so `BEFORE_PREFIX` must be re-pinned; the file is in the lane's 擁有 cell (`test/e494-*.test.mjs`) but not in E491's `allowed paths`. S7 (suite exits 0) cannot hold without editing it.

## Stop

Ticket file changes (lane bookkeeping, the two sections a lane may write):
- `status: stopped — test/e494-launcher-refusal.test.mjs (outside allowed paths) freezes the Stage 3 launcher line that sop.target-rule changes`.
- `## Open question` (written in the ticket file): whether E491's allowed paths gain `test/e494-launcher-refusal.test.mjs` to re-pin its frozen `BEFORE_PREFIX` literal, with a worked example and options.
- E492 (`depends on: [E489, E491, E496, E498]`) → `status: stopped — waiting on E491`. E496 and E497 do not depend on E491 and run.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E491 | Integrator SOP: Stage 1 step 6 writes the manifest's `target:` line (`sop.target-line`, in-line); Stage 5b, Stage 6, the launcher re-run, the lane checks, the git grant, the read-only commands and the Work overview / Lifecycle Stage 6 rows name `<target>` / "the target branch" (`sop.target-rule`, 14 lines in place, 269 lines kept, `pull --ff-only` count 4); constitution §6 base list pulls the fan-out's target branch (`const.pull`); new S1–S6 tests; goldens regenerated with the `<AGC_INSTALL_ROOT>` stand-in; four budget caps re-baselined; ten test files re-pinned (S1–S7) | E494 | 15 | `content/skill-integrator.md`, `content/const-15-core-tail.md`, `test/e491-*.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e472-integrator-merge.test.mjs`, `test/e297-main-protected-sop.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/e296-manifest-tier.test.mjs`, `test/e226-integrator-sop-portable.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e466-integrator-sop.test.mjs`, `test/fixtures/e466/integrator-relaunch.expected.md`, `test/fixtures/compose-golden/*`, `test/context-budget.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E491-01 | qa-engineer | S1–S6 tests; S7 re-pins, goldens, caps | `test/e491-*.test.mjs` (new), the eight re-pins above, `test/fixtures/compose-golden/*` (the 11 goldens the probe moved, each with `const.pull` on its one line; red until T-E491-02), `test/context-budget.test.mjs` (four caps + history lines), `qa_reports/expected-red_e486-e491-target-branch.txt`, ticket `Verification:` lines S1–S6 |
| T-E491-02 | sr-engineer | S1–S7 | `content/skill-integrator.md` (15 in-place edits, 269 lines), `content/const-15-core-tail.md` line 14; then regenerate the goldens with the stand-in (command above) and confirm `git diff test/fixtures/compose-golden/` is empty against qa's; full suite exits 0 |

Both rows are blocked by the stop; neither starts until the human rules.

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, serial fourth in the lane.
- Scope Decision: `single-feature` (in-line edits to two content files and their pins).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: the Copy, placement, re-pins, goldens and caps are fixed by the ticket; the one open item is the stop (finding 1), which is a need outside the allowed paths, not a choice this cut can make.
- Cut-Approval: batch lane; not set by PM (Task-dispatched). The ticket is stopped, so no manifest-tier approval applies.
manifest-tier: not eligible — the ticket is stopped: test/e494-launcher-refusal.test.mjs, outside E491's allowed paths, turns red and needs a human ruling
