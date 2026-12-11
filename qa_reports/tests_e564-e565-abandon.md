# QA test report — e564-e565-abandon

Ticket: `docs/tickets/E565.md`. Spec: `specs/e564-e565-abandon.md`. Tasks T-E565-01..04.

Test-file placement: dispatch brief `Test-file placement` line (two new files pre-authorized, re-baselines named). Branch acted on: create `test/e565-abandon-deletes.test.mjs` (S1, S2, S2a, S5, S7) and `test/e565-abandon-no-copies.test.mjs` (S3, S4, S6); re-baseline the existing tests the spec's Pins list names.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e565-abandon-deletes.test.mjs | S1: the kept branch's last commit deletes the lane's tracked reports and the spec it added; no abandoned/ path; branch kept |
| S2 | test/e565-abandon-deletes.test.mjs | S2: a spec the lane only changed and a specs/fanout-*.md it added both stay on the kept branch |
| S2a | test/e565-abandon-deletes.test.mjs | S2a: a spec brought in by a merge --no-ff of main into the lane stays on the kept branch; only the lane's own spec is deleted |
| S3 | test/e565-abandon-no-copies.test.mjs | S3: knowledge mode off — git-ignored reports and specs are not copied into any abandoned/ folder of the primary checkout |
| S4 | test/e565-abandon-no-copies.test.mjs | S4: knowledge mode — neither the changed seeded specs/auth-overview.md nor the new specs/e12-login.md is copied to specs/abandoned/e12/; the primary spec keeps its seeded bytes |
| S5 | test/e565-abandon-deletes.test.mjs | S5: with the base-sha record missing, the lane's spec stays on the kept branch, its reports are deleted, and one line says the fork point is unknown |
| S6 (usage half) | test/e565-abandon-no-copies.test.mjs | S6: the --abandoned usage text says the tracked reports and the lane's specs are deleted and the branch is kept, and no sentence says anything moves to abandoned/ or is copied to specs/abandoned/ |
| S6 (docs half) | none — judge check | `docs/install.md`, `docs/lane-protocol.md`: no test may read a repository document (E522 R11, enforced by `test/e538-no-doc-reads.test.mjs`); code-reviewer reads them with the rules under Open Interface Details (same handling as E564 S7) |
| S7 | test/e565-abandon-deletes.test.mjs | S7: an untracked, not git-ignored report is neither moved nor copied, stays in the worktree, git's worktree removal refuses, and one hint line names it |
| S8 | test/e565-abandon-deletes.test.mjs | S8: a tracked report with an uncommitted edit survives --abandoned byte for byte; no new commit on the kept branch; the worktree stays |

Re-baselined existing tests (behaviour changed by E565; each now red unless noted):

- `test/e180-abandoned-harvest.test.mjs` AC1–AC6, AC12 — no report copied to primary, none moved in the lane; an earlier `qa_reports/abandoned/<t>/` file (differing or identical) never refuses and is left untouched; AC5 untracked non-ignored report stays and git refuses; AC12 keeps the `.current/` harvest. Header comment updated. AC7–AC11, AC13 unchanged (green).
- `test/e217-abandoned-specs-harvest.test.mjs` — every `specs/abandoned` copy case (AC-E217-1, 4, 5 failure+re-run, 6, 7, all five AC-E217-9) now asserts no copy / no refusal; AC-E217-2 asserts the tracked lane-added spec is deleted in one new commit on the kept branch; AC-E217-12 asserts the old usage lines are gone (the byte-exact pin is dropped; S6 checks the new wording). Unused helpers (`harvestLine`, `escRe`, `mutationBaitLane`, `assertNothingMoved`) removed. AC-E217-3, AC-E217-5 (identical), AC-E217-8 unchanged (green).
- `test/agc-feature-lifecycle.test.mjs` AC22/AC23/AC24 (tracked report deleted on the branch with the new subject, decoy kept, untracked report stays, git refuses) and AC25 (lane-added spec deleted on the kept branch). AC21 comment `git mv` → `git rm`. AC23 no-op, AC26 unchanged (green).
- `test/e213-shipped-ignored-shape.test.mjs` AC14 (ignored report: no harvest line, no moved line of either shape) and AC15 (tracked report deleted on the branch, no moved line, no `abandoned/` path). Header and section comments updated.
- `test/e335-symlinked-pending-harvest.test.mjs` `:293`, `:314` — wording only ("untracked, not git-ignored report (never moved, E565)"); assertions unchanged, green before and after.
- `test/e351-lane-protocol-gaps.test.mjs` AC-E351-5 — `ABANDON_HARVEST_DIRS` must no longer be declared; `ABANDON_EVIDENCE_DIRS` still `["qa_reports","review_reports"]`.
- `test/e447-lane-seed-finish.test.mjs` AC8 — the lane also changes seeded `specs/s1.md` and creates `specs/e9-new.md`; no `specs/abandoned/`, primary `specs/s1.md` keeps seeded bytes, no knowledge harvest line names `specs/`, `unchangedLine(4)`; `design/` harvest and numbering as before.
- `test/e205-primary-side-effects.test.mjs` — not changed: no case relies on `isFinishOwnPath` hiding `abandoned/<t>/` (green before; expected to stay green).

