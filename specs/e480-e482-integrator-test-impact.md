# e480-e482-integrator-test-impact

## Problem Statement
In Stage 1 the integrator finds each ticket's file surface by grepping the paths the ticket names (`content/skill-integrator.md` Stage 1 step 1, `:89`), and in practice builds the manifest's reader-test table the same way. Tests that compare a whole output (a frozen hash, a golden fixture, a byte-for-byte parity) never contain the changed string, so the grep misses them. On 2026-11-30 this stopped lanes twice after approval (the conductor SOP fixture for E474/E476, commit `0975e136`; the frozen integrator SOP hash in `test/e428-tracker-mirror.test.mjs` for E472–E474, commit `ff728afb`). Ruling Q22 (`docs/discussions/2026-11-30-spec-workshop-ticket-review.md`, replacing Q12) gives the integrator's Stage 1 the same test-impact method ruling Q5 gave spec-workshop step 2 (E480).

## User Stories
- As a human approving a fan-out manifest, I want the integrator to have found every test that compares a changed output whole and checked it is in the ticket's allowed paths, so that no batch lane stops after approval on a red test outside its allowed paths.
- As a ticket author (spec-workshop or PM), I want a missing allowed path sent back to me before Stage 2, so that the ticket stays the one contract and the integrator never edits it.

## Acceptance Criteria
Ticket: docs/tickets/E482.md

- **S1** — Stage 1 finds the tests that compare a changed output whole.
  proof: `node --test test/e482-*.test.mjs` (the S1 test, qa-engineer names it)
- **S2** — Existing guarantees still hold.
  proof: `node scripts/test-lock.mjs -- npm test` exits 0, and the only edit to a pre-existing test is the `test/e428-tracker-mirror.test.mjs` re-pin listed under *Test pins, goldens and budget caps this cut moves*.

S1 is read from the composed `integrator` prompt (`buildPromptForRole("skill-integrator.md", …)`, as `test/e428-tracker-mirror.test.mjs` `servedIntegrator()` builds it), not only the raw content file; the integrator is prompt-only (not a `tw_switch_role` role), so there is no `tw_switch_role` path to read. Composed text replaces `<agc install>` with the real install root; a test comparing composed text against the Copy fills the placeholder the same way first (E469 stand-in convention). Placement contract (ticket Context): the three new sentences follow `in.s1.anchor` on Stage 1 step 1's own line, joined by one space; no line is added or removed (the file stays 269 lines — `test/e466-integrator-sop.test.mjs`, `test/e473-close-before-finish.test.mjs` and `test/e474-question-relay.test.mjs` freeze that count); Stage 1 keeps exactly six numbered steps, and step 4 stays byte-identical.

## Copy / Strings

Every new string is served text (`content/**` ships to every adopter): it names no repository-only path and no bare ticket id. Wording follows E480's spec-workshop step 2 sentences (`sw.s2.callers`, `sw.s2.run` in `specs/e480-spec-workshop-sourcing.md`), widened to the ticket's S1: files as well as functions, "read it", "frozen hash", and "check" (the integrator checks allowed paths; it never lists paths into a ticket).

| string id | exact text (quote verbatim) | source |
|---|---|---|
| in.s1.anchor | ``1. **Full file surface per ticket**: read the ticket, grep the paths it names, read import relations when unsure. "Looks unrelated" does not count (§7 read before write).`` | current base text, Stage 1 step 1 (kept; the three inserts follow it on the same line) |
| in.s1.find | ``For each file a ticket changes, find the tests that read it or call the function that serves it, mark the ones that compare the whole output (equality, deep equality, golden file, parity or a frozen hash), and check that each marked test is in the ticket's allowed paths; a grep for the changed string alone does not complete this check.`` | ticket E482 S1 (bullets 1–4); rulings Q22, Q5 |
| in.s1.run | ``With a ready diff, run the tests and take the failure list as the answer.`` | ticket E482 S1 (bullet 5); rulings Q22, Q5; byte-identical to E480's `sw.s2.run` |
| in.s1.back | ``A marked test missing from the allowed paths goes back to the ticket's author before Stage 2, as in step 4: you never edit the ticket yourself.`` | ticket E482 S1 (bullet 6) and Context ("goes back the way step 4 already says"); step 4's `you never edit a ticket yourself` |

