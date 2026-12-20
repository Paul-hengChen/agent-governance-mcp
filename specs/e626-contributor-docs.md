# e626-contributor-docs

## Problem Statement
The contributor-facing text (`CLAUDE.md`, `CONTRIBUTING.md`), two source header comments (`index.ts`,
`tools/role.ts`), the Claude Code adapter template and the `package.json` description have drifted from the code:
wrong tool and pipeline-step counts, removed release files and a missing `research/` directory still listed, a
`GATE_REGISTRY` and `tools/exemptions.ts` description that does not match the fields, a hook trigger list without
`TODO.md`, a four-role union comment over a seven-key map, a layout without `templates/ticket.md`, and a package
description that claims "constitution enforcement". Ticket E626 lists every finding; this feature fixes them before
6.0.0.

## User Stories
- As a contributor to agc, I want the repository docs and header comments to match the code, so that I do not act on
  removed files or wrong counts.
- As an npm reader, I want the package description to say what the server does, so that it matches the repository's
  About text and does not overclaim enforcement.

## Acceptance Criteria
Ticket: docs/tickets/E626.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| package.description | `MCP server that gives AI coding agents across IDEs and sessions one constitution, role SOPs and shared project state — and rejects invalid state writes on the server side.` | docs/tickets/E626.md Context and S7 (human ruling R16, `docs/discussions/2026-12-20-doc-staleness-sweep.md`) |
| index.header.counts | `13 tw_* tools` and `15-step` | docs/tickets/E626.md S1 |
| doc and comment rewrites | contributor-doc wording for S2–S6, S8 | authored-here — contributor documentation, no canonical copy source; constrained by the ticket's scenarios and banned-string list |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The adapter version stamps (`agc-version`) in `CLAUDE.md` and the templates; the release moves them.
- Every line of `docs/agent-map.md`, including its citations into `CLAUDE.md` (E629, wave 3).
- `AGENTS.md`, `.antigravityrules`, `content/**`, `test/**`.
- Any change to code behaviour: `index.ts` and `tools/role.ts` change only in comments; the `ROLE_SKILL_MAP` keys and
  values and the agent-map generated block stay unchanged.

## Dependencies / Prerequisites
- None blocking. Wave 1 lane of `specs/fanout-e624-e629.md`; no dependency on other lanes.
- No external references: the Resource Audit found none (the ticket's references are repository paths and in-repo
  tickets). No design file; Visual Structural Assertions omitted (no `design/<feature>.md`).
- Constraints carried from the ticket and the integrator:
  - `CLAUDE.md`'s `- Governance context:` line equals the line in `templates/agent-adapters/claude.md` byte for byte
    (S5); the template line must not equal any constitution line (`test/agc-adapters.test.mjs:286-300`).
  - Banned in `index.ts`: `evidence_schema`, `emit*Telemetry`, `VISUAL_ROUND_*`, the E592 codes; the version literal
    stays. Banned in `tools/role.ts`: `integrator`, `doc-writer`, `release-engineer`, `qa-engineer:PASS`,
    "Post-chain roles.", "Side-channel constraint", `spec-workshop`, `conductor` (test files cited in the ticket).
  - `tools/role.ts` feeds the agent-map generator; only the comment changes. If `npm run check:agent-map` reports the
    generated block stale, stop the ticket and report.
- Test plan: S1–S8 are command verifications over doc and comment text; S9 is the build and full suite. Per
  Constitution §2, qa-engineer records no new test, says so in `pending_notes` and its qa report, and writes
  `qa_reports/expected-red_e626-contributor-docs.txt` stating that no red test is expected.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| E626 | Contributor docs, `CLAUDE.md`, `index.ts` / `tools/role.ts` header comments, Claude Code adapter template and `package.json` description match the code (S1–S9) | none | 8 | `CLAUDE.md`, `CONTRIBUTING.md`, `index.ts`, `tools/role.ts`, `package.json`, `templates/agent-adapters/claude.md`, `dist/index.*`, `dist/tools/role.*` |

## Tasks

Lane ledger `.current/e626/tasks.md`:

- T-E626-01 [P0] qa-engineer: confirm S1–S9 are command verifications; record no new test (Constitution §2) in the qa report and `pending_notes`; write the expected-red manifest with no entries | depends_on: none
- T-E626-02 [P0] sr-engineer: `index.ts` header counts (S1), `tools/role.ts` `ROLE_SKILL_MAP` comment (S6), `package.json` description (S7), rebuild `dist/index.*`, `dist/tools/role.*` | depends_on: T-E626-01
- T-E626-03 [P0] sr-engineer: `CLAUDE.md` and `CONTRIBUTING.md` — drop `release-cd` and release scripts from layouts, drop `research/` (S2); `GATE_REGISTRY` and `tools/exemptions.ts` descriptions (S3); dependency-audit bullet (S4); list `templates/ticket.md` (S8) | depends_on: T-E626-01
- T-E626-04 [P0] sr-engineer: `- Governance context:` line names `TODO.md` in `templates/agent-adapters/claude.md` and `CLAUDE.md`, byte-identical, not equal to any constitution line (S5) | depends_on: T-E626-03
- T-E626-05 [P0] sr-engineer: `npm run build` + `npm test` green, `npm run check:agent-map` clean (S9) | depends_on: T-E626-02, T-E626-04
