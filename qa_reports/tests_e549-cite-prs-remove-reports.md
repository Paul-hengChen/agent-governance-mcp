# Tests — e549-cite-prs-remove-reports (qa-engineer)

Test-file placement: dispatch brief line acted on (create `test/e549-cite-prs-remove-reports.test.mjs`, pre-authorized; re-pins in the listed files only).

## Scenario → Test Map
- S1 → test/e549-cite-prs-remove-reports.test.mjs — "S1 — A dead report citation is no longer a problem: a DONE row citing a missing root report and a missing archived report gives no violation and no note" (red)
- S2 → test/e549-cite-prs-remove-reports.test.mjs — "S2 — The other bookkeeping checks still fire: two rows sharing E900 exit 1 and name the duplicate id" (already green: check (1) exists; must stay green after check (2) is removed)
- S3 → test/e549-cite-prs-remove-reports.test.mjs — "S3 — The coordinator rule cites pull requests: …" (red)
- S3a → test/e549-cite-prs-remove-reports.test.mjs — "S3a — The integrator cites pull requests too: …" (red)
- S4, S5, S7 → command-verified (ticket verification lines); no test. code-reviewer runs them.
- S6 → command `node --test test/context-budget.test.mjs`; cap lowered 20198 → 20103 (measured on a scratch copy carrying coord03.cite-pr) and golden re-captured.

Re-pins: e299 CITE-* (11 tests) retired with a pointer comment; EXIT-0-WITH-NOTES rewritten as EXIT-0-CLEAN; e295 AC12 re-pinned to coord03.cite-pr; render-structure T-E8795-02 coord-03 pair re-pinned (zero-raw-marker assertions kept); e438 WRAP row 9 removed; e295 header comment updated.

## Open Interface Details
- Notes output block (dormant code vs removed): tests assert only that no `note(s)` block is printed on a clean run; either choice passes.
- EXIT-0-CLEAN asserts stdout is exactly the OK line (three counts), so the notes block must not print when empty.
- S3 pins the Evidence-Citation section body byte for byte: heading line, blank line, coord03.cite-pr, one blank line, then `## Crash-Resume Protocol`.

## Golden re-capture (T-E549-02)
Scratch copy (rsync of the lane tree minus .git, node_modules, qa_reports, review_reports, .current) with coord-03 :65 replaced by coord03.cite-pr and :66 deleted; `node scripts/capture-constitution-golden.mjs` run there. Only `skill-coordinator-monolith.txt` copied back; its diff is exactly the two removed lines plus the new sentence. The four build-full-*.txt goldens also differed in scratch, but only on the `<AGC_INSTALL_ROOT>` substitution (scratch path) — an environment artifact, not a content move; not copied.

## Red Reasons
- S1: check (2) still reports `qa_reports/review_T-E900-01.md` as a violation (exit 1).
- S3: coord-03 still has the write-time path rule + rationale.
- S3a: integrator 5c item 3 still says "citing each evidence path as it exists at write time".
- EXIT-0-CLEAN: check (2) still emits the predicted-archive note.
- e295 AC12, render-structure T-E8795-02 x2: coord03.cite-pr not in coord-03 yet.
- context-budget AC8 teamwork bundle: live 20198 > cap 20103 until coord-03 edit.
- skill-manifest t-golden-byte-identity (forbidden file, not edited): golden leads content.
- e516 S5 and e517 S3 (forbidden files, not edited): they re-measure the live teamwork bundle (20198) against the lowered cap (20103); green once coord-03 is edited.

## CI Runnability
All headless (`node --test`), fixtures in os.tmpdir().
