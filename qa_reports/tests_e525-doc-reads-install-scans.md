# Tests — e525-doc-reads-install-scans (T-E525-01)

Deletion-only ticket (docs/tickets/E525.md, rulings R11, R12, R20). No test was added; 11 were deleted.
Test-file placement branch: the seven owned test files from the dispatch brief; no new test file.
Commit: 84410118 on feat/e525-doc-reads-install-scans.

## Scenario → Test Map

| scenario | verification | test |
|---|---|---|
| S1 — the owned test files read no document | `command` (ticket line, run verbatim) | none (command scenario; the judge runs it) |
| S2 — every assertion that read no document still runs and passes | `command` (ticket line, run verbatim) plus diff review | none (command scenario; the judge runs it) |

## Deleted per file

| file | deleted tests | other removals |
|---|---|---|
| test/agc-feature-lifecycle.test.mjs | AC27 (docs/install.md commands), AC28 (docs/install.md .env guarantee) | none; the "Docs / security (AC27-AC29)" divider stays because AC29 remains |
| test/e234-hygiene-scan.test.mjs | AC16 (agc check over a `git archive HEAD` copy), AC17 (docs/install.md + docs/config.md) | the AC16 and AC17 section-divider comments; " (AC16)" dropped from the header line about concatenated literals. All helpers (`execFileSync`, `git`, `baseEnv`, `hits`, `PREFIX`, `SHAPE_CATEGORIES`, `commitAll`, `mkTmp`, `hygieneLines`, `PROJECT_ROOT`) still have other uses |
| test/e258b-comment-scan.test.mjs | AC14 (whole-tree copy scan), AC15 (docs/install.md + docs/config.md) | none; both AC14b tests unchanged. `execFileSync`, `git`, `commitAll`, `mkTmp` still used |
| test/e259-comment-scan-limits.test.mjs | AC27 (docs/install.md + docs/config.md) | `installPara`, `configRow`, the `scannedExtensions` import; header comment no longer names AC27. `read` stays (AC28) |
| test/e444-claude-local-adapter.test.mjs | AC15 (docs/install.md) | its lead comment; header no longer says "and docs/install.md" and reads "AC1..AC14, AC2b". `read`, `PROJECT_ROOT` still used |
| test/e447-served-text.test.mjs | AC12 (docs/config.md, docs/install.md, docs/lane-protocol.md), AC20 (docs/install.md) | `sectionLines`, `DOC_LP_1..3`, `DOC_INST_5`, `DOC_CFG_CLOSING`, `KNOWLEDGE_FINISH_HEAD`, `KNOWLEDGE_FINISH_OTHER`, the AC12 / AC20 divider comments; header rewritten to describe AC11 only. `read`, `count`, `os` stay (AC11) |
| test/e504-hyphen-ticket-id.test.mjs | S6 (docs/install.md) | its divider comment. `PROJECT_ROOT` still used by `AGC_INIT` |

Every surviving test is byte-unchanged (only deletions plus header-comment edits in the diff). No surviving test title names a document. Range labels in headers (lifecycle "AC1-AC29", e234 "AC1-AC18", e258b "AC1-AC16", e504 "S1-S6") were left as spec references.

## Counts

- Before (base 735d77ea, per the spec): 146 tests, 146 pass.
- After: 135 tests, 135 pass, 0 fail (146 − 11). Every file keeps at least one test.
- Diff: 7 files changed, 9 insertions(+), 290 deletions(-).

## Command results

| run | command | result |
|---|---|---|
| before commit | S1 Verification line (verbatim) | exit 0 |
| before commit | S2 Verification line (verbatim) | exit 0; tests 135, pass 135, fail 0 |
| after commit | S1 Verification line (verbatim) | exit 0 |
| after commit | S2 Verification line (verbatim) | exit 0; tests 135, pass 135, fail 0 |

e258b `AC14b: this test file obeys the same limits` passes after the deletions (ratio ≤ 30%, blocks ≤ 7).

## Open Interface Details

None. Deletion only; no interface decided.

## Red Reasons

None. No new or updated test; nothing is red.

CI Runnability: headless, no human interaction.
