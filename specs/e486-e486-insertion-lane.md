# e486-e486-insertion-lane

Ticket E486, lane e486 (first of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S4) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Rulings Q1–Q10 of `docs/discussions/2026-12-01-insertion-lane-waves.md`, cited in the ticket's Context, and the manifest's Decisions are not reopened here.

## Problem Statement

The integrator SOP says only that opening an insertion lane is the human's decision. It does not say which `波次` the lane takes or which integrator session runs it, and Stage 6 step 1 closes the manifest unconditionally. In the 2026-12-01 run of `specs/fanout-e480.md` two insertion lanes that blocked the wave's own pull request were numbered as later waves but run in the wave-1 session, so under a conductor two idle integrators were opened after the pull request merged; and an unconditional close would strand a later wave once the conductor opens nothing after a closed manifest. E486 adds the rule as one sentence group on the existing first line of *Mid-wave base fix*, and makes the close conditional inside its existing Stage 6 step 1 line. SOP only; no tool checks it (Q4).

## User Stories

- As an integrator proposing an insertion lane, I want the SOP to tell me to classify it as blocking or not blocking this wave's pull request, so that the human rules on the classification with the lane and the Decisions row records it.
- As an integrator under a conductor, I want a non-blocking insertion lane recorded in a later `波次` and not launched, so that the conductor opens a fresh integrator for it only after this wave's pull request merges.
- As a conductor operator, I want the manifest closed only after its last wave, so that a later `波次` is never stranded behind a closed manifest.

## Acceptance Criteria

Ticket: docs/tickets/E486.md

Scenarios: S1, S2, S3, S4. Nothing appended under `## Added during build` at the cut.

## Copy / Strings

Both strings are fixed verbatim by the ticket's `## Copy / Strings`; copied here byte for byte.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.insertion-lane | When you propose an insertion lane, say whether it blocks this wave's pull request, and why; the human rules on that classification when approving the lane, and a Decisions row records it with its reason. A lane that blocks it takes this wave's `波次` and runs in this session, however long it takes. Under a conductor, a lane that does not block it takes a later `波次`: record it in the manifest and do not launch it; the conductor opens a fresh integrator for that wave after this wave's pull request merges. Without a conductor, a later `波次` follows Stage 6 step 7. A lane this wave takes never lists another lane of this wave in `相依`: its base is the integration branch, which already holds them. | docs/tickets/E486.md Copy / Strings, `sop.insertion-lane` |
| sop.close-manifest | - **Close the manifest** (the 5c-5 close box, in the bookkeeping commit) only when no later `波次` in it remains to open; otherwise its status line names the next wave to open and never reads `已結案`. When closing, its status line reads | docs/tickets/E486.md Copy / Strings, `sop.close-manifest` |

Placement (from the ticket, not restated as new copy):
- `sop.insertion-lane` goes on line 129 of `content/skill-integrator.md` (the first line of `### Mid-wave base fix`), right after `Opening an insertion lane (or any other vehicle for the fix) is the human's decision.`, separated by one space; the rest of that line (`All five must hold …`) is unchanged.
- `sop.close-manifest` replaces `- **Close the manifest** (the 5c-5 close box, in the bookkeeping commit): its status line reads` on line 208 (Stage 6 step 1, three-space indent kept); the rest of that line, from `` `**狀態：已結案 <日期>。…**` `` on, is unchanged.

