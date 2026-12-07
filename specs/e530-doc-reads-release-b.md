# e530-doc-reads-release-b

## Problem Statement
Twelve test files read `specs/release-sop-history.md`, the E394 / E405 architecture specs, `docs/release-cd.md`,
`CONTRIBUTING.md`, `specs/e177a-fanout-manifest.md`, `specs/server-scope-decision-gate.md` or `CHANGELOG.md` and pin
their wording, tables or headings, so editing one of those documents turns the suite red. The human ruled (R11, R12,
R14, R15, R20 in `docs/discussions/2026-12-07-install-pins-e521.md`) that no test reads a document and that
document-equals-code checks go with nothing in their place. This feature deletes those assertions from the owned
test files and keeps every assertion that reads no document byte-unchanged.

## User Stories
- As a maintainer editing the release SOP history, the release workflow guide, an old spec or an old CHANGELOG entry, I want no test to read it, so that a wording change cannot turn the suite red.

## Acceptance Criteria
Ticket: docs/tickets/E530.md

Scenarios: S1, S2.

### Survey (re-checked on this branch, base `735d77ea`)
`node scripts/check-doc-reads.mjs <file>` on each owned file, before the change (all exit 1). The checker finds
exactly the documents the ticket's survey names; no extras.

| file | documents read |
|---|---|
| `test/release-staging.test.mjs` | specs/release-sop-history.md |
| `test/feature-lease.test.mjs` | specs/release-sop-history.md |
| `test/e394-release-script.test.mjs` | specs/e394-release-sop-rewrite-architecture.md, specs/e405-release-cd-architecture.md |
| `test/e405-release-docs.test.mjs` | CONTRIBUTING.md, docs/release-cd.md |
| `test/e463-release-gh-checks.test.mjs` | docs/release-cd.md |
| `test/e248-relative-mailbox-header.test.mjs` | specs/e177a-fanout-manifest.md |
| `test/pixel-perfect-design-coverage.test.mjs` | CHANGELOG.md |
| `test/pixel-perfect-visual-compare.test.mjs` | CHANGELOG.md |
| `test/qa-visual-skill-split.test.mjs` | CHANGELOG.md |
| `test/baseline-manifest-gate.test.mjs` | CHANGELOG.md |
| `test/pixel-gate-attestation.test.mjs` | CHANGELOG.md |
| `test/visual-evidence-gate.test.mjs` | specs/server-scope-decision-gate.md |

Baseline: the twelve files run 420 tests, 420 pass. After the change: 18 tests deleted, 402 expected, all passing.

### Reading rule applied (the ticket's *How to change them*, and S2; same rule as sibling lanes e523, e527)
- An **assertion reads a document** when any value it asserts on, or any value in its message, is derived from
  document text. Such an assertion is deleted, including an assertion that `&&`-joins a document operand with a
  code operand (R12: document-equals-code).
- An assertion whose operands come only from code, `dist/`, `content/**`, `templates/**`, `test/fixtures/**`,
  `package.json`, `index.ts`, directory listings or constants in the test file **stays byte-unchanged**, message
  included, even when the ticket's survey lists its test. Borderline cases are marked **[S2-literal]**.
- A test left with no assertion is deleted; a constant/helper/import used only by deleted assertions is deleted. A
  title that names a document it no longer reads gets the exact new title below. Header/section/WHY comments that
  describe a deleted read are trimmed to match (comments only).
- No file is left with zero tests, so **no file is deleted**.
- **R11 fake-file replacement: none needed.** No owned test feeds document text into code under test; every flagged
  read is a wording / heading / table pin (R11) or a document-equals-code check (R12). The e248 and e394/e463
  fixtures are built under `os.tmpdir()` and are untouched.

### Per-file changes (qa-engineer, T-E530-01)

**`test/release-staging.test.mjs`** (no test deleted; 23 tests lose their history assertions)
- Delete every `assert.ok(HISTORY.includes(…))` statement: lines 197, 211, 302, 825, 826, 879, 888, 889, 893, 894,
  907, 971, 979, 989, 1087, 1088, 1331, 1341, 1769, 1794, 1811, 1823, 1831, 1841, 1877, 1893, and in AC4 (line 341–343)
  the whole `for (const old of [...]) { assert.ok(HISTORY.includes(old), …) }` loop. Every other assertion in those
  tests stays unchanged.