## Open Interface Details

- S1 commit shape: the branch tip commit has subject `e565.abandon-commit-subject` exactly and its `--name-status --no-renames` list is exactly `D` of the two reports and the spec (nothing added — no move). Lines asserted: `e565.removed-reports-line` (2 reports, paths in any order), `e565.removed-specs-line` (1 spec), `e565.committed-line`, all on stdout, branch named as `feat/e12-login`.
- S2: a tracked report is added so finish does make its removal commit; the test asserts that no commit of the run deletes anything under `specs/` and the changed spec keeps the lane's bytes on the branch. Green today and expected to stay green (an over-deletion guard, as E564 S2).
- S5 fork-point-unknown line: exact full line `e564.fork-point-unknown-line`, exactly once, on stdout or stderr (the spec names no stream). The report is asserted deleted from the branch tip, not the reports line.
- S7: exit non-zero; stderr matches git's `modified or untracked`; the `e565.untracked-report-hint` text is asserted as one whole line on stdout+stderr exactly once (today's hint is appended to the removal error as its own line); the branch head does not move (nothing tracked to remove); the test force-removes the worktree in `finally` (cleanup only).
- S8 (round 1): exit non-zero (the worktree stays, so finish has not completed); file bytes `v1\nUNCOMMITTED EDIT\n` unchanged; branch head unchanged; worktree dir exists; stdout+stderr names the report path; no `abandoned/` in lane, no `review_reports/` in primary. Message wording is not pinned (either fix — refuse in the read-only plan, or fail the removal without the restore — is allowed); the test force-removes the worktree in `finally` (cleanup only).
- S3: `.gitignore` covers `/qa_reports/`, `/review_reports/`, `/specs/`; asserted the primary gains none of the three directories at all, and no `harvested … (qa_reports|review_reports|specs)/` line.
- S4: mode-on fixture as E564 S6; asserted no `specs/abandoned/`, primary seeded bytes kept, lane-created spec absent in primary, no `harvested knowledge file specs/` line, no differs refusal.
- e447 AC8 unchanged-count: a changed seeded spec is "skipped (not copied, never a conflict)" per the spec's Implementation notes, so it is not counted as unchanged — `unchangedLine(4)` (t1, backlog, d1, r1).
- S6 wording check (exact wording is sr-engineer's), text whitespace-collapsed:
  - The `--abandoned` paragraph = the `feature finish` block of `agc feature --help`, from the first `--abandoned` after the synopsis line up to the first of `Either way`, `pending-tickets`, `With "knowledge"` after it. It must name `report`, `spec`, `delete`/`remove`/`git rm`, and `keeps the branch` / `branch (is) kept`; it must not contain `abandoned/<ticket-id>` or `specs/abandoned`.
  - Whole finish block: every sentence (split after `.` `;` `:` + whitespace, and at ` - `) that names `qa_reports/abandoned`, `review_reports/abandoned`, `specs/abandoned` or `abandoned/<ticket-id>` must carry a negation (`not`, `no`, `no longer`, `never`).
  - Knowledge paragraph (from `With "knowledge"`): some sentence names `--abandoned` and `spec` with `no spec` / `not copied` / `never copied` / `copies no` / `dropped` / `not copy`.
  - Judge's docs check (by command, not a test): `docs/install.md` `--abandoned` steps and rough edge and `docs/lane-protocol.md:44` say the tracked reports and the specs the lane added are deleted in a commit on the kept branch and the branch is kept; no sentence says evidence moves to `abandoned/` or specs are copied to `specs/abandoned/` (Chinese text: 刪/git rm/不複製 for the deletion, no unnegated `abandoned/` destination). Suggested: `grep -n "abandoned" docs/install.md docs/lane-protocol.md`.

## Red Reasons

- S1, S2a, S5: `--abandoned` still `git mv`s tracked reports into `abandoned/<t>/` with the old subject and deletes no spec; no fork-point-unknown line (T-E565-05).
- S7: the untracked report is still moved into `review_reports/abandoned/e12/` (ENOENT at its own path) and the old hint prints (T-E565-05).
- S3, e180 AC1–AC4, AC6, AC12, e213 AC14: git-ignored reports are still harvested into primary `<dir>/abandoned/<t>/` and/or moved in the lane (T-E565-05/06).
- e180 AC5, e213 AC15, lifecycle AC22/23/24: reports are still moved (`moved … -> …abandoned/` line, `abandoned/` paths) and committed under the old subject (T-E565-05).
- S4, e447 AC8: knowledge-mode `--abandoned` still copies changed/created specs to `specs/abandoned/<lane>/` (T-E565-06).
- e217 AC-E217-1, 4, 5 (failure+re-run), 6, 7, 9 (×5): specs/ is still walked and copied into `specs/abandoned/<t>/`, refusing on differing destinations, dangling links and unreadable entries (T-E565-06).
- e217 AC-E217-2, lifecycle AC25: a tracked spec the lane added is not deleted on the kept branch (T-E565-05).
- e351 AC-E351-5: `ABANDON_HARVEST_DIRS` is still declared (T-E565-06).
- S6, e217 AC-E217-12: the usage text still says evidence moves to `abandoned/<ticket-id>/` and specs are copied to `specs/abandoned/` (T-E565-07). The docs half is not a test (see the map).
- S8: `git rm` refuses the modified report and `restoreReportRemoval` runs `git checkout HEAD --`, so the file reads `v1\n` — the edit is lost (sr-engineer fixes the restore path).
- S2: green now and expected to stay green — over-deletion guard.

## Notes

- Ticket `Verification:` lines were not edited: the dispatch brief forbids touching `docs/` this hop (E564 precedent). Code-reviewer or pm may map them from the table above.
- `dist/` not touched; no compile step involved (tests drive `bin/agc-init.mjs` directly).
- CI runnability: all tests run headlessly under `npm test` (scratch git repos in os.tmpdir()); chmod-based cases skip under root.
- sr-engineer return (after 4a973a36): lifecycle AC25 and e213 AC15 asserted `git cat-file -e <ref>:<path>` exits 1 for a deleted path; git exits 128 (`fatal: path '<p>' does not exist in '<ref>'`), so no correct build could pass. Test defect, fixed: both now assert exit 128 and stderr matching `does not exist in` (the message separates a deleted path from an unresolvable ref; the branch's existence is asserted separately). Scenario intent unchanged; expected-red manifest unchanged (it lists the pre-build reds, both tests stay on it).
- code-reviewer round 1 (CHANGES_REQUESTED, review_reports/review_T-E565-01.md): test defect, a tracked ticket-named report with an uncommitted edit under `--abandoned`. Existing code decides the case (the precondition lets it through), so it was appended as S8 under the ticket's `## Added during build` (step 4h) and tested; added to the manifest.