Adopter portability (content/** ships to every adopter): neither string cites a path, a bare ticket id, a host command or a repo-only name. `波次` and `相依` are manifest column names the SOP already uses; `Stage 6 step 7` is an in-SOP reference. Checked in the PM probe; no problem found.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The conductor script and its SOP (E485 and its follow-up), the fan-out validator and the lane launcher (the same-wave `相依` refusal is E495, later in this lane), who decides to open an insertion lane.
- Any tool, gate, server, `dist/` or schema change (Q4: the rule lives in the SOP only).
- Any other `content/**` file; compose goldens and `test/context-budget.test.mjs` (not in E486's allowed paths; the probe shows neither moves, see *PM probe*).
- Any assertion change in `test/e428-tracker-mirror.test.mjs` or `test/e329-integrator-sop-followups.test.mjs`: only the two pinned literals move.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- First ticket of the lane; no in-lane dependency. Base `a8863f8f` (wave 1 merged).
- Chain: qa-engineer writes the scenario tests, the two re-pins and `qa_reports/expected-red_e486-e486-insertion-lane.txt` first; sr-engineer applies the two edits without editing qa's tests; code-reviewer judges. **No architect hop**: two in-line text edits in one file, no module, data model or API.
- **Line count**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270). `test/e410-task-alias-content-tail.test.mjs`, `test/e473-close-before-finish.test.mjs`, `test/e474-question-relay.test.mjs`, `test/e430-mailbox-outside-lane.test.mjs` pin it and are forbidden; both edits are in-line, no newline added. Confirmed in the probe (269 after the edits).
- **Re-pins (S4), qa-engineer, each with a one-line history comment in the style of the existing ones, no assertion change**:
  1. `test/e428-tracker-mirror.test.mjs`: `BASE[IN_FILE].sha` becomes the sha256 of the post-E486 file with that test's own `C_IN1` block removed (what `baseOf(IN_FILE)` computes); comment `// Re-pinned by E486 (specs/e486-e486-insertion-lane.md): the base now includes that ticket's Mid-wave base fix sentences and Stage 6 step 1 close condition; was 5b43f2d9e32ebdcd5a27f36c13b122c94f8f193dadec8b4b4e2757ff9e15c9bd.` (wording may vary; must name E486 and the old sha).
  2. `test/e329-integrator-sop-followups.test.mjs`: the `STAGE6_CLOSE` literal (line 42) becomes the post-E486 line 208 byte for byte (three-space indent + `sop.close-manifest` + the unchanged rest), with a one-line history comment above it.
- **Test titles**: when qa replaces S1–S3's `Verification: automated test` with `Verification: test <file> — <title>`, titles must not contain `"` or `&` (they do not survive the CI named-tests round trip; precedent E498 Amendment 1 / E481). S4 keeps `Verification: command npm test`.
- **Interface details left to qa-engineer**: the new test file name(s) under `test/e486-*.test.mjs`; how S1 reads "the SOP served by the `integrator` prompt" (the composed prompt text vs the content file; the served text must hold the string verbatim); how S2 obtains "before the change" (a frozen literal of each named piece at base, or the base file's text via a pinned sha); S2's pieces: the rest of the *Mid-wave base fix* first line (the text before `sop.insertion-lane` and the text after it), its five numbered conditions, Stage 6 step 7, the *Decision rights* row naming "opening an insertion lane" (line 243).
- Resource Audit: the ticket names `docs/discussions/2026-12-01-insertion-lane-waves.md` and `specs/fanout-e480.md` (in-repo, context only; rulings are summarized in the ticket and not reopened) — no external reference to fetch.

### PM probe (2026-12-03)

Scratch clone of the lane branch at `a8863f8f` (outside the repo, node_modules linked), both Copy edits applied exactly as the ticket places them, then `node scripts/test-lock.mjs -- npm test`.

- `content/skill-integrator.md` after the edits: 269 lines; diff = 2 lines changed (129, 208).
- Suite: 5144 tests, 5138 pass, 4 fail, 2 skipped, exit 1. All four reds are the ones the ticket's Context names; none newly found, none outside E486's allowed paths:
  1. `test/e428-tracker-mirror.test.mjs` — `AC6: integrator ## Tracker items (C-IN1) sits after …` (whole-file sha pin via `baseOf(IN_FILE)`: expected `5b43f2d9…c9bd`, actual `4b9d28b8defa06c2ed16911306253a3546759ca59783c2eff50ed23da8dc4ecd`). Named in the ticket.
  2. `test/e428-tracker-mirror.test.mjs` — `AC12: every added or changed line in the four files holds no URL, repo-only path, …` (same `baseOf` sha assertion). Named in the ticket.
  3. `test/e329-integrator-sop-followups.test.mjs` — `AC-E329-1: Stage 6 carries the close literal; …` (`STAGE6_CLOSE` count 0). Named in the ticket.
  4. `test/e329-integrator-sop-followups.test.mjs` — `AC-E334-3: Stage 6 findings sub-bullet; …` (`findings before close`: `STAGE6_CLOSE` index -1). Named in the ticket.
- The post-E486 `IN_FILE` base sha observed in the probe is `4b9d28b8defa06c2ed16911306253a3546759ca59783c2eff50ed23da8dc4ecd`; qa recomputes it from the ticket's Copy rather than trusting this line.
- Nothing red in compose goldens, `test/compose-equivalence.test.mjs`, `test/context-budget.test.mjs`, the line-count pins (e410, e473, e474, e430) or any forbidden file.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E486 | Integrator SOP: insertion-lane classification, `波次` and session rule appended in-line to the *Mid-wave base fix* first line (`sop.insertion-lane`); Stage 6 step 1 close only after the last `波次` (`sop.close-manifest`), in-line; 269 lines kept; new S1–S3 tests; re-pin e428 `IN_FILE` sha and e329 `STAGE6_CLOSE` with history comments (S1–S4) | none | 4 | `content/skill-integrator.md`, `test/e486-*.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e329-integrator-sop-followups.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E486-01 | qa-engineer | S1–S3 tests, S4 re-pins | `test/e486-*.test.mjs` (new), `test/e428-tracker-mirror.test.mjs` (`IN_FILE` sha + comment), `test/e329-integrator-sop-followups.test.mjs` (`STAGE6_CLOSE` + comment), `qa_reports/expected-red_e486-e486-insertion-lane.txt`, ticket `Verification:` lines S1–S3 |
| T-E486-02 | sr-engineer | S1–S4 | `content/skill-integrator.md` (both in-line edits, 269 lines); full suite green |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, one file of content, serial first in the lane.
- Scope Decision: `single-feature` (two in-line SOP edits and their pins).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: none open; the Copy, placement and re-pins are fixed by the ticket.
- Cut-Approval: batch lane; manifest tier via the integrator's cut pre-review. Not set by PM (Task-dispatched); the coordinator attests approval.
manifest-tier: no option choice, no needs-human-ruling item
