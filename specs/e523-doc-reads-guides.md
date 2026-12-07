# e523-doc-reads-guides

## Problem Statement
Eleven test files read repository documents (git-tracked `.md` files outside `content/`, `templates/` and
`test/fixtures/`) and pin their wording, structure or line counts, so editing a document turns the suite red.
The human ruled (R11, R12, R14, R20 in `docs/discussions/2026-12-07-install-pins-e521.md`) that no test reads a
document and that document-equals-code checks go with nothing in their place. This feature deletes those
assertions from the owned test files, keeps every assertion that reads no document byte-unchanged, and repoints
the two done tickets whose Verification lines name a test that changes.

## User Stories
- As a maintainer editing a document, I want no test to read it, so that a wording change cannot turn the suite red.
- As the ticket checker, I want every Verification line naming a test to name a test that exists, so that `check-scenario-tests.mjs --run` stays green.

## Acceptance Criteria
Ticket: docs/tickets/E523.md

Scenarios: S1, S2, S3.

### Survey (re-checked on this branch, base `735d77ea`)
`node scripts/check-doc-reads.mjs <file>` on each owned file, before the change (all exit 1):

| file | documents read |
|---|---|
| `test/e114-cut-approval-inheritance.test.mjs` | docs/schema-versions.md |
| `test/e178a-integrator-role.test.mjs` | AGENTS.md, CLAUDE.md, docs/lane-protocol.md |
| `test/e391-prompt-audit-stale-facts.test.mjs` | CLAUDE.md |
| `test/e393-builder-judge-core.test.mjs` | CLAUDE.md |
| `test/e395-claude-md-tail.test.mjs` | CLAUDE.md |
| `test/e432-judge-report-checks.test.mjs` | CLAUDE.md |
| `test/e436-stale-handoff-paths.test.mjs` | CLAUDE.md |
| `test/e457-doc-numbers.test.mjs` | CLAUDE.md, CONTRIBUTING.md, README.md, docs/architecture.md, docs/config.md |
| `test/e481-ticket-reviewer.test.mjs` | CLAUDE.md, CONTRIBUTING.md, docs/architecture.md, docs/install.md |
| `test/e443b-served-text.test.mjs` | CLAUDE.md, docs/lane-protocol-addendum.md, docs/lane-protocol.md |
| `test/e489-pr-host.test.mjs` | CLAUDE.md, docs/config.md |

### Reading rule applied (from the ticket's *How to change them*, and S2)
- An **assertion reads a document** when any value it asserts on, or any value in its message, is derived from
  document text. Such an assertion is deleted.