Resulting step 1 line (one line): `in.s1.anchor` + ` ` + `in.s1.find` + ` ` + `in.s1.run` + ` ` + `in.s1.back`. Every other line of the SOP stays byte-identical.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The spec-workshop side of the same rule (E480, already PASSed on this branch).
- Any change to `scripts/fanout.mjs` (the fan-out checker) or the manifest format; the reader-test table stays a free-form manifest note.
- Compose goldens (`test/fixtures/compose-golden/**`): none contains the integrator SOP — no regeneration.
- `test/context-budget.test.mjs`: it has no integrator SOP cap (its per-skill caps are pm, spec-workshop, sr-engineer; its partial-expansion loops cover architect, pm, design-auditor, researcher, sr-engineer) — not touched, and the probe keeps it green.
- Release bookkeeping (version bump, CHANGELOG, backlog done-mark): integrator / release-engineer after PASS.

## Dependencies / Prerequisites
- Base: lane HEAD `06b68d34` (E480 PASS, E481 PASS on `feat/e480-ticket-review`); the e428 integrator hash re-pin is relative to this tree.
- No `design/e480-e482-integrator-test-impact.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: every reference is in-repo (the discussion record, rulings Q5/Q12/Q22, commits `0975e136` / `ff728afb`, `specs/fanout-conductor-s9.md:25`) — no URL, no Figma, no tracker link. `external_refs` omitted.
- Question Batch: zero clarifications; every rule is fixed by the ticket and the rulings.

### Test pins, goldens and budget caps this cut moves
The one manifest-listed reader (fan-out manifest *讀者測試* row E482). The re-pin is qa-engineer's (T-E482-02) and leaves one history comment line (E443a–E474 precedent in the same `BASE` block).
- **`test/e428-tracker-mirror.test.mjs`** AC6 (`:397`, `baseOf(IN_FILE)` at `:410`) and AC12 (`:559`, `baseOf(rel)` at `:564`): `BASE[IN_FILE].sha` `5e573e60cb83e0934d3d06060ddfcf9fbbc577f96c857cec6d543a9e176386b0` → `5b43f2d9e32ebdcd5a27f36c13b122c94f8f193dadec8b4b4e2757ff9e15c9bd` (measured by the probe: the current SOP with this Copy applied, C-IN1 removed). Comment, appended after the E474 line: `// Re-pinned by E482 (specs/e480-e482-integrator-test-impact.md): the base now includes that ticket's Stage 1 step 1 test-impact sentences; was 5e573e60cb83e0934d3d06060ddfcf9fbbc577f96c857cec6d543a9e176386b0.` After the re-pin the new sentences sit in the base, so AC12 no longer scans them; the new `test/e482-*` test scans them instead (below).
- **New**: `test/e482-*.test.mjs` (qa-engineer names it) — S1 on the composed `integrator` prompt (each of `in.s1.find`, `in.s1.run`, `in.s1.back` present once, in that order, on Stage 1 step 1's line right after `in.s1.anchor`); Stage 1 has six numbered steps and step 4 is unchanged; the SOP is 269 lines; a served-text scan of the three new sentences: no repo-only path (the `REPO_ONLY` patterns of `test/e423-spec-workshop.test.mjs` AC11), no bare ticket id (`/\bE\d{3}\b/`), no URL.
- **Whole-output comparers of the integrator SOP, searched beyond grep** (the method this ticket adds, applied to itself): every test file that reads `content/skill-integrator.md`, the composed `integrator` prompt (`PROMPT_REGISTRY` / `buildPromptForRole`) or `prompts/integrator` (44 files) was checked for `createHash`, `deepEqual`/`equal` on whole text or line arrays, fixtures and goldens. Results: the only hash of the SOP is `test/e428-tracker-mirror.test.mjs`; `test/e284-fanout-handoff.test.mjs:599` and `test/e425-stop-ticket-batch.test.mjs:174` hash temporary-directory files, not the SOP; `test/fixtures/**` holds no integrator SOP golden (`test/fixtures/e466/integrator-relaunch.expected.md` is one Stage 3 sentence, compared by substring); `test/e469-install-path.test.mjs:149` builds the integrator prompt in a copy and checks its install path, not fixed text; `test/e178a-integrator-role.test.mjs` `FROZEN_FIRST_11_PROMPTS` pins registry entries (name, description), not SOP text; `tw_switch_role` does not serve the integrator. Three tests freeze the SOP line count at 269 (`test/e466-integrator-sop.test.mjs:32`, `test/e473-close-before-finish.test.mjs:51`, `test/e474-question-relay.test.mjs:57`) — the in-place insert keeps them green, which is why the Copy goes on step 1's own line.

### PM probe
Lane HEAD `06b68d34`. Temporary edit of `content/skill-integrator.md` with exactly this Copy (in place on line 89), then `node scripts/test-lock.mjs -- npm test` → exit 1; `# tests 5093`, `# pass 5088`, `# fail 2`, `# skipped 3`. The file was restored with Edit afterwards (sha256 `28eb2753…8c80` before and after, identical to HEAD; `git status` shows only the pre-existing `.current/e480/` bookkeeping).

| file | failing test (line) | cause | reader |
|---|---|---|---|
| `test/e428-tracker-mirror.test.mjs` | AC6 (`:397`), AC12 (`:559`) | `baseOf(IN_FILE)` sha `5b43f2d9…c9bd` ≠ pinned `5e573e60…386b0` | manifest-listed |

New findings: none. No test outside E482's allowed paths went red, and nothing in the manifest's 禁止 column went red.

## Allowed files
`content/skill-integrator.md` (Stage 1 step 1 line only), `test/e428-tracker-mirror.test.mjs` (`BASE[IN_FILE].sha` + re-pin comment only), `test/e482-*.test.mjs` (new). No `dist/` change (content is read at run time). Bookkeeping: `specs/e480-*.md`, `.current/e480/**`, `qa_reports/`, `review_reports/`, and `docs/tickets/E482.md` as implicit lane bookkeeping (`status:`, `Verification:`, `## Added during build`).

## Gate Summary

Visual State-Count Split, Geometric-Density Split — not triggered (no design). Parallel-Lane Cut — not applicable (last ticket of a serial batch lane). Scope Decision — single-feature. Resource Audit — zero external refs. Question Batch — zero questions. Ambiguity — none. Cut-Approval — no option choice and no needs-human-ruling item; approval by the Constitution §3.1 manifest tier after the integrator's pre-review.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E482 | integrator SOP Stage 1 step 1: for each changed file, find the tests that read it or call the function that serves it, mark whole-output comparers (equality, deep equality, golden, parity, frozen hash), check each is in the ticket's allowed paths, a string grep alone does not complete it, run the tests on a ready diff, and send a missing path back to the ticket's author before Stage 2 (S1); re-pin the e428 integrator SOP hash (S2) | E481 | 3 | `content/skill-integrator.md`, `test/e428-tracker-mirror.test.mjs`, `test/e482-*.test.mjs` | — |

## Tasks

- `T-E482-01` qa-engineer — S1 test in `test/e482-*.test.mjs` (composed `integrator` prompt, placement contract, six Stage 1 steps, step 4 unchanged, 269 lines, served-text scan) + `qa_reports/expected-red_e480-e482-integrator-test-impact.txt`.
- `T-E482-02` qa-engineer — S2 re-pin: e428 `BASE[IN_FILE].sha` → `5b43f2d9…c9bd` with its history comment.
- `T-E482-03` sr-engineer — S1: append `in.s1.find`, `in.s1.run`, `in.s1.back` to Stage 1 step 1's line in place.
- `T-E482-04` sr-engineer — S2: full suite `node scripts/test-lock.mjs -- npm test` green; no file outside the allowed files changed; a red outside the re-pinned reader means change the wording, not the test.
