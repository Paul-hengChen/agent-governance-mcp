# e486-e497-raw-text-tests

Ticket E497, lane e486 (sixth of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S4) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Rulings R20 and R37 of `docs/discussions/2026-11-30-conductor-launcher-precheck.md`, summarized in the ticket's Context, and the manifest's Decisions are not reopened here.

Base: HEAD `521b4567` (the E496 tree: E496 PASS, `review_reports/review_T-E496-01.md`). At the base, the ticket's line references still hold: spec-workshop step 2 is `content/skill-spec-workshop.md:18`, integrator Stage 1 step 1 is `content/skill-integrator.md:89`, ticket-reviewer check 3 is `content/skill-ticket-reviewer.md:20`; each insertion anchor occurs exactly once in its file.

## Problem Statement

The three test-impact checks in the shipped SOPs (spec-workshop step 2, integrator Stage 1 step 1, ticket-reviewer check 3) mark only tests that compare a whole output. A test that reads a changed file's raw text and locks part of it with a regex, a substring or one line slips past all three, and a lane stops at its cut when such a test goes red outside the ticket's allowed paths (the 2026-11-30 adopter stop in the ticket's Context). E497 adds one sentence to each check, in place on the existing line: for each file a ticket changes, also find the tests that read its raw text and match part of it, and put in the allowed paths those whose matched part the ticket changes, not every test that reads the file (R20). SOP text only; no tool runs the check.

## User Stories

- As a spec-workshop author cutting tickets, I want step 2 to tell me to find the tests that read a changed file's raw text and match part of it, so that I list them in the allowed paths before the lane starts.
- As an integrator at Stage 1, I want step 1 to require the same raw-text check, so that a lane does not stop mid-wave on a red test outside its allowed paths.
- As a ticket reviewer, I want check 3 to redo the raw-text check too, so that a missing test path is caught before the human approves.

## Acceptance Criteria

Ticket: docs/tickets/E497.md

Scenarios: S1, S2, S3, S4. Nothing appended under `## Added during build` at the cut.

## Copy / Strings

Fixed verbatim by the ticket's `## Copy / Strings`; copied here byte for byte.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.sw | `For each file a ticket changes, find the tests that read its raw text and match part of it (a regex, a substring or one line), and list in the allowed paths those whose matched part the ticket changes.` | docs/tickets/E497.md Copy / Strings, `sop.sw` |
| sop.int | `Also find the tests that read the file's raw text and match part of it (a regex, a substring or one line); each whose matched part the ticket changes must be in the allowed paths too.` | docs/tickets/E497.md Copy / Strings, `sop.int` |
| sop.tr | `For each file a ticket changes, also find the tests that read its raw text and match part of it (a regex, a substring or one line), and compare those whose matched part the ticket changes with the allowed paths.` | docs/tickets/E497.md Copy / Strings, `sop.tr` |

Placement (from the ticket, not new copy), each in place on its existing line, one space on each side; no line added or removed in any of the three files:

- `sop.sw`: `content/skill-spec-workshop.md` line 18 (step 2), right before `Keep this survey short`: `… the code and docs are the source. <sop.sw> Keep this survey short; …`. The step still ends with its lookup, callers and ready-diff sentences.
- `sop.int`: `content/skill-integrator.md` line 89 (Stage 1 step 1), right after `a grep for the changed string alone does not complete this check.`: `… does not complete this check. <sop.int> With a ready diff, …`. 269 lines kept.
- `sop.tr`: `content/skill-ticket-reviewer.md` line 20 (check 3), appended after one space to the end of the line: `… and compare the result with the ticket's allowed paths. <sop.tr>`.

Adopter portability (content/** ships to every adopter): none of the three sentences cites a path, a bare ticket id, a host-specific command or a repo-only name, and none contains `main`. Checked in the probe: `grep -oE '\bE[0-9]{2,4}[a-z]?\b|[A-Za-z0-9_.-]+/[A-Za-z0-9_./-]+|\bmain\b'` on the added lines prints nothing (exit 1).

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- Any tool that runs the check automatically (the ticket's Out of scope).
- Any other step of the three SOPs; the spec-workshop short form (it defers to step 2 by reference and is unchanged).
- Any tool, gate, server, `dist/` or schema change; any other `content/**` file. Compose goldens: none of the three SOPs is in `test/fixtures/compose-golden/*` (grep of the touched sentences in the goldens prints nothing) and the probe shows no golden or `test/compose-equivalence.test.mjs` red, so goldens are not regenerated.
- Assertion changes in re-pinned tests: only the pinned literal, sha, constant or cap moves, each with a one-line history comment.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- In-lane base: E496 (PASS, `review_reports/review_T-E496-01.md`); base = HEAD `521b4567`. The ticket has no ticket dependency.
- Chain: qa-engineer writes the S1–S3 tests, the S4 re-pins and `qa_reports/expected-red_e486-e497-raw-text-tests.txt` first; sr-engineer applies the three insertions without editing qa's tests; code-reviewer judges. **No architect hop**: three in-line sentence insertions in three SOP files, no module, data model or API.
- **Line counts**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270; e410, e473, e474, e430 pin it and are forbidden); spec-workshop stays 44, ticket-reviewer 41. Probe: `git diff --numstat` = `1 1` for each of the three files.
- **Re-pins (S4), qa-engineer, one-line history comment each, no assertion change** (all in the ticket's allowed paths; each differs from the old value only by E497's Copy):
  1. `test/context-budget.test.mjs` AC21 (spec-workshop): cap `2122` → `2172` (measured 2172 ~tok in the probe, +50, zero headroom), history comment `E497 re-baseline: …; was 2122`; the test title and message carry the new cap as earlier re-baselines did. qa re-measures rather than trusting this number.
  2. `test/e428-tracker-mirror.test.mjs` `BASE[SW_FILE].sha` → `731d0f126d1fcd13c4fc246be348cc402771995f87cef5ab30a7df308d68807d` (was `c56929550497864bd43d2ba789585e0307dab06405a29bce4ec0b19d2114d2d8`).
  3. `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha` → `8b3964eb5b998f5e94c55169017cc92b928616d82541ee2da1c0cf61aefd6af1` (was `9ec20c5c6789f26a3e140e55abd7a1a13da39054a5969b771d2943a655e3d45d`, E496's pin). qa recomputes both shas from the Copy rather than trusting these lines.
  4. `test/e462-stale-comments-wording.test.mjs` `FROZEN_SW_SOP`: the step 2 entry gains `sop.sw` + one space right before `Keep this survey short`; nothing else in the array.
  5. `test/e481-ticket-reviewer.test.mjs` `SOP_COPY` check 3 entry: gains one space + `sop.tr` at its end.
  6. `test/e481-ticket-reviewer.test.mjs` `S4.checks[2]`: the same, one space + `sop.tr` at its end.
  7. `test/e482-integrator-test-impact.test.mjs` `STEP1_LINE`: `sop.int` joins between `FIND` and `RUN` (`[ANCHOR, FIND, <sop.int>, RUN, BACK].join(" ")`). The S1 order and `includes` assertions stay untouched and green (anchor, find, run, back keep their order; each is still served once).
- **R37 re-pins in this cut: none.** No frozen before-change literal in this lane's other tickets' tests (`test/e486-*`, `test/e494-*`, `test/e495-*`, `test/e491-*`, `test/e496-*`; no `test/e492-*` exists yet) holds spec-workshop step 2, integrator Stage 1 step 1 or ticket-reviewer check 3 (grep of `Full file surface`, `Check what exists`, `Redo the test-impact`, `survey short`, `alone does not complete`, `compare the result with`, `skill-spec-workshop`, `skill-ticket-reviewer` over those files prints nothing; none hashes a whole SOP), and none went red in the probe. qa states "none" in its report; code-reviewer confirms no file under those globs is changed.
- **Raw-text readers that stay green** (checked by reading, confirmed by the probe): `test/e445-spec-workshop-questioning.test.mjs` (step 2 `includes` the base text that ends `…are the source.`, and the `Keep this survey short; …` sentence; both still substrings), `test/e480-spec-workshop-sourcing.test.mjs` (step 2 `endsWith` lookup + callers + ready-diff, unchanged tail), `test/e423-spec-workshop.test.mjs` (slices by step headings). None is in the allowed paths and none needs to be.
- **Test titles**: when qa replaces S1–S3's `Verification: automated test` with `Verification: test <file> — <title>`, the title must not contain `"` or `&`. S4 keeps `Verification: command npm test`.
- **Expected-red manifest**: S1–S3's new tests are red until T-E497-02; the seven re-pins then describe the post-edit files and are red until T-E497-02 (context-budget AC21 passes early since the cap only rises — qa lists only what actually runs red: e428 AC1, AC6, AC12; e462 AC6; e481 S4; e482 S1; plus the new tests).
- **Interface details left to qa-engineer**: the new test file name under `test/e497-*.test.mjs`; how S1 freezes "still ends with the three sentences it ended with before" and S2 "right after the grep sentence" (frozen literals of the pre-E497 lines at base `521b4567`, asserting the current line equals it with only the Copy inserted at its anchor).
- Resource Audit: the ticket names `docs/discussions/2026-11-30-conductor-launcher-precheck.md` (in-repo, context only; R20, R37 summarized in the ticket) — nothing to fetch, no external reference.

### PM probe (2026-12-03, E496 tree)

Scratch clone of the lane branch at HEAD `521b4567` in the system temp directory (outside the repo, node_modules linked). Applied `sop.sw`, `sop.int`, `sop.tr` exactly as placed above, committed in the scratch clone (clean tree), then `node scripts/test-lock.mjs -- npm test`.

- Each of the three files: 1 line changed in place, line counts 44 / 269 / 41 unchanged; each anchor found exactly once.
- **Run 1, Copy edit only**: 5160 tests, 5151 pass, 7 fail, 2 skipped, exit 1. All seven reds are in E497's allowed paths; none outside:
  1. `test/context-budget.test.mjs` — `AC21 (spec-workshop): … ≤ 2122 cap` (measured 2172). Allowed, re-pin 1.
  2. `test/e428-tracker-mirror.test.mjs` — `AC1: spec-workshop has ## Tracker mirror (C-SW2) …` (SW_FILE sha: expected `c5692955…d2d8`, actual `731d0f12…807d`). Allowed, re-pin 2.
  3. `test/e428-tracker-mirror.test.mjs` — `AC6: integrator ## Tracker items (C-IN1) …` (IN_FILE sha: expected `9ec20c5c…d45d`, actual `8b3964eb…6af1`). Allowed, re-pin 3.
  4. `test/e428-tracker-mirror.test.mjs` — `AC12: every added or changed line in the four files …` (SW_FILE sha). Allowed, re-pin 2.
  5. `test/e462-stale-comments-wording.test.mjs` — `AC6 no other line of the SOP changes …` (FROZEN_SW_SOP deepEqual; only the step 2 entry differs). Allowed, re-pin 4.
  6. `test/e481-ticket-reviewer.test.mjs` — `S4: the served ticket-reviewer SOP reads only sources …` (SOP_COPY equality). Allowed, re-pins 5 and 6.
  7. `test/e482-integrator-test-impact.test.mjs` — `S1 — Stage 1 finds the tests that compare a changed output whole: …` (`count(raw, STEP1_LINE)`). Allowed, re-pin 7.
  Nothing red in compose goldens, `test/compose-equivalence.test.mjs`, `test/e469-install-path.test.mjs`, the line-count pins (e410, e473, e474, e430), this lane's other tickets' tests, e423, e445, e480, or any forbidden file.
- **Run 2, with re-pins 1–7 applied** (one history comment each, committed in the scratch clone): 5160 tests, 5158 pass, **0 fail**, 2 skipped, exit 0.
- Portability of the inserted text: no bare ticket id, no path, no `main` (greps print nothing).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E497 | Test-impact checks also find tests that read a changed file's raw text and match part of it: `sop.sw` in spec-workshop step 2 (before `Keep this survey short`), `sop.int` in integrator Stage 1 step 1 (after the grep sentence, 269 lines kept), `sop.tr` at the end of ticket-reviewer check 3; new S1–S3 tests; S4 re-pins (spec-workshop budget cap, e428 SW/IN shas, e462 frozen step 2, e481 check 3 twice, e482 STEP1_LINE) with history comments; no R37 re-pin needed (S1–S4) | E496 | 8 | `content/skill-spec-workshop.md`, `content/skill-integrator.md`, `content/skill-ticket-reviewer.md`, `test/e497-*.test.mjs`, `test/context-budget.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e482-integrator-test-impact.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E497-01 | qa-engineer | S1–S3 tests, S4 re-pins | `test/e497-*.test.mjs` (new), `test/context-budget.test.mjs` (AC21 cap + comment), `test/e428-tracker-mirror.test.mjs` (SW_FILE and IN_FILE sha + comments), `test/e462-stale-comments-wording.test.mjs` (FROZEN_SW_SOP step 2 + comment), `test/e481-ticket-reviewer.test.mjs` (SOP_COPY and S4.checks check 3 + comments), `test/e482-integrator-test-impact.test.mjs` (STEP1_LINE + comment), `qa_reports/expected-red_e486-e497-raw-text-tests.txt`, ticket `Verification:` lines S1–S3 |
| T-E497-02 | sr-engineer | S1–S4 | `content/skill-spec-workshop.md`, `content/skill-integrator.md` (269 lines), `content/skill-ticket-reviewer.md` (the three in-line insertions); full suite exits 0 |

Scenario coverage: S1–S3 → T-E497-01 (tests) and T-E497-02 (implementation); S4 → T-E497-01 (re-pins) and T-E497-02 (suite exits 0).

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, serial sixth in the lane.
- Scope Decision: `single-feature` (three in-line SOP sentences and their pins).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: none open; the Copy, placement and re-pins are fixed by the ticket; every probe red is in the allowed paths; no scenario contradicts another.
- Cut-Approval: batch lane; manifest tier via the integrator's cut pre-review. Not set by PM (Task-dispatched); the coordinator attests approval.
manifest-tier: no option choice, no needs-human-ruling item
