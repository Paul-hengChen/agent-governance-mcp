# e531-doc-reads-migration-sweeps

## Problem Statement
Eleven test files either read repository documents (git-tracked `.md` files outside `content/`, `templates/` and
`test/fixtures/`) and pin their wording, tables or structure, or run a checker over the real tree (the real
`docs/backlog.md`, every real `specs/fanout-*.md`, a `qa_reports/` baseline). Either way, editing a document turns
the suite red. The human ruled (R11, R12, R14, R15, R20 in `docs/discussions/2026-12-07-install-pins-e521.md`) that
no test reads a document, that document-equals-code checks go with nothing in their place, and that whole-tree
checker runs go too (the release script and `agc check` still run those checks). This feature deletes those
assertions from the owned test files and keeps every assertion that reads no document byte-unchanged.

## User Stories
- As a maintainer editing a document, I want no test to read it, so that a wording change cannot turn the suite red.
- As a maintainer adding a fan-out manifest or a backlog row, I want no test to sweep the real tree, so that a new manifest or row cannot turn an unrelated test red.

## Acceptance Criteria
Ticket: docs/tickets/E531.md

Scenarios: S1, S2.

### Survey (re-checked on this branch, base `735d77ea`)
`node scripts/check-doc-reads.mjs <file>` on each owned file, before the change:

