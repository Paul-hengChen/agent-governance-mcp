# e625-architecture-guides

Ticket: docs/tickets/E625.md

## Problem Statement

`docs/qa-flow-enforcement-architecture.md` is the v3.2.0 design blueprint with dated amendments; the sections it
calls current describe removed mechanisms (the visual round and its cap, `MIGRATION_HINT`, a 17-step pipeline, the
source-credibility gate). Only its `## ALLOWED_TRANSITIONS Matrix` table and its judge rule still describe the live
system, and the matrix is machine-read at `postbuild` by `scripts/check-transitions-sync.mjs`, copied by the
`Dockerfile` and pinned by two tests. Several other architecture and process guides carry stale lines (ticket
Context lists each, with the code line that disproves it). The human ruled (spec-workshop 2026-12-20, R1, R2, R3, R5,
R6, R13, R17, R19) to move the matrix and the judge rule into `docs/architecture.md`, retire the old file, and fix
the stale lines before 6.0.0.

## User Stories

- As a maintainer, I want the transition matrix in the architecture guide and still checked at build, so that one
  current document describes the routing chain and it cannot drift from `tools/transitions.ts`.
- As an integrator, I want the lane protocol and the integrator SOP to say qa-engineer starts after the architect's
  second pre-review, so that I dispatch the role the server actually accepts.
- As a gate-retro reader, I want the retired-rule ledger to list the four retired codes, so that the ledger is a
  true record.

## Acceptance Criteria

Ticket: docs/tickets/E625.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11 (the ticket file is the contract; each scenario carries its own
verification line). No scenario added during build at cut time.

Scenario to task mapping: S4, S7 -> T-E625-01 (tests); S1-S4 -> T-E625-02; S5 -> T-E625-03; S6, S7 -> T-E625-04;
S8-S10 -> T-E625-05; S11 -> T-E625-06.

## Copy / Strings

The ticket file fixes no exact wording; the strings below are the cut's intent, the builder words the prose, and
qa-engineer pins whatever wording S7 needs (interface detail per the ticket format).

| string id | exact text (quote verbatim) | source |
|---|---|---|
| arch.matrix-heading | `## ALLOWED_TRANSITIONS Matrix` | ticket E625 S1 (parser anchor, `scripts/check-transitions-sync.mjs`) |
| sync.mirror-missing | `mirror spec not found at docs/architecture.md.` | ticket E625 S1/S4 (path substituted into the existing message) |
| integrator.arch-hop | Architect-hop bullet of `content/skill-integrator.md:102`: "sr-engineer starts" / "lets sr-engineer start" become qa-engineer wording | ticket E625 S6 |
| lane-protocol.arch-hop | `docs/lane-protocol.md:119`: "sr-engineer 也在這之後才開始" / "才派 sr-engineer" become qa-engineer wording | ticket E625 S6 |
| ledger.rows | four rows `VISUAL_ROUND_EXCEEDED` (`e60b2418`), `SOURCE_CREDIBILITY_UNVERIFIED`, `BASELINE_MANIFEST_MISSING`, `BASELINE_PROVENANCE_INCOMPLETE` (`6e9ed712`) | ticket E625 S9 |

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Implementation notes (for the build roles)

- **Matrix move (S1–S3)**: copy the matrix table and its key line into `docs/architecture.md` under exactly one
  `## ALLOWED_TRANSITIONS Matrix` heading, with no other table between it and the next `## ` heading (the parser
  treats every table row there as a matrix row). The long historical footnote is cut to what is current (22 keys,
  exit keys for release-engineer and design-auditor, researcher removed). Self-loop, round-cap (review cap only —
  no `VISUAL_ROUND_CAP`), hop cap, sr-return cap and Amend-Resume text may follow as prose; the "Removed steps"
  table must not sit under the matrix heading.
- **Judge rule (S2)**: its own `## ` section whose heading contains "Judge"; drop every `MIGRATION_HINT` and
  `docs/migration-v5.md` mention.
- **`tools/transitions.ts` (S3)**: comments only (`:3-4`, `:242`) point to `docs/architecture.md`. Keep every
  string other tests pin or ban: no `integrator` (`test/e178a-integrator-role.test.mjs:201`), the AgentName union
  shape (`test/skill-evolution-v3.11.test.mjs:72`), no `| "SCOPE_DECISION_REQUIRED"` and no fs import
  (`test/visual-evidence-gate.test.mjs:641-648`), `const HOP_CAP = 14;` (`test/e295-hop-cap-and-sop-halves.test.mjs`),
  the HOP_CAP comment from `// v9 (d2-server-brake-accounting) — const-01 Limits` with "independent brake" and
  "before or after any round cap" (`test/e431-test-first-server-path.test.mjs:853-860`). Rebuild
  `dist/tools/transitions.*` with `npm run build`.