- AC4 comment line 339: trim to `// SOP: both stop classes are Escalation rows.`
- Retitle to exactly:
  - line 822 → `C13-AC5: the SOP's STOP-on-⛔ rule survives (hand-edit ban included) (AC-P4, AC-P10)`
  - line 892 → `D10-AC1/AC2: the worked pending_notes example and the incident-reason clause are not inline in the SOP; the SOP keeps a compact pending-note per exit class (AC-P10)`
  - line 974 → `E53: pending-note escaping caveat — no SOP table cell carries an unescaped pipe`
  - line 1084 → `E7-AC2: the SOP's Git rule points at Constitution §6 Sanctioned git operations by name, pointer-only (AC-P4)`
- Delete constant `HISTORY`. Header comment (lines 33–36): drop ", the narratives into specs/release-sop-history.md"
  and ", incident text on the history file (byte-identity of that text is pinned by test/e394-release-sop.test.mjs AC-P10)".

**`test/feature-lease.test.mjs`** (one test deleted)
- Delete test `S2 [E394 re-pin AC-P10]: the history keeps the note that FEATURE_LEASE_HELD already serializes in-checkout features (re-baseline cause)`.
- S1: delete `hist` and its two assertions. Retitle to exactly `S1 [E394 re-pin AC-P3/AC-P6]: the release SOP re-baselines off a freshly fetched main (fetch, portable ff-only pull, version derived at HEAD + bump) (T-E1-02)`.
- S3: delete the `readReleaseHistory()` assertion. Retitle to exactly `S3 [E394 re-pin AC-P4/AC-P10]: the re-baseline step is still the Blocked-recovery FIRST step (STALE_BASE row restarts at step 5)`.
- S8: delete the history comment, `hist`, `m` and the four `m`-based assertions. Retitle to exactly `S8 [E394 re-pin AC-P5/AC-P10]: the SOP closing-write step says the success-metrics emit is automatic, never hand-authored, never a release failure`.
- E13-AC6: delete from `// The full narrative lives in the history file; …` to the end of the test (`hist`, `noteMatch`, `noteBlock`, the (a)/(b) comments and every `noteBlock` assertion). Retitle to exactly `E13-AC6 [E394 re-pin AC-P5/AC-P10]: the SOP closing/read-back steps keep the E13 exact-triple contract and 'no licence to omit next_role' (spec AC6)`.
- E9A-S1: delete `// The incident narrative moved …`, `hist` and its two assertions. Title unchanged.
- **[S2-literal]** E17-S2: keep unchanged `skill` and `assert.ok(skill.includes("\`specs/release-sop-history.md\`"), …)` (operand is `content/skill-release-engineer.md`). Delete `hist`, `ruleMatch`, `afterRule`, `fenceMatch`, `fenceBody` and every assertion on them. Retitle to exactly `E17-S2 [E394 re-pin AC-P10]: the release SOP keeps its pointer to the record-integrity incident narrative`.
- E17-S4: delete `// The verbatim D10 / E9A / HEREDOC rule texts are preserved in the history.`, `hist` and its three assertions. Title unchanged.
- Delete helper `readReleaseHistory` and its comment (lines 386–391); `readContentFile`, `releaseSopStep` stay.

**`test/e394-release-script.test.mjs`**
- **[S2-literal]** Test `AC-R10 exit table equals the E394 and E405 architecture tables row for row (AC-S2)`: delete the WHY comment, `want`, `e394`, the 31 / 42 length assertions, the `deepEqual(rel.EXIT_CLASSES…, want)` and the `for (const old of e394)` loop. Keep unchanged the two `new Set(…).size, 42` assertions, the `every(… Object.isFrozen(c))` assertion, `assert.ok(Object.isFrozen(rel.EXIT_CLASSES))` and the `RUNNER_PHASES` deepEqual. Retitle to exactly `AC-R10 exit table: 42 distinct codes and ids, none exits 0, rows frozen, runner phases start and record (AC-S2)`.
- Delete constants `ARCH`, `ARCH405`, helpers `archRows`, `archRows405`. The `AC-S2 contract` banner stays.

