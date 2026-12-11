# Tests — e566-e566-comment-rule (qa-engineer, T-E566-01..04)

Placement branch: dispatch brief `Test-file placement` line (repin e258a; new `test/e566-comment-scan-advice.test.mjs`, creation pre-authorized; 11 goldens).

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 | automated | `test/e258a-comment-rule.test.mjs` — `AC2 clause 3: long rationale lives in a tracked file under docs/ or commit message, one-line pointer` (source bullet + composed full `{chain:true,design:true}` and lite `{chain:false,design:false}`; "spec/design file" absent). The existing `AC3: bullet text appears in composed constitution — *` cases (every compose mode) follow the edit unchanged. |
| S2 | command | `node --test test/context-budget.test.mjs` — judge runs it; no test written (file is forbidden to edit). Currently green. |
| S3 | command | `node --test test/compose-equivalence.test.mjs` — judge runs it. qa-engineer edited the 11 goldens (T-E566-02..04); 11 cases red until T-E566-05. |
| S4 | automated | `test/e566-comment-scan-advice.test.mjs` — `S4: the scan's advice for an over-long comment names a tracked file under docs/ or the commit message, not a tracked spec` |

## Golden edit (T-E566-02..04)

Only "a tracked spec/design file" → "a tracked file under docs/" (both 26 chars) in the 11 goldens named in the spec; `skill-coordinator-monolith.txt` has no occurrence and is untouched. `git diff --numstat`: 1/1 per file; every file's byte size equals HEAD; the only changed line (x11) is
`Long rationale lives in a tracked file under docs/ or the commit message, with at most a`.

## Open Interface Details

- S4 is tested through the exported pure API of `dist/tools/comment-scan.js` (`analyzeText` → `findingsForFile(path, a, "all")` → `formatFindings`), the same imports as `test/e258b-comment-scan.test.mjs`. The input is one JS comment block of `commentLimits.maxBlockLines + 1` lines, so the test follows the limit if it changes. The asserted substring is the spec's Copy row `comment-scan.summary.advice`: "a tracked file under docs/ or the commit message".

## Red Reasons

- e258a `AC2 clause 3 …` — `content/const-15-core-tail.md:33` still reads "a tracked spec/design file" (fails on the docs/ regex).
- e566 `S4 …` — `tools/comment-scan.ts:58` advice still reads "a tracked spec or the commit message".
- compose-equivalence x11 (8 buildPromptForRole, hook-lite, hook-full, monolith cat) — goldens carry the new phrase, composed constitution still the old one.

Run (no build needed, no source touched): `node --test test/e258a-comment-rule.test.mjs test/e566-comment-scan-advice.test.mjs test/compose-equivalence.test.mjs test/context-budget.test.mjs` → 86 tests, 73 pass, 13 fail; the 13 are exactly the manifest entries. context-budget all green.

## Notes

- Ticket `Verification:` lines (SOP step 6) not rewritten: `docs/tickets/E566.md` is outside the ticket's allowed paths and the brief's placement list. Mapping is in the table above.
- CI runnability: headless `node --test`, no interaction.
