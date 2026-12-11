# e561-agent-map-release

## Problem Statement
`docs/agent-map.md` (E558, E560) is what agents read before discussing an agc change, but it states the release
process wrongly (release-engineer picks the version and runs after every PASS), calls the build gate prompt-only
although CI, npm lifecycle scripts and the release script run builds and tests, and is silent on eleven processes
found by the 2026-12-11 survey (release preconditions, release failure and resume, CI's scenario-test check, npm
lifecycle checks, `feature finish --abandoned`, the lane's `agc check` before its report, the mailbox protocol,
cut pre-review, the mid-wave base fix, non-lane sessions, feature-close roll-up and the other lease frees). Its
40,960-byte cap leaves no room for the corrections. E561 corrects the three wrong statements, adds a third
Rule enforcement tier and the eleven processes (indexes and relations with sources, never SOP text), and raises the
cap to 102,400 bytes. Rulings R1, R2, R5, R6 of `docs/discussions/2026-12-11-agent-map-release-and-reading.md`
stand and are not reopened.

## User Stories
- As an agent asked how a release runs, I want the map to point at the `Release` workflow and say the human picks
  the bump, so that I do not answer "release-engineer decides".
- As an agent judging which rules are enforced, I want a CI / npm lifecycle / release-script tier beside server and
  prompt, so that I do not call the build gate prompt-only.
- As a lane or integrator agent, I want the mailbox, cut pre-review, mid-wave base fix, non-lane sessions and lane
  teardown in the map with sources, so that I find the governing document without reading all of them.
- As a maintainer, I want the cap at 100 KB, so that the corrections fit without cutting sourced content.

## Acceptance Criteria
Ticket: docs/tickets/E561.md

Scenarios: S1, S2, S3, S4, S5, S6, S7. No `## Added during build` scenario at the cut.

