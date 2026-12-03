# e486-e496-checks-wait

Ticket E496, lane e486 (fifth of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S2) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Rulings R16, R26 and R37 of `docs/discussions/2026-11-30-conductor-launcher-precheck.md`, summarized in the ticket's Context, and the manifest's Decisions are not reopened here.

Base: HEAD `dabe8d01` (the E491 tree: E491 PASS, `review_reports/review_T-E491-03.md`). The ticket's `content/skill-integrator.md:211` predates this lane's edits; at the base, Stage 6 step 3 is still line 211 (E491 changed its base to `<target>` in place), and the wait clause occurs exactly once in the file.

## Problem Statement

When GitHub refuses `gh pr merge --auto --merge` with *Pull request is in clean status*, Stage 6 step 3 of the integrator SOP has the integrator wait until the pull request's checks have started and retry once. The wait has no limit: on a base branch that requires no check it never ends, and the conductor never receives a wave-done report. E496 inserts `sop.wait-limit` right after the wait clause, on the same line: the wait lasts at most 10 minutes; if no check has started by then, the integrator stops, tells the human the pull request has no check that starts, and runs no merge command. The limit applies to this `github` wait only (R16, R26). SOP only; no tool checks it.

## User Stories

- As a human running a conductor, I want an integrator whose pull request never starts a check to stop within 10 minutes and tell me, so that the wave does not hang silently and no wave-done report goes missing.
- As an integrator at Stage 6 step 3, I want the wait for checks to have a stated limit and a stated action at the limit, so that I know when to stop waiting and that I must not try another merge command.

## Acceptance Criteria

Ticket: docs/tickets/E496.md

Scenarios: S1, S2. Nothing appended under `## Added during build` at the cut.

## Copy / Strings

Fixed verbatim by the ticket's `## Copy / Strings`; copied here byte for byte.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.wait-limit | ` (at most 10 minutes; none started by then → stop, tell the human that the pull request has no check that starts, and run no merge command)` (starts with one space) | docs/tickets/E496.md Copy / Strings, `sop.wait-limit` |

Placement (from the ticket, not new copy): in `content/skill-integrator.md` Stage 6 step 3 (line 211 at the base), right after `` wait until the pull request's checks have started (`gh pr view <n> --json statusCheckRollup` lists at least one check) ``, on the same line, so the step's `, then run the same `gh pr merge --auto --merge` once more; …` follows the new closing parenthesis. Everything else on the line and in the file is byte-identical; no line is added or removed (269 lines).