**`test/e405-release-docs.test.mjs`** (four tests deleted)
- Delete tests `AC-D1 (E435) release-cd sections, …`, `AC-D2 (E435) the PRECONDITION_NOT_PASS row …`, `AC-D4 CONTRIBUTING names the release workflow once` and `AC-D1 the doc agrees with the workflow file …` (every assertion reads `docs/release-cd.md` or `CONTRIBUTING.md`; the workflow assertions are `&&`-joined with a document operand, R12).
- **[S2-literal]** Test `AC-D2 runner-only classes map one to one onto the docs table`: keep unchanged `want`, `assert.equal(want.length, 11)` and the codes `deepEqual`. Delete the WHY comment, `all`, `rows` and the three assertions on them. Retitle to exactly `AC-D2 the runner-only classes are the 11 codes 60–64 and 70–75`.
- Delete `DOC`, `CONTRIB`, `RELEASE_CD_63`, `RELEASE_CD_69`, `RELEASE_CD_95` (with their comment), `section`, `tableRows` and the now-unused `fs` import. Header comment: becomes `// T-E405-11: the runner-only exit classes of scripts/release.mjs (specs/e405-release-cd.md AC-D2).`; the WHY paragraph about the operator guide goes.

**`test/e463-release-gh-checks.test.mjs`** (one test deleted)
- Delete test `E463-AC6 docs/release-cd.md Manual fallback states doc.lookup_retry verbatim, after doc.gh_min` and helper `manualFallback`.
- **[S2-literal]** Test `E464-AC1`: keep unchanged `const { MIN_GH_VERSION } = await helper();` and `assert.equal(MIN_GH_VERSION, "2.40.0");`. Delete `section`, `named`, the `doc.gh_min` assertion and the `named` assertion. Retitle to exactly `E464-AC1 MIN_GH_VERSION is 2.40.0`.
- Delete constant `DOC` (the fixture JSON is read only for the deleted assertions). Line 437's expected stop text (`… see docs/release-cd.md, Manual fallback`) is code output — unchanged.

**`test/e248-relative-mailbox-header.test.mjs`** (one test deleted)
- Delete test `AC9 format spec rows synced` and its `// AC9 — light in-repo check …` banner block.
- Delete `__filename`, `ROOT` and the now-unused `fileURLToPath` import. Header comment: "AC1-AC9" becomes "AC1-AC8".

**`test/pixel-perfect-design-coverage.test.mjs`** — delete test `AC-6: v3.8.1 release entry is preserved in CHANGELOG (regression guard)`. Header: "(AC-1..AC-6 map to t1..t6)" becomes "(AC-1..AC-5 map to t1..t5)".

**`test/pixel-perfect-visual-compare.test.mjs`** — delete test `AC-7: v3.8.2 release entry is preserved in CHANGELOG (regression guard)`. Header: "(AC-1..AC-7 map to t1..t7; t8" becomes "(AC-1..AC-6 map to t1..t6; t7".

**`test/qa-visual-skill-split.test.mjs`** — delete test `AC-7: [3.13.0] CHANGELOG entry preserved (history-append-only regression guard)`. Header: "(AC-1..AC-7 map to t1..t7)" becomes "(AC-1..AC-6 map to t1..t6)".

**`test/baseline-manifest-gate.test.mjs`** — delete the four `AC-10: CHANGELOG.md …` tests and their `// AC-10: CHANGELOG.md …` banner block. Header: "(AC-1..AC-10)" becomes "(AC-1..AC-9)" and "AC-9/AC-10 version and CHANGELOG checks" becomes "AC-9 version checks". The AC-9 package.json / index.ts tests stay.

**`test/pixel-gate-attestation.test.mjs`** — delete the four `AC-9: CHANGELOG.md …` tests and their `// AC-9: CHANGELOG.md …` banner block. The AC-9 version tests and E1–E5 stay.

**`test/visual-evidence-gate.test.mjs`**
- Test `AC-4: SCOPE_DECISION_REQUIRED hint in tools/handoff-orchestrator.ts matches the spec Copy/Strings verbatim`: delete `specMd`, the `// (1) The original spec's Copy/Strings row …` comment and assertion (1). Keep unchanged `root`, `indexTs`, the E448 comment, `expected`, `assembled` and its two assertions (code operands only). Trim the WHY comment so it no longer says the spec is compared (the impl half stays). Retitle to exactly `AC-4: SCOPE_DECISION_REQUIRED hint in tools/handoff-orchestrator.ts carries the expected text verbatim`.
- The section comment `// v3.30.0 — Scope Decision Gate (specs/server-scope-decision-gate.md)` is not a read — unchanged.

Then qa-engineer runs S1's and S2's commands (both exit 0; S2 at 402 tests).