- An assertion whose operands come only from code, `dist/`, `content/**`, `templates/**`, directory listings or
  constants in the test file **stays byte-unchanged** (S2: "every assertion that read no document is still
  present, unchanged"), even when the rest of its test is deleted. This decides three borderline cases below
  (e395 AC-E395-5, e443b A2-21, e457 AC15), marked **[S2-literal]**.
- A test left with no assertion is deleted; a constant/helper used only by deleted assertions is deleted; an
  import left unused is deleted. A title that describes a document it no longer reads is replaced with the exact
  title given below. Header/section comments that describe a deleted read are trimmed to match (comments only; no
  other comment changes).
- No file is left with zero tests, so **no file is deleted**.
- **R11 fake-file replacement: none needed.** No owned test feeds document text into product code under test; every
  flagged read is a wording / count / layout pin (R11) or a document-equals-code check (R12). The R11 fake-file
  cases named in the ruling (lane-protocol render, `LANE_PROTOCOL_ABSENT`) live in other lanes' files.

### Per-file changes (qa-engineer, T-E523-01)

**`test/e114-cut-approval-inheritance.test.mjs`**
- Delete test `AC7: docs/schema-versions.md's Handoff version history table has exactly one v13 row and exactly one v14 row` and its `// AC7 — docs/schema-versions.md has both the v13 and v14 rows` banner comment block.
- No constant/helper goes (`PROJECT_ROOT`, `fs` still used by AC6, AC9 and others). No retitle.

**`test/e178a-integrator-role.test.mjs`**
- Delete test `AC5: prompt count synced 14 -> 15 in CLAUDE.md; …; AGENTS.md carries no prompt count` (every assertion reads CLAUDE.md or AGENTS.md).
- Delete test `AC11 (E435): docs/lane-protocol.md §5 — …` (all assertions read docs/lane-protocol.md).
- Delete test `AC14: docs/lane-protocol.md §3 — ticket-prefixed task ids …` (all assertions read docs/lane-protocol.md).
- In test `AC15: provenance repointed to skill-integrator.md; …` delete the E511e comment line, `lpLines`, `firstH2`, the `firstH2 >= 0` assertion, the "names content/skill-integrator.md … before its first ## heading" assertion and the `!/commands\/integrator/.test(LANE_PROTOCOL)` assertion. Every `FANOUT_MANIFEST_TS` assertion and the provenance-comment block stay unchanged. Title unchanged (it names no document it stops reading).
- Delete constants `LANE_PROTOCOL`, `CLAUDE_MD`, `AGENTS_MD`. In the header comment, drop "docs," from the list of things read.
- Not a read, stays: AC2's `SOP.includes("docs/lane-protocol.md")` (asserts on `content/skill-integrator.md`).

**`test/e391-prompt-audit-stale-facts.test.mjs`**
- Delete tests `AC-G2-03`, `AC-G2-13`, `AC-G2-15`, `AC-G2-24`, and `changed CLAUDE.md sections add no literal gate-definition or pass counts` (with its two-line `"221 test files" …` comment).
- Delete `const claude`, `function section`, `const has` (used only by the deleted tests). `read`, `count`, `C` stay.
- Header comment: "Reads only content/** and CLAUDE.md" becomes "Reads only content/**".

**`test/e393-builder-judge-core.test.mjs`**
- Test `AC-B11`: delete `const doc = line("CLAUDE.md")`, the `doc.length === 1` assertion and the `Buffer.compare(...)` byte-identical assertion. Keep unchanged: `tpl`, `tpl.length === 1`, the `voids Constitution §3 builder != judge` assertion, the `!§3.2` assertion, and the `line` helper.
- Retitle to exactly: `AC-B11: the adapter template has one Subagent-dispatch line naming §3 builder != judge and no §3.2`.

**`test/e395-claude-md-tail.test.mjs`**
- Delete tests `AC-E395-1`, `AC-E395-2`, `AC-E395-4`, `AC-E395-6`, `AC-E395-7 (E435)`, `AC-E395-8 (E435)` (every assertion reads CLAUDE.md; AC-E395-7's `assert.ok(mine && theirs)` reads CLAUDE.md too, and no assertion there is on the template alone).
- **[S2-literal]** Test `AC-E395-5`: delete `rows`, `globs`, the sanctioned-globs `deepEqual`, `prefixes`, `uncovered` and the `uncovered` `deepEqual`; keep `const files = …readdirSync(tools)…` and `assert.ok(files.length > 0);` unchanged. Retitle to exactly: `AC-E395-5: tools/ holds at least one .ts module`.
- Delete `CLAUDE`, `count`, `NEW_ROWS`, `layoutLines`, `E435_EXEC_PROFILE`, `execProfileBullet` and the E435 comment block. Header comment: replace the description with one line saying the file keeps only the tools/ listing check (no CLAUDE.md read).

**`test/e432-judge-report-checks.test.mjs`**
- Test `AC14 (E435)`: delete the last three lines (`const lines = fs.readFileSync(…CLAUDE.md…)`, `const count = …`, `assert.equal(count, 252)`). Gate, pipeline, evidence-schema, handoff and sqlite assertions stay unchanged.
- Retitle to exactly: `AC14 (E435): registry 33, pipeline 17 (base names and order, step 9 renamed), evidence schema 3 (E452), handoff 17, sqlite 2`.

**`test/e436-stale-handoff-paths.test.mjs`**
- Delete the three `AC1` tests (`CLAUDE.md has no flat .current/handoff.md path`, `CLAUDE.md lines 13/222 …`, `the agc-version stamp line is still present`).
- Delete `CLAUDE` and `cl`. `TPL_RAW`, `tl` and every `AC2` test stay unchanged. Header comment: drop the "CLAUDE.md names the lane-layout handoff paths and" clause.

**`test/e457-doc-numbers.test.mjs`**
- Delete tests `AC13` and `AC14` (every assertion reads CONTRIBUTING.md / docs/architecture.md / docs/config.md).
- **[S2-literal]** Test `AC15`: delete the `// The five docs.` block (the `all` loop over `DOCS` and its `deepEqual`). Keep the checker-on-mutated-text assertions (the mutation loop, the four-string `deepEqual`, correct-statements, `§`/`.` numbers, wrapped statement) unchanged. Retitle to exactly: `AC15: the doc-number checker reports mutated numbers and passes correct, § and dotted numbers`.
- Delete `read`, `has`, `COPY` (all entries), `DOCS`, and the now-unused `fs` import. `imp`, `norm`, `checkDocNumbers`, `GATE_REGISTRY`, `UPDATE_STATE_GATE_PIPELINE`, `LIVE` stay. Trim the header comment so it no longer says AC13/AC14 pin doc lines or that AC15 reads five docs.

**`test/e481-ticket-reviewer.test.mjs`**
- Test `S7`: keep unchanged `nPrompts` + `assert.equal(nPrompts, 15, …)`, `nTemplates` + `assert.equal(nTemplates, 13, …)`, `nSkills` + `assert.equal(nSkills, 15, …)`. Delete everything from `const CLAUDE = read("CLAUDE.md")` to the end of the test body (doc reads, prompt/template/skill count captures, list checks, 252-line check); trim the WHY comment to the registry/disk part.
- Retitle to exactly: `S7: the registry holds 15 prompts, with 13 subagent templates and 15 single-file role SOPs on disk`.
- Delete `WORDS` and `allCaptures` (used only by S7's doc part). `between`, `read`, `exists`, `count` stay (used by S4–S6 and others). Header comment: "(S7) the docs count 15 prompts, …" becomes "(S7) the registry and disk hold 15 prompts, 13 templates and 15 single-file role SOPs"; drop "Doc lines are found by their content, never by line number."

**`test/e443b-served-text.test.mjs`**
- Delete test `A2-25: CLAUDE.md keeps 252 lines …` (all assertions read CLAUDE.md or docs/lane-protocol-addendum.md).
- **[S2-literal]** Test `A2-21`: delete `lp`, `lines`, `s1`, its `deepEqual`, `s3`, `what`, the `what.length` and `endsWith` assertions and `count(lp, COPY.lpS3)`. Keep unchanged: `for (const l of [COPY.lpStep1, COPY.lpS3]) assert.ok(!BARE_TICKET_RE.test(l));`. Retitle to exactly: `A2-21: the §1 step 1 and §3 batch-lane launcher strings carry no bare ticket id`.
- Delete COPY entries `addTools`, `claudeRow`, `claudePromptsRow`. `lpStep1`, `lpS3`, `section`, `read`, `count`, `BARE_TICKET_RE` stay. Header comment: drop the A2-25 clause and the "(A2-21; …)" read description; the served-strings line drops "docs/lane-protocol.md".

**`test/e489-pr-host.test.mjs`**
- Delete test `S9: docs/config.md has a prHost section …` and its `// Docs (T-E489-03): S9.` banner comment block. No constant/helper goes; no retitle.

### Ticket Verification lines (sr-engineer, T-E523-02; R14)
Only these lines change; nothing else in either ticket.

**`docs/tickets/E481.md`** line 133, S7 test stays under a new title:
- from `- Verification: test test/e481-ticket-reviewer.test.mjs — S7: CLAUDE.md, docs/architecture.md, docs/install.md and CONTRIBUTING.md count 15 prompts, 13 templates and 15 single-file role SOPs, and list ticket-reviewer`
- to `- Verification: test test/e481-ticket-reviewer.test.mjs — S7: the registry holds 15 prompts, with 13 subagent templates and 15 single-file role SOPs on disk`

**`docs/tickets/E489.md`** line 130, S9 test is deleted:
- from `- Verification: test test/e489-pr-host.test.mjs — S9: docs/config.md has a prHost section right after the waveDoneAt closing ---; CLAUDE.md lists tools/pr-host.ts after tools/conductor.ts and has 252 lines`
- to the three lines (Verification bullet, blank line, sentence), placed before the existing blank line and `### S10` heading:
  ```
  - Verification: automated test

  Its named test was removed by E523 because it read a document.
  ```

No other done ticket names a changed test (`grep -rln "Verification: test test/(e114|e178a|e391|e393|e395|e432|e436|e457|e481|e443b|e489)" docs/tickets/` finds only E481 and E489; the other renamed tests — e393 AC-B11, e395 AC-E395-5, e432 AC14, e457 AC15, e443b A2-21 — are named by no ticket).

Then sr-engineer runs S3's command and S1/S2 as validation.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| title.e393 | `AC-B11: the adapter template has one Subagent-dispatch line naming §3 builder != judge and no §3.2` | authored-here — retitle rule of docs/tickets/E523.md |
| title.e395 | `AC-E395-5: tools/ holds at least one .ts module` | authored-here — retitle rule of docs/tickets/E523.md |
| title.e432 | `AC14 (E435): registry 33, pipeline 17 (base names and order, step 9 renamed), evidence schema 3 (E452), handoff 17, sqlite 2` | authored-here — old title minus the CLAUDE.md clause |
| title.e457 | `AC15: the doc-number checker reports mutated numbers and passes correct, § and dotted numbers` | authored-here — retitle rule of docs/tickets/E523.md |
| title.e481 | `S7: the registry holds 15 prompts, with 13 subagent templates and 15 single-file role SOPs on disk` | authored-here — retitle rule of docs/tickets/E523.md |
| title.e443b | `A2-21: the §1 step 1 and §3 batch-lane launcher strings carry no bare ticket id` | authored-here — retitle rule of docs/tickets/E523.md |
| e489.removed | `Its named test was removed by E523 because it read a document.` | docs/tickets/E523.md *How to change them* (R14) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

Tasks: T-E523-01 (qa-engineer: the 11 test files), T-E523-02 (sr-engineer: the two Verification lines + S1–S3 validation, depends on T-E523-01).

## Out of Scope
- Rewriting any document (E532–E537); `docs/tickets/E523.md` itself (not owned).
- Stale tests unrelated to documents, and wording-lock tests on `content/**` or code (R15).
- The test that runs the check over all of `test/` (E538).
- Renaming any test file (`test/e395-claude-md-tail.test.mjs` keeps its name).

## Dependencies / Prerequisites
- E522 (`scripts/check-doc-reads.mjs`) is on this branch's base (wave 1 merged, `735d77ea`).
- Wave 3 lane e537 also edits `test/e432-judge-report-checks.test.mjs`; it starts from merged `main`, so no conflict in this wave.
- No design file; mode no-design. No external references (Resource Audit: the ticket cites only repo paths).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E523 | Delete document-reading assertions from the 11 owned test files (keep non-document assertions unchanged, retitle 6 tests), repoint the E481 S7 and E489 S9 Verification lines | E522 | 13 | `test/e114-cut-approval-inheritance.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e391-prompt-audit-stale-facts.test.mjs`, `test/e393-builder-judge-core.test.mjs`, `test/e395-claude-md-tail.test.mjs`, `test/e432-judge-report-checks.test.mjs`, `test/e436-stale-handoff-paths.test.mjs`, `test/e457-doc-numbers.test.mjs`, `test/e481-ticket-reviewer.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e489-pr-host.test.mjs`, `docs/tickets/E481.md`, `docs/tickets/E489.md` | — |
