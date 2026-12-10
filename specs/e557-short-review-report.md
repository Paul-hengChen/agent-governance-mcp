# e557-short-review-report

## Problem Statement
The code-reviewer's review report `review_reports/review_<task-id>.md` is written as eight sections of prose and
repeats figures the judge report already carries, so review reports are the largest share of a ticket's report
bytes. Separately, the integrator's batch summary runs once, after every lane's `agc feature finish` has removed
the lanes' reports, so its qa and visual parts are always empty. E557 makes the review report one line per section
(same eight sections, same checklist) and adds a per-lane batch-summary run that reads each lane's own reports.
Served text, two docs and tests only: no server code, no gate, no change to `scripts/batch-summary.mjs`.

## User Stories
- As a code-reviewer, I want a one-line-per-section report form, so that the report records findings, not prose.
- As the human ruling on a batch, I want the batch summary to carry each lane's open interface details and accepted
  visual differences, so that I see what the test author and the visual review decided.
- As an integrator taking over mid-wave, I want to know which per-lane runs I can still make, so that a missing
  lane output is not mistaken for a failure.

## Acceptance Criteria
Ticket: docs/tickets/E557.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12; added during build: S13.

## Copy / Strings

Served text (`content/**`, ships to every adopter: no repo-only path, no bare ticket id) and the two docs. Quote
verbatim; sr-engineer writes these exactly, qa-engineer pins them.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| cr.schema | the whole `## Review Report Schema` section of `content/skill-code-reviewer.md`, from its heading up to (not including) `## SOP`, replaced byte for byte by the block under *cr.schema text* below | ticket E557 Context (R72–R76, R101, R103–R105) |
| cr.rounds | in the `## Artifact` paragraph, the text `section, never overwrite.` becomes `section to the same file, never overwrite, and need not restate earlier open findings.` (nothing else on the line changes) | ticket E557 Context (R103) |
| int.summary | Stage 6 step 7's sub-bullet that begins `   - **Batch summary**:` in `content/skill-integrator.md` is replaced by the one line under *int.summary text* below | ticket E557 Context (R74, R106, R107) |
| int.finish | a new sub-bullet, the last sub-bullet of Stage 6 step 1 in `content/skill-integrator.md`, one line: `   - **Per-lane batch summary**: for a batch, run a merged lane's per-lane batch summary (step 7, *Batch summary*) before its finish.` | ticket E557 Context (R106) |
| lp.summary | in `docs/lane-protocol.md` §3, bullet `- **整合者那一側**`, the sentence that begins `批次結束時，整合者跑 agc 的批次摘要` up to the end of the bullet is replaced by the text under *lp.summary text* below | ticket E557 Context (R74, R106, R107) |
| tf.summary | a new paragraph in `docs/ticket-format.md`, the last paragraph of `## Batch summary` (after the paragraph that begins `` `## Open question` and ``), text under *tf.summary text* below | ticket E557 Context (R74, R106) |

### cr.schema text

````markdown
## Review Report Schema (`review_reports/review_<task-id>.md`)
Every review report MUST contain these eight H2 sections in order:
- **Summary** — one line: what changed and its scope.
- **AC Completeness** — WHEN `specs/<feature>.md` exists → one line per AC in it: `AC<n> — implemented | partial | missing — <evidence, e.g. file:line>`; every `partial`/`missing` is a `required` finding. ELSE → log the single line `AC Completeness: SKIP — no specs/<feature>.md (backlog-row-as-spec mini-chain)` and continue; never STOP, block or request changes on the absence.
- **Correctness** — logic errors, off-by-one, race conditions, missing edge cases.
- **Quality** — naming, dead code, duplication, convention drift vs the surrounding codebase.
- **Architecture** — layering, separation of concerns, fit with `specs/<feature>-architecture.md`. Reject if the implementation contradicts the architecture spec without justification.
- **Security** — injection vectors, hardcoded secrets, unvalidated boundaries (mirrors the sr-engineer security checklist; you are the second pair of eyes).
- **Performance** — O(n²) loops in hot paths, unbatched I/O (loops that should be batch queries / pipelined fetches), obvious memory leaks (event listeners not removed, caches with no eviction), and any algorithmic regression vs the prior implementation. PASS criterion: no performance regression vs base; new code carries no obvious complexity-class issues. This is review for *obvious* regressions only — micro-benchmarking is qa-engineer scope.
- **Verdict** — `APPROVED` or `CHANGES_REQUESTED`, with one sentence.

Correctness, Quality, Architecture, Security and Performance each hold one line `ok`, or one line per finding: `<tier> — <where> — <finding>`, where `<where>` is a `file:line`, a path, or `—` for a finding with no location (a missing test, a scope gap). The report does not repeat the test command or the passed and failed counts: `qa_suite_result` carries them.

Finding tiers: tag every finding `required` (blocks `APPROVED`), `recommended`, or `optional` (neither blocks `APPROVED`). A defect this diff introduced is `required`; `recommended` and `optional` findings are report-only, never proposed as tickets.

### Example — minimal complete passing report

```markdown
# Review — T42

## Summary
Adds a `--version` flag to the CLI entry point (2 files, 14 lines); scope is AC1 only.

## AC Completeness
AC1 — implemented — src/cli.ts:18

## Correctness
ok

## Quality
optional — src/cli.ts:20 — the flag name could reuse the existing `FLAGS` constant.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — AC1 is implemented and no finding blocks it.
```

````

(The block ends with the closing fence of the example and one blank line, as today, before `## SOP`. The
AC Completeness bullet and the Finding tiers paragraph are byte-identical to today's. Measured in a scratch
copy: the section goes 2836 → 2736 bytes and cr.rounds adds 62, so the file goes 14679 → 14641 bytes.)

