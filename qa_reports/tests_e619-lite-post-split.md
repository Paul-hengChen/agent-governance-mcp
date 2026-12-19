# Tests — e619-lite-post-split

Placement branch: dispatch brief `Test-file placement` line (new file pre-authorized + four named edits).

## Scenario → Test Map
| scenario | test file | test name |
|---|---|---|
| S1 | test/e619-lite-post-split.test.mjs | S1 — Lite escalates at two source files with a neutral example |
| S2 | test/e619-lite-post-split.test.mjs | S2 — A needed ticket cut stops for /teamwork |
| S3 | test/e619-lite-post-split.test.mjs | S3 — No watermark-validation section, and the lite subagent's tier is stated |
| S4 | command (judge) | `node scripts/test-lock.mjs -- npm test` |

T-E619-02 re-baselines:
- `test/e164-e167-content.test.mjs`: AC6 "points at skill-pm's Cut-Approval Gate" test deleted, AC6 comment trimmed with an E619 re-pin line.
- `test/e410-task-alias-content-tail.test.mjs`: two `skill-coordinator-lite.md` ROWS deleted; AC3 count 13 → 11 with an E619 re-pin comment.
- `test/e437-repo-only-paths.test.mjs`: site 11 test deleted (replaced by a one-line comment); lite assertion dropped from the paths test, title "three paths" → "two paths".
- `test/context-budget.test.mjs`: AC2 lean cap 6485 → 6277 (title and assertion), one E619 history line.

## Open Interface Details
- S1–S3 read the served prompt through `buildCoordinatorLitePrompt(<tmp ws>)` from `dist/prompts/coordinator-lite.js` (the `teamwork-lite` prompt builder; it reads `content/` at runtime, so no rebuild is needed after T-E619-03).
- S1–S3 match the change 1, 2, 3 and 5 strings as whole lines, verbatim from the ticket Context. S3 "last section" on the raw file = the last `## ` heading; on the served prompt = no other lite section heading follows `## Watermark`.
- AC2 cap measured as context-budget measures it (lean constitution + SEP + lite file) on a scratch copy with changes 1–5 applied, keeping the file's trailing blank line: 6277 (current 6485, −208).

## Red Reasons
- S1: lite step 3 still says `≥ 3 files`; config example cites `tools/config.ts`/`tools/handoff.ts`.
- S2: the "Cut-approval halt (SOP-ceiling)" bullet still tells lite to present the cut inline and HALT.
- S3: `## Subagent Reply Watermark Validation` with `validateWatermark` / `watermark-check.js` still present; no `## Watermark` section.
- context-budget AC2: cap now 6277, unchanged lite file measures 6485.
- e516 S5: re-measures the AC2 cap and requires equality; 6485 ≠ 6277 until T-E619-03.

Verified: with the changes 1–5 scratch copy of `content/skill-coordinator-lite.md` in a scratch tree, all five go green and the still-passing pins the ticket lists (teamwork-lite, e391, e407, e408, e409, e425, e453, e462, e610, e269, feature-scope-gate, skill-evolution-v3.11, skill-manifest, subagent-templates) stay green (243/243).
