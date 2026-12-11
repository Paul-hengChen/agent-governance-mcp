# Review — T-E565-02

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-11T16:50:53.593Z — FAIL — by code-reviewer

suite-result: 5347/5350 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 1 CHANGES_REQUESTED. Test defect + implementation defect (routed to qa-engineer first). (1) required, implementation: bin/agc-init.mjs applyAbandonEvidence -> gitRmReports -> restoreReportRemoval. The unchanged dirty-tree precondition admits a tracked ticket-named report with an uncommitted modification. git rm (no -f) then refuses with 'has local modifications', and the restore's 'git checkout HEAD -- <rels>' overwrites the edit. finish exits 1 claiming 'files restored, nothing removed'. Reproduced: on HEAD the edit is lost; on 949e2dde the same run kept it (moved, then the worktree removal refused). A failed git rm removes nothing, so no restore is needed on that path; the edit must survive and the message must be true. (2) required, test: no test covers this case. Existing code decides it (the precondition admits it, the failure line promises restore), so qa-engineer appends it under Added during build and tests that the edit survives byte-for-byte, no new commit lands on the branch, and the worktree is left in place. Recommended: a staged-new ('A ') report now makes every run fail until it is committed (no loss). fanout check exits 1 only on docs/tickets/E565.md, a multi-ticket-lane limit of the check; the edits sit in the bookkeeping sections. Everything else checks out: S1-S7 tests sound and green; S6 docs checked by grep; dist untouched; lane-protocol.md 177 lines; check:agent-map exit 0; unused harvest code removed; --shipped (E564) tests green. Report: review_reports/review_T-E565-01.md

## Expected-Red Diff

- manifest entries: 32
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e565-abandon-deletes.test.mjs S1 (full suite) — ok — pass
- S2 — test/e565-abandon-deletes.test.mjs S2 (full suite) — ok — pass
- S2a — test/e565-abandon-deletes.test.mjs S2a (full suite) — ok — pass
- S3 — test/e565-abandon-no-copies.test.mjs S3 (full suite) — ok — pass
- S4 — test/e565-abandon-no-copies.test.mjs S4 (full suite) — ok — pass
- S5 — test/e565-abandon-deletes.test.mjs S5 (full suite) — ok — pass
- S6 — test/e565-abandon-no-copies.test.mjs S6 + grep -n abandoned docs/install.md docs/lane-protocol.md — usage test ok; docs :299-305,:321 and lane-protocol :44 say git rm on kept branch, branch kept, every abandoned/ mention negated — pass
- S7 — test/e565-abandon-deletes.test.mjs S7 (full suite) — ok — pass
- dirty-tracked-report (unticketed regression) — scratch repo: tracked report + uncommitted edit, finish e12 --abandoned, HEAD vs 949e2dde — HEAD: exit 1, edit discarded (file back to committed bytes); 949e2dde: edit preserved — fail

## 2026-12-11T17:03:26.844Z — PASS — by code-reviewer

suite-result: 5348/5351 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

Round 2 APPROVED. E565 --abandoned deletes tracked ticket-named reports and lane-added specs in one commit on the kept branch; ignored evidence is not copied; knowledge mode copies no spec; usage/docs updated. Round-1 data-loss finding fixed in planAbandonEvidence (dirty tracked report refused before any change, staged or not); S8 test added and green. S1-S8 each pass by named test; S6 docs half checked by command. Lane constraints: dist untouched, docs/lane-protocol.md 177 lines, check:agent-map exit 0, --shipped tests green, ticket diff limited to status / Added during build / Decisions (Decisions section moved before Scenarios per docs/ticket-format.md:275; check-tickets 0 problems). Full review: review_reports/review_T-E565-01.md.

## Expected-Red Diff

- manifest entries: 33
- still red: 0
- red off manifest: 0

## AC Execution Log

- S1 — test/e565-abandon-deletes.test.mjs — S1 (full suite) — ok 3580 — pass
- S2 — test/e565-abandon-deletes.test.mjs — S2 (full suite) — ok 3581 — pass
- S2a — test/e565-abandon-deletes.test.mjs — S2a (full suite) — ok 3582 — pass
- S3 — test/e565-abandon-deletes.test.mjs — S3 (full suite) — ok 3586 — pass
- S4 — test/e565-abandon-deletes.test.mjs — S4 (full suite) — ok 3587 — pass
- S5 — test/e565-abandon-deletes.test.mjs — S5 (full suite) — ok 3583 — pass
- S6 — S6 test (ok 3588) + node bin/agc-init.mjs feature --help; grep abandoned/ in docs/install.md, docs/lane-protocol.md — usage and docs say deleted + branch kept; abandoned/ mentions only negations or R12 knowledge dirs — pass
- S7 — test/e565-abandon-deletes.test.mjs — S7 (full suite) — ok 3584 — pass
- S8 — test/e565-abandon-deletes.test.mjs — S8: a tracked report with an uncommitted edit survives --abandoned byte for byte (full suite) — ok 3585 — pass

