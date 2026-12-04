# Tests — e486-e491-target-branch (T-E491-03)

Ticket: `docs/tickets/E491.md` (S1–S7). Cut: `specs/e486-e491-target-branch.md`. Author: qa-engineer.

Test-file placement: the dispatch brief's `Test-file placement` line (new `test/e491-*.test.mjs`, creation
pre-authorized; re-pins 1–10, goldens and caps exactly as the cut lists). Branch acted on: new file
`test/e491-target-branch.test.mjs`, no existing file covers the scenarios.

How the post-change values were computed: a scratch clone of the lane branch at `55e726a2` (system temp
directory, outside the repo, `node_modules` linked), with E491's Copy edits applied there exactly as the cut's
SOP line-edit table and `const.pull` say (15 lines changed in place, 269 lines, `pull --ff-only` count 4; the
remaining `main` words are on lines 30 (label), 38, 94, 181, 202 and 218 as the cut predicts). `content/` in the
lane worktree is not touched.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e491-target-branch.test.mjs | S1: Stage 1 step 6 holds sop.target-line once, right after the branch-naming sentence, and still ends with its wave and dependency sentences |
| S2 | test/e491-target-branch.test.mjs | S2: Stage 5b step 1 and Stage 6 steps 3, 4 and 5 merge into the target and name main only as the no-target default |
| S3 | test/e491-target-branch.test.mjs | S3: Stage 5b step 2, the lane checks, the lane report, the read-only commands and the Stage 6 intro start from the target, and the Stage 6 names are unchanged |
| S4 | test/e491-target-branch.test.mjs | S4: the launcher re-run waits for local target to be pulled, the git grant pairs switch target with pull --ff-only, and the pull command occurs 4 times |
| S5 | test/e491-target-branch.test.mjs | S5: constitution line 14 holds const.pull and the rest of the line is byte-identical |
| S6 | test/e491-target-branch.test.mjs | S6: the SOP still has 269 lines and the Stage 6 heading is unchanged |
| S7 | — (command `npm test`) | re-pins 1–10, 11 goldens, four budget caps below; the judge runs the suite |

S6 is green before the change: the shape it pins (269 lines, the Stage 6 heading) already holds, and the test
guards that the change keeps it. It is kept, not listed in the manifest.

## Open Interface Details