### int.summary text

One line (three leading spaces, as today's sub-bullet):

```
   - **Batch summary**: for a batch, the final report carries the output of `node <agc install>/scripts/batch-summary.mjs <the batch's ticket files>`, the only run that shows a ticket never dispatched, then each lane's output of `node <agc install>/scripts/batch-summary.mjs --reports <lane worktree>/qa_reports <the ticket files the manifest's Lanes table gives that lane>`, run before that lane's `agc feature finish` (step 1) for a merged lane and at the final report for a stopped lane, which is not merged and keeps its worktree. In both runs read a stopped lane's ticket files from its kept worktree and every other ticket file from the integration branch. After a takeover, run the per-lane summary only for lanes whose worktree is still present; mark each other lane's output missing, which is not a failure. This is where the human steps in for the batch, besides the rulings recorded mid-batch to resume a stopped ticket (5a); the script reads ticket files and reports and writes nothing.
```

### lp.summary text

```
整合者跑 agc 的批次摘要（`node <agc 安裝位置>/scripts/batch-summary.mjs`）兩種：整批一次，在最後報告裡跑、讀這個批次的票檔；每條 lane 一次，`--reports` 指向那條 lane worktree 的 `qa_reports/`、讀清單 Lanes 表給那條 lane 的票檔，merge 的 lane 在它的 `agc feature finish` 之前跑，停下的 lane 在最後報告時跑。兩種都讀停下的 lane 保留的 worktree 裡的票檔，其餘票檔讀整合 branch 上的。最後報告先放整批的輸出，再放每條 lane 的輸出；除了 *裁決後重開* 的裁決，這是人類對這個批次的介入點。
```

### tf.summary text

```
In a fan-out batch the integrator runs the summary once over the whole batch, in the final report, and once per
lane, with `--reports` naming that lane worktree's `qa_reports/` and with the lane's ticket files: before a merged
lane's finish, and at the final report for a stopped lane, which keeps its worktree. A stopped lane's ticket files
are read from its worktree, every other one from the integration branch. The final report carries the whole-batch
output first, then each lane's.
```

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The judge report (E556), qa-engineer's files, the visual report, a server check of the review report's form
  (R77), serving rejection findings through the state.
- Any change to `scripts/batch-summary.mjs`, `gates/**` (`gates/code-review.ts` keeps checking only that the review
  report exists), `content/const-*.md`, `package*.json`, `CHANGELOG.md`.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): release-engineer / integrator, post-PASS.

## Dependencies / Prerequisites
- E556 merged (it is: `main` at `fe997bce`); this spec edits the post-E556 `content/skill-code-reviewer.md`
  (14679 bytes).
- Rulings R72–R76, R101, R103–R107 in `docs/discussions/2026-12-09-stop-producing-artifacts.md` stand; not reopened.
- No `design/e557-short-review-report.md`: mode = no-design; no Visual Structural Assertions.
- Resource Audit: the ticket and the discussion record are in-repo; no external reference.
- **Pins this change moves** (grep/read on the current tree, post-E556):
  - `test/e118-reviewer-ac-completeness.test.mjs` — the schema bullets' sha256 (AC5), the example's sections (AC6)
    and the byte cap 14685 (AC7): moves with S1–S4, S6; S6 lowers the cap to the new measured size.
  - `test/e425-stop-ticket-batch.test.mjs:51` — the frozen `C-IN3` literal (AC4, AC14 read it against the served
    integrator text): re-pinned to int.summary.
  - `test/e552-rules-text.test.mjs:27` — the frozen `C_IN3` literal: re-pinned to int.summary (the phrase
    `besides the rulings recorded mid-batch to resume a stopped ticket` is kept, so its statement checks hold).
- **Pins that do not move** (checked): `test/e416-filing-bar.test.mjs:33` (the Finding tiers paragraph is kept byte
  for byte); `test/e349-integrator-repo-facts.test.mjs` (batch-summary is still called through `<agc install>/`);
  `test/e556-fields-schema.test.mjs:308` (`size <= 14685` still holds at 14641); `test/e425` `C-LP2` and
  `test/e552` `LP`/`LP_SIDE` (frozen literals; tests never read documents); `test/context-budget.test.mjs` caps no
  code-reviewer or integrator role prompt; no compose golden under `test/fixtures/compose-golden/**` carries either
  SOP's text. qa-engineer confirms on the red run; any other red that is only a re-baseline is named per the
  ticket format's batch rule.
- S10 names two documents, and tests never read documents (`docs/ticket-format.md`, *Tests never read documents*):
  S10's automated test checks frozen copies of lp.summary and tf.summary; the added S13 command checks the
  documents themselves (the E552 S4/S5 pattern).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| T-E557-01 | qa-engineer: tests for S1–S10, S13's frozen copies and S7 on the built server; re-pin e118 (AC5, AC6, AC7 cap to the measured size), e425 `C-IN3`, e552 `C_IN3`; expected-red manifest | none | 4 | `test/e557-short-review-report.test.mjs`, `test/e118-reviewer-ac-completeness.test.mjs`, `test/e425-stop-ticket-batch.test.mjs`, `test/e552-rules-text.test.mjs` | — |
| T-E557-02 | sr-engineer: code-reviewer schema, example and rounds rule per cr.schema, cr.rounds | T-E557-01 | 1 | `content/skill-code-reviewer.md` | — |
| T-E557-03 | sr-engineer: integrator batch summary per int.summary, int.finish; docs per lp.summary, tf.summary | T-E557-01 | 3 | `content/skill-integrator.md`, `docs/lane-protocol.md`, `docs/ticket-format.md` | — |
