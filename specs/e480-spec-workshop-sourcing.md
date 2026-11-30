# e480-spec-workshop-sourcing

## Problem Statement
E478 stopped mid-wave and needed a human ruling: the spec-workshop run that cut it grepped the tests for the changed string, but two tests compare the whole `tw_switch_role` output byte for byte against an expected value rebuilt from the compose pipeline, so the grep missed them; the discussion record also stated, with no source, that the ticket did not change served text. Separately, fan-out wave tables were rejected by the fan-out checker after approval twice in one day because nobody ran that checker before approval. Rulings Q4, Q5, Q3 and Q21 (`docs/discussions/2026-11-30-spec-workshop-ticket-review.md`) add three rules to the spec-workshop SOP (`content/skill-spec-workshop.md`): every current-state fact in a question carries a source (step 4), a changed output means finding the tests that compare it whole (step 2, and the short form), and the outputs pass the checkers their next reader runs before approval (step 5).

## User Stories
- As a human running a spec-workshop, I want every current-state fact in a question, recommendation or example to carry a `file:line` or a command that was run, so that I rule on checked facts, not guesses.
- As an integrator taking approved tickets, I want each ticket's allowed paths to already list every test that compares a changed output whole, so that a batch lane does not stop mid-wave on a red test outside its allowed paths.
- As a human approving a wave, I want the ticket files and the wave table to have passed the ticket checker and the fan-out wave checker before I am asked, so that an approved table is never rejected afterwards.

## Acceptance Criteria
Ticket: docs/tickets/E480.md

- **S1** — Every fact in a question has a source.
  proof: `node --test test/e480-*.test.mjs` (the S1 test, qa-engineer names it)
- **S2** — A changed output means finding the tests that compare it whole.
  proof: `node --test test/e480-*.test.mjs` (the S2 test, qa-engineer names it)
- **S3** — The short form does the same check.
  proof: `node --test test/e480-*.test.mjs` (the S3 test, qa-engineer names it)
- **S4** — Existing guarantees still hold.
  proof: `node scripts/test-lock.mjs -- npm test` exits 0, and the only edits to pre-existing tests are the re-pins listed under *Test pins, goldens and budget caps this cut moves*.
- **S5** — Outputs pass the checkers their next reader runs.
  proof: `node --test test/e480-*.test.mjs` (the S5 test, qa-engineer names it)

S1, S2, S3 and S5 are read from the composed `spec-workshop` prompt (`buildPromptForRole("skill-spec-workshop.md", …)`, as `test/e445-spec-workshop-questioning.test.mjs` builds `SW_BUNDLE`), not only the raw content file. Composed prompts replace the placeholder `<agc install>` with the real install root; a test comparing composed text against the Copy below fills the placeholder the same way first (the E469 stand-in convention, as `test/e428-tracker-mirror.test.mjs` `served()` does). Placement contract (from the ticket Context): S2's sentences follow step 2's lookup sentence; S1's sentences sit inside step 4 without moving any existing step 4 sentence, and step 4 still ends with the `needs prototype` sentence; S5's sentence sits in step 5 directly before step 5's closing sentence (`sw.pushback`, which stays last); the SOP keeps exactly six numbered steps.

## Copy / Strings

Every new string is served text (`content/**` ships to every adopter): it names no repository-only path and no bare ticket id; the two checkers are named by their `<agc install>/scripts/` path. Each insert joins its line after one space; no line is added or removed.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sw.s2.anchor | ``Keep this survey short; send any deeper fact lookup to a subagent that runs while you ask, and hold back only the questions that depend on its answer.`` | current base text, end of step 2 (kept; the S2 inserts follow it) |
| sw.s2.callers | ``When a ticket changes what a function returns or serves, find that function's callers in the tests, mark the ones that compare the whole output (equality, deep equality, golden file or parity), and list all of them in the ticket's allowed paths; a grep for the changed string alone does not complete this check.`` | ticket E480 S2 (bullets 1–4); ruling Q5 |
| sw.s2.run | ``With a ready diff, run the tests and take the failure list as the answer.`` | ticket E480 S2 (bullet 5); ruling Q5 |
| sw.s1.anchor | ``The human may answer by number.`` | current base text, step 4 (kept; `sw.s1.source` follows it, before `Address every question to the operator …`) |
| sw.s1.source | ``Each current-state fact in a question, its recommendation or its example carries a `file:line` or a command that was run; a fact with no source is looked up before it goes into a question, never guessed.`` | ticket E480 S1 (bullets 1–2); ruling Q4 |
| sw.s1.scope.anchor | ``When an answer shows an earlier ruling should change, reopen that question in the next batch.`` | current base text, step 4 (kept; `sw.s1.scope` follows it, before the `needs prototype` sentences) |
| sw.s1.scope | ``When a ruling widens the scope, check the new scope again before the next batch.`` | ticket E480 S1 (bullet 3); ruling Q4 |
| sw.s5.anchor | ``Each divergence between a Figma file and a prototype is a conflict.`` | current base text, step 5 (kept; `sw.s5.checkers` follows it, and `Before asking for approval, if the human accepted every recommendation unchanged, …` stays the closing sentence) |
| sw.s5.checkers | ``Before asking for approval, run every checker the next reader of your outputs runs and take its result as the answer: `node <agc install>/scripts/check-tickets.mjs <ticket files>` on the ticket files and `node <agc install>/scripts/fanout.mjs waves <manifest> <wave-table file>` on the wave table, with a trial manifest when none exists; a trial manifest is scratch work, never committed.`` | ticket E480 S5; ruling Q21; command forms from `scripts/check-tickets.mjs:5` (usage comment) and `node scripts/fanout.mjs` usage line `waves <manifest> <wave-table>`, the `<wave-table file>` spelling already served in `content/skill-integrator.md` |
| sw.short.was | ``For a small, clear tracker item: read it, check the code, write its scenarios and their verifications, ask for one confirmation, then write the ticket file.`` | current base text, `## Short form` first sentence (replaced by `sw.short`) |
| sw.short | ``For a small, clear tracker item: read it, check the code, find the tests that compare any output it changes as step 2 requires, write its scenarios and their verifications, ask for one confirmation, then write the ticket file.`` | ticket E480 S3; ruling Q3 |

