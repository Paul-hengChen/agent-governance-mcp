# e527-doc-reads-lane-b

## Problem Statement
Eleven test files read `docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`, `docs/ticket-format.md` or
`CLAUDE.md` and pin their wording, structure, order or headings, so editing one of those documents turns the
suite red. The human ruled (R11, R12, R14, R20 in `docs/discussions/2026-12-07-install-pins-e521.md`) that no
test reads a document and that document-equals-code checks go with nothing in their place. This feature deletes
those assertions from the owned test files, keeps every assertion that reads no document byte-unchanged, and
repoints the three done tickets whose Verification lines name a test that is deleted or retitled.

## User Stories
- As a maintainer editing the lane protocol, its addendum or the ticket format, I want no test to read it, so that a wording change cannot turn the suite red.
- As the ticket checker, I want every Verification line naming a test to name a test that exists, so that `check-scenario-tests.mjs --run` stays green.

## Acceptance Criteria
Ticket: docs/tickets/E527.md

Scenarios: S1, S2, S3.

### Survey (re-checked on this branch, base `735d77ea`)
`node scripts/check-doc-reads.mjs <file>` on each owned file, before the change (all exit 1):

| file | documents read |
|---|---|
| `test/e329-integrator-sop-followups.test.mjs` | docs/lane-protocol-addendum.md, docs/lane-protocol.md |
| `test/e349-integrator-repo-facts.test.mjs` | docs/lane-protocol-addendum.md |
| `test/e351-lane-protocol-gaps.test.mjs` | docs/lane-protocol.md |
| `test/e355-integrator-generic-wording.test.mjs` | docs/lane-protocol-addendum.md |
| `test/e383-lane-ledger-worktree.test.mjs` | docs/lane-protocol.md |
| `test/e385-worktree-evidence.test.mjs` | docs/lane-protocol.md |
| `test/e416-filing-bar.test.mjs` | CLAUDE.md, docs/lane-protocol.md |
| `test/e430-mailbox-outside-lane.test.mjs` | docs/lane-protocol.md |
| `test/e471-ticket-bookkeeping.test.mjs` | docs/lane-protocol.md |
| `test/e499-batch-rebaseline.test.mjs` | docs/lane-protocol.md, docs/ticket-format.md |
| `test/e508-fresh-session.test.mjs` | docs/lane-protocol.md |

### Reading rule applied (the ticket's *How to change them*, and S2; same rule as sibling lane e523)
- An **assertion reads a document** when any value it asserts on, or any value in its message, is derived from
  document text. Such an assertion is deleted.
