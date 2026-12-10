# e558-agent-map-skeleton

## Problem Statement
Agents that discuss agc changes with the human have built tickets on wrong premises, because nothing in the repo
gives them a current map of the server's registries, gates, pipeline and prompt composition. E558 adds
`docs/agent-map.md` with five blocks generated from the compiled registries (`npm run agent-map`,
`scripts/agent-map.mjs`) and a checker (`npm run check:agent-map`, `scripts/check-agent-map.mjs`) that keeps the
blocks, the hand-written citations, the rulings index and the size from going stale. The checker runs in `pretest`
and as the last CI step, not at build. The hand-written parts are E560's. The map is repo-only: nothing in
`content/**` names it.

## User Stories
- As an agent discussing an agc change, I want a generated map of tools, prompts, gates, pipeline steps and
  composition, so that my ticket rests on what the code does today.
- As a maintainer, I want a red check when the map drifts from the registries or cites a dead line, so that the
  map never silently goes stale.
- As an integrator fanning out a wave, I want the addendum to say which lane owns the map, so that two lanes never
  regenerate it at once.

## Acceptance Criteria
Ticket: docs/tickets/E558.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10. No `## Added during build` scenario at the cut.

Command line, block contents, exit codes and the check's failure conditions are fixed by the ticket's Context;
interface details the ticket leaves open (exact line format inside each block, stderr wording beyond the names the
scenarios require) are qa-engineer's to pin.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| marker.open | `<!-- agent-map:generated:<name> -->` | ticket E558 Context (R11) |
| marker.close | `<!-- /agent-map:generated -->` | ticket E558 Context (R11) |
| block.names | `tools`, `prompts`, `gates`, `pipeline`, `composition` | ticket E558 Context |
| npm.generate | `npm run agent-map` | ticket E558 Context, S4, S10 |
| npm.check | `npm run check:agent-map` | ticket E558 Context, S8, S9 |
| pretest | `npm run build && npm run check:agent-map` | ticket E558 Context (R12), S8 |
| ci.step | `Check agent map` with `if: ${{ !cancelled() }}` | ticket E558 Context (R12), S8 |
| rulings.line | ends with `— docs/discussions/<file>.md <id>` | ticket E558 Context (R6) |
| size.cap | `40,960` bytes | ticket E558 Context (R8), S7 |
| handwritten.headings | one empty heading each for: artifact genealogy, role responsibilities, rule enforcement, process state machines and invariants, rulings index | ticket E558 Context; heading wording authored-here by sr-engineer (E560 fills them; no scenario pins the text) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The hand-written content of `docs/agent-map.md` (E560), `docs/architecture.md` (R5), the ticket-reviewer SOP
  (E559), `postbuild`, the `Dockerfile`.
- Any change to `tools/role.ts` other than `export` before `ROLE_SKILL_MAP`; no role name added there.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): release-engineer / integrator, post-PASS.

## Dependencies / Prerequisites
- Rulings R4–R6, R8, R9, R11–R14 in `docs/discussions/2026-12-10-agent-architecture-map.md` stand; not reopened.
- Manifest `specs/fanout-agent-architecture-map.md`, lane e558, wave 1; latest `人類` Decisions row 2026-12-10.
- No `design/e558-agent-map-skeleton.md`: mode = no-design; no Visual Structural Assertions.
- Resource Audit: the ticket greps zero external references (http, figma, URL, link, JIRA …); `external_refs` omitted.
- **Architect hop: none.** The ticket fixes the CLI (`--map`, `--root`, exit codes), the five block contents and the
  checker's failure list; two standalone scripts reading existing `dist/` exports (pattern:
  `scripts/check-transitions-sync.mjs`) is not ≥ 3 modules, no new data model, no cross-cutting API. Route pm → qa-engineer.
- **Chain**: v5. qa-engineer writes the tests first and writes `qa_reports/expected-red_e558-agent-map-skeleton.txt`
  (or states none in it); sr-engineer builds and does not edit qa's tests; code-reviewer judges, runs the command
  scenarios S9 and S10 verbatim, writes PASS, `tw_complete_task`. No `chain_path` field.
- **Test placement**: `test/e558-*.test.mjs`, `test/fixtures/e558/**`, and `test/e427-ci-wiring.test.mjs` (S8 pin
  move: allow exactly one step, `Check agent map`, after "Check ticket scenario tests"). Tests never read documents
  (`test/e538-no-doc-reads.test.mjs`): stand-in maps and discussion records in a temp dir or under
  `test/fixtures/e558/`, run with `--map`/`--root`; never `docs/agent-map.md`, never `docs/discussions/**`.