The rest of `## Short form` (`The short form writes no wave table. Anything unclear, …`) and every other line of the SOP stay byte-identical.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The independent ticket reviewer (E481) and the integrator's own test-impact table (E482, ruling Q22) — the next two tickets of this lane, separate cuts.
- Adding the S5 checker run to the short form: the ticket's S3 requires only the S2 check there (ruling Q3); the short form writes no wave table.
- Any change to `scripts/check-tickets.mjs`, `scripts/fanout.mjs` or the ticket format.
- Compose goldens (`test/fixtures/compose-golden/**`): none contains the spec-workshop SOP — no regeneration.
- Release bookkeeping (version bump, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites
- Base `26c07934` (PR #242) holds E466, E472–E474, E476, E478, E479, all merged.
- No `design/e480-spec-workshop-sourcing.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: the ticket's references are in-repo (the discussion record, rulings Q3/Q4/Q5/Q21, the conductor-s9 record) — no URL, no Figma, no tracker link. `external_refs` omitted (zero external hits).
- Question Batch: zero clarifications; every rule is fixed by the ticket and the rulings.
- Fan-out manifest `specs/fanout-e480.md` is on branch `origin/docs/2026-11-30-fanout-e480`, not this lane branch; the `check --cut` run below used a copy in a scratch directory.

### Test pins, goldens and budget caps this cut moves
All four are manifest-listed readers (fan-out manifest *讀者測試* row E480, from the discussion record *Q17 重跑*). Re-pins are qa-engineer's (T-E480-02); each leaves one history comment line (E445 / E428 precedent).
- **`test/context-budget.test.mjs`** AC21 (`:505`): cap `1663` → measured `1946` ~tok (+283) with the Copy applied. Comment: `// E480 re-baseline: sourced facts (step 4), whole-output test impact (step 2, short form), downstream checkers (step 5), +283 ~tok (measured 1946); was 1663, zero headroom.` and the assertion message names `E480 re-baseline`.
- **`test/e428-tracker-mirror.test.mjs`** AC1 (`:253`) and AC12 (`:557`), both via `baseOf(SW_FILE)`: `BASE[SW_FILE].sha` `e8f7ee8c360cc9686e850a1b3c8f3debbe12512a87aee5e836c6d6174f8e08b9` → `918c33cb3d72ae3f6823b357c7678fa9714dcb5ec8995f95b04166296282f600` (measured by the probe: the current SOP with this Copy applied, C-SW2 removed, C-SW1 swapped back). Comment: `// Re-pinned by E480 (specs/e480-spec-workshop-sourcing.md): the base now includes that ticket's step 2, step 4, step 5 and short-form sentences; was e8f7ee8c360cc9686e850a1b3c8f3debbe12512a87aee5e836c6d6174f8e08b9.` The S1–S5 lines then sit in the base, so AC12 does not scan them; the new `test/e480-*` test scans them instead (below).
- **`test/e445-spec-workshop-questioning.test.mjs`** AC1 (`:167`, short form byte-identical) and AC10 unchanged sections (`:256`): `BASE_SOP` short-form line becomes `sw.short` (with an `// E480 re-pin` comment). AC2–AC9 and AC10 added-lines stay green unedited (probe: green with the Copy applied — the inserts keep every adjacency and order those tests assert, and AC9's "pushback is last in step 5" holds).
- **`test/e462-stale-comments-wording.test.mjs`** AC6 (`:700`, `deepEqual` of every SOP line against `FROZEN_SW_SOP`): `FROZEN_SW_SOP` step 2, step 4, step 5 and short-form lines take this Copy (with an `// E480 re-pin` comment); AC6 `:685` / `:694` stay green unedited.
- **New**: `test/e480-*.test.mjs` (qa-engineer names it) — S1/S2/S3/S5 on the composed prompt, placement per the contract above, six numbered steps, and a served-text scan of the new sentences: no repo-only path (the `REPO_ONLY` patterns of `test/e423-spec-workshop.test.mjs` AC11), no bare ticket id (`/\bE\d{3}\b/`), no URL.
- **Checked, stays green unedited**: `test/e423-spec-workshop.test.mjs` (AC6 step units incl. `The short form writes no wave table.`, AC9, AC10, AC11 repo-only scan of the whole served SOP — `<agc install>/scripts/…` is exempt by its look-behind), `test/e453-served-text-v5.test.mjs`, `test/skill-frontmatter.test.mjs` (both read the file; probe green).

### PM probe
Lane HEAD `26c07934`. Temporary edit of `content/skill-spec-workshop.md` with exactly this Copy, then `node scripts/test-lock.mjs -- npm test` → exit 1; `# tests 5080`, `# pass 5071`, `# fail 6`, `# skipped 3`. The file was restored with Edit afterwards (sha256 `8af7c161…8799`, identical to HEAD; `git status` clean). Failures, file by file:

| file | failing test (line) | cause | reader |
|---|---|---|---|
| `test/context-budget.test.mjs` | AC21 (`:505`) | 1946 ~tok > cap 1663 | manifest-listed |
| `test/e428-tracker-mirror.test.mjs` | AC1 (`:253`), AC12 (`:557`) | `baseOf(SW_FILE)` sha mismatch | manifest-listed |
| `test/e445-spec-workshop-questioning.test.mjs` | AC1 (`:167`), AC10 unchanged sections (`:256`) | short form differs from `BASE_SOP` | manifest-listed |
| `test/e462-stale-comments-wording.test.mjs` | AC6 (`:700`) | `deepEqual` vs `FROZEN_SW_SOP` | manifest-listed |

New findings: none. No test in the manifest's 禁止 column went red. Compared with *Q17 重跑* (7 failures), `e445:216` (AC9) stays green because `sw.s5.checkers` goes before step 5's closing sentence, as the ticket Context requires.

## Allowed files
`content/skill-spec-workshop.md`, `test/context-budget.test.mjs` (AC21 cap + history comment only), `test/e428-tracker-mirror.test.mjs` (`BASE[SW_FILE].sha` + re-pin comment only), `test/e445-spec-workshop-questioning.test.mjs` (`BASE_SOP` short-form line + re-pin comment only), `test/e462-stale-comments-wording.test.mjs` (`FROZEN_SW_SOP` lines + re-pin comment only), `test/e480-*.test.mjs` (new). No `dist/` change (content is read at run time). Bookkeeping: `specs/e480-*.md`, `.current/e480/**`, `qa_reports/`, `review_reports/`, and `docs/tickets/E480.md` implicit lane bookkeeping (`status:`, `Verification:`, `## Added during build`).

## Gate Summary

Visual State-Count Split, Geometric-Density Split — not triggered (no design). Parallel-Lane Cut — not applicable (one ticket of a batch lane; E481, E482 follow serially). Scope Decision — single-feature. Resource Audit — zero external refs. Question Batch — zero questions. Ambiguity — none. Cut-Approval — no option choice and no needs-human-ruling item; approval by the Constitution §3.1 manifest tier after the integrator's pre-review.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E480 | spec-workshop SOP: every current-state fact in a question carries a `file:line` or a run command, and a widened scope is checked again (step 4, S1); a changed output means finding the tests that compare it whole and listing them in allowed paths, with a real test run on a ready diff (step 2, S2) and in the short form (S3); before approval, run the ticket checker and the fan-out wave checker (trial manifest, never committed) (step 5, S5); re-pin the four reader tests (S4) | E466, E472, E473, E474, E476, E478, E479 | 6 | `content/skill-spec-workshop.md`, `test/context-budget.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e445-spec-workshop-questioning.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/e480-*.test.mjs` | — |

## Tasks

- `T-E480-01` qa-engineer — S1, S2, S3, S5 tests in `test/e480-*.test.mjs` (composed prompt, placement contract, six steps, served-text scan) + `qa_reports/expected-red_e480-spec-workshop-sourcing.txt`.
- `T-E480-02` qa-engineer — S4 re-pins: context-budget AC21 cap, e428 `BASE[SW_FILE].sha`, e445 `BASE_SOP` short form, e462 `FROZEN_SW_SOP`, each with its history comment.
- `T-E480-03` sr-engineer — S1: insert `sw.s1.source` and `sw.s1.scope` into step 4 in place.
- `T-E480-04` sr-engineer — S2 + S3: append `sw.s2.callers` and `sw.s2.run` to step 2; replace the short form's first sentence with `sw.short`.
- `T-E480-05` sr-engineer — S5: insert `sw.s5.checkers` into step 5 before its closing sentence.
- `T-E480-06` sr-engineer — S4: full suite `node scripts/test-lock.mjs -- npm test` green; no file outside the allowed files changed; reds outside the four readers mean change the wording, not the test.