- Test file name: `test/e491-target-branch.test.mjs` (one file, the lane's `e<id>-<slug>` convention).
- "The SOP served by the `integrator` prompt" (S1–S4): the composed text from `buildPromptForRole` for the
  registered `integrator` prompt entry, the way `test/e494-launcher-refusal.test.mjs` and
  `test/e495-same-wave-deps.test.mjs` read it. Positive checks read that served text.
- Byte-identity, line count and the S2 no-`main` check read the content files: "unchanged" is a property of the
  file, and the served text expands `<agc install>` to this checkout's absolute path, which on some machine could
  itself contain the word `main`.
- S1's "wave and dependency sentences it ended with before": frozen as `BEFORE_STEP6`, the whole Stage 1 step 6
  line of the E495 tree (lane base `0b1e1dcd`), byte for byte. The served line must end with its
  `**Wave and dependency columns**` tail; the content line must equal `BEFORE_STEP6` with only `sop.target-line`
  inserted (one space) after the branch-naming sentence.
- S3's Work overview / Lifecycle rows: frozen before-rows, asserted equal to the before-row with only
  `pull `main`, prune` → `pull the target branch, prune` and `landed on `main` by` → `landed on the target branch by`.
- S5: content/const-15-core-tail.md line 14 frozen as before; asserted equal to it with only `const.pull` swapped.
- Titles carry no `"` or `&` (ticket `Verification:` lines S1–S6 set to them).

## Re-pins (S7) — one history comment each, no assertion change

| # | file | literal | before → after |
|---|---|---|---|
| 1 | test/e428-tracker-mirror.test.mjs | `BASE[IN_FILE].sha` | `652d0bb1…6bd0` → `156a45c9e91297c409aa061961f6be658489a4708f4b718ef8540e2730310b40` (measured on the scratch copy; equals the cut's probe) |
| 2 | test/e443b-served-text.test.mjs | `COPY.launcher` | `local `main` is pulled` → `local `<target>` is pulled` |
| 3 | test/fixtures/e466/integrator-relaunch.expected.md (+ comment above `RELAUNCH` in test/e466-integrator-sop.test.mjs) | fixture line | `local `main` is pulled` → `local `<target>` is pulled` |
| 4 | test/e472-integrator-merge.test.mjs | `NEW_STEP3`, `startsWith` prefix | `base `main`` → `base `<target>`` (OLD_STEP3, the pre-E472 line asserted absent, unchanged) |
| 5 | test/e297-main-protected-sop.test.mjs | AC7 const-15 literal; AC10 literal | `on `main` is on the base list` → `on `main` or the fan-out's target branch is on the base list`; `cannot reach `main`` → `cannot reach `<target>`` |
| 6 | test/e295-hop-cap-and-sop-halves.test.mjs | AC7 count literal | `cannot reach `main`` → `cannot reach `<target>`` (title unchanged) |
| 7 | test/e296-manifest-tier.test.mjs; test/e226-integrator-sop-portable.test.mjs | step-4 range end; e296 count literal | `5. `git switch main`` → `5. `git switch <target>``; `cannot reach `main`` → `cannot reach `<target>`` |
| 8 | test/e178a-integrator-role.test.mjs | AC13 item | `the `main..<branch>` commit list` → `the `<target>..<branch>` commit list` |
| 9 | test/e494-launcher-refusal.test.mjs (R35, R37) | `BEFORE_PREFIX` | see R37 diffs |
| 10 | test/e495-same-wave-deps.test.mjs (R36, R37) | `BEFORE_STEP6` | see R37 diffs |

`test/e336-portable-pull.test.mjs` and `test/e286-integrator-trust-and-git.test.mjs` need no change (green on
the scratch copy with the edits applied).

### R37 re-pin diffs (code-reviewer: each must equal exactly E491's Copy change)

Minimal diff of the old vs new literal value, computed by parsing both string literals:

- Re-pin 9, `BEFORE_PREFIX` (e494): length 2918 → 2922; removed `main`, added `<target>`, inside
  `…has merged and local `main` is pulled (Stage 6 step 5)…` → `…local `<target>` is pulled…`. This is
  `sop.target-rule` line 107 (cut table row 4), nothing else.
- Re-pin 10, `BEFORE_STEP6` (e495): length 1411 → 1768; nothing removed; added, right after
  `Branch naming `feat/<ticket-id>-<slug>`; the lane name resolves from the branch. `, the text
  `sop.target-line` followed by one space (`Add a `target: <branch>` line under `base:`, … show it with the
  manifest at Stage 2. `). This is `sop.target-line` (cut table row 1), nothing else.

## Goldens (S7)

Regenerated on the scratch copy (`npm run build && node scripts/capture-constitution-golden.mjs`), then in the
four `build-full-*` goldens every spelling of the scratch root (as the shell reports it, its realpath, and the
`/tmp` form) replaced with `<AGC_INSTALL_ROOT>`; copied into the worktree. 11 of 12 goldens move by exactly one
line (const-15 line 14); `skill-coordinator-monolith.txt` unchanged. A grep of `test/fixtures/compose-golden/*`
for home, system-temp or per-user cache prefixes prints nothing. On the scratch copy
`node --test test/compose-equivalence.test.mjs test/e469-install-path.test.mjs`: 19 pass, 0 fail.

## Budget caps (S7)

Re-measured on the scratch copy (`node --test test/context-budget.test.mjs`, the four failures' measured values),
equal to the cut's numbers; each assertion, title, message label and path comment moved, one history line each:

1. AC2 lean always-on: 6074 → 6082 (+8).
2. AC8 stripped design-arm constitution: 9541 → 9548 (+7) (`design-arm path` comment too).
3. AC8 teamwork coordinator bundle: 20005 → 20013 (+8).
4. AC8 non-design constitution: 7629 → 7636 (+7) (`non-design path` comment too). Design-only saving stays 1912.

The caps are raised, so they are green before the content edit as well; they are not on the manifest.

## Red Reasons

- e491 S1: Stage 1 step 6 has no `sop.target-line`.
- e491 S2: Stage 5b step 1 starts `1. `git fetch`, then on `main``; steps 3–5 name `main`.
- e491 S3: step 2 cuts from `main`; lane checks compare `main..<branch>`; `--base main`; rows say `main`.
- e491 S4: the launcher re-run waits for local `main`; the grant names `switch main`.
- e491 S5: const-15 line 14 lacks `const.pull`.
- compose-equivalence (11 goldens): the goldens carry `const.pull`; the unchanged constitution does not.
- e428 AC6, AC12: the re-pinned base sha is the post-E491 file's; the unchanged file hashes to the old one.
- e443b A2-19, e466 S8, e472 S1 / S2 / `S1, S2 in-place`, e297 AC7 / AC10, e295 AC7, e296 AC6, e226 AC-E226-5,
  e178a AC13, e494 S1, e495 S5: each re-pinned literal holds E491's Copy, which the unchanged SOP / const-15 lack.

Full list with exact names: `qa_reports/expected-red_e486-e491-target-branch.txt` (31 entries).

## Suite runs

- Scratch copy (base `55e726a2` + E491's Copy edits + `npm run build` + every test, fixture and golden of this
  commit): `npm test` — 5159 tests, 5157 pass, 0 fail, 2 skipped, exit 0. The re-pins, goldens and caps are
  consistent with the cut's Copy.
- Lane worktree, committed tree, under the lock: see the hand-off note (the only reds are the 31 manifest entries).

## CI Runnability

`npm test` runs headless with no human interaction; the new test spawns nothing and writes only a temp
workspace it removes.
