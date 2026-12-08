# Review — T-E531-01

covers: T-E531-01, T-E531-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Deletes the document-reading assertions and the real-tree checker / validate sweeps from the 11 owned test files (commit bcdce2e1); 8 retitles, 1 subtest (e443a A1-3 baseline) and 9 whole tests deleted; no file deleted.
- `git diff --stat 735d77ea..HEAD` touches only the 11 allowed test paths plus lane bookkeeping (specs/e531 spec, qa_reports tests_/no-new-test_ records, .current/e531/). No source, content or ticket file changed.
- S1 (check-doc-reads on the 11 files) exit 0; S2 (node --test on the 11 files) 389/389 pass; full `npm test` 5351 pass / 0 fail / 3 skipped (pre-existing history- and git-version-dependent skips in files outside this lane).
- Verdict: APPROVED, with two recommended comment follow-ups.

## AC Completeness
Spec ACs are the ticket scenarios (`Ticket: docs/tickets/E531.md`).
S1 — implemented — check-doc-reads exits 0 on the 11 files (run by the judge).
S2 — implemented — 389/389 pass (run by the judge); diff review below confirms every non-document assertion survives byte-unchanged.

## Correctness
Every deleted assertion was checked against the ticket's rule (reads a tracked `.md` outside content/ and templates/, or runs a checker / validate over the real tree):
- check-md-tables AC7, CQ-9; e299 REAL-CORPUS — checker spawned with `cwd: PROJECT_ROOT` over the real tree (R20). CQ-9 also reads docs/backlog.md.
- e283 AC-E283-11 — reads every real `specs/fanout-*.md`; its `files.length > 0` operand is the real listing too.
- e235b R11 — the `specs/fanout-*` spread and `files.length >= 13` (count derived from the real specs/ listing) deleted; fixture inputs and the per-file loop unchanged ([S2-literal]).
- e443a A1-3 subtest — validates real specs/fanout-*.md against a qa_reports/ baseline; the other three subtests unchanged.
- e431 OVERLAY — only the specs/qa-flow-enforcement-architecture.md half deleted; `TEST_FIRST_OVERLAY`, length 22 and `deepEqual(src, TABLE_22)` unchanged.
- e433 AC10 (docs/architecture.md, docs/release-cd.md) and AC13 (docs/lane-protocol*.md live and via `git archive`) — every assertion reads a document; AC12's closed-range `git diff --name-only` kept, as the spec rules.
- e435 AC8 — readFileSync + matches deleted; `fs.existsSync` (path check, not a read) kept.
- e453 AC5/AC6/AC9/AC10/AC11 document halves, AC7/AC8/AC21/AC22 whole — each deleted line reads docs/migration-v5.md, docs/architecture.md, docs/config.md or docs/lane-protocol.md; AC6's `no sr-engineer:* row` and AC8's `!has(doc, …)` are doc-derived too. agc init/check run, `validateTransition`, content and transitions.ts assertions are unchanged.
- e462 AC1 — docs/migration-v5.md removed from FROZEN_TOUCHED_FILES and its two lines from FROZEN_CHAIN_PATH_LINES; the loop and `deepEqual` (lines 331-334) unchanged ([S2-literal]). AC7 x3 read the migration guide.
- e92-e86 — the oracle reads specs/e92-e86-*.md (R12); the corpus sweep drops only the docs/backlog.md entry; `lines.length > 1000` floor still holds on content/*.md (suite green).

No kept assertion was altered: every `-` line in the diff falls inside a deleted test / subtest, a deleted constant / helper, a title, a comment, or a list element named in the spec. Retitles match the spec's Copy / Strings rows verbatim (all 8). No remaining test title names a document it reads (the remaining `docs/migration-v5.md` / `backlog` mentions in titles are server hint strings or fixture paths, not reads).

Test review: the scenarios are command scenarios; qa recorded no new test (`qa_reports/no-new-test_…`), which fits a deletion-only ticket. No named-test verification line exists (R14 grep in the spec confirmed; no ticket edit needed).

## Quality
- Dead code: none. A per-file sweep of top-level `const` / `function` / import bindings found no binding used only once, and every remaining COPY key in e433 / e453 / e462 is still referenced.
- recommended — test/e431-test-first-server-path.test.mjs:884: the banner `one table, doc mirror (blueprint OQ9; E435)` still names the doc mirror that test no longer checks. The spec's general rule ("Header / banner comments that describe a deleted read are trimmed to match") covers it, but its per-file list did not name it, and qa followed the list. Comment-only; misleads a reader slightly; no behaviour impact.
- recommended — test/e453-served-text-v5.test.mjs:2: the header still lists `AC5-AC12, AC16-AC27`, which includes the deleted AC7, AC8, AC21 and AC22. e433's header was updated in the same way (AC10/AC13 dropped), so the two files are inconsistent. Comment-only.
- Both are left as report-only: the ticket's "How to change them" has no comment rule, the spec's per-file list (the approved cut) is satisfied, and wave-3 lane e537 edits test/e431-* and test/e453-* from merged main (spec Out of Scope), so it can trim them with no extra lane. Not proposed as a ticket.
- Comment check (5d): the added / changed comments (e235b banner, e283 / e433 / e443a / e453 / e462 headers, e92 banners, check-md-tables ADV banner) are all trims that describe the remaining code; no new rationale or narration added.

## Architecture
No architecture spec for this feature. Test-only change; no layering affected.

## Security
No findings. No product code, inputs or secrets touched.

## Performance
No findings. The suite gets faster (fewer real-tree spawns: check-md-tables x2, check-bookkeeping x1, ~50 fanout validate spawns in e443a A1-3).

## Verdict
APPROVED — every deleted assertion reads a document or sweeps the real tree, every other assertion is byte-unchanged, retitles match the spec, only owned paths changed, and S1 / S2 pass.
