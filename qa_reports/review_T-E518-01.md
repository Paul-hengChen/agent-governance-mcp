# Judge report — T-E518-01

covers: T-E518-01, T-E518-02, T-E518-03, T-E518-04

## Round 1 — APPROVED — by code-reviewer

Full suite at HEAD `30c42448` on a clean tree: `node scripts/test-lock.mjs -- npm test` — 5356 tests, 5353 pass, 0 fail, 3 skipped, exit 0.

## Expected-Red Diff

Manifest `qa_reports/expected-red_e518-close-stopped-lane.txt`: 7 entries. Actual reds in the full suite: none.
- test/e518-branch-read.test.mjs | S1 … — scenario test, now green — built (T-E518-03)
- test/e518-branch-read.test.mjs | S2 … — scenario test, now green — built (T-E518-03)
- test/e518-branch-read.test.mjs | S3 … — scenario test, now green — built (T-E518-03)
- test/e518-branch-read.test.mjs | S4 … — scenario test, now green — built (T-E518-03)
- test/e518-branch-read.test.mjs | S8 … — scenario test, now green — built (T-E518-03)
- test/e518-unreadable-local.test.mjs | S5 … — scenario test (3 subtests), now green — built (T-E518-03)
- test/e518-unreadable-local.test.mjs | S6 … — scenario test (3 subtests), now green — built (T-E518-04)
- Reds off the manifest: none (the timing-sensitive `test/e326-empty-branch-run-poll.test.mjs` noted in the spec was green this run).

## AC Execution Log

- S1 — test test/e518-branch-read.test.mjs — S1: done on the local integration branch closes the stopped lane's window, records it closed, prints closed, no kept line — ok — pass
- S2 — test test/e518-branch-read.test.mjs — S2: with no local integration branch, done on origin/<integration branch> closes the window as in S1, without a fetch — ok — pass
- S3 — test test/e518-branch-read.test.mjs — S3: a ticket still stopped on the integration branch keeps the window, leaves the record, prints the kept line — ok — pass
- S4 — test test/e518-branch-read.test.mjs — S4: two stopped tickets, one done and one still stopped on the integration branch, keep the window with the kept line — ok — pass
- S5 — test test/e518-unreadable-local.test.mjs — S5: an unreadable integration branch keeps the window, prints the kept line, exits 0 (3/3 subtests) — ok — pass
- S6 — test test/e518-unreadable-local.test.mjs — S6: under knowledge local the primary checkout's ticket decides — done closes; not started or stopped keeps with the kept line (3/3 subtests) — ok — pass
- S7 — npm run build && node --test test/e465-window.test.mjs test/e468-close-window.test.mjs test/e465-config.test.mjs test/e507-iterm-timeout.test.mjs test/e515-handover.test.mjs test/e466-wave-done.test.mjs — exit 0, 28/28 pass — pass
- S8 — test test/e518-branch-read.test.mjs — S8: a ticket that reads not started on the existing local integration branch keeps the window, with no fall-through to origin — ok — pass

Other checks: `node --test test/e518-branch-read.test.mjs test/e518-unreadable-local.test.mjs` 13/13 (7 top-level); `npm run build` then `git status` shows no `dist/` diff; `npm audit --audit-level=high` exit 0; `node --test test/e234-hygiene-scan.test.mjs` 20/20; no absolute paths in the e518 evidence, spec or test files.
