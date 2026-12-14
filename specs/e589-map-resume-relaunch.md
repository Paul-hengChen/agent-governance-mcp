# e589-map-resume-relaunch

## Problem Statement
The Lane lifecycle entry of the agent map, `docs/agent-map.md:216`, lists how a stopped lane resumes in its
`Resume:` clause: a question stop with a `人類` ruling row, and a lane whose stopped tickets all await manual
verification, by `--relaunch`. It omits the third case the integrator SOP defines at
`content/skill-integrator.md:165` (verified at base `ddd4f2b3`: the paragraph **Send-back after a batch lane's
final report**): after a batch lane's final report the integrator sends a send-back (`type: reply` naming that
report) and runs `--relaunch` to give the lane a new session. A map reader looking for how a lane resumes after a
send-back does not find it, and the following clause's `either request` counts only two cases.

## User Stories
- As a reader of the agent map, I want the Lane lifecycle `Resume:` clause to name the send-back relaunch, so that I find all three ways a lane gets a new session in one place.

## Acceptance Criteria
Ticket: docs/tickets/E589.md

- S1 — The Resume clause names the send-back relaunch
- S2 — The map keeps its line count and passes its check

Implementation note for sr-engineer (not a contract; the ticket file is): edit only line 216. Add, after the
manual-verification case of the `Resume:` list, a clause naming the send-back after a batch lane's final report
followed by `--relaunch`, citing `content/skill-integrator.md:165`; replace `either request` with wording that
covers all three cases (the ticket suggests `any of these requests`), keeping the existing
`tools/lane-launch.ts:1144-1159` citation (the send-back relaunch is queued the same way,
`content/skill-integrator.md:165`). The edit must not add or remove a line: the map stays 263 lines so the section
ranges in its index (read by `test/e562-agent-map-index.test.mjs` S8) do not move. Do not run `npm run agent-map`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | feature introduces no user-facing string; the map line is documentation text whose required content is fixed by `docs/tickets/E589.md` S1 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Every other line of `docs/agent-map.md`.
- The `scripts/release.mjs:443-452` citation on line 139 (ruling R3 keeps it).
- Regenerating the map (`npm run agent-map`); any `content/**`, `test/**`, `dist/**` change.

## Dependencies / Prerequisites
None. Base `ddd4f2b3`. Ruling R2 of `docs/discussions/2026-12-14-wave1-review-leftovers.md`. No design file
(mode = no-design); no external references (Resource Audit: zero hits). Chain (fan-out manifest
`specs/fanout-e589-e590.md`, section 交給 lane 的 PM): v5 — qa-engineer records "no new test", the scenario list
and `qa_reports/expected-red_e589-map-resume-relaunch.txt` stating there is no expected red; sr-engineer edits
line 216; code-reviewer runs S1 and S2 verbatim plus the full suite per `docs/lane-protocol-addendum.md` §3 and
writes PASS. No architect hop (one line of one doc).

PM probe (2026-12-14, at base `ddd4f2b3`, `node scripts/test-lock.mjs -- npm test`): exit 0, 5398 tests,
5395 pass, 0 fail, 3 skipped. Red test files: none.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E589 | Agent map `:216` `Resume:` clause names the send-back relaunch (`content/skill-integrator.md:165`) and `either request` covers all three cases; map stays 263 lines (S1, S2). Tasks: T-E589-01 qa-engineer (no new test, scenario list, expected-red manifest with no entries), T-E589-02 sr-engineer (edit line 216, S1+S2); code-reviewer judges (S1, S2, full suite) and completes both | none | 1 | `docs/agent-map.md` | — |