| file | exit | documents read (checker output) | whole-tree run (R20) |
|---|---|---|---|
| `test/e431-test-first-server-path.test.mjs` | 1 | specs/qa-flow-enforcement-architecture.md | — |
| `test/e433-test-first-rules.test.mjs` | 1 | docs/architecture.md, docs/lane-protocol-addendum.md, docs/lane-protocol.md, docs/release-cd.md | — |
| `test/e435-remove-old-path.test.mjs` | 1 | docs/migration-v5.md | — |
| `test/e453-served-text-v5.test.mjs` | 1 | docs/architecture.md, docs/config.md, docs/lane-protocol.md, docs/migration-v5.md | — |
| `test/e462-stale-comments-wording.test.mjs` | 1 | docs/migration-v5.md | — |
| `test/check-md-tables.test.mjs` | 1 | docs/backlog.md | AC7 (checker on the real tree) |
| `test/e299-check-bookkeeping.test.mjs` | 0 | — | REAL-CORPUS (checker on the real tree) |
| `test/e283-validate-handoff.test.mjs` | 1 | specs/*.md | AC-E283-11 (every real `specs/fanout-*.md`) |
| `test/e235b-relative-worktree.test.mjs` | 1 | specs/*.md | R11 repo sweep (every real `specs/fanout-*.md`) |
| `test/e443a-wave-columns.test.mjs` | 0 | — | A1-3 subtest (real `specs/fanout-*.md` vs a `qa_reports/` baseline) |
| `test/e92-e86-handoff-write-boundary.test.mjs` | 1 | docs/backlog.md, specs/e92-e86-handoff-write-boundary.md | corpus sweep (`docs/backlog.md` half) |

The survey matches the ticket's (taken at `fd387d58`). The two exit-0 files carry only a real-tree run the checker
cannot see (a CLI `validate` / checker run, not a file read); R20 removes them anyway.

### Reading rule applied (from the ticket's *How to change them*, and S2)
- An **assertion reads a document** when any value it asserts on, or any value in its message, is derived from
  document text, or from a checker / CLI run over the real tree (R20). Such an assertion is deleted.
- An assertion whose operands come only from code, `dist/`, `content/**`, `templates/**`, `test/fixtures/**`,
  temp-dir fixtures or constants in the test file **stays byte-unchanged** (S2), even when the rest of its test is
  deleted. Where a single loop or list mixes a document input with non-document inputs, only the document input is
  removed from the list; the asserting line stays byte-unchanged and now reads no document. These cases are marked
  **[S2-literal]**.
- Checking only whether a path exists (`fs.existsSync`) is not a read and stays.
- `git diff --name-only` over a closed historical range (e433 AC12, which names `CLAUDE.md` as a path) is not a read
  of current document text and is not in the ticket's list; it stays.
- A test left with no assertion is deleted; a subtest left with no assertion is deleted; a constant / helper used
  only by deleted assertions is deleted; an import left unused is deleted. A title that names a document it no longer
  reads is replaced with the exact title given below. Header / banner comments that describe a deleted read are
  trimmed to match (comments only; no other comment changes).
- No file is left with zero tests, so **no file is deleted**.
- **R11 fake-file replacement: none needed.** The only owned tests that feed document text into product code are the
  real-tree sweeps (e283 AC-E283-11 and e235b R11 feed real `specs/fanout-*.md` into `validateManifest` /
  `runValidate` / `parseManifest`; e92-e86 feeds real `docs/backlog.md` lines into `tw_update_state`; e443a A1-3 and
  check-md-tables AC7 / CQ-9 and e299 REAL-CORPUS run checkers on the real tree). R20 names each of these kinds as
  deleted, not replaced. Every other flagged read is a wording / structure pin (R11) or a document-equals-code check
  (R12).

### Per-file changes (qa-engineer, T-E531-01)

**`test/e431-test-first-server-path.test.mjs`**
- Test `OVERLAY (E435): one 22-key ALLOWED_TRANSITIONS equals the frozen contract table in order, and its doc mirror equals it; no TEST_FIRST_OVERLAY, no overlay tables`:
  delete `const md = …qa-flow-enforcement-architecture.md…`, `const doc = …`, the `"doc matrix mirrors the one table"` `deepEqual`, and the `"overlay tables gone"` assertion.
  Keep unchanged: the WHY comment, `TEST_FIRST_OVERLAY === undefined`, `src`, `src.length === 22`, `deepEqual(src, TABLE_22)`.
- Retitle to exactly: `OVERLAY (E435): one 22-key ALLOWED_TRANSITIONS equals the frozen contract table in order; no TEST_FIRST_OVERLAY`.
- Delete helper `parseOverlayTable` (used only by the deleted half). `TABLE_22`, `fs`, `ROOT` stay.

**`test/e433-test-first-rules.test.mjs`**
- Delete test `AC10 (E435): architecture / release-cd — chain.docs, qa opus row and pin sentence, one-judge release gate wording` and its `// ---- AC10` banner (every assertion reads docs/architecture.md or docs/release-cd.md).
- Delete test `AC13: lane-protocol test-ownership lines name the bug-ticket exception; every other line and heading is unchanged` and its `// ---- AC13` banner (live half reads docs/lane-protocol.md and the addendum; closed-range half reads them through `git archive`).
- Delete constants `BASE_LP`, `BASE_LPA`, `END_LP`, `END_LPA`; delete COPY entries `chainDocs`, `oldReleaseGate` (with its `// E433's two-judge release wording …` comment line), `releaseCd63`, `releaseCd69`, `releaseCd95` (with the `// E435 architecture Copy (T-42), verbatim.` comment line). `textAt`, `rangeSkipReason`, `BASE_REGISTRY_TEXT`, `END_REGISTRY_TEXT`, `changedBetween`, `read`, `content`, `count` and every other COPY entry stay (AC9 / AC12 / AC8 / others use them).
- Header comment: line 2 becomes `AC1-AC9, AC12 (non-golden parts) (E433)`; "Base-relative checks (AC9, AC12, AC13)" and "the closed-range parts (AC9, AC12, AC13)" drop AC13.
- AC12 stays byte-unchanged (its `changedBetween(…, "CLAUDE.md", …)` is a closed-range `git diff --name-only`, not a read).

**`test/e435-remove-old-path.test.mjs`**
- **[S2-literal]** Test `AC8: docs/migration-v5.md covers mid-flight handoffs, agent re-copy, skill-qa-visual override, the in-context wording, re-stamping and SQLite`:
  delete `const md = fs.readFileSync(p, …)`, `const must = […]`, the `for … assert.match(md, re, what)` loop and the `"sr_return cap not enforced in SQLite"` match.
  Keep unchanged: `const p = path.join(ROOT, "docs", "migration-v5.md");` and `assert.ok(fs.existsSync(p), "docs/migration-v5.md exists");` (a path-existence check, not a read).
- Retitle to exactly: `AC8: the v5 migration guide file exists`.

**`test/e453-served-text-v5.test.mjs`**
- Test `AC5`: delete the last two statements (`const body = norm(section(read("docs", "migration-v5.md"), …))…` and `assert.equal(body, COPY["mig.restamp"], …)`). The agc init / check run on the temp workspace stays unchanged.
  Retitle to exactly: `AC5: following the re-stamp steps on a 4.0.0-stamped workspace ends with agc check exit 0`.
- Test `AC6`: delete `table`, `rows`, the `no sr-engineer:* row` assertion, `ip`, `bl` and their two `deepEqual`s. Keep unchanged: the WHY comment, `req` and the three `validateTransition` assertions.
  Retitle to exactly: `AC6: validateTransition rejects sr-engineer:Blocked → code-reviewer:In_Progress and accepts sr-engineer:Blocked → sr-engineer:In_Progress and sr-engineer:In_Progress → code-reviewer:In_Progress`.
- Delete tests `AC7: migration guide SQLite / HTTP section …` and `AC8: migration guide What changed …` (every assertion reads docs/migration-v5.md).
- Test `AC9`: delete `const arch = cells(lineStarting(read("docs", "architecture.md"), …))` and its `arch.review_round_cap` assertion; everything else unchanged.
  Retitle to exactly: `AC9: review_round cap row says 4 (equal to the server cap) with limits.review_round.meaning; transitions comment agrees; check-only sites unchanged`.
- Test `AC10`: delete `const arch = read("docs", "architecture.md")` and the three `arch` assertions; the content loop, hop row and const-15 assertions stay unchanged.
  Retitle to exactly: `AC10: hop cap is stated per feature (reset only by an active_feature change) in Limits and const-15`.
- Test `AC11`: delete `const mig = read("docs", "migration-v5.md")` and its two assertions; everything else unchanged. Title unchanged (names no document).
- Delete tests `AC21: docs/config.md skill-override caveat …` and `AC22: lane-protocol hop-continuation (b) …` (every assertion reads docs/config.md or docs/lane-protocol.md).
- Delete COPY entries `arch.review_round_cap`, `arch.autoroute`, `config.caveat_skill`, `mig.schema`, `mig.mixed_servers`, `mig.sr_return`, `mig.row_sr_ip`, `mig.row_sr_blocked`, `mig.restamp`, `mig.sqlite_checks`, `lp.hop_b`, `lp.report_tasks`. Delete helper `section` and its `// Markdown section: …` comment line. `read`, `norm`, `has`, `lines`, `lineStarting`, `cells`, `served`, `CONTENT_FILES`, `os`, `spawnSync`, `tmpDirs` stay.
- Header comment: drop "a migration guide that leaves `agc check` failing," and "and, where a doc makes a claim about the server, run the server or the CLI to show the claim holds" and "(docs wrap paragraphs)"; the `// ==== E454 — migration guide` banner becomes `// ==== E454 — re-stamp and sr-engineer transitions`.

**`test/e462-stale-comments-wording.test.mjs`**
- **[S2-literal]** Test `AC1 no line containing chain_path is added or changed in the ticket's files`: delete the `"docs/migration-v5.md"` entry from `FROZEN_TOUCHED_FILES` and the two `"docs/migration-v5.md: …"` entries from `FROZEN_CHAIN_PATH_LINES`. The test body (loop and `deepEqual`) stays byte-unchanged and now reads code files only. Title unchanged (names no document). Fix the trailing comma of the shortened arrays so the file parses.
- Delete the three AC7 tests (``AC7 `## What changed` has mig.midline as its own bullet``, ``AC7 `## SQLite / HTTP mode` has mig.sqlite_checks immediately followed by mig.review_evidence, no server mix``, `AC7 no paragraph, bullet or row of the base migration guide is removed`) and the `// AC7 — migration guide` banner block.
- Delete `MIG`, the AC7 `section` helper, `bullets` (with its comment), COPY entries `migMidline`, `migReviewEvidence`, `migSqliteChecks` (with its `// e453 row mig.sqlite_checks …` comment), and `FROZEN_MIG_UNITS` (with its two-line `// docs/migration-v5.md at base, …` comment). `norm`, `lines`, `read`, `FROZEN_TR_MIGRATION_HINT_LINE` (a `tools/transitions.ts` line) stay.
- Header comment: drop "and the migration guide sentences" (line 5) and "the migration guide paragraphs" from the re-pin notice.

**`test/check-md-tables.test.mjs`**
- Delete test `AC7 (real corpus, informational count NOT pinned here): …` and its `// AC7 — the real docs/backlog.md run …` banner block (R20: checker on the real tree).
- Delete test `CQ-9 (real corpus, rewritten by E299 AC12): …` (reads the real docs/backlog.md and runs the checker on the real tree).
- In the `// ADV-* —` banner, drop the sentence "the real-corpus checks (AC7, CQ-9) assert exit 0 and zero violations, never a fixed count, because docs/backlog.md is edited by concurrent lanes." `PROJECT_ROOT`, `spawnSync`, `REAL_SCRIPT`, WIRING stay.

**`test/e299-check-bookkeeping.test.mjs`**
- Delete test `REAL-CORPUS (AC13/AC16): the real script against this repository exits 0 — …` (R20). No constant/helper goes (`PROJECT_ROOT`, `spawnSync` still used).

**`test/e283-validate-handoff.test.mjs`**
- Delete test `AC-E283-11 (invariant) no committed manifest that is not closed gets a handoff error` (R20; every operand, `files.length > 0` included, comes from the real `specs/fanout-*.md` listing or text).
- Header comment: line 2–3 "AC-E283-1..10 and the structural form of the hard condition AC-E283-11:" becomes "AC-E283-1..10:"; drop the last two lines ("The committed specs/fanout-*.md are read only for an invariant …"). No constant/helper goes.

**`test/e235b-relative-worktree.test.mjs`**
- **[S2-literal]** Test `R11 repo sweep`: delete the `...mdFiles(path.join(ROOT, "specs"), (f) => f.startsWith("fanout-")),` line and the `files.length >= 13` assertion (its count was derived from the real `specs/` listing). The fixture inputs (`F177A`, `test/fixtures/e178b`) and the per-file loop (`runValidate` no-WARN and `isAbsoluteWorktree` assertions) stay byte-unchanged.
- Retitle to exactly: `R11 fixture sweep`.
- Banner comment above `mdFiles`: "Every tracked manifest and fixture this lane owns is already in the relative form …" becomes "Every fixture manifest is already in the relative form and validates with zero WARN lines. (R11, AC6)".

**`test/e443a-wave-columns.test.mjs`**
- In test `A1-3: manifests without 波次 keep their pre-ticket validate results; 相依 stays free text`, delete subtest `every specs/fanout-*.md recorded at the dispatch base keeps its validate exit code` (R20). The other three subtests stay unchanged; parent title unchanged (names no document).
- Delete `findBaseline` (with its JSDoc line) and `BASELINE_NAME`. Header comment: drop "A1-3's sweep of the real specs/fanout-*.md compares with the exit codes qa recorded at the dispatch base before any build change (qa_reports/validate-baseline_e443a-manifest-waves.txt); no test diffs against a fixed sha."

**`test/e92-e86-handoff-write-boundary.test.mjs`**
- Delete test `Copy/Strings oracle: spec still mandates the e86/e92 strings this file hardcodes` (R12, reads `specs/e92-e86-handoff-write-boundary.md`).
- Delete `E92_OMISSION_TEMPLATE` (used only by the oracle). `E86_REJECTION_TEMPLATE`, `e86Message`, `elidedMarker` stay. Banner comment above them: drop "plus a sanity test below that the spec still says exactly this, so a spec edit that silently changes the mandated text fails loudly here instead of letting the two constants drift out from under the spec they encode."
- **[S2-literal]** Test `Corpus sweep: every non-blank line of content/*.md and docs/backlog.md is accepted as a qa_review value`: delete the `path.join("docs", "backlog.md"),` entry from `files`. Everything else stays byte-unchanged (the `lines.length > 1000` floor still holds: `content/*.md` alone has 1650 non-blank lines on this base).
  Retitle to exactly: `Corpus sweep: every non-blank line of content/*.md is accepted as a qa_review value`.
  Banner comment: "content/*.md and docs/backlog.md (3 over the qa_review 10000-char cap are skipped)" becomes "content/*.md (lines over the qa_review 10000-char cap are skipped)". Header comment line 5 unchanged.

Then S1 and S2 commands are run (both must exit 0).

### R14 — done-ticket Verification lines
No done ticket names a test this cut deletes or retitles. Command run:
`grep -rnE "Verification:.*(e431-test-first|e433-test-first|e435-remove|e453-served|e462-stale|check-md-tables\.test|e299-check-book|e283-validate|e235b-relative|e443a-wave|e92-e86-handoff)" docs/tickets/`
finds only `Verification: command …` lines (E520 S-line greps e433 for `README`; E511e runs e433 under `agc trial`; E522 and E531's own scenarios) — no `Verification: test <file> — <title>` line, which is the only form R14 and `scripts/check-scenario-tests.mjs` act on. No ticket file edit is planned.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| title.e431 | `OVERLAY (E435): one 22-key ALLOWED_TRANSITIONS equals the frozen contract table in order; no TEST_FIRST_OVERLAY` | authored-here — retitle rule of docs/tickets/E531.md |
| title.e435 | `AC8: the v5 migration guide file exists` | authored-here — retitle rule of docs/tickets/E531.md |
| title.e453.ac5 | `AC5: following the re-stamp steps on a 4.0.0-stamped workspace ends with agc check exit 0` | authored-here — retitle rule of docs/tickets/E531.md |
| title.e453.ac6 | `AC6: validateTransition rejects sr-engineer:Blocked → code-reviewer:In_Progress and accepts sr-engineer:Blocked → sr-engineer:In_Progress and sr-engineer:In_Progress → code-reviewer:In_Progress` | authored-here — retitle rule of docs/tickets/E531.md |
| title.e453.ac9 | `AC9: review_round cap row says 4 (equal to the server cap) with limits.review_round.meaning; transitions comment agrees; check-only sites unchanged` | authored-here — old title minus the architecture clause |
| title.e453.ac10 | `AC10: hop cap is stated per feature (reset only by an active_feature change) in Limits and const-15` | authored-here — old title minus the architecture clause |
| title.e235b | `R11 fixture sweep` | authored-here — retitle rule of docs/tickets/E531.md |
| title.e92 | `Corpus sweep: every non-blank line of content/*.md is accepted as a qa_review value` | authored-here — old title minus docs/backlog.md |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

Tasks: T-E531-01 (qa-engineer: the 11 test files), T-E531-02 (sr-engineer: confirm nothing to build, run S1/S2, depends on T-E531-01).

## Out of Scope
- Rewriting any document (E532–E537); `docs/tickets/E531.md` beyond its lane-bookkeeping parts (not owned).
- Stale tests unrelated to documents, and wording-lock tests on `content/**` or code (R15).
- The test that runs the check over all of `test/` (E538).
- Renaming or deleting any test file.
- Wave 3 lane e537's own changes to `test/e431-*`, `test/e435-*`, `test/e453-*`, `test/e462-*` (it starts from merged `main`).

## Dependencies / Prerequisites
- E522 (`scripts/check-doc-reads.mjs`) is on this branch's base (wave 1 merged, `735d77ea`).
- No design file; mode no-design. No external references (Resource Audit: the ticket cites only repo paths).
- Observation, not a stop: done ticket E522's S-line command (`docs/tickets/E522.md:60`) expects `check-doc-reads.mjs` to flag every wave-2 test file; it goes stale as wave-2 lanes land (e523 already did). It names no test, so R14 and `check-scenario-tests.mjs` do not cover it, and E531 does not own that file.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E531 | Delete document-reading and real-tree-sweep assertions from the 11 owned test files (keep non-document assertions unchanged, retitle 8 tests, delete 1 subtest); no ticket Verification line changes | E522 | 11 | `test/e431-test-first-server-path.test.mjs`, `test/e433-test-first-rules.test.mjs`, `test/e435-remove-old-path.test.mjs`, `test/e453-served-text-v5.test.mjs`, `test/e462-stale-comments-wording.test.mjs`, `test/check-md-tables.test.mjs`, `test/e299-check-bookkeeping.test.mjs`, `test/e283-validate-handoff.test.mjs`, `test/e235b-relative-worktree.test.mjs`, `test/e443a-wave-columns.test.mjs`, `test/e92-e86-handoff-write-boundary.test.mjs` | — |