### Ticket Verification lines (R14)
No done ticket names a deleted or retitled test: `grep -n` of all twelve owned file names across
`docs/tickets/*.md` (E530 excluded) finds only `docs/tickets/E517.md:80` (`node --test … test/feature-lease.test.mjs`,
a command that keeps working) and E517.md:36 / E521.md:6,25 (prose and allowed paths). No ticket file outside this
lane changes.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| title.rs.c13 | `C13-AC5: the SOP's STOP-on-⛔ rule survives (hand-edit ban included) (AC-P4, AC-P10)` | authored-here — retitle rule of docs/tickets/E530.md |
| title.rs.d10 | `D10-AC1/AC2: the worked pending_notes example and the incident-reason clause are not inline in the SOP; the SOP keeps a compact pending-note per exit class (AC-P10)` | authored-here — retitle rule of docs/tickets/E530.md |
| title.rs.e53 | `E53: pending-note escaping caveat — no SOP table cell carries an unescaped pipe` | authored-here — retitle rule |
| title.rs.e7 | `E7-AC2: the SOP's Git rule points at Constitution §6 Sanctioned git operations by name, pointer-only (AC-P4)` | authored-here — retitle rule |
| title.fl.s1 | `S1 [E394 re-pin AC-P3/AC-P6]: the release SOP re-baselines off a freshly fetched main (fetch, portable ff-only pull, version derived at HEAD + bump) (T-E1-02)` | authored-here — retitle rule |
| title.fl.s3 | `S3 [E394 re-pin AC-P4/AC-P10]: the re-baseline step is still the Blocked-recovery FIRST step (STALE_BASE row restarts at step 5)` | authored-here — retitle rule |
| title.fl.s8 | `S8 [E394 re-pin AC-P5/AC-P10]: the SOP closing-write step says the success-metrics emit is automatic, never hand-authored, never a release failure` | authored-here — retitle rule |
| title.fl.e13 | `E13-AC6 [E394 re-pin AC-P5/AC-P10]: the SOP closing/read-back steps keep the E13 exact-triple contract and 'no licence to omit next_role' (spec AC6)` | authored-here — retitle rule |
| title.fl.e17 | `E17-S2 [E394 re-pin AC-P10]: the release SOP keeps its pointer to the record-integrity incident narrative` | authored-here — retitle rule |
| title.e394 | `AC-R10 exit table: 42 distinct codes and ids, none exits 0, rows frozen, runner phases start and record (AC-S2)` | authored-here — retitle rule |
| title.e405 | `AC-D2 the runner-only classes are the 11 codes 60–64 and 70–75` | authored-here — retitle rule |
| title.e464 | `E464-AC1 MIN_GH_VERSION is 2.40.0` | authored-here — retitle rule |
| title.veg | `AC-4: SCOPE_DECISION_REQUIRED hint in tools/handoff-orchestrator.ts carries the expected text verbatim` | authored-here — retitle rule |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

Tasks: T-E530-01 (qa-engineer: the 12 test files, S1 + S2 green). No sr-engineer task: no product code and no
ticket Verification line changes (R14 clean).

## Out of Scope
- Rewriting any document (E532–E537); `docs/tickets/E530.md` beyond its five lane-bookkeeping parts.
- Stale tests unrelated to documents, and wording-lock tests on `content/**` or code (R15).
- The test that runs the check over all of `test/` (E538).
- `test/fixtures/e463/doc-paragraphs.json`: read only by the deleted e463 assertions, so it becomes unused; it is
  outside this lane's allowed paths and stays (follow-up note for the coordinator).
- Renaming any test file.

## Dependencies / Prerequisites
- E522 (`scripts/check-doc-reads.mjs`) and E521 are on this branch's base (wave 1 merged, `735d77ea`).
- No design file; mode no-design. No external references (Resource Audit: the ticket cites only repo paths).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E530 | Delete document-reading assertions from the 12 owned test files (18 tests deleted, 13 retitled, non-document assertions unchanged); no ticket Verification line names them | E521, E522 | 12 | `test/release-staging.test.mjs`, `test/feature-lease.test.mjs`, `test/e394-release-script.test.mjs`, `test/e405-release-docs.test.mjs`, `test/e463-release-gh-checks.test.mjs`, `test/e248-relative-mailbox-header.test.mjs`, `test/pixel-perfect-design-coverage.test.mjs`, `test/pixel-perfect-visual-compare.test.mjs`, `test/qa-visual-skill-split.test.mjs`, `test/baseline-manifest-gate.test.mjs`, `test/pixel-gate-attestation.test.mjs`, `test/visual-evidence-gate.test.mjs` | — |
