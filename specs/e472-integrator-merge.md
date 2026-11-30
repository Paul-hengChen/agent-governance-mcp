# e472-integrator-merge

## Problem Statement
The integrator's Stage 6 step 3 always runs `gh pr merge --auto --merge` after opening the wave's pull request. GitHub refuses that command with *Pull request is in clean status* when the base branch requires no check (private repositories on a free plan, any repository without a ruleset) and also when the checks have not started yet. The integrator may run no other merge command, so the wave stops. Ruling Q4 (`docs/discussions/2026-11-30-conductor-s9-findings.md`): under `waveDoneAt: "pr-open"` the integrator opens the pull request, does not turn on auto-merge and hands the merge to the human; on a *clean status* refusal it waits until the checks have started and retries once, and on a second refusal it stops and tells the human (spec-workshop point "E472 再拒即停", Approval row of the same record).

## User Stories
- As a human running a fan-out wave on a repository whose pull requests cannot auto-merge, I want the integrator under `waveDoneAt: "pr-open"` to open the pull request and hand me the merge, so that the wave is reported done instead of stopping on a refused `gh pr merge --auto`.
- As a human running a wave on a repository whose checks start late, I want a *clean status* refusal retried once after the checks have started, so that a timing race does not stop the wave, and a second refusal reaches me instead of a different merge command.

## Acceptance Criteria
Ticket: docs/tickets/E472.md

- **S1** — Under pr-open the merge goes to the human.
  proof: `node --test test/e472-integrator-merge.test.mjs` (the S1 test, qa-engineer names it)
- **S2** — A clean-status refusal is retried once after checks start.
  proof: `node --test test/e472-integrator-merge.test.mjs` (the S2 test, qa-engineer names it)

Both scenarios are read from the composed `integrator` prompt (`buildPromptForRole("skill-integrator.md", …)`), not only the raw content file.

## Copy / Strings

The only text change: `content/skill-integrator.md` Stage 6 step 3 is replaced **in place, on the same single line** (the file keeps its 269 lines). Every other line of the file is byte-unchanged — in particular the Stage 3 **Render** line (its `waveDoneAt` sentence already reports wave-done under `pr-open` after Stage 6 step 3), Stage 6 step 4 and step 7, the Permissions table and the Stage table row 6.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.s6-step3.old | ``3. `gh pr create` with base `main`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links; then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green.`` | current base text (removed) |
| sop.s6-step3.new | ``3. `gh pr create` with base `main`, head `integ/<feature>`, a title carrying the feature id, and a body free of absolute paths and internal links. Under `waveDoneAt` `merged` (`.current/.config.json`; the default), then, on that pull request, `gh pr merge --auto --merge` (never `--squash`, `--rebase`, `--admin`). The required checks run on the pull request; auto-merge lands it the moment they are green. When GitHub refuses that command with *Pull request is in clean status* (the base branch requires no check, or the checks have not started yet), wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check), then run the same `gh pr merge --auto --merge` once more; refused again → stop and tell the human, and run no other merge command. Under `waveDoneAt` `pr-open`, do not run `gh pr merge --auto`: tell the human the pull request is theirs to merge, and report wave-done once the pull request is open (**Under a conductor**, Stage 3).`` | ticket E472 S1, S2; ruling Q4 and Approval row (spec-workshop point "再拒即停") of `docs/discussions/2026-11-30-conductor-s9-findings.md` |

Served-text rules (the file ships to every adopter): the new line carries no bare ticket id (`/\bE\d{2,4}[a-z]?\b/` finds nothing) and no path that exists only in this repository (`.current/.config.json` is an adopter workspace path).

Mapping to the scenarios:
- S1 "open the pull request" → `gh pr create …` (unchanged head of the line); "not to run `gh pr merge --auto`" → `do not run `gh pr merge --auto``; "tell the human the pull request is theirs to merge" → `tell the human the pull request is theirs to merge`; "report wave-done once the pull request is open" → `report wave-done once the pull request is open`.
- S2 "wait until the pull request's checks have started and run the same command once more" → `wait until the pull request's checks have started … then run the same `gh pr merge --auto --merge` once more`; "when that is refused too, stop and tell the human, without any other merge command" → `refused again → stop and tell the human, and run no other merge command`.

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Stage 6 step 4 (*Wait for the merge*) wording, including its "auto-merge is already armed" clause for the `BEHIND` remedy; the Stage table row 6 ("auto-merge"); the Stage 3 **Render** line's `waveDoneAt` sentence (already says wave-done under `pr-open` comes after Stage 6 step 3). Forbidden reader tests pin them (`test/e296-manifest-tier.test.mjs`, `test/e226-integrator-sop-portable.test.mjs`, `test/e443b-served-text.test.mjs`).
- A wait bound for a repository whose pull request never gets any check: the ticket rules "wait until the checks have started"; no timeout is introduced.
- Constitution §6 grant text, `content/const-*.md`, `content/coord-*.md`, the conductor's wave-done fact check (`tools/conductor.ts`), `docs/config.md`.
- E473, E474, E476 (later tickets of this lane, separate cuts).

