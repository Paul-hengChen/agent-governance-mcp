# QA test report — e564-finish-deletes-specs

Ticket: `docs/tickets/E564.md`. Spec: `specs/e564-finish-deletes-specs.md`. Tasks T-E564-01, T-E564-02, T-E564-03.

Test-file placement: dispatch brief `Test-file placement` line (new files pre-authorized, re-baselines named). Branch acted on: create `test/e564-finish-deletes-specs.test.mjs` and `test/e564-shipped-specs-not-copied.test.mjs`; re-baseline the existing tests the spec names.

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e564-finish-deletes-specs.test.mjs | S1: a tracked spec the lane added after its fork point is removed on main, in finish's lane-close commit, and listed |
| S2 | test/e564-finish-deletes-specs.test.mjs | S2: a spec the lane only changed and a specs/fanout-*.md it added both stay on main |
| S3 | test/e564-finish-deletes-specs.test.mjs | S3: a spec whose name merely contains the ticket id stays on main and no spec line is printed |
| S3a | test/e564-finish-deletes-specs.test.mjs | S3a: the lane's own spec is removed; a spec brought in by a merge --no-ff of main into the lane stays |
| S4 | test/e564-finish-deletes-specs.test.mjs | S4: with the base-sha record missing, no spec is removed, finish completes and one line says the fork point is unknown |
| S5 | test/e564-shipped-specs-not-copied.test.mjs | S5: knowledge mode off — a git-ignored, untracked lane spec is not copied to primary specs/archive/e12/ and no harvest line names specs/ |
| S6 | test/e564-shipped-specs-not-copied.test.mjs | S6: knowledge mode — the lane-created specs/e12-login.md is not copied back; the changed seeded specs/auth-overview.md is; specs/fanout-x.md as before |
| S7 (usage half) | test/e564-shipped-specs-not-copied.test.mjs | S7: the feature usage text says the specs the lane added are deleted and no sentence says shipped specs are copied to specs/archive/ |
| S7 (docs half) | none — judge check | `docs/install.md`, `docs/lane-protocol.md`, `docs/config.md`: no test may read a repository document (E522 R11, enforced by `test/e538-no-doc-reads.test.mjs`); code-reviewer reads them with the sentence rules under Open Interface Details |

Re-baselined existing tests (behaviour changed by S5/S6; each now red):

- `test/e547-finish-deletes-reports.test.mjs` S1 — no `specs/archive/e12/`.
- `test/e213-shipped-ignored-shape.test.mjs` AC6, AC9, AC12, AC17a, AC17b — no specs/ harvest; AC9's differing archive file and AC17b's dangling link no longer refuse. AC16 retitled (old title named `SHIPPED_EVIDENCE_DIRS`); its assertions hold before and after, so it stays green.
- `test/e447-mode-off.test.mjs` AC10 (finish half) — no `specs/archive/e9/`.
- `test/e447-lane-seed-finish.test.mjs` AC13 refusal half — the refusal is shown on `design/d1.md`; an unrecorded `specs/s1.md` must not be named (R17).
- `test/e351-lane-protocol-gaps.test.mjs` AC-E351-5 — `SHIPPED_EVIDENCE_DIRS` must no longer be declared.

Checked, unchanged: `test/e447-lane-seed-finish.test.mjs` AC5, AC6 (no lane-created spec in their fixtures; `unchangedLine` counts hold) and AC8 (`--abandoned`, E565 scope); `test/e205-primary-side-effects.test.mjs` (no case relies on `isFinishOwnPath` hiding `specs/archive/<t>/`); `test/e385-worktree-evidence.test.mjs` (warning text not changed by the spec).

## Open Interface Details

- S4 fork-point-unknown line: matched as an exact full line (`e564.fork-point-unknown-line`) on stdout or stderr, exactly once; the spec names no stream.
- S1 commit placement: with a tracked `tasks.md` the lane close commits, so the spec removal must be in the one commit of this run that also changes `tasks.md` (mirrors E547 S2). The own-commit subject (`e564.own-commit-subject`) is not asserted by any scenario.
- S2 / S3 "kept": asserted as still tracked on main and no commit of the run deleting under `specs/`; S3 additionally forbids both e564 lines on either stream.
- S6 `specs/fanout-x.md` "handled as before": the lane changes the seeded manifest, and it must be copied back (the pre-change behaviour for a changed seeded file).
- S7 wording check (exact wording is sr-engineer's): text is whitespace-collapsed and split into sentences (English: after `.` `;` `:` plus whitespace and at ` - ` bullets; Chinese: after `。；，：`).
  - Positive: the `feature finish` block of `agc feature --help` output (tested), and for the judge's docs check `docs/install.md` and `docs/config.md`, each have a sentence naming `spec`, `added`/`created`, and `delete`/`remove`/`git rm`/`discard`/`dropped`/`not copied`; `docs/lane-protocol.md` has such a sentence or a Chinese clause with `spec`, 新增/新建/加入/建立/加的, and 刪/git rm/丟/不複製.
  - Negative: any sentence containing `specs/archive` must negate the copy itself (`not|no longer|never` + copied/harvested/archived/kept/moved, or 不複製/不收割/不再…); "not committed" alone does not count.

## Red Reasons

- S1, S3a: finish does not remove tracked specs the lane added (T-E564-04 not built).
- S4: the fork-point-unknown line is not printed (T-E564-04 not built).
- S5, e547 S1, e213 AC6/AC9/AC12/AC17a/AC17b, e447-mode-off AC10: `--shipped` still copies git-ignored specs/ into `specs/archive/<lane>/` (T-E564-05).
- e351 AC-E351-5: `SHIPPED_EVIDENCE_DIRS` still declared (T-E564-05).
- S6, e447-lane-seed-finish AC13: knowledge-mode `--shipped` still copies back / refuses on an unseeded first-level spec (T-E564-05).
- S7: the usage text does not yet say the lane's specs are deleted (T-E564-06). The docs half is not a test (see the map); today `docs/install.md:290` and `docs/lane-protocol.md:44` still claim the specs/archive copy.
- S2, S3: green now and expected to stay green — they guard against over-deletion (no file-name match, changed specs and fan-out manifests kept), which today's code already satisfies by deleting no spec.

## Notes

- Ticket `Verification:` lines were not edited: the dispatch brief limits this hop to the test files and `qa_reports/`.
- CI runnability: all tests run headlessly under `npm test` (scratch git repos in os.tmpdir()).