- **Pins that must stay green unchanged** (forbidden files): `test/e408-core-task-alias-tail.test.mjs`,
  `test/e446-doc-writer-close.test.mjs` (role.js comment block — only `export ` is added, comments untouched),
  `test/e178a-integrator-role.test.mjs`, `test/e423-spec-workshop.test.mjs`, `test/e466-prompt.test.mjs` (no role
  name added), `test/e539-dockerfile-sources.test.mjs` (`postbuild` unchanged).
- **Ordering hazard**: once `pretest` runs `check:agent-map` (T-E558-06), `npm test` is red until
  `docs/agent-map.md` exists and passes (T-E558-07). sr-engineer lands T-E558-06 and T-E558-07 together before the
  next full-suite run. A red map check stops the lane and is reported (R14); never hand-edit a generated block.
- `docs/agent-map.md` is a tracked `.md`: it must pass `npm run check:md-tables` and `scripts/check-doc-reads.mjs`.
- `dist/**` is rebuilt and committed with the source (addendum §3).
- **PM probe** (full suite on the current tree, `node scripts/test-lock.mjs -- npm test`, base `a418a0d7`):
  exit 0 — 5308 pass / 5311 tests, 0 fail, 3 skipped, 0 cancelled, 0 `not ok` lines; no red test in any file, forbidden or owned.

## Gate Summary
- Visual State-Count Split / Geometric-Density Split: not triggered (no design).
- Parallel-Lane Cut: not triggered inside the lane (the lane is one ticket of the approved fan-out).
- Scope Decision: `single-feature` — one ticket, seven tasks each within `task_size` (≤ 5 files / 300 lines).
- Resource Audit: zero external references. Question Batch: none. Ambiguity: none.
- Cut-Approval: manifest tier (Constitution §3.1); `cut_approved` is set by the coordinator, not by PM.
- Scenario → implementation task: S1–S3 → T-E558-04; S4–S7 → T-E558-05; S8 → T-E558-06; S9, S10 → T-E558-07.
- Scenario → test task: S1–S3 → T-E558-01; S4–S7 → T-E558-02; S8 → T-E558-03; S9, S10 are command scenarios run
  verbatim by code-reviewer (qa-engineer records them as command-verified in the expected-red manifest notes, no test file).

manifest-tier: no option choice, no needs-human-ruling item

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E558-01 | qa-engineer: generator tests S1 (every block = registry entries in order, prompt loadability via exported `ROLE_SKILL_MAP`), S2 (bytes outside markers unchanged, second run idempotent), S3 (no `path:N` in generated output); stand-ins in a temp dir | none | 1 | `test/e558-agent-map-generator.test.mjs` | — |
| T-E558-02 | qa-engineer: checker tests S4 (stale `gates` block), S5 (missing file / line past end, generated-block citation skipped), S6 (rulings index with `\|` and `—` rows), S7 (40,961 vs 40,960 bytes); stand-in records under `test/fixtures/e558/` | none | 4 | `test/e558-check-agent-map.test.mjs`, `test/fixtures/e558/**` | — |
| T-E558-03 | qa-engineer: S8 wiring test (`pretest`, last CI step, `postbuild` unchanged); move the e427 pin to allow exactly the `Check agent map` step after "Check ticket scenario tests"; write `qa_reports/expected-red_e558-agent-map-skeleton.txt` | none | 2 | `test/e558-wiring.test.mjs`, `test/e427-ci-wiring.test.mjs` | — |
| T-E558-04 | sr-engineer: `scripts/agent-map.mjs` (five blocks from `dist/` registries, marker-only rewrite, create-if-missing with the five empty E560 headings, `--map`/`--root`); `export` before `ROLE_SKILL_MAP` only (S1, S2, S3) | T-E558-01 | 2 | `scripts/agent-map.mjs`, `tools/role.ts` | — |
| T-E558-05 | sr-engineer: `scripts/check-agent-map.mjs` (stale block, citations outside blocks, rulings index, 40,960-byte cap; exit 0/1, one stderr line per problem naming the fix command) (S4, S5, S6, S7) | T-E558-02, T-E558-04 | 1 | `scripts/check-agent-map.mjs` | — |
| T-E558-06 | sr-engineer: `package.json` scripts `agent-map`, `check:agent-map`, `pretest`; CI last step `Check agent map` (S8) | T-E558-03, T-E558-05 | 2 | `package.json`, `.github/workflows/ci.yml` | — |
| T-E558-07 | sr-engineer: addendum §2 lists `docs/agent-map.md` as shared generated file + fan-out assignment rule (S10); `npm run build`, `npm run agent-map`, commit `docs/agent-map.md` and `dist/**` (S9) | T-E558-06 | 3 | `docs/lane-protocol-addendum.md`, `docs/agent-map.md`, `dist/**` | — |