## Dependencies / Prerequisites
- E466 merged into `main` (it is: PR #231, `af8e5ccd`); this lane branches from it. E472 depends on E466 only because both change `content/skill-integrator.md`.
- No `design/e472-integrator-merge.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: external references in the ticket are the in-repo discussion record (read: Q4 and Approval rows) — no URL, no Figma, no tracker link. `external_refs` omitted (zero external hits).
- Question Batch: zero clarifications.

### Test pins, goldens and budget caps this cut moves
- **Line count**: `test/e466-integrator-sop.test.mjs` pins `SOP_LINES = 269` — held (in-place single-line edit); no re-pin.
- **Pins that must stay green and are not edited** (forbidden readers): `test/e297-main-protected-sop.test.mjs` AC1 (`gh pr merge --auto --merge` inside `## Stage 6` — kept), `test/e296-manifest-tier.test.mjs` AC6 and `test/e226-integrator-sop-portable.test.mjs` AC-E226-5 (step 4 unchanged; the new text never says "cannot reach `main`" or "the repo's CI check"), `test/e407-restatement-citations.test.mjs` AC7 (Permissions unchanged), `test/e443b-served-text.test.mjs` A2-19 (Render line and step 7 unchanged).
- **Compose goldens** (`test/fixtures/compose-golden/**`): none contains the integrator SOP — no regeneration.
- **`test/context-budget.test.mjs`**: caps no integrator prompt — no cap moves.
- **Owned pins**: `test/e178a-integrator-role.test.mjs`, `test/e443a-integrator-sop.test.mjs` assert nothing on step 3 — expected unchanged. New: `test/e472-integrator-merge.test.mjs` (qa-engineer may choose another `test/e472-*.test.mjs` name).

### PM probe (base `af8e5ccd`, before any change)
`node scripts/test-lock.mjs -- npm test` → exit 0; `# tests 5056`, `# pass 5053`, `# fail 0`, `# skipped 3`. Red test files: none. Expected red after the build: none beyond the new `test/e472-*` tests turning green.

## Allowed files
`content/skill-integrator.md`, `test/e472-*.test.mjs` (new), and — only if the full suite shows a red reader — `test/e178a-integrator-role.test.mjs`, `test/e443a-integrator-sop.test.mjs`, `test/e466-*.test.mjs`, `test/fixtures/compose-golden/**`, `test/context-budget.test.mjs`. Bookkeeping: `specs/e472-*.md`, `.current/e472/**`, `qa_reports/`, `review_reports/`.

## Gate Summary

Visual State-Count Split, Geometric-Density Split — not triggered (no design). Parallel-Lane Cut — not applicable (one ticket of a batch lane). Scope Decision — single-feature. Resource Audit — zero external refs. Question Batch — zero. Ambiguity — none. Cut-Approval — manifest tier (`specs/fanout-conductor-s9.md`, e472 `approval` column empty), coordinator attests.

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E472 | Integrator Stage 6 step 3: `gh pr merge --auto --merge` only under `waveDoneAt` `merged`; a *clean status* refusal is retried once after the checks start, a second refusal stops and tells the human; under `pr-open` no auto-merge, the human merges, wave-done once the pull request is open (S1, S2) | E466 | 2 | `content/skill-integrator.md`, `test/e472-*.test.mjs` | — |

## Tasks

- `T-E472-01` qa-engineer — S1, S2 tests on the composed `integrator` prompt in `test/e472-*.test.mjs` (byte-pin `sop.s6-step3.new` once, `sop.s6-step3.old` gone, line count 269, no bare ticket id in the line) + `qa_reports/expected-red_e472-integrator-merge.txt`.
- `T-E472-02` sr-engineer — S1: replace Stage 6 step 3 in place with `sop.s6-step3.new` minus its *clean status* sentence (the `merged` / `pr-open` split and the hand-to-human clause); same line, 269 lines kept.
- `T-E472-03` sr-engineer — S2: insert the *clean status* sentence (wait for checks, retry once, second refusal stops and tells the human, no other merge command) so the line equals `sop.s6-step3.new` byte-exact; run the full suite; touch nothing outside the allowed files.
