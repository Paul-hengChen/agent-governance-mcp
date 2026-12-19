# e623-design-auditor-leftovers

## Problem Statement
E612 deleted the design-auditor role, and spec-workshop now writes the design file `design/<name>.md`. Two
texts outside E612's allowed paths still name the deleted role as current: the Visual Widgets paragraph of
`docs/design-format.md` and the geometric-density flag item of `.claude/skills/agc-design-extract/SKILL.md`. The
skill item also tells the extraction to note the flag in a *Source manifest* `reason` or *Out of Scope* note that
the design file does not have, and says PM writes `.current/feature-split.md`, which PM never does. The skill body
is frozen in `test/fixtures/e611/design-extract-body.txt` (E611 S5), so the fixture changes with it.

## User Stories
- As an extraction subagent reading the design-extract skill, I want the geometric-density flag to name a section
  the design file actually holds, so that the flag lands where PM reads it.
- As a reader of the design format, I want the upstream owner of the Visual Widgets table to be the role that
  exists, so that I do not look for a deleted role.

## Acceptance Criteria
Ticket: docs/tickets/E623.md

Scenarios: S1, S2, S3, S4 (rulings R1, R2 are in the ticket's Context and are not reopened).

| scenario | implementation task(s) |
|---|---|
| S1 | T-E623-02 |
| S2 | T-E623-03 |
| S3 | T-E623-01 (fixture), T-E623-03 (skill matches it) |
| S4 | T-E623-03 (full suite after both edits) |

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| design-format.widgets-owner | `spec-workshop's design file is the upstream owner because the design source carries the component names.` | docs/tickets/E623.md S1 |
| design-extract.density-owner | ``The extraction only **flags**; PM owns the split decision (`skill-pm` Geometric-Density Split Gate).`` | docs/tickets/E623.md S2 |
| design-extract.density-location | the remaining wording of the flag item that sends the flag to the surface's Visual Baselines row `notes` cell, or `## Layout / Canvas` for a surface with no Visual Baselines row | docs/tickets/E623.md S2 (exact wording left to the writer within the S2 verification regexes) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Every other mention of design-auditor (`docs/agent-map.md`, `docs/install.md`,
  `docs/qa-flow-enforcement-architecture.md`, dated records) — per the ticket's Context.
- Any other sentence of `docs/design-format.md` or the skill.
- `content/**`, compose goldens, `test/context-budget.test.mjs`, `docs/agent-map.md`, `dist/**`.

## Dependencies / Prerequisites
- E612 is done (design-auditor deleted).
- No design file: the ticket's `design` field is empty; Visual Structural Assertions omitted (no
  `design/<feature>.md`). No external references (Resource Audit: zero hits beyond in-repo paths).
- No architect hop: two prose edits and one fixture, no design decision.
- Lane rules (`specs/fanout-e623.md`, "交給 lane 的 PM"): v5 chain; qa-engineer owns
  `test/fixtures/e611/design-extract-body.txt` and writes `qa_reports/expected-red_<feature>.txt` (stating it
  when there is no expected red and no new test); sr-engineer edits the two docs and never the fixture;
  code-reviewer runs the ticket's command scenarios. Trial edits go through `agc trial`, never `git checkout --`.
- `docs/agent-map.md:133` cites line ranges of `docs/design-format.md`; the one-sentence edit is expected to keep the line count of that
  file, so `check:agent-map` is not expected to move. If it turns red, stop and report (not owned by this lane).

## Cut

| id | desc | depends_on | est. files | touches |
| ---|---|---|---|--- |
| T-E623-01 | qa-engineer: rewrite the geometric-density item in `test/fixtures/e611/design-extract-body.txt` to the S2 text (R1/R2 wording: S2 sentence, no `.current/feature-split.md`, flag in the Visual Baselines row `notes` cell or `## Layout / Canvas`, no Source manifest / Out of Scope); write `qa_reports/expected-red_e623-design-auditor-leftovers.txt` (S1–S3 are command scenarios, no new `test/*.test.mjs`) | none | 1 | `test/fixtures/e611/design-extract-body.txt` |
| T-E623-02 | sr-engineer: S1 — replace the upstream-owner sentence in the Visual Widgets paragraph of `docs/design-format.md` | T-E623-01 | 1 | `docs/design-format.md` |
| T-E623-03 | sr-engineer: S2+S3 — rewrite the geometric-density item of `.claude/skills/agc-design-extract/SKILL.md` so `tail -n +6` is byte-identical to the T-E623-01 fixture; then S4 `npm test` green | T-E623-01 | 1 | `.claude/skills/agc-design-extract/SKILL.md` |
