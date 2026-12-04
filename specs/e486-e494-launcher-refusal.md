# e486-e494-launcher-refusal

Ticket E494, lane e486 (second of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S2) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Ruling R19 of `docs/discussions/2026-11-30-conductor-launcher-precheck.md`, cited in the ticket's Context, and the manifest's Decisions are not reopened here. Built on the tree as E486 left it (HEAD `5cf8ff8c`).

## Problem Statement

The integrator SOP's Stage 3 launcher paragraph ends `A wave it refuses stays hand-started: render and hand out the prompts as above.` It does not separate a run under a conductor from one without, so on 2026-11-30 an integrator under a conductor read it as permission, recommended hand-started lanes first, and the human got prompts to paste by hand — the work the conductor exists to remove. E494 replaces that final sentence, on the same line, with `sop.refusal`: without a conductor the rule is unchanged; under a conductor a refusal stops the integrator, which sends the reasons and fixes as one question to the conductor's mailbox, changes no approved wave, never proposes or starts hand-started lanes, and hand-starts only on the human's word with a Decisions row decided by `human`. SOP only; no tool checks it.

## User Stories

- As a human running a conductor, I want an integrator whose wave the launcher refuses to stop and ask me with the reasons and fixes, so that I never receive prompts to paste by hand unless I chose that.
- As an integrator under a conductor, I want the SOP to say a refusal stops me and how to report it, so that I neither re-plan an approved wave nor offer hand-started lanes.
- As an integrator without a conductor, I want the existing hand-start rule kept word for word, so that nothing changes for runs that have no conductor.

## Acceptance Criteria

Ticket: docs/tickets/E494.md

Scenarios: S1, S2. Nothing appended under `## Added during build` at the cut.

## Copy / Strings

Fixed verbatim by the ticket's `## Copy / Strings`; copied here byte for byte.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.refusal | Without a conductor, a wave it refuses stays hand-started: render and hand out the prompts as above. Under a conductor, a refusal stops you: send its reasons and their fixes to the conductor's mailbox as one `type: question`, change no wave the human approved, never propose or start hand-started lanes, and re-run the launcher once the human answers; hand-start a wave only when the human says so in this session, with a Decisions row decided by `human`. | docs/tickets/E494.md Copy / Strings, `sop.refusal` |

Placement (from the ticket, not restated as new copy): `sop.refusal` replaces the final sentence `A wave it refuses stays hand-started: render and hand out the prompts as above.` of the Stage 3 `**Render**` line of `content/skill-integrator.md`. The ticket's `:107` was written before E486; E486 edited lines 129 and 208 only, so at HEAD `5cf8ff8c` the sentence is still on line 107 (it occurs once in the file). Everything on that line before the sentence (from `**Render**:` through `your own wave is not done until those waiting lanes finish. `) is unchanged; no newline is added.

