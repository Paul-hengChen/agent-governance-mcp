# Review — T-E627-01

covers: T-E627-01, T-E627-02, T-E627-03, T-E627-04, T-E627-05, T-E627-06, T-E627-07, T-E627-08, T-E627-09, T-E627-10

## Summary
Deletes eight dated reports under `docs/` and removes their citations, plus those of the retired transition-matrix document, from CHANGELOG.md, docs/backlog.md, 12 ticket files, 7 discussion records and the e232 history line 10. That is 37 files, all inside E627's allowed paths or lane bookkeeping (fan-out check: 0 out of bounds). `docs/tickets/E563.md`, the staleness-sweep record, E625/E629, the fan-out manifest, agent-map, `content/`, `test/` and the retired document itself are untouched.

## AC Completeness
AC (Ticket docs/tickets/E627.md S1) — implemented — the eight `git rm`s in T-E627-02/03. The S1 loop exits 0.
AC (S2) — implemented — the S2 grep returns 0 files and the e232 count is 0. Repo-wide, the nine names now appear only in rule-7 exempt files and in `specs/fanout-e624-e629.md`, which is out of scope.
AC (S3) — implemented — `npm run -s check:agent-map` exits 0. Rulings rows R2, R3, R11 and R6 each changed one cell; no row was removed or renumbered.
AC (S4) — implemented — check-tickets reports 12 files, 77 scenarios, 0 problems.
AC (S5) — implemented — check:bookkeeping is OK (680 rows).

## Correctness
optional — .current/history/2026-09/e232/tasks.md:10 — The spec inventory (rule 6) named only the path-list hit. The same line holds a second, bare-filename hit ("in postmortem-visual-fidelity-gate.md scrub ONLY"), which the S2 `grep -c` counts. It became "in the postmortem scrub ONLY". The line, its checkbox, T-E232-05 and line 7 are kept. This fits R15's "remove only the path": the filename went, and only a minimal noun stands in so the clause still parses. This is a gap in the spec inventory, not an implementation defect.
ok — scenario meaning: E539 S1 drops the `And` line, as spec rule 5 names it. The E539 context sentence keeps its meaning ("a spec file, the transition-matrix document"). E588 S3's Given and Verification each lose exactly one path argument, and S4's Then loses only the trailing relative clause. All Given/When/Then/Verification lines survive. The dropped E588 paragraph ("…is read by check-transitions-sync…") said nothing without the path (rule 2). E591/E592/E593 lose only their "source report …, item N" clauses. E623's out-of-scope sentence still names agent-map and install.

## Quality
optional — CHANGELOG.md:4056, :4199, :4226, :5132, :5261 — Rule 3 allows only the path and its introducing words to go from released entries. In five places a short noun replaces the path or the first word is recapitalized ("The mirror file", "Mirror cell", "The mirrored", "Postmortem", "Reconciled"). In each case removing the path alone would leave a subjectless or lowercase-led bullet. No other words of any sentence were removed or changed. Accepted as punctuation and grammar repair under rule 1.
optional — docs/backlog.md (E37, E39, E62 N7, E124 row, E563 row), the discussion records e539-dockerfile:7/:19, delete-specs:20, specs-research-cleanup:15 and gate-retro-followups:3 — The same pattern of short noun stand-ins appears in these files. Each one is needed for the sentence to read, and none changes the sentence's claim. The backlog :569 last cell is now `—` as the spec requires.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S5 all pass, the suite is clean, every edit stays inside the allowed paths and follows citation rules 1–7, and no finding blocks approval.
