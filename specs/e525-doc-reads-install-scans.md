# e525-doc-reads-install-scans

## Problem Statement
Seven test files read repository documents (`docs/install.md`, `docs/config.md`, `docs/lane-protocol.md`) or run a checker over a copy of the whole committed tree, so editing a document turns them red. The human rulings R11, R12 and R20 (`docs/discussions/2026-12-07-install-pins-e521.md`) remove those reads with nothing in their place. This lane deletes them from the seven owned test files and leaves every other assertion unchanged.

## User Stories
- As a maintainer editing the install guide or the config reference, I want no test to read those documents, so that a wording change never turns the suite red.
- As a reviewer, I want every assertion that read no document to stay byte-unchanged, so that the deletion removes no coverage of code or served `content/**` text.

## Acceptance Criteria
Ticket: docs/tickets/E525.md

- S1 — The owned test files read no document.
- S2 — Every assertion that read no document still runs and passes.

Both scenarios carry their own `Verification: command` line in the ticket; the judge runs them verbatim.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | test-only change; no user-facing string added or changed |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Rewriting any document (E532–E537).
- The test that runs `scripts/check-doc-reads.mjs` on all of `test/` (E538).
- Wording-lock tests on `content/**`, `templates/**` or code, and stale tests unrelated to documents (R15).
- Any file outside the owned set, including other tickets' files (see the R14 finding below).

## Dependencies / Prerequisites
- E522 (`scripts/check-doc-reads.mjs`) is merged on this branch's base (`735d77ea`); the script runs here.
- Baseline at `735d77ea`: `node scripts/check-doc-reads.mjs <the seven files>` exits 1 and names every file (survey below confirms the ticket's list); `node --test <the seven files>` reports 146 tests, 146 pass.
- No external references (Resource Audit: the ticket cites only in-repo paths).
- No design file; mode = no-design. Visual Structural Assertions omitted.

## Change List (survey of the current files, confirms the ticket's per-file list)

Script output at base, per file: `agc-feature-lifecycle` → `docs/install.md`; `e234` → `docs/config.md, docs/install.md`; `e258b` → `docs/config.md, docs/install.md`; `e259` → `docs/config.md, docs/install.md`; `e444` → `docs/install.md`; `e447` → `docs/config.md, docs/install.md, docs/lane-protocol.md`; `e504` → `docs/install.md`. The two whole-tree scans (e234 AC16, e258b AC14) are not reported by the script (no document argument to `git archive`) but are deleted under R20, as the ticket lists them.

### Tests to delete (11)
| file | test (title prefix) | why |
|---|---|---|
| `test/agc-feature-lifecycle.test.mjs` | `AC27: docs/install.md documents both commands…` | reads `docs/install.md` (R11/R12) |
| `test/agc-feature-lifecycle.test.mjs` | `AC28: docs/install.md states the .env-never-read-into-output guarantee` | reads `docs/install.md` |
| `test/e234-hygiene-scan.test.mjs` | `AC16: an isolated copy of committed HEAD lists zero hits…` | runs `agc check` over a copy of the real tree (R20) |
| `test/e234-hygiene-scan.test.mjs` | `AC17: docs/install.md and docs/config.md describe the hygiene scan…` | reads two documents |
| `test/e258b-comment-scan.test.mjs` | `AC14: an isolated copy of committed HEAD prints no comments line…` (not the two `AC14b` tests) | whole-tree scan (R20) |
| `test/e258b-comment-scan.test.mjs` | `AC15: docs/install.md and docs/config.md describe the comment scan` | reads two documents |
| `test/e259-comment-scan-limits.test.mjs` | `AC27: docs/install.md's scan paragraph and docs/config.md's scan row…` | reads two documents |
| `test/e444-claude-local-adapter.test.mjs` | `AC15: docs/install.md documents the adapter flag…` | reads `docs/install.md` |
| `test/e447-served-text.test.mjs` | `AC12: docs/config.md has exactly one knowledge section…` | reads three documents |
| `test/e447-served-text.test.mjs` | `AC20: docs/install.md's knowledge-mode --shipped bullet…` | reads `docs/install.md` |
| `test/e504-hyphen-ticket-id.test.mjs` | `S6: the install guide shows the shape` | reads `docs/install.md` |

### Constants / helpers used only by deleted tests (delete with them)
- `test/e259-comment-scan-limits.test.mjs`: module-level `installPara`, `configRow`; the `scannedExtensions` import. `read` stays (AC28 reads `tools/comment-*.ts`).
- `test/e447-served-text.test.mjs`: `sectionLines`, `DOC_LP_1`, `DOC_LP_2`, `DOC_LP_3`, `DOC_INST_5`, `DOC_CFG_CLOSING`, `KNOWLEDGE_FINISH_HEAD`, `KNOWLEDGE_FINISH_OTHER`. `read` and `count` stay (AC11 uses both on `content/**`).
- Others (e234, e258b, lifecycle, e444, e504): qa-engineer checks each helper/import/constant the deleted tests used (`SHAPE_CATEGORIES`, `hygieneLines`, `hits`, `mkTmp`, `commitAll`, `git`, `baseEnv`, `execFileSync`, `read`, `PROJECT_ROOT` …) and removes only those left with no remaining use. At base all of them have other uses.
- Section-divider and header comments that describe only a deleted test may go with it; no surviving test changes.

### Stays unchanged
- Every other test in the seven files, byte-unchanged, including: lifecycle `AC29` (reads `bin/agc-init.mjs`, code); e258b both `AC14b` tests (read `tools/comment-scan.ts` and the test file itself, code); e259 `AC28` (reads `tools/comment-*.ts`); e447 `AC11` (reads `content/**` and served prompt output); e444's `docs/install.md` mention inside an expected CLI-output string (code output, not a read); e504 S1–S5.
- No test needs a fake-file replacement (R11): none of the deleted tests feeds a document as input to behaviour; each is a wording check or a whole-tree run.
- No surviving test title names a document it no longer reads (titles of surviving tests name no document at base).

### Watch item for qa-engineer
- `test/e258b-comment-scan.test.mjs` `AC14b: this test file obeys the same limits` checks the file's own comment ratio (≤ 30%) and longest comment block (≤ 7). Deleting code lines raises the ratio; keep it within limit by deleting comments that served only the removed tests, never by editing a surviving assertion.

### Expected counts after the change
`node --test <the seven files>`: 135 tests (146 − 11), 0 fail. All seven files keep at least one test; no file is deleted.

## R14 finding
No done ticket's Verification line names a test this lane deletes. `grep -rn` over `docs/tickets/` for the seven file names: `E504.md` Verification lines name S1–S5 only (its S6 Verification is `grep -F … docs/install.md`, not the test, so it is unaffected). `E489.md` (done) line 51 and `E520.md` (done) lines 73–76 name `e234 AC16` and several deleted tests' line numbers, but in **Context** prose, not a Verification line, so R14 does not apply; they are not in the owned set and are left untouched. Flagged here for the integrator only.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E525 | delete the 11 document-reading / whole-tree tests and their sole-use helpers from the seven owned test files | — | 7 | `test/agc-feature-lifecycle.test.mjs`, `test/e234-hygiene-scan.test.mjs`, `test/e258b-comment-scan.test.mjs`, `test/e259-comment-scan-limits.test.mjs`, `test/e444-claude-local-adapter.test.mjs`, `test/e447-served-text.test.mjs`, `test/e504-hyphen-ticket-id.test.mjs` | — |