- **S5 lines**: `docs/architecture.md:249` (five roleGuides roles, `prompts/role-guide.ts:22-28`), `:265` (metrics at
  the judge's PASS; SQLite keeps `visual_round` and `qa_round`), `:132` (implement / fix / refactor → pm →
  qa-engineer), `:39` (no "14 modules"; 12 predicate modules plus `registry.ts` and `pipeline.ts`).
- **S8**: add the re-baseline exception to `docs/ticket-format.md:162-164`, pointing to the later paragraph (`:260`).
- **S11 (R22 amendment)**: `docs/tickets/E563.md` now belongs to this lane. Remove every citation of the retired
  file per E627's rule: remove the path and the words that only introduce it, keep the rest; remove a sentence that
  says nothing without the path; drop both allowed-paths entries naming it. S2's Verification line becomes exactly
  `- Verification: test test/check-version.test.mjs — CTS-11: E625 S4 — docs/architecture.md absent -> fails loud and names the docs/architecture.md path`
  (the current CTS-11 title at `test/check-version.test.mjs:384`); S3 loses only the path; S4 is deleted whole.
  `node scripts/check-tickets.mjs docs/tickets/E563.md` exits 0.
- **S10**: `docs/dependency-advisories.md:29`, `:280`, `:291` name the release runner as this repository's own
  release skill (`.claude/skills/agc-release-engineer/scripts/release.mjs`), not agc tooling.

## Out of Scope

- Every line of `docs/agent-map.md` (E629, wave 3), including its line-number citations of files this lane edits.
- Citations of the retired file in `CHANGELOG.md`, `docs/backlog.md`, ticket files and discussion records (E627),
  except `docs/tickets/E563.md`, which R22 moved to this lane (S11).
- `.current/history/` (R18).
- `test/e437-repo-only-paths.test.mjs` cites the retired path only inside ban assertions (`!includes`); they keep
  passing after the deletion, so it is not edited.

## Dependencies / Prerequisites

- None blocking. Wave 1 of `specs/fanout-e624-e629.md`, no `depends on`.
- No question batch: the ticket and its Context decide every behaviour; zero external references found (the
  ticket's `source:` and `design:` are empty; no URL, design link or tracker reference in the ticket).
- Visual Structural Assertions omitted: no `design/<feature>.md`, no design (non-design feature).
- No architect hop: a doc move, a path change in one script, one Dockerfile line, comment edits and test
  re-baselines — under the ≥ 3-module / data-model / cross-cutting-API threshold. Route: pm → qa-engineer.
- qa-engineer writes `qa_reports/expected-red_e625-architecture-guides.txt` (the S4 and S7 re-baselined tests go red
  until sr-engineer's change lands); S1–S3, S5, S6, S8–S10 are command scenarios with no new test, recorded per
  Constitution §2 in pending_notes and the qa report.
- **R22 amendment (2026-12-20)**: the human ruled (`specs/fanout-e624-e629.md` Decisions row "裁決 R22") that
  `docs/tickets/E563.md` moves from E627 to E625, adding S11. Build state at the amendment: T-E625-01..05 are built
  and reviewed (`review_reports/review_T-E625-01.md`, covering T-E625-01..05, commit b85d07a0; the judge blocked only
  on E563 S2's stale CTS-11 title); only T-E625-06 remains to build. qa-engineer records S11 as a command scenario
  (no new test; the expected-red manifest is unchanged), then sr-engineer builds T-E625-06, then code-reviewer judges.
- Residual risk: a test outside the allowed paths that pins text this lane changes. If the full suite shows one, it
  is a re-baseline only if the three *Batch summary* conditions hold (append a scenario naming its full path under
  `## Added during build`, then qa-engineer updates it); otherwise stop the ticket.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E625 | Move the transition matrix and judge rule into the architecture guide, retire the old blueprint and repoint its readers, fix the stale architecture/process-guide lines, re-baseline the four pinning tests, drop the retired file from done ticket E563 (S1–S11) | none | 16 | `docs/architecture.md`, `docs/qa-flow-enforcement-architecture.md`, `docs/lane-protocol.md`, `content/skill-integrator.md`, `docs/ticket-format.md`, `docs/gate-retro-procedure.md`, `docs/dependency-advisories.md`, `scripts/check-transitions-sync.mjs`, `Dockerfile`, `tools/transitions.ts`, `dist/tools/transitions.*`, `test/check-version.test.mjs`, `test/e539-dockerfile-sources.test.mjs`, `test/e262-architect-hop-order.test.mjs`, `test/e178a-integrator-role.test.mjs`, `docs/tickets/E563.md` |
