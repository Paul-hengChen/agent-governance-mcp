# e549-cite-prs-remove-reports

## Problem Statement
E547 and E548 remove the QA and review reports when work ships, so a backlog row can no longer point at a
report file. `scripts/check-bookkeeping.mjs` check (2) still reports a DONE / VOID row whose
`qa_reports/` or `review_reports/` citation names no file, `content/coord-03-core-fallback.md:65-66` still
tells a backlog row to cite a report path as it exists at write time, and `content/skill-integrator.md:198`
still tells the integrator to cite each evidence path in its done-marks. Rulings R8, R9, R16 and R17 of the
delete-evidence-reports discussion: rows cite the merged pull request number, check (2) goes, and this
repository's 2614 tracked report files are removed in one commit (older copies stay reachable with
`git show v5.1.0:<path>`).

## User Stories
- As an integrator or coordinator writing a done-mark, I want the rule to say "cite the merged pull request
  number", so that the citation stays valid after the reports are removed.
- As a maintainer running `npm run check:bookkeeping`, I want no report-path check, so that a backlog row
  citing a removed report is not a failure or a note.
- As a maintainer of this repository, I want the old tracked reports gone in one commit, so that
  `qa_reports/` and `review_reports/` stop carrying 2614 dead files.

## Acceptance Criteria
Ticket: docs/tickets/E549.md

- S1: A dead report citation is no longer a problem.
- S2: The other bookkeeping checks still fire.
- S3: The coordinator rule cites pull requests.
- S3a: The integrator cites pull requests too.
- S4: Only this ticket's own reports remain tracked.
- S5: The bookkeeping check passes on the repository.
- S6: The coordinator bundle does not grow.
- S7: The full suite passes.

Every scenario carries its own verification line in the ticket file. S4, S5, S6 and S7 are command-verified;
code-reviewer runs those commands verbatim. S1, S2, S3 and S3a are automated tests qa-engineer writes.

### Behaviour fixed at the cut (from the ticket Context and the lane row's 範圍切線, not new decisions)
- Check (2) is removed whole: `EVIDENCE_TREES` (`:54`), `CITATION_TOKEN_RE` / `CITATION_SHAPE_RE`
  (`:373-374`), `buildArchiveIndex`, `checkCitations` and their two call sites (`:557-559`), plus the header
  comment's check (2) paragraphs (`:7-8`, `:24-34`). Checks (1), (3) and (4) keep their behaviour; the header
  renumbers or says three checks (wording is sr-engineer's). `findCitationQuoteRanges` and
  `findCodeSpanRanges` stay byte-identical to `scripts/check-md-tables.mjs`, because `splitRow` still uses
  them (PREDICATE-PARITY, `test/e299-check-bookkeeping.test.mjs:444`).
- With check (2) gone, nothing else in the script emits a note (`note(` is called only at `:429`, `:438`).
  Whether the notes output block stays as dormant code or goes is an interface detail left to
  qa-engineer and sr-engineer; the exit codes 0 / 1 / 2 do not change.
- The `## Evidence-Citation Convention` heading and its `(E87)` origin tag stay (render-structure and the
  integrator step name the section). The paragraph under it becomes the one sentence `coord03.cite-pr`,
  and the rationale line `:66` is removed with no replacement. The `(E301)` origin tag goes with the sentence
  that carried it.
- In `content/skill-integrator.md:198` only the first sentence changes (`integrator.done-marks`). The second
  sentence, "Before the bookkeeping commit, run the repo's bookkeeping check when the addendum names one, and
  require exit 0.", stays verbatim, exactly once, inside step 5c (pinned by the forbidden
  `test/e349-integrator-repo-facts.test.mjs:43,53` and by `test/e295-hop-cap-and-sop-halves.test.mjs:100-101`).
- S4's removal is one commit holding only the removals: every tracked file under `qa_reports/` and
  `review_reports/` (first level, `archive/**`, `e135-evidence/**`) except first-level files whose name holds
  `e549` as a token, case ignored (the lane's own expected-red manifest and any review written before that
  commit). Use `git rm` over the listed set; verify with S4's command before committing.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| coord03.cite-pr | `A `docs/backlog.md` row that records review or QA evidence cites the merged pull request number, not a `qa_reports/` or `review_reports/` path.` — replaces the whole of `content/coord-03-core-fallback.md:65`; `:66` (the rationale fence) is deleted, leaving one blank line before `## Crash-Resume Protocol`. Shorter than the text it replaces (S6). | docs/tickets/E549.md *Context* (`coord-03:65` "a row that records review or QA evidence cites the merged pull request number, not a report path"), S3; ruling R8 |