Adopter portability (content/** ships to every adopter): `sop.refusal` cites no path, no bare ticket id, no host command and no repo-only name. `type: question` is the mailbox message type the SOP already uses; `Decisions` is the manifest section the SOP already names; `human` is the decider value. Checked in the PM probe; no problem found.

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The conductor's own pre-check (E493, wave 1, merged) and same-wave dependencies (E495, next in this lane).
- The conductor script and SOP, the lane launcher and its refusal reasons, any tool, gate, server, `dist/` or schema change (the rule lives in the SOP only).
- Any other `content/**` file; compose goldens and `test/context-budget.test.mjs` (the integrator SOP is in neither; the probe shows neither moves).
- `test/fixtures/e466/integrator-relaunch.expected.md`: in the ticket's allowed paths and named in S2's Given, but it holds only the `integrator.relaunch` sentence that precedes the replaced one, which S1 requires byte-identical; the probe shows it needs no change. It stays untouched (see *PM probe*, finding 1).
- Any assertion change in the three re-pinned tests: only the pinned literals move.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- In-lane dependency: E486 (PASS, `review_reports/review_T-E486-01.md`); base = HEAD `5cf8ff8c`.
- Chain: qa-engineer writes the S1 test, the S2 re-pins and `qa_reports/expected-red_e486-e494-launcher-refusal.txt` first; sr-engineer applies the edit without editing qa's tests; code-reviewer judges. **No architect hop**: one in-line sentence replacement in one file, no module, data model or API.
- **Line count**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270). `test/e410-task-alias-content-tail.test.mjs`, `test/e473-close-before-finish.test.mjs`, `test/e474-question-relay.test.mjs`, `test/e430-mailbox-outside-lane.test.mjs` pin it and are forbidden; the edit is in-line. Confirmed in the probe (269 after the edit).
- **Re-pins (S2), qa-engineer, each with a one-line history comment in the style of the existing ones, no assertion change**:
  1. `test/e428-tracker-mirror.test.mjs`: `BASE[IN_FILE].sha` becomes the sha256 of the post-E494 file with that test's own `C_IN1` block removed (what `baseOf(IN_FILE)` computes); comment `// Re-pinned by E494 (specs/e486-e494-launcher-refusal.md): the base now includes that ticket's Stage 3 launcher refusal sentence; was 4b9d28b8defa06c2ed16911306253a3546759ca59783c2eff50ed23da8dc4ecd.` (wording may vary; must name E494 and the old sha). Probe value: `65beb859a1d622fe637ba462fa383bfef09822eda537a76e37201c7cf2660733`; qa recomputes it from the ticket's Copy rather than trusting this line.
  2. `test/e443b-served-text.test.mjs`: `COPY.launcher` (line 29) ends with the old sentence; its tail becomes `sop.refusal` (the rest of the literal unchanged), so `render[0].endsWith(" " + COPY.launcher)` holds again; history comment above it (an E466 one already sits there; add one line for E494).
  3. `test/e466-integrator-sop.test.mjs`: `AFTER` (line 30) becomes `" " + sop.refusal` written as one literal, so `host[0].includes(BEFORE + RELAUNCH + AFTER)` holds again; one-line history comment above it.
  The probe applied exactly these three literal changes (old sentence → `sop.refusal` in 2 and 3) on top of the edit: the three files ran 18/18 green.
- **Test titles**: when qa replaces S1's `Verification: automated test` with `Verification: test <file> — <title>`, the title must not contain `"` or `&` (they do not survive the CI named-tests round trip; precedent E498 Amendment 1 / E481). S2 keeps `Verification: command npm test`.
- **Expected-red manifest**: S1's new test is red until T-E494-02; the three re-pinned tests turn red when re-pinned (they then describe the post-edit file) and green with the edit. qa lists all of them.
- **Interface details left to qa-engineer**: the new test file name under `test/e494-*.test.mjs`; how S1 reads "the SOP served by the `integrator` prompt" (the composed prompt text vs the content file; the served text must hold `sop.refusal` verbatim, ending the launcher paragraph); how S1 obtains "the text before that sentence … before the change" (a frozen literal of the line's prefix at base, or the base file's text via a pinned sha).
- Resource Audit: the ticket names `docs/discussions/2026-11-30-conductor-launcher-precheck.md` (in-repo, context only; R19 is summarized in the ticket and not reopened) — no external reference to fetch.

### PM probe (2026-12-03)

Scratch clone of the lane worktree at HEAD `5cf8ff8c` (outside the repo, node_modules linked), `sop.refusal` applied exactly as the ticket places it, then `node scripts/test-lock.mjs -- npm test`.

- `content/skill-integrator.md` after the edit: 269 lines; diff = 1 line changed (107). Text before the replaced sentence byte-identical; text after it (the rest of the file) byte-identical.
- Suite: 5147 tests, 5141 pass, 4 fail, 2 skipped, exit 1. All four reds are in files S2 names; none newly found, none outside E494's allowed paths:
  1. `test/e428-tracker-mirror.test.mjs` — `AC6: integrator ## Tracker items (C-IN1) sits after …` (`baseOf(IN_FILE)` sha: expected `4b9d28b8…4ecd`, actual `65beb859…0733`). Named in the ticket (S2, e428 sha256).
  2. `test/e428-tracker-mirror.test.mjs` — `AC12: every added or changed line in the four files holds no URL, repo-only path, …` (same sha assertion). Named in the ticket (S2, e428 sha256).
  3. `test/e443b-served-text.test.mjs` — `A2-19: content/skill-integrator.md names the launcher's re-run moment …` (`sop.launcher appended to the Render line after one space`). Named in the ticket (S2, e443b).
  4. `test/e466-integrator-sop.test.mjs` — `S8: the integrator SOP reports wave-done to the conductor's mailbox …` (`between the launcher's polling sentence and the refused-wave sentence, one space each side`). Named in the ticket (S2, e466).
- Nothing red in compose goldens, `test/compose-equivalence.test.mjs`, `test/context-budget.test.mjs`, the line-count pins (e410, e473, e474, e430) or any forbidden file.
- **Finding 1 (no stop)**: the ticket names `test/e428-tracker-mirror.test.mjs` and the relaunch fixture `test/fixtures/e466/integrator-relaunch.expected.md` as re-pinned; e428 does go red, the fixture does not — it freezes the `integrator.relaunch` sentence, which sits before the replaced one and stays byte-identical by S1. Its "re-pin" is a no-op; S2's Then (suite exits 0) is unaffected and no file outside the allowed paths is involved, so this is not a scenario problem and the ticket does not stop. qa leaves the fixture untouched.
- With the three re-pins above also applied, `node --test` on e428, e443b and e466 ran 18 tests, 18 pass.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E494 | Integrator SOP: the Stage 3 launcher paragraph's final sentence becomes `sop.refusal` in-line (no conductor: unchanged hand-start; under a conductor: a refusal stops the integrator, one `type: question` to the conductor's mailbox, no re-plan, no hand-started lanes unless the human says so with a `human` Decisions row); 269 lines kept; new S1 test; re-pin e428 `IN_FILE` sha, e443b `COPY.launcher`, e466 `AFTER` with history comments (S1–S2) | E486 | 5 | `content/skill-integrator.md`, `test/e494-*.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e466-integrator-sop.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E494-01 | qa-engineer | S1 test, S2 re-pins | `test/e494-*.test.mjs` (new), `test/e428-tracker-mirror.test.mjs` (`IN_FILE` sha + comment), `test/e443b-served-text.test.mjs` (`COPY.launcher` tail + comment), `test/e466-integrator-sop.test.mjs` (`AFTER` + comment), `qa_reports/expected-red_e486-e494-launcher-refusal.txt`, ticket `Verification:` line S1 |
| T-E494-02 | sr-engineer | S1–S2 | `content/skill-integrator.md` (the in-line edit, 269 lines); full suite green |

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, one content file, serial second in the lane.
- Scope Decision: `single-feature` (one in-line SOP sentence and its pins).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: none open; the Copy, placement and re-pins are fixed by the ticket. Finding 1 (the fixture needs no change) is a no-op, not a choice.
- Cut-Approval: batch lane; manifest tier via the integrator's cut pre-review. Not set by PM (Task-dispatched); the coordinator attests approval.
manifest-tier: no option choice, no needs-human-ruling item