- An assertion whose operands come only from code, `dist/`, `content/**`, `templates/**`, test fixtures under
  `test/fixtures/`, directory listings or constants in the test file **stays byte-unchanged** (S2: "every assertion
  that read no document is still present, unchanged"), even when the ticket's survey lists its test and the rest of
  the test is deleted. This decides the borderline cases below, marked **[S2-literal]** (precedent: e523 kept
  e395 AC-E395-5, e443b A2-21 and e457 AC15 the same way and passed review).
- A test left with no assertion is deleted; a constant/helper used only by deleted assertions is deleted; an import
  left unused is deleted. A title that names a document it no longer reads gets the exact new title given below.
  Header/section/WHY comments that describe a deleted read are trimmed to match (comments only; no other comment
  changes).
- No file is left with zero tests, so **no file is deleted**.
- **R11 fake-file replacement: none needed.** No owned test feeds document text into product code under test;
  every flagged read is a wording / order / heading pin (R11) or a document-equals-code check (R12). The fixtures
  that e471 and e508 feed to `scripts/fanout.mjs` and the launcher live under `test/fixtures/` (not documents) and
  stay untouched.

### Per-file changes (qa-engineer, T-E527-01)

**`test/e329-integrator-sop-followups.test.mjs`**
- Delete tests `AC-E334-1: lane-protocol §4 template line and target_repo bullet` and `AC-E334-2: lane-protocol §4 commit-or-not-numbered bullet`.
- Test `AC-E334-3`: delete only `assert.ok(LP.includes("信箱在 \`agc feature finish\` 拆除 lane 時才會刪除"));`. The STAGE6 / SOP assertions stay unchanged. Retitle to exactly: `AC-E334-3: Stage 6 findings sub-bullet; e246-pinned fragments intact`.
- Test `AC-E327-2`: delete `s3`, `b`, the `§3 exception kept` assertion and the `addendum holds the e130 example` assertion. Keep unchanged: `bytes`, the 18500 byte-cap assertion, `split` and its `18500` assertion (it reads a `.mjs`, not a document). Retitle to exactly: `AC-E327-2: qa SOP within byte cap`.
- Delete constants `LP`, `ADD`, `S4`, `LP_TEMPLATE`, `LP_TARGET`, `LP_COMMIT`. `read`, `count`, `sec`, `SOP`, `QA`, `STAGE0`, `STAGE6`, `BASEFIX` and the other literals stay. Header comment: drop "lane-protocol §3/§4,".

**`test/e349-integrator-repo-facts.test.mjs`**
- **[S2-literal]** Test `AC-E349-2`: keep unchanged `const called = new Set([...SOP.matchAll(...)]...)` and the `for (const t of ["fanout", "mailbox-watch", "lane-status", "merge-invariants", "test-lock", "batch-summary"]) assert.ok(called.has(t), ...)` line (operands from `content/skill-integrator.md`). Delete everything else in the test: `headings` and its `deepEqual`, `FANOUT`, `TOOLS`, `CI`, `BOOK`, `f`, `W9`, every `addLines` assertion, `sec7` and its `equal`, the `[...called, "feature-rollup"]` addendum loop, the `verify-release` `assert.ok` and the `check:bookkeeping` count. Trim the tool-check comment to "every tool the SOP calls through the install path". Retitle to exactly: `AC-E349-2: the SOP calls fanout, mailbox-watch, lane-status, merge-invariants, test-lock and batch-summary through the install path`.
- Delete constants `ADD`, `addLines`. Header comment: drop the addendum as a read target ("Reads only content files (no real specs/fanout-*.md, no fixed base sha)."); the WHY sentence naming where the facts belong may stay.

**`test/e351-lane-protocol-gaps.test.mjs`**
- Delete tests `AC-E352-2`, `AC-E351-2`, `AC-E351-3`, `AC-E351-4`, `AC-E351-6(d)` (every assertion reads `docs/lane-protocol.md`).
- **[S2-literal]** Test `AC-E352-1`: delete `s1`, the `S1_FALLBACK` line-count assertion and `!GENERIC.includes(S1_OLD)`; keep unchanged the `// still defers the build command to the addendum` comment and `assert.ok(S1_FALLBACK.includes("見補充規則"));`. Retitle to exactly: `AC-E352-1: the §1 agc fallback line still defers the build command (見補充規則)`.
- **[S2-literal]** Test `AC-E351-1`: delete `s3`, the commit-bullet assertion and the `nextLine` assertion; keep unchanged the `for (const p of [...]) assert.ok(S3_LOCAL.includes(p), ...)` loop. Retitle to exactly: `AC-E351-1: the local-mode bullet names artifacts: local, .current/, root tasks.md, qa_reports/, review_reports/, git add -f and specs/`.
- Test `AC-E351-5` (reads only `bin/agc-init.mjs`): body unchanged; its title names the document ("the doc names"), retitle to exactly: `AC-E351-5: the path lists match bin/agc-init.mjs constants`.
- Delete `GENERIC`, `LINES`, `count`, `sec`, `nextLine`, `S1_OLD`, `S3_COMMIT_KEPT`, `S3_HARVEST`, `S4_COMMIT_KEPT`, `S4_LOCAL`. `S1_FALLBACK`, `S3_LOCAL`, `read`, `constArray`, `constText` stay. Header comment: rewrite the WHY so it no longer says the tests pin the document's copy and position; it keeps the `bin/agc-init.mjs` path-list sentence.

**`test/e355-integrator-generic-wording.test.mjs`**
- Delete test `AC-E355-3` (every assertion reads the addendum).
- **[S2-literal]** Test `AC-E355-4`: delete the three `count(ADD, …)` assertions, `list`, its length assertion, `named` and its `deepEqual` (with the comment above `list`); keep unchanged `assert.ok(W9_LOAD.includes("E238 處理過的六個站點") && W9_LOAD.includes("不在清單上"));`. Retitle to exactly: `AC-E355-4: the load-sensitive bullet says the E238 sites are off the list`.
- Delete `ADD`. `W9_LOAD`, `SOP`, `count`, `S5A`, `S5B`, W3–W8 stay. Header comment: drop "plus one line in docs/lane-protocol-addendum.md" and "Reads only shipped md files" becomes "Reads only content files".

**`test/e383-lane-ledger-worktree.test.mjs`**
- Delete test `AC-E383-7: lane-protocol §3 holds doc.s3-ledger exactly once, directly after the harvest sub-item`. No constant/helper goes (`PROJECT_ROOT`, `fs` still used). Header comment: "AC-E383-1..5 and AC-E383-7" becomes "AC-E383-1..5".

**`test/e385-worktree-evidence.test.mjs`**
- Delete test `AC-E385-8: lane-protocol §1 git bullet is doc.s1-git …` and its `// AC-E385-8: lane-protocol wording` banner block. No constant/helper goes. Header comment: "(AC-E385-1..6 and AC-E385-8)" becomes "(AC-E385-1..6)".

**`test/e416-filing-bar.test.mjs`**
- Delete tests `lane-protocol: §4 gate bullet and the final-report template carry the bar` and `CLAUDE.md (repo-only): fix-spec self-check bullet is present`. `read` stays (content/** tests). No retitle.

**`test/e430-mailbox-outside-lane.test.mjs`**
- **[S2-literal]** Test `AC2`: keep unchanged `LEAD`, `RULES`, the `// Every fragment checked below is quoted from the C-LP1 Copy …` comment and the `for (const f of [LEAD, ...RULES.flat()]) assert.ok(C_LP1.includes(f), …)` loop (operands are test constants). Delete everything else: `ls`, `i5`, `i6`, `iRule6`, `iH`, the position assertions, `block`, the block-lead assertion, `bullet` and its loop, the finish-sentence assertion, the `##` heading loop and the repo-only-strings loop (with their comments). Retitle to exactly: `AC2: the C-LP1 Copy holds the block lead and the four rule sentences`.
- Delete `LP`, `LP_RULE6`. `C_LP1`, `SOP`, `linesOf`, `count`, `onlyLine`, `nextH2` stay. AC4's `l.replaceAll("docs/lane-protocol.md", "")` and its comment act on the SOP, not a read — unchanged. Header comment: drop "the lane protocol must tell it which rules apply," and "Reads shipped md files only" becomes "Reads content files only".

**`test/e471-ticket-bookkeeping.test.mjs`**
- Delete test `S6 — docs/lane-protocol.md §3 lists the own ticket file as lane bookkeeping and names the four parts` and its `// S6 — the lane protocol says so` banner block.
- Delete test `E479 S4 — docs/lane-protocol.md §3 own-ticket-file bullet names five parts incl. ## Decisions made during the work and keeps 越界`.
- No constant/helper goes (`ROOT` still used for `FANOUT`, `FIX`). Header comment: "S1-S6" becomes "S1-S5", "E479.md S1-S4" becomes "E479.md S1-S3", and the line "`check` output and the lane protocol must name the boundary before a lane edits (E471 S6; E479 S3, S4)." becomes "`check` output must name the boundary before a lane edits (E479 S3)."

**`test/e499-batch-rebaseline.test.mjs`**
- Delete test `S1 — The ticket format states the re-baseline exception: …` (every assertion reads `docs/ticket-format.md`).
- **[S2-literal]** Test `S2`: keep unchanged `wantPara`, `assert.notEqual(wantPara, LP_PARA_BEFORE, "frozen guard: …")` and `assert.ok(LP_STOP_BEFORE.endsWith("不停。"), "frozen guard: …")` (operands are test constants). Delete `lane`, `ls`, the heading-count assertion, `h`, `para`, the `para` equality, `!lane.includes("它指名覆寫四處")`, `stop`, the `stop` equality and the `LP_REBASELINE` count. Trim the WHY comment to the guards. Retitle to exactly: `S2 — The batch-lane frozen guards hold: both lp.override anchors are in the cut-base paragraph and the cut-base stop bullet ends with 不停。`
- Delete `TF_REBASELINE`, `LP_REBASELINE`, `TF_BEFORE`, `TF_AFTER`, `SUMMARY_ITEMS`, `norm`. `LP_OVERRIDE_CLAUSE`, `LP_PARA_BEFORE`, `LP_STOP_BEFORE`, `read`, `count`, `lineCount`, `onlyLine` and the S3–S6 literals stay. Header comment: drop `tf.rebaseline, lp.rebaseline` from the Copy list and drop the sentences saying the ticket format and the lane protocol are read; "Each test reads the shipped file's raw text" becomes "S3–S6 read the shipped content file's raw text".

**`test/e508-fresh-session.test.mjs`**
- Test `S9`: delete `lp`, `lines`, `s3`, `sub`, `stopAt` and every assertion through the `§6` assertion (the lane-protocol half). The integrator-SOP half (from `const { stripOriginTags } = …` to the bare-ticket-id loop) stays unchanged. Trim the WHY comment to the integrator half. Retitle to exactly: `S9: the texts say one session per ticket — the served integrator SOP Lifecycle row 4, launcher sentence and 5a`.
- Delete constant `LP`. `INT`, `count`, `block` stay.

### Ticket Verification lines (sr-engineer, T-E527-02; R14)
Only these lines change; nothing else in the three tickets.

**`docs/tickets/E471.md`** line 67, S6 test is deleted:
- from `- Verification: test test/e471-ticket-bookkeeping.test.mjs — S6 — docs/lane-protocol.md §3 lists the own ticket file as lane bookkeeping and names the four parts`
- to the three lines below, placed before the existing blank line and `## Added during build` heading:
  ```
  - Verification: automated test

  Its named test was removed by E527 because it read a document.
  ```

**`docs/tickets/E479.md`** line 57, E479 S4 test is deleted:
- from `- Verification: test test/e471-ticket-bookkeeping.test.mjs — E479 S4 — docs/lane-protocol.md §3 own-ticket-file bullet names five parts incl. ## Decisions made during the work and keeps 越界`
- to the same three lines (Verification bullet, blank line, `Its named test was removed by E527 because it read a document.`), placed before the existing blank line and `## Added during build` heading.

**`docs/tickets/E499.md`** line 81, S1 test is deleted:
- from `- Verification: test test/e499-batch-rebaseline.test.mjs — S1 — The ticket format states the re-baseline exception: *Batch summary* holds tf.rebaseline once, right after 'Everything else, whoever does the work decides and records.' and before 'At the end one summary lists'; the summary table lists the same items`
- to the same three lines, placed before the existing blank line and `### S2` heading.

**`docs/tickets/E499.md`** line 88 (line 90 after the edit above), S2 test stays under a new title:
- from `- Verification: test test/e499-batch-rebaseline.test.mjs — S2 — The lane protocol states it for batch lanes: the batch-lane stop bullet ends with lp.rebaseline; the subsection's opening paragraph holds lp.override`
- to `- Verification: test test/e499-batch-rebaseline.test.mjs — S2 — The batch-lane frozen guards hold: both lp.override anchors are in the cut-base paragraph and the cut-base stop bullet ends with 不停。`

No other ticket names a deleted or retitled test: `grep -rn` of every deleted/retitled title and test id (`AC-E334-1..3`, `AC-E327-2`, `AC-E349-2`, `AC-E352-1/2`, `AC-E351-1..6`, `AC-E355-3/4`, `AC-E383-7`, `AC-E385-8`, the two e416 titles, e430 `AC2`, e508 `S9`) across `docs/tickets/` finds only E471, E479 and E499 (E508's scenarios say `- Verification: automated test`; E486, E500, E506, E511d name owned files only in allowed paths, prose or a `node --test <file>` command, which keeps working).

Then sr-engineer runs S1, S2 and S3's commands as validation.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| title.e329.334-3 | `AC-E334-3: Stage 6 findings sub-bullet; e246-pinned fragments intact` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e329.327-2 | `AC-E327-2: qa SOP within byte cap` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e349 | `AC-E349-2: the SOP calls fanout, mailbox-watch, lane-status, merge-invariants, test-lock and batch-summary through the install path` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e351.352-1 | `AC-E352-1: the §1 agc fallback line still defers the build command (見補充規則)` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e351.351-1 | `AC-E351-1: the local-mode bullet names artifacts: local, .current/, root tasks.md, qa_reports/, review_reports/, git add -f and specs/` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e351.351-5 | `AC-E351-5: the path lists match bin/agc-init.mjs constants` | authored-here — old title minus "the doc names" |
| title.e355 | `AC-E355-4: the load-sensitive bullet says the E238 sites are off the list` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e430 | `AC2: the C-LP1 Copy holds the block lead and the four rule sentences` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e499 | `S2 — The batch-lane frozen guards hold: both lp.override anchors are in the cut-base paragraph and the cut-base stop bullet ends with 不停。` | authored-here — retitle rule of docs/tickets/E527.md |
| title.e508 | `S9: the texts say one session per ticket — the served integrator SOP Lifecycle row 4, launcher sentence and 5a` | authored-here — old title minus the lane-protocol clause |
| ticket.removed | `Its named test was removed by E527 because it read a document.` | docs/tickets/E527.md *How to change them* (R14) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

Tasks: T-E527-01 (qa-engineer: the 11 test files), T-E527-02 (sr-engineer: the four Verification lines + S1–S3 validation, depends on T-E527-01).

## Out of Scope
- Rewriting any document (E532–E537); `docs/tickets/E527.md` itself beyond its status:/Verification:/Decisions/Added-during-build parts.
- Stale tests unrelated to documents, and wording-lock tests on `content/**` or code (R15).
- The test that runs the check over all of `test/` (E538).
- Renaming any test file (`test/e351-lane-protocol-gaps.test.mjs` keeps its name).

## Dependencies / Prerequisites
- E522 (`scripts/check-doc-reads.mjs`) is on this branch's base (wave 1 merged, `735d77ea`).
- No design file; mode no-design. No external references (Resource Audit: the ticket cites only repo paths).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E527 | Delete document-reading assertions from the 11 owned test files (keep non-document assertions unchanged, retitle 10 tests), repoint the E471 S6, E479 S4 and E499 S1/S2 Verification lines | E522 | 14 | `test/e329-integrator-sop-followups.test.mjs`, `test/e349-integrator-repo-facts.test.mjs`, `test/e351-lane-protocol-gaps.test.mjs`, `test/e355-integrator-generic-wording.test.mjs`, `test/e383-lane-ledger-worktree.test.mjs`, `test/e385-worktree-evidence.test.mjs`, `test/e416-filing-bar.test.mjs`, `test/e430-mailbox-outside-lane.test.mjs`, `test/e471-ticket-bookkeeping.test.mjs`, `test/e499-batch-rebaseline.test.mjs`, `test/e508-fresh-session.test.mjs`, `docs/tickets/E471.md`, `docs/tickets/E479.md`, `docs/tickets/E499.md` | — |