| integrator.done-marks | `3. **Done-marks** on the backlog rows, citing the merged pull request number (coord-03 *Evidence-Citation Convention*). Before the bookkeeping commit, run the repo's bookkeeping check when the addendum names one, and require exit 0.` — the whole of `content/skill-integrator.md:198` | docs/tickets/E549.md *Context*, S3a; ruling R8; lane row 範圍切線 (second sentence unchanged) |
| bookkeeping.header | the script's header comment describes three checks; exact wording authored-here | authored-here — internal comment, no scenario pins it |

Both content strings cite no path that exists only in this repository (`docs/backlog.md` is the backlog file
name the coordinator SOP already uses for every adopter).

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Existing backlog rows that cite report paths keep their text (nothing checks them any more).
- Checks (1), (3) and (4) of `check-bookkeeping`; `scripts/check-md-tables.mjs`.
- Code that reads `qa_reports/archive/` (`tools/evidence-lookup.ts`, `tools/lane-status.ts`; R12): with no
  archive it finds nothing and does not fail.
- `agc feature finish` (E547), the release (E548), `review_reports/review_merge-*` (R11).
- Step 5c's order relative to opening the pull request: unchanged. The pull request number is known once
  the pull request exists; wave 2 added it in a follow-up commit (`c9a17f94`). Not reopened here.
- Every file outside the lane row's 擁有 cell, including `docs/backlog.md`, `docs/v4.0.0-new-tickets.md`
  (they mention the old convention in history rows), `package.json`, `scripts/release.mjs`,
  `content/skill-release-engineer.md`, `test/skill-manifest.test.mjs`, `test/e349-integrator-repo-facts.test.mjs`,
  `CHANGELOG.md` and `specs/fanout-*.md`.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): integrator / release-engineer.

