# Review — T-E549-01 (batched round, feature e549-cite-prs-remove-reports)

covers: T-E549-01, T-E549-02, T-E549-03, T-E549-04, T-E549-05

## Round 1 — APPROVED — by code-reviewer

## Summary
- Removes check (2) (report-path citations on closed backlog rows) from `scripts/check-bookkeeping.mjs`; checks (1), (3) and (4) keep their behaviour.
- `content/coord-03-core-fallback.md` Evidence-Citation Convention becomes the one sentence `coord03.cite-pr`, and its rationale line is deleted. `content/skill-integrator.md` 5c item 3 now cites the merged pull request number.
- Test re-pins (e299, e295 AC12, render-structure, e438 row 9), new scenario tests `test/e549-cite-prs-remove-reports.test.mjs`, golden re-capture, teamwork cap lowered 20198 -> 20103.
- Commit 79136152 removes the 2614 tracked report files (deletions only). Only the two first-level e549 qa files remain tracked.
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — scripts/check-bookkeeping.mjs (check (2) code and call sites removed); test/e549-cite-prs-remove-reports.test.mjs S1 green
S2 — implemented — scripts/check-bookkeeping.mjs checkIds unchanged; test/e549-cite-prs-remove-reports.test.mjs S2 green
S3 — implemented — content/coord-03-core-fallback.md:65 is `coord03.cite-pr` byte for byte, rationale line removed, one blank line before `## Crash-Resume Protocol`
S3a — implemented — content/skill-integrator.md:198 is `integrator.done-marks` byte for byte; the bookkeeping-check sentence appears exactly once in the file, still inside 5c
S4 — implemented — S4 command exit 0; `git ls-files qa_reports review_reports` lists only the two e549 files
S5 — implemented — `npm run -s check:bookkeeping` exit 0
S6 — implemented — `node --test test/context-budget.test.mjs` 55/55; cap lowered (20198 -> 20103), never raised; e516 S5 / e517 S3 equality checks green
S7 — implemented — `node scripts/test-lock.mjs -- npm test` exit 0, 5241 pass / 0 fail / 3 skipped of 5244

## Correctness
No required findings.
- check-bookkeeping: `EVIDENCE_TREES`, `CITATION_TOKEN_RE`, `CITATION_SHAPE_RE`, `buildArchiveIndex`, `extractCitations`, `checkCitations` and both call sites are removed. Checks (1), (3) and (4) are unchanged in the diff. The extra cleanup is correct and in scope: `note()` had no caller left; the order-table branch of `backlogModel` (`ORDER_TABLE_HEADER`, `orderRows`) only fed `checkCitations`; and `readdirSync`/`existsSync`/`statSync` were used only by the removed code. The `notes` array and its output block stay because check (1)'s "no base commit found" push still writes to it. That keeps the header's "Exit 0 = clean (notes allowed)" accurate.
- PREDICATE-PARITY: `findCitationQuoteRanges` and `findCodeSpanRanges` are untouched by this diff (byte-identical to base). `findCodeSpanRanges` is byte-identical to `scripts/check-md-tables.mjs`. `findCitationQuoteRanges` differs from check-md-tables.mjs only by one trailing line comment, and that difference was already present at base `a5ab525c`. The parity test normalizes comments, so the code is identical.
- Tests: every automatable scenario (S1, S2, S3, S3a) has one test on the public interface. S1 spawns the real script in a git fixture. S3 pins the section body byte for byte. S3a scopes to 5c and counts the whole line once. The assertions would fail on a wrong result.
- Re-pins are honest. The 11 CITE-* tests pinned only check (2), so retiring them is correct, and S1 takes over the replacement contract. EXIT-0-CLEAN keeps the same fixture but now asserts exact OK-only stdout and empty stderr, which is stricter than before. e295 AC12 now asserts the new sentence once and the old phrase zero times, and still asserts that release names `check:bookkeeping`. The render-structure pair keeps the heading and zero-raw-marker assertions, and the fullDetail=true test now asserts that the deleted rationale is absent. That correctly follows the outright deletion, not a strip. e438 row 9 is removed because its anchor and the `(E301)` label left the source. No assertion on unrelated behaviour was weakened. The ID-*, QUEUE-*, DEC-*, EXIT-1, EXIT-2, WIRING and PREDICATE-PARITY tests are untouched and green.
- Coverage: no line-coverage tooling is configured for `scripts/*.mjs`; only deletions landed in production code.

## Quality
No required findings.
- optional: `scripts/check-bookkeeping.mjs:12` says the numbers are kept "so they still match the tests and earlier notes". That is accurate, but it is a rationale-only comment and could be cut.
- optional (pre-existing, not this diff): `findCitationQuoteRanges` in check-bookkeeping.mjs carries a trailing comment that check-md-tables.mjs lacks. It is only cosmetic drift between the two copies.

## Architecture
No architecture spec (architect skipped per spec). Layering is unchanged. The script stays self-contained. content/** edits cite no repo-only path (`docs/backlog.md` is the adopter-wide backlog name the coordinator SOP already uses).

## Security
No findings. The change removes filesystem reads and introduces no new inputs. The new durable text holds no secrets, absolute paths or personal data (Constitution §6 hygiene checked over the diff).

## Performance
No findings. Removing `buildArchiveIndex` drops a readdir/stat walk of both archive trees on every run, which is a net improvement.

## Verdict
APPROVED. Every scenario is met, the commands verify, the full suite is green with every expected-red entry now green and no red off the manifest, the content strings match the spec byte for byte, and the fan-out check reports 0 files out of bounds.

### Recommended (report-only, not filed)
- `scripts/check-bookkeeping.mjs:226` `git()` uses the default `execFileSync` maxBuffer (1 MiB). `docs/backlog.md` is 1,395,131 bytes, so `git show <base>:docs/backlog.md` overflows. On this repository, check (1)'s id-ordering half then silently degrades to the "no base commit found" note even though `origin/main` resolves. This defect is already present at base `a5ab525c`, not introduced by this lane. It explains the note S5 prints.

### Commands run
- S4 command (ticket verbatim) — exit 0
- `npm run -s check:bookkeeping` — exit 0
- `node --test test/context-budget.test.mjs` — 55/55
- `node scripts/test-lock.mjs -- npm test` — exit 0, 5241/5244 pass, 0 fail, 3 skipped
- `node scripts/fanout.mjs check specs/fanout-delete-evidence-reports.md e549 --base origin/main` — 2630 files changed, 0 out of bounds
- `git show --name-status 79136152` — 2614 entries, all `D`; base had 2614 tracked report files, so 2616 before the commit minus the 2 e549 files
