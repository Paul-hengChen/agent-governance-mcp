# Review — T-E510-02

## Round 1 — APPROVED — by code-reviewer

Base `2a6431aa`. Implementation commit 5e1b960a (`gates/open-tasks.ts`, `tools/handoff-orchestrator.ts`, rebuilt
`dist/`). The tests (T-E510-01) are reviewed in `review_reports/review_T-E510-01.md`, which also carries the
`covers:` line for the round.

## Summary
- `listOpenFeatureTasks` gains an optional third parameter `activeFeature`; when given, a row whose whole id matches
  `T-<ticket>-NN` is skipped when the lower-cased ticket part is not a whole hyphen part of the lower-cased feature.
- The `PASS_TASKS_INCOMPLETE` step passes `parsed.active_feature`; rejection text and hint unchanged.
- `gates/registry.ts` untouched; dist rebuilt from source shows no diff; diff stays in the owned paths.
- Verdict: APPROVED.

## AC Completeness
AC1 — implemented — gates/open-tasks.ts:59 (sibling row skipped), tools/handoff-orchestrator.ts:804 (wiring)
AC2 — implemented — gates/open-tasks.ts:66-68 (own ticket part is a feature part, so not skipped)
AC3 — implemented — gates/open-tasks.ts:20 (`T-1` does not match the id form, so it counts)
AC4 — implemented — gates/open-tasks.ts:53 (feature split into a Set of whole parts; `e900` is a part)
AC5 — implemented — gates/open-tasks.ts:68 (Set membership is whole-part equality, never a prefix test)

## Correctness
R7 semantics, checked directly on the built `listOpenFeatureTasks` with feature `e900-E902-fix` (mixed case on purpose):
- skipped: `T-E901-01`, `T-E90-01` (prefix of a part, not a part);
- kept: `T-e902-01` (case-insensitive match against a part), `T-E900-01`, `T-E9-X-01` (hyphen in the ticket part, so
  not the form), `T-1`, `T-901-01` (no leading letter), `T-AB-01` (no digit), `T-E901-01x` and `T-E901-` (not a whole
  id match), `T-E900-1` (one-digit NN of an own ticket);
- with feature `x-e178a`, `T-E178A-01` is kept (letters-digit-alnum ticket part).
- Two-argument call: `featureParts` is `null` when `activeFeature` is undefined, so the loop is byte-for-byte the old
  behaviour (e247 and the E510 context pin both pass in the full suite).
- recommended: `TICKET_ROW_ID_RE` (gates/open-tasks.ts:20) uses the `i` flag on the whole pattern, so a lower-case
  prefix row `t-e901-01` is also skipped. Spec constraint 1 says "literal `T-`". The ticket (the contract) only
  requires case-insensitive comparison of the ticket part, and lane ids are upper-case `T-` by
  `docs/lane-protocol.md`, so no lane ever writes such a row. Not blocking. A one-character follow-up
  (`/^T-([a-zA-Z]+\d[a-zA-Z\d]*)-\d+$/`) would match the spec literally.

## Quality
- No findings. The helper `isSiblingTicketRow` is small and named for what it decides; the regex comment and
  JSDoc addition are one line and two lines, stating the rule (Comment discipline satisfied). The orchestrator
  comment edit names the new exemption and its spec.

## Architecture
No architecture spec (spec: no architect hop). Constraint 1 (pure module, optional param, dedup / order / post-PASS
exemption unchanged) and constraint 2 (only the one call site changed) hold. Constraint 3: `git diff 2a6431aa...HEAD
-- gates/registry.ts` is empty; `error-code-contract` and `e35-pipeline-order` pass. Constraint 4: `npm run build` on
the head left the tree clean, so committed `dist/` matches source.

## Security
No findings. The regex is anchored, with no nested quantifiers (no ReDoS risk); input is ledger ids already parsed by
`tools/tasks-file.ts`.

## Performance
No findings. One `Set` built per call (O(parts)), one anchored regex test per open row; the call is O(rows) as before.

## Verdict
APPROVED — the change implements R7 and S1–S5 exactly, keeps the two-argument call and the hint unchanged, and adds
only one non-blocking spec-literal note.