## Dependencies / Prerequisites
- Base `a5ab525c` (waves 1 and 2, E547 and E548, merged to `main` by pull requests #317 and #318).
- Manifest `specs/fanout-delete-evidence-reports.md`, lane e549, wave 3, the only lane in this wave that owns
  shared generated files (`content/**`, `test/fixtures/compose-golden/**`, `test/context-budget.test.mjs`).
  Dispatch pins: pm, architect, qa-engineer, sr-engineer, code-reviewer = opus.
- No design file (mode = no-design), so Visual Structural Assertions are omitted. Resource Audit: the
  ticket, manifest and discussion record cite only repository paths; zero external references.
- Routing: qa-engineer next (one script, two SOP lines, one deletion commit; no new data model or
  cross-cutting API — architect skipped). Feature mode, not bugfix.
- Chain: qa-engineer writes or re-pins the tests first and writes
  `qa_reports/expected-red_e549-cite-prs-remove-reports.txt`; sr-engineer implements and does not change
  qa-engineer's tests; code-reviewer judges, runs S4–S7's commands, writes PASS and `tw_complete_task`.
  `scripts/*.mjs` and `content/**` are not compiled, so there is no `dist/` diff. Run the full suite as
  `node scripts/test-lock.mjs -- npm test`.

### Test pins, compose goldens and budget caps this change moves
All in the lane's 擁有 cell unless marked forbidden. Verified by grep at cut time.
- `test/e299-check-bookkeeping.test.mjs` — red: the CITE-* tests `:138-251` (CITE-ROOT-ARCHIVED,
  CITE-MISSING, CITE-AMBIGUOUS, CITE-ROOT-DEAD, CITE-PREDICTED-ARCHIVE-TOLERATED, CITE-WRONG-ARCHIVE-DIR,
  CITE-ROOT-TOLERATED, CITE-OPEN-ROW-SKIPPED, CITE-GLOB-SKIPPED, CITE-NO-CROSS-TREE, CITE-ORDER-TABLE) and
  EXIT-0-WITH-NOTES `:383` (its note came from a predicted archive citation; no note source remains). Retire
  or rewrite them to S1's behaviour. Must stay green: ID-*, QUEUE-*, DEC-*, ROOT-FROM-SCRIPT-LOCATION,
  EXIT-1, EXIT-2, WIRING, PREDICATE-PARITY `:444`.
- `test/e295-hop-cap-and-sop-halves.test.mjs:116-117` — red: AC12 counts "as it exists at write time" once in
  coord-03; re-pin to `coord03.cite-pr`. `:118` (release names `check:bookkeeping`) and AC10 `:100-101` stay.
- `test/render-structure.test.mjs:171-195` — red: both T-E8795-02 coord-03 tests assert "as it exists at
  write time", `<tree>/archive/<dir>/<file>`, and (fullDetail=true) the `:66` rationale prose. Re-pin to the
  heading plus `coord03.cite-pr`; keep the zero-raw-marker assertions.
- `test/e438-origin-fenced-labels.test.mjs:39` — red: WRAP row 9 (`inside its own tree`, ` (E301)`) loses its
  anchor; remove the row (the `(E301)` label leaves the source).
- `test/fixtures/compose-golden/skill-coordinator-monolith.txt` — re-captured from a scratch copy carrying
  `coord03.cite-pr`. No other golden contains the changed text (`build-*`, `hook-*`, `constitution-monolith`
  checked).
- `test/skill-manifest.test.mjs:102-106` (forbidden, not edited) — golden byte-identity: red between the
  golden re-capture and sr-engineer's coord-03 edit, green after. Listed in the expected-red manifest.
- `test/context-budget.test.mjs:634-675` — the teamwork bundle assertion `:674` is `bundle <= 20198`, so a
  shorter coord-03 does not turn it red. Per the zero-headroom convention qa-engineer lowers the cap to the
  measured size with one `E549 re-baseline` history line after `:673` (never higher; S6). No other cap reads
  coord-03 or `skill-integrator.md`.
- `test/e349-integrator-repo-facts.test.mjs:43,53` (forbidden) — stays green only if the second sentence of
  `skill-integrator.md:198` stays verbatim once in 5c.
- `test/e158-range-subject.test.mjs` (forbidden) — drives check-bookkeeping in a fixture with no reports;
  stays green.
- No test reads this repository's real `qa_reports/` / `review_reports/` files (manifest 讀者測試), so the S4
  deletion moves no pin.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E549-01 | qa-engineer: S1, S2, S3, S3a. Add `test/e549-cite-prs-remove-reports.test.mjs` (S1 dead root + archive citations give no violation and no note; S2 duplicate id exits 1 naming it; S3 coord-03 says merged pull request number and no write-time path; S3a integrator done-mark says merged pull request number and no evidence-path citation). Re-pin the e299, e295, render-structure and e438 assertions listed under Test pins. Write `qa_reports/expected-red_e549-cite-prs-remove-reports.txt` naming every red test. Does not touch the golden or the cap. | none | 5 | `test/e549-cite-prs-remove-reports.test.mjs`, `test/e299-check-bookkeeping.test.mjs`, `test/e295-hop-cap-and-sop-halves.test.mjs`, `test/render-structure.test.mjs`, `test/e438-origin-fenced-labels.test.mjs` | — |
| T-E549-02 | qa-engineer: S6. Apply `coord03.cite-pr` to coord-03 on a scratch copy (`agc trial` or a temp copy, never the lane tree), regenerate the goldens there with `node scripts/capture-constitution-golden.mjs`, copy back only `skill-coordinator-monolith.txt` (any other golden diff is a stop). Measure the teamwork bundle and lower the cap to the measured size with one `E549 re-baseline` history line (zero headroom, never higher). Add the golden and `test/skill-manifest.test.mjs` byte-identity to the expected-red manifest until sr-engineer edits coord-03. | T-E549-01 | 2 | `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs` | — |
| T-E549-03 | sr-engineer: S1, S2, S5. Remove check (2) from `scripts/check-bookkeeping.mjs` per *Behaviour fixed at the cut*; keep checks (1), (3), (4) and the PREDICATE-PARITY helpers byte-identical. | T-E549-01 | 1 | `scripts/check-bookkeeping.mjs` | — |
| T-E549-04 | sr-engineer: S3, S3a, S6. Apply `coord03.cite-pr` (byte for byte the scratch edit T-E549-02 used, so the golden and cap go green) and `integrator.done-marks`. | T-E549-01, T-E549-02 | 2 | `content/coord-03-core-fallback.md`, `content/skill-integrator.md` | — |
| T-E549-05 | sr-engineer: S4, S5, S7. One commit that `git rm`s every tracked file under `qa_reports/` and `review_reports/` except first-level files holding `e549` as a token (case ignored); nothing else in that commit. Run S4's command and `npm run -s check:bookkeeping` (S5), then the full suite `node scripts/test-lock.mjs -- npm test` last (S7). | T-E549-03, T-E549-04 | 2614 (deletions only) | `qa_reports/**`, `review_reports/**` | — |

## Scenario → task map
Each task fits one sr-engineer session (T-E549-05 is one mechanical deletion command plus verification).
Every scenario has a qa task and an implementation task:
- S1, S2 → T-E549-01 + T-E549-03
- S3, S3a → T-E549-01 + T-E549-04
- S4 → T-E549-05 (command-verified)
- S5 → T-E549-03 + T-E549-05 (command-verified on the repository after the deletion)
- S6 → T-E549-02 (golden + cap) + T-E549-04 (the coord-03 edit that turns them green; command-verified)
- S7 → T-E549-05 runs the full suite last; code-reviewer re-runs it

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest. One ticket in this lane, serial inside it.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. The ticket Context, rulings R8, R9, R16, R17, the lane row's 範圍切線 and
  the integrator's scope cut fix the behaviour; both content strings follow the ticket's own wording.
- Cut-Approval: batch lane, manifest tier. This cut has no option for the human to choose and no
  needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