S4 is an automated test: the existing `S7 — an oversized map fails the check` test in
`test/e558-check-agent-map.test.mjs`, re-pinned to 102,401 / 102,400 bytes. S5 is a command scenario
(`npm run build && npm run check:agent-map`), run verbatim by code-reviewer. S1, S2, S3, S6 are device-or-person:
code-reviewer checks them against the ticket's Context corrections 1–14 as far as a reader can (each correction
present with a source that opens and says the thing; the old statements at the base's `:167`, `:188`, `:198` gone;
the third tier cites `.github/workflows/ci.yml`, `package.json`, `scripts/release.mjs`; the cap line cites R1 of
the 2026-12-11 record and no line states a 40 KB cap). S7 is the human's alone (fresh session, the ticket's
paste-in prompt, questions 4–17). The ticket ends at code-reviewer PASS, then `stopped — awaiting manual
verification`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| checker.size-error | `the map is ${buf.length} bytes, over the 102,400-byte cap (${SIZE_CAP}); shorten the hand-written parts` | ticket E561 Context (the error message at `scripts/check-agent-map.mjs:207`), R1; only the cap number changes |
| checker.comment-cap | `//   - the map exceeds 102,400 bytes.` | ticket E561 Context (the comment at `scripts/check-agent-map.mjs:12`), R1 |
| rulings.cap-line | a `## Rulings index` line stating the 100 KB cap (ceiling, not target), ending `— docs/discussions/2026-12-11-agent-map-release-and-reading.md R1` | ticket E561 Context and S6; wording authored-here by sr-engineer, the line suffix is fixed by the checker |
| map.section-text | wording of the corrected and added map lines | authored-here — indexes and relations only, each citing its source; the ticket fixes the facts, not the words |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `agc trial` and the lane git guard (survey findings outside R6's 14).
- Every source document: `docs/release-cd.md`, `docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`,
  `content/**`, `CLAUDE.md`, `package.json`, `.github/**`; the map points at them, they do not change.
- The generated blocks of `docs/agent-map.md` (never hand-edited; no registry source changes, so `npm run agent-map`
  is not needed). `scripts/agent-map.mjs`, `test/e558-agent-map-generator.test.mjs`, `test/e558-wiring.test.mjs`.
- The E558 / E560 specs and tickets that record 40,960 (closed history, unchanged).
- The map's line citations into files E562 changes (E562, wave 2, R8).
- Growing the map past the corrections: 100 KB is a ceiling, not a target (R1).
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the wave's integrator / release, post-PASS.

## Dependencies / Prerequisites
- Base `4da1b4ae` (PR #341) plus the manifest commit `b7e9a9e8`; lane head `e1faa2cf`. Manifest
  `specs/fanout-agent-map-release-and-reading.md`, lane e561, wave 1; latest `人類` Decisions row 2026-12-11.
- No `design/e561-agent-map-release.md`: mode = no-design; no Visual Structural Assertions; Scope Decision not gated
  but `single-feature` is set.
- Resource Audit: the ticket and manifest contain no external reference (no `http(s)://`, Figma, JIRA, Azure
  DevOps); every reference is a repository path. `external_refs` omitted.
- **Architect hop: none.** Three owned files, no module, data model or API. Route pm → qa-engineer.
- **Chain** (manifest, "交給 lane 的 PM"): v5. qa-engineer re-pins the test and writes
  `qa_reports/expected-red_e561-agent-map-release.txt` (state "no expected red" if none); sr-engineer implements and
  does not change qa's tests; code-reviewer judges, runs S5 verbatim, writes PASS and `tw_complete_task`. No
  `chain_path` field. Every hop reports progress in the lane mailbox.
- **Test file for qa**: `test/e558-check-agent-map.test.mjs` (existing; S4 retargets its S7 test). In that test:
  `CAP` → `102400`, the title → `S7 — an oversized map fails the check: 102,401 bytes exits 1 naming the size and the
  102,400-byte cap; 102,400 bytes exits 0`, the regexes `/40,?961/` → `/102,?401/` and `/40,?960/` → `/102,?400/`,
  and the WHY comment cites R1 of the 2026-12-11 record and 100 KB. qa then replaces only S4's verification line in
  `docs/tickets/E561.md` with `Verification: test test/e558-check-agent-map.test.mjs — <the new title>` (allowed:
  verification lines only). Tests stay on stand-ins: no test may read `docs/agent-map.md` or any repository document
  (`test/e538-no-doc-reads.test.mjs`).
- **Expected red**: the re-pinned test is red against the unchanged checker (at 102,400 bytes it still exits 1, and
  the message names 40,960), so it is the one manifest entry; T-E561-02 turns it green.
- **Ordering**: the cap is raised (T-E561-02) before the map grows (T-E561-03..05); the map is 38,055 bytes at base
  and the corrections will pass 40,960.
- **Checker quirks (carried from E560)**: outside generated blocks, any backticked `word:N` is read as a file
  citation and must resolve to an existing line — put no non-path `x:N` in backticks; every non-empty line under
  `## Rulings index` must be a valid index line, and that section stays last. The checker proves a cited line
  exists, not that it says the thing: sr-engineer opens every line it cites.
- **Ticket citations verified at the cut (head `e1faa2cf`)**: `docs/release-cd.md:3`, `:59-69` (Before you trigger),
  `:86-107` (dispatch again or resume by hand), `:109-117` (Manual fallback); `tools/transitions.ts:266-271`
  (`code-reviewer:PASS` → pm, researcher, release-engineer, design-auditor); `.github/workflows/ci.yml:3-42` (push
  and pull_request triggers, build, test, scenario-test check, agent-map check); `package.json:20-25` (`prebuild`,
  `build`, `postbuild`, `pretest`, `test` via `scripts/test-lock.mjs`); `scripts/release.mjs:519`
  (`check-bookkeeping.mjs`); `bin/agc-init.mjs:1491-1523` (`feature finish --shipped|--abandoned`);
  `docs/lane-protocol.md:94` (§5 mailbox), `:118-120` (cut pre-review, twice with architect), `:133-147` (non-lane
  sessions), `:151` (`agc check` before the report), `:170-177` (§7 mid-wave base fix);
  `content/coord-03-core-fallback.md:11` (lease freed by PASS, release-engineer closing write, batch stop, TTL);
  `tools/lane-launch.ts:19` (imports `tools/join-precondition.ts`). All hold.
- **Size**: map 38,055 bytes at base; new cap 102,400 (R1). If the 14 corrections do not fit, sr-engineer stops
  with `status: Blocked` naming the byte count; content is not cut silently.
- `docs/agent-map.md` must pass `npm run check:md-tables` and `scripts/check-doc-reads.mjs`; no absolute paths
  (home directory, system temp) in the map, tests or evidence.
- **Lane close-out** (manifest): before the final report run `agc check` and
  `node scripts/lane-status.mjs --lanes e561` (the last PASS evidence `covers:` lists every completed task id); no
  `git commit --amend`; after the human judges S7, the same lane session changes only the ticket status line to
  `done` and commits.
- **PM probe**: see Gate Summary.

## Gate Summary
- Visual State-Count Split / Geometric-Density Split: not triggered (no design).
- Parallel-Lane Cut: not triggered inside the lane (one ticket of the approved fan-out).
- Scope Decision: `single-feature` — one ticket; the map work splits over three sr tasks so each stays within
  `task_size` (≤ 5 files / 300 lines); they share `docs/agent-map.md` and run serially.
- Resource Audit: zero external references. Question Batch: none. Ambiguity: none.
- Cut-Approval: manifest tier (Constitution §3.1); `cut_approved` is set by the coordinator, not by PM.
- Scenario → implementation task: S4 → T-E561-02; S6 → T-E561-02; S1 → T-E561-03; S2 → T-E561-03 (tier) and
  T-E561-04 (items 6, 7 in the tier); S3 → T-E561-04 (items 4–7) and T-E561-05 (items 8–14); S5 → T-E561-02..05
  (each ends with `npm run check:agent-map` exit 0) and T-E561-05's final run; S7 → T-E561-05 (dry-read of
  questions 4–17 against the map; the human judges).
- Scenario → test task: T-E561-01 (qa-engineer) — S4 by the re-pinned test (expected red until T-E561-02); S5 by the
  command run verbatim; S1–S3, S6, S7 device-or-person.
- PM probe (`node scripts/test-lock.mjs -- npm test`, head `e1faa2cf`, `pretest` incl. `check:agent-map`): exit 0 —
  5320 pass / 5323 tests, 0 fail, 3 skipped, 0 cancelled, 0 `not ok` lines; no red test in any file, forbidden or
  owned.
- `node scripts/fanout.mjs check --cut specs/fanout-agent-map-release-and-reading.md e561 specs/e561-agent-map-release.md`:
  exit 0 (5 tickets, 6 tokens, 0 out of bounds).

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E561-01 | qa-engineer: re-pin the S7 size test in `test/e558-check-agent-map.test.mjs` to 102,401 / 102,400 (`CAP`, title, both regexes, WHY comment citing R1); replace only S4's verification line in the ticket with the test's path and title; write `qa_reports/expected-red_e561-agent-map-release.txt` (the re-pinned test, red against the unchanged checker); S5 command, S1–S3, S6, S7 device-or-person | none | 2 | `test/e558-check-agent-map.test.mjs` | — |
| T-E561-02 | sr-engineer: raise the cap in `scripts/check-agent-map.mjs` (constant, error message, comment) to 102,400; replace the rulings-index cap line with one citing R1 of the 2026-12-11 record, no line left stating 40 KB; re-pinned test green, `check:agent-map` exit 0 (S4, S6, S5) | T-E561-01 | 2 | `scripts/check-agent-map.mjs`, `docs/agent-map.md` | — |
| T-E561-03 | sr-engineer: correct the three wrong statements — release path (`Release` workflow, five phases, human picks `bump`, release-engineer manual fallback, script's opening/closing writes as release-engineer) in Role responsibilities and Chain routing; chain after PASS (pm, researcher, release-engineer, design-auditor; release batched separately); build gate — and add the third Rule enforcement tier (CI, npm lifecycle scripts, release script) citing `.github/workflows/ci.yml`, `package.json`, `scripts/release.mjs`; `check:agent-map` exit 0 (S1, S2, S5) | T-E561-02 | 1 | `docs/agent-map.md` | — |
| T-E561-04 | sr-engineer: add corrections 4–7 with sources — release preconditions, release failure and resume, CI's scenario-test check, npm lifecycle checks (`prebuild`, `postbuild`, `pretest`, `test-lock`; `check:bookkeeping` only in the release script; `check:md-tables`, `check:tickets` run by no script or CI step); `check:agent-map` exit 0 (S2, S3, S5) | T-E561-03 | 1 | `docs/agent-map.md` | — |
| T-E561-05 | sr-engineer: add corrections 8–14 with sources — `feature finish --abandoned`, lane `agc check` before its report, mailbox protocol, cut pre-review (twice with architect) and `agc feature reseed`, mid-wave base fix, non-lane sessions, feature-close roll-up / other lease frees / join precondition; dry-read questions 4–17 against the map; `npm run build && npm run check:agent-map`, `check:md-tables`, full `npm test` (S3, S5, S7) | T-E561-04 | 1 | `docs/agent-map.md` | — |