Adopter portability (content/** ships to every adopter): `sop.wait-limit` cites no path, no bare ticket id, no host-specific command and no repo-only name; it does not contain the word `main` (E491's S2 checks Stage 6 step 3 names no `main`). Checked in the probe: `grep -E '\bE[0-9]{2,4}[a-z]?\b'` and a path grep on the inserted text print nothing.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Any other wait in Stage 6 (step 4's wait for `origin/<target>`, the `pr-open` branch) — per the ticket.
- Platform-neutral Stage 6, `prAutoMerge`, the `az` grant (E492); a host that sets auto-merge as the pull request opens has no such wait (R26) — nothing to add here.
- Any tool, gate, server, `dist/` or schema change; any other `content/**` file; compose goldens and `test/context-budget.test.mjs` (the integrator SOP is in neither; the probe shows neither moves).
- Assertion changes in re-pinned tests: only the pinned literal and the sha move, each with a one-line history comment.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- In-lane base: E491 (PASS, `review_reports/review_T-E491-03.md`); base = HEAD `dabe8d01`. The ticket has no ticket dependency.
- Chain: qa-engineer writes the S1 test, the S2 re-pins and `qa_reports/expected-red_e486-e496-checks-wait.txt` first; sr-engineer applies the edit without editing qa's tests; code-reviewer judges. **No architect hop**: one in-line insertion in one file, no module, data model or API.
- **Line count**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270); e410, e473, e474, e430 pin it and are forbidden. Probe: 269 after the edit, `git diff --numstat` = `1 1`.
- **Re-pins (S2), qa-engineer, one-line history comment each, no assertion change** (both named in the ticket's S2 Given, both in its allowed paths):
  1. `test/e428-tracker-mirror.test.mjs`: `BASE[IN_FILE].sha` → sha256 of the post-E496 file with `C_IN1` removed (probe `9ec20c5c6789f26a3e140e55abd7a1a13da39054a5969b771d2943a655e3d45d`; was `156a45c9e91297c409aa061961f6be658489a4708f4b718ef8540e2730310b40`, E491's pin). qa recomputes it from the Copy rather than trusting this line.
  2. `test/e472-integrator-merge.test.mjs`: the `NEW_STEP3` literal (`sop.s6-step3.new`) gains exactly `sop.wait-limit` right after the wait clause, nothing else. The S2 `rule.includes(…)` assertions are untouched and stay green (the wait clause, `then run the same … once more` and the `refused again → …` sentence are still substrings; the rule still names `gh pr merge` once, since `sop.wait-limit` says "merge command", not `gh pr merge`).
- **R37 re-pins in this cut: none.** No frozen before-change literal in this lane's other tickets' tests (`test/e486-*`, `test/e494-*`, `test/e495-*`, `test/e491-*`) holds Stage 6 step 3, and none went red in the probe (e491's S2 checks step 3 only by `startsWith` and a no-`main` regex, both unaffected). qa states "none" in its report; code-reviewer confirms no file under those globs is changed.
- **Test titles**: when qa replaces S1's `Verification: automated test` with `Verification: test <file> — <title>`, the title must not contain `"` or `&`. S2 keeps `Verification: command npm test`.
- **Expected-red manifest**: S1's new test is red until T-E496-02; the two re-pinned files then describe the post-edit file and are red (e428 AC6, AC12; e472 S1, S2, `S1, S2 in-place`) until T-E496-02. qa lists all of them.
- **Interface details left to qa-engineer**: the new test file name under `test/e496-*.test.mjs`; how S1 freezes "the rest of the step is byte-identical to before" (a frozen literal of the pre-E496 step 3 line at base `dabe8d01`, asserting the current line equals it with only `sop.wait-limit` inserted after the wait clause).
- Resource Audit: the ticket names `docs/discussions/2026-11-30-conductor-launcher-precheck.md` (in-repo, context only; R16, R26, R37 summarized in the ticket) and tracker issue #235 (context only, the symptom report; the ticket's Context restates it) — nothing to fetch.

### PM probe (2026-12-03, E491 tree)

Scratch clone of the lane branch at HEAD `dabe8d01` in the system temp directory (outside the repo, node_modules linked). Applied `sop.wait-limit` exactly as placed above, committed in the scratch clone (clean tree), then `node scripts/test-lock.mjs -- npm test`.

- `content/skill-integrator.md`: 269 lines; 1 line changed in place (211); the wait clause found exactly once.
- **Run 1, Copy edit only**: 5159 tests, 5152 pass, 5 fail, 2 skipped, exit 1. All five reds are in the two files S2 names; none newly found; none outside E496's allowed paths:
  1. `test/e428-tracker-mirror.test.mjs` — `AC6: integrator ## Tracker items (C-IN1) sits after …` (`baseOf(IN_FILE)`: expected `156a45c9…0b40`, actual `9ec20c5c…d45d`). Allowed, re-pin 1.
  2. `test/e428-tracker-mirror.test.mjs` — `AC12: every added or changed line in the four files holds no URL, repo-only path, …` (same sha). Allowed, re-pin 1.
  3. `test/e472-integrator-merge.test.mjs` — `S1: under waveDoneAt pr-open …` (`line === NEW_STEP3`). Allowed, re-pin 2.
  4. `test/e472-integrator-merge.test.mjs` — `S2: a 'Pull request is in clean status' refusal …` (same). Allowed, re-pin 2.
  5. `test/e472-integrator-merge.test.mjs` — `S1, S2 in-place: …` (`sop.s6-step3.new occurs exactly once in the content file`). Allowed, re-pin 2.
  Nothing red in compose goldens, `test/compose-equivalence.test.mjs`, `test/context-budget.test.mjs`, the line-count pins (e410, e473, e474, e430), this lane's other tickets' tests, or any forbidden file.
- **Run 2, with re-pins 1 and 2 applied** (one history comment each, committed in the scratch clone): 5159 tests, 5157 pass, **0 fail**, 2 skipped, exit 0.
- Portability of the inserted text: no bare ticket id, no path, no `main` (greps print nothing).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E496 | Integrator SOP: Stage 6 step 3's wait for the pull request's checks to start gains `sop.wait-limit` in-line, right after the wait clause (at most 10 minutes; none started → stop, tell the human, run no merge command); rest of the step byte-identical, 269 lines kept; new S1 test; re-pin e428 `IN_FILE` sha and e472 `NEW_STEP3` with history comments; no R37 re-pin needed (S1–S2) | E491 | 4 | `content/skill-integrator.md`, `test/e496-*.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e472-integrator-merge.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E496-01 | qa-engineer | S1 test, S2 re-pins | `test/e496-*.test.mjs` (new), `test/e428-tracker-mirror.test.mjs` (`IN_FILE` sha + comment), `test/e472-integrator-merge.test.mjs` (`NEW_STEP3` + comment), `qa_reports/expected-red_e486-e496-checks-wait.txt`, ticket `Verification:` line S1 |
| T-E496-02 | sr-engineer | S1–S2 | `content/skill-integrator.md` (the in-line insertion, 269 lines); full suite exits 0 |

Scenario coverage: S1 → T-E496-01 (test) and T-E496-02 (implementation); S2 → T-E496-01 (re-pins) and T-E496-02 (suite exits 0).

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, one content file, serial fifth in the lane.
- Scope Decision: `single-feature` (one in-line SOP insertion and its two pins).
- Resource Audit: zero external references to fetch (tracker issue #235 is context the ticket restates).
- Question Batch / Ambiguity: none open; the Copy, placement and re-pins are fixed by the ticket; every probe red is in the allowed paths.
- Cut-Approval: batch lane; manifest tier via the integrator's cut pre-review. Not set by PM (Task-dispatched); the coordinator attests approval.
manifest-tier: no option choice, no needs-human-ruling item
