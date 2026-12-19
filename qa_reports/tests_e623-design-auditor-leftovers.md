# Tests — e623-design-auditor-leftovers (T-E623-01)

## Test-file placement
Brief's `Test-file placement` line: `test/fixtures/e611/design-extract-body.txt` only. Acted on that branch: no new
test file. S1–S4 are command scenarios; the judge runs them. The fixture is the S3 contract.

## Scenario → Test Map
| scenario | test |
|---|---|
| S1 | command scenario: ticket S1 Verification line (judge runs it) |
| S2 | command scenario: ticket S2 Verification line (judge runs it); the same greps pass against the rewritten fixture |
| S3 | command scenario: `tail -n +6 .claude/skills/agc-design-extract/SKILL.md \| diff - test/fixtures/e611/design-extract-body.txt` |
| S4 | command scenario: `npm test` |

## Fixture change
Only line 22 of `test/fixtures/e611/design-extract-body.txt` (the geometric-density item) changes. Two substitutions:
- location clause → "note it in that surface's *Visual Baselines* row, in its `notes` cell, or, for a surface with no
  *Visual Baselines* row, in `## Layout / Canvas`, and flag it ..."
- owner sentence → "The extraction only **flags**; PM owns the split decision (`skill-pm` Geometric-Density Split Gate)."
sr-engineer copies line 22 of the fixture into line 27 of the skill verbatim (S3 is byte equality).

## Open Interface Details
- Location wording (spec Copy row `design-extract.density-location`, left to the writer): chosen as above; it matches
  both S2 regexes (`Visual Baselines\*? row.{0,40}notes`, `no \*?Visual Baselines\*? row`).

## Red Reasons
- S1: `docs/design-format.md` not yet edited (grep exit 1).
- S2: the skill not yet edited (grep chain exit 1).
- S3: skill line 27 still holds the old text; fixture line 22 holds the S2 text (diff exit 1).
- S4: green at the qa commit (npm test exit 0: 5262 pass, 0 fail, 2 skipped).
