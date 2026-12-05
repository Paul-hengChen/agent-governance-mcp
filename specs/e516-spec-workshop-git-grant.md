# e516-spec-workshop-git-grant

## Problem Statement
The spec-workshop SOP tells the role to commit the discussion record and the ticket files after the approval row
is written, through a branch and a pull request where the main branch is protected. Constitution section 6 grants
the branch and pull-request commands only to the integrator, `release-engineer` (`release/*`) and the coordinator
(`docs/*`), so spec-workshop stops after every approval and waits for a second go-ahead from the human. This
feature gives spec-workshop the coordinator's `docs/*` namespace on the same terms and rewrites the SOP's last
Outputs bullet so the role opens the branch, commits, pushes, opens the pull request and turns on auto-merge itself,
under the preconditions the rulings set.

## User Stories
- As the human running spec-workshop, I want the approval I give in the session to be the only consent the commit,
  branch and pull request need, so that the run does not stop for a second go-ahead.
- As a maintainer of an adopter workspace, I want the served spec-workshop SOP to name only generic commands and
  configuration keys, so that it works in my repository and on my pull-request host.

## Acceptance Criteria
Ticket: docs/tickets/E516.md

Scenarios: S1, S2, S3, S4, S5 (the ticket's `## Added during build` section is empty at the cut).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| const.sw-namespace | `; `spec-workshop` shares the `docs/*` namespace on the same terms; every other role stays on the base list.` (replaces the clause `; every other role stays on the base list.` at the end of the `Two namespaces sit beside it:` sentence on line 15 of `content/const-15-core-tail.md`; the rest of that line is unchanged) | docs/tickets/E516.md, *Copy / Strings* (rulings R1 of docs/discussions/2026-12-06-spec-workshop-git-grant.md) |
| sop.sw-outputs-last | ``- After the approval row is written, commit the record and the ticket files together per the repository's commit rules, so the commit can be cited. Where the main branch is protected, do it without asking again — the approval is the human's consent — but only from `main` brought up to date with `git -c pull.rebase=false pull --ff-only`; on any other branch, ask the human. Then `git switch -c docs/<YYYY-MM-DD>-<topic>`, named after the record's file, commit, push and, when the pull-request host is `github` (`prHost` in `.current/.config.json`, else the origin URL), run `gh pr create` and `gh pr merge --auto --merge`; on any other host, or when auto-merge is unavailable, ask the human to open or merge the pull request. Then `git switch main`. At the start of a later run, after pulling `main` with the same command, delete with `git branch -d` each local `docs/*` branch named after a discussion record that is on `main`.`` (replaces line 34 of `content/skill-spec-workshop.md`, the last Outputs bullet) | docs/tickets/E516.md, *Copy / Strings* (rulings R2, R3, R6) |

The ticket file is the byte-exact source for both strings; copy them from it, not from this table.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The coordinator's and `release-engineer`'s grants (ticket *Out of scope*).
- Commands for pull-request hosts other than `gh` (R3).
- Any change to the integrator SOP.
- Any `dist/` change: `content/*.md` is read at run time from `content/` (`prompts/build.ts`, `tools/role.ts`
  `CONTENT_DIR`); nothing under `dist/` copies it, and `npm run build` on this base leaves `dist/` unchanged
  (checked at the cut: `git status` clean after the build). Not a stop condition.
- `test/e297-main-protected-sop.test.mjs`: owned by the lane but not written; the new wording keeps the substrings
  it checks at `:105-106` (probe: green).

## Dependencies / Prerequisites
None blocking (manifest row e516: depends on nothing, wave 2). No `design/` file: mode = no-design, so Visual
Structural Assertions are omitted and the Scope Decision Gate is not armed (scope_decision recorded anyway).

Resource audit: the ticket and the rulings cite only repository paths; no URL, design file or tracker item. No
`external_refs`.

### Line numbers verified on this base (e6918d5b)
Every line the ticket's Context cites was re-read at e6918d5b and still matches:
- `content/const-15-core-tail.md:15`: the namespace sentence, ending `; every other role stays on the base list.`
- `content/skill-spec-workshop.md:34`: the last Outputs bullet.
- `content/coord-03-core-fallback.md:59`: the integration-branch bookkeeping rule.
- `test/e178a-integrator-role.test.mjs:255-261` (whole-sentence `includes`, the sentence literal at `:257`) and
  `:275-277` (the `Two namespaces sit beside it` count).
- `test/e492-stage6-any-host.test.mjs:186-192` (S4; `BEFORE_CONST15` at `:59`, `TWO_NAMESPACES` at `:61`).
- `test/e297-main-protected-sop.test.mjs:105-106`.
- `test/e428-tracker-mirror.test.mjs:143-144` (`BASE_SW_OUTPUTS_LAST`), `:173` (the `SW_FILE` sha), `:552` (AC12
  added-text scan).
- `test/e445-spec-workshop-questioning.test.mjs:63` and `test/e462-stale-comments-wording.test.mjs:185` (the
  frozen-SOP line).
- `test/e423-spec-workshop.test.mjs:231-241` (`REPO_ONLY` patterns S4 reuses).
- `test/context-budget.test.mjs`: AC2 lean `:209`, AC21 spec-workshop `:524`, AC8 design-arm `:619`, AC8 teamwork
  `:660`, AC8 non-design `:999`.

### PM probe (full suite with both Copy strings applied, scratch copy of e6918d5b)
`node --test test/*.test.mjs`: 5228 tests, 30 red. 22 are the expected readers of the ticket's test-impact list;
the other 8 (`agc-adapters`, `check-md-tables` x2, `e234-hygiene-scan`, `e258b-comment-scan`,
`e295-hop-cap-and-sop-halves`, `e299-check-bookkeeping`, `release-staging`) were red only because the scratch copy
was not a git repository; re-run with a git repository and the change applied, all 269 tests in those 7 files pass.
No newly found reader; no forbidden file goes red.

| red test (file) | reader in the ticket's list? |
|---|---|
| `compose-equivalence.test.mjs`, 11 golden-equality tests (all but `skill-coordinator-monolith.txt`) | yes (goldens) |
| `context-budget.test.mjs` AC2 lean, AC8 design-arm, AC8 teamwork, AC8 non-design, AC21 spec-workshop | yes |
| `e178a-integrator-role.test.mjs` AC6 (`:257` sentence) | yes |
| `e492-stage6-any-host.test.mjs` S4 (`:191-192`) | yes |
| `e428-tracker-mirror.test.mjs` AC1 (`:249` uses `BASE_SW_OUTPUTS_LAST`, and the `:173` hash) and AC12 (same hash) | yes |
| `e445-spec-workshop-questioning.test.mjs` AC10 (`:63`) | yes |
| `e462-stale-comments-wording.test.mjs` AC6 (`:185`) | yes |

Probe measurements with both strings applied (chars/4 estimator), each the new zero-headroom cap:

| cap | line | was | measured | delta |
|---|---|---|---|---|
| AC2 lean always-on | `:209` | 6111 | 6127 | +16 |
| AC21 skill-spec-workshop | `:524` | 2172 | 2352 | +180 |
| AC8 design-arm constitution | `:619` | 9577 | 9594 | +17 |
| AC8 teamwork bundle | `:660` | 20042 | 20058 | +16 |
| AC8 non-design constitution | `:999` | 7665 | 7682 | +17 |

No other cap moved (the design-only saving and the ~1830 design-vs-non-design gap stay green).

### Test-impact plan (all on the qa-engineer side; sr-engineer edits only the two content files)
1. **Goldens (S2)**: regenerate with `npm run build && node scripts/capture-constitution-golden.mjs` over a tree
   that carries both Copy strings (the worktree after the content edit, or a scratch copy with them applied). The
   capture script writes the install root expanded; in the four `build-full-*` goldens replace every spelling of
   the root (the path as the shell reports it and its `realpath`) with the stand-in `<AGC_INSTALL_ROOT>`, as the
   E491 recapture did (`test/compose-equivalence.test.mjs` `AGC_INSTALL_STAND_IN`). Then a grep of
   `test/fixtures/compose-golden/*` for a home, system-temp or per-user cache prefix prints nothing. Probe: 11
   goldens each move by exactly one line (const-15 line 15), `skill-coordinator-monolith.txt` unchanged;
   `node --test test/compose-equivalence.test.mjs test/e469-install-path.test.mjs` green (19/19).
2. **Caps (S5)**: the five assertions and test titles above set to the measured value, zero headroom, each with one
   history comment line in the file's existing form, e.g. `// E516 re-baseline: const-15 section 6 names
   spec-workshop in the docs/* namespace, +16 ~tok (measured 6127); was 6111, zero headroom.` (AC21: the SOP's last
   Outputs bullet). Re-measure on the final tree; if a value differs from the probe, the re-measured value wins.
3. **`test/e178a-integrator-role.test.mjs:257`**: the whole-sentence literal gains the clause; `:275-277` unchanged.
4. **`test/e492-stage6-any-host.test.mjs:186-192`**: S4 keeps its intent (only E492's integrator clause changed
   against its frozen `BEFORE_CONST15`). Re-pin within the file, e.g. by swapping the E516 clause back to
   `; every other role stays on the base list.` in the current line before the `:191-192` comparisons, with a
   one-line re-pin comment naming E516; `BEFORE_CONST15` stays the historical fixture.
5. **`test/e428-tracker-mirror.test.mjs`**: `BASE_SW_OUTPUTS_LAST` (`:143-144`) becomes the new line 34, and the
   `SW_FILE` sha at `:173` is re-taken over a base that already holds the new line 34, with a fourth `Re-pinned by
   E516` history comment above it. Probe value: `24dc09533565e51b0ce6f69ce2dce6fee028c0a9561bda0cb47b5171056658fc`
   (was `731d0f126d1fcd13c4fc246be348cc402771995f87cef5ab30a7df308d68807d`); with both changes the file is 13/13
   green, and the AC12 scan (`:552`) does not read line 34 (otherwise it fails on its `/`, `.current` and host
   name). Recompute on the final tree.
6. **`test/e445-spec-workshop-questioning.test.mjs:63`** and **`test/e462-stale-comments-wording.test.mjs:185`**:
   the frozen-SOP line becomes the new line 34, byte for byte, with a re-pin comment.
7. **New `test/e516-*.test.mjs`** (S1–S5), named so `scripts/check-scenario-tests.mjs` finds each scenario. Later
   lanes edit the same files (E514 adds a const-15 section 6 bullet after the `**Tool-internal ops**` sub-bullet
   and regenerates goldens and caps; E499 regenerates goldens and caps; E513/E505/E499/E506/E508 re-pin
   `test/e428-tracker-mirror.test.mjs`), and none of them owns `test/e516-*.test.mjs`. So the new tests must not
   pin a line number, a whole-file or whole-golden hash, a cap value or a full pre-change golden: find the const-15
   line by its `Two namespaces sit beside it:` anchor, compare only that line (S1, clause swapped back against a
   frozen pre-ticket copy of that one line) and the spec-workshop Outputs section (S3, frozen pre-ticket copy of the
   section with the last bullet swapped back), check S2 per golden by clause presence and old-clause absence (the
   byte equality itself is `compose-equivalence`'s), check S4 on the served `spec-workshop` prompt with the
   `test/e423-spec-workshop.test.mjs:231-241` patterns plus a bare-ticket-id and gate-code check, and check S5 by
   running the measurement against the caps, not by freezing the numbers a second time.
8. Expected-red manifest `qa_reports/expected-red_e516-spec-workshop-git-grant.txt`: the new e516 tests plus every
   re-pinned test above (red on the base content, green after T-E516-03/04).

### Lane notes (from the manifest's *交給 lane 的 PM*)
- v5 chain: qa-engineer → sr-engineer → code-reviewer (PASS, `tw_complete_task`); no architect (two content files,
  no module or data model).
- Full suite always as `node scripts/test-lock.mjs -- npm test`.
- No `git commit --amend`; before handing off, grep evidence files for absolute paths and run
  `node --test test/e234-hygiene-scan.test.mjs` on the final HEAD; run `node scripts/lane-status.mjs --lanes e516`
  and check the last PASS evidence `covers:` lists every completed task id.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E516-01 | qa-engineer: write S1–S5 as new tests in `test/e516-*.test.mjs` (anchor-based, no line number / whole-file hash / cap / full-golden pin) and list them in the expected-red manifest | none | 1 | `test/e516-*.test.mjs` | — |
| T-E516-02a | qa-engineer: re-pin the five reader tests (e178a `:257`, e492 S4 `:186-192`, e428 `:143-144` + `:173` hash over the new-line-34 base, e445 `:63`, e462 `:185`); add them to the expected-red manifest | T-E516-01 | 5 | `test/e178a-integrator-role.test.mjs`, `test/e492-stage6-any-host.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e445-spec-workshop-questioning.test.mjs`, `test/e462-stale-comments-wording.test.mjs` | — |
| T-E516-02b | qa-engineer: regenerate the 11 goldens (regenerated output) with the `<AGC_INSTALL_ROOT>` stand-in and set the five caps in `test/context-budget.test.mjs` to the re-measured size with zero headroom; add them to the expected-red manifest | T-E516-01 | 12 (11 regenerated) | `test/fixtures/compose-golden/*`, `test/context-budget.test.mjs` | — |
| T-E516-03 | sr-engineer: const-15 line 15, replace the clause with const.sw-namespace (S1, S2; S5 constitution caps) | T-E516-02a, T-E516-02b | 1 | `content/const-15-core-tail.md` | — |
| T-E516-04 | sr-engineer: skill-spec-workshop line 34, replace the last Outputs bullet with sop.sw-outputs-last (S3, S4; S5 AC21 cap) | T-E516-02a, T-E516-02b | 1 | `content/skill-spec-workshop.md` | —
