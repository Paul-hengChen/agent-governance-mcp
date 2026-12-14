# Review — T-E586-01

covers: T-E586-01, T-E586-02, T-E586-03

## Round 1 — APPROVED — by code-reviewer

## Summary
E586 bulk delete: one `git rm` of the 502 still-tracked `daa628f2`-listed `specs/` and `research/` files, the eight R9 docs and root `NEW-TICKETS.md` (511 deletions); check (3) removed from `scripts/check-bookkeeping.mjs`; queue fixtures dropped from three tests, six `QUEUE-*` tests deleted, E586-S3 added, EXIT-0-CLEAN / EXIT-2 re-pinned (S9); E104(ii) deleted; the addendum's two `NEW-TICKETS.md` lines and the emptied §4 heading removed. Base `c0f17ea0`.

## AC Completeness
S1 — implemented — 502 deletions, every one in `git ls-tree -r --name-only daa628f2 -- specs research`; no other `specs/`/`research/` file deleted; the one remaining `daa628f2` file (`specs/fanout-wave1-observations.md`) was already gone at `c0f17ea0`
S2 — implemented — `NEW-TICKETS.md` and the eight R9 docs show as `D` in `git diff c0f17ea0...HEAD`
S3 — implemented — scripts/check-bookkeeping.mjs:394-399 (no queue read); test/e299-check-bookkeeping.test.mjs:173 (E586-S3)
S4 — implemented — `node scripts/check-bookkeeping.mjs` exit 0 (639 ticket rows, 8 decision rows)
S5 — implemented — test/agc-adapters.test.mjs:898-905 (E104(i) kept, E104(ii) removed, block comment reworded)
S6 — implemented — docs/lane-protocol-addendum.md: §4 heading and line removed, §5 retired-file line removed; headings now §1 §2 §3 §5 §7
S7 — implemented — `specs/fanout-specs-research-cleanup.md` still tracked, as is `specs/e586-bulk-delete.md`
S8 — implemented — `npm run check:agent-map` exit 0
S9 — implemented — test/e299-check-bookkeeping.test.mjs EXIT-0-CLEAN and EXIT-2 re-pinned with the same `assert.equal` / `assert.match` kinds; no fixture writes the queue file

## Correctness
ok

## Quality
recommended — scripts/check-bookkeeping.mjs:235-251 — with check (3) gone nothing reads a ticket row's `mark` / `closed`; `isClosedMark` and the two fields are now inert, and the section comment still says "(id space, closed state)". Left as report-only: the spec's T-E586-03 removal list does not name them, and `findGenuineDoneMark` is kept in step with `scripts/check-md-tables.mjs` by the file's own rule, so removing just the fields is a later cleanup, not a defect.
optional — test/agc-adapters.test.mjs:903 — the `More: specs/e260e-comment-rationale.md` pointer now names a deleted file; out of scope here per R5 (spec Out of Scope), noted only.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S9 hold on the lane branch, scope stays inside the e586 owned set (`fanout.mjs check` 0 out of bounds), and only `daa628f2`-listed files were deleted.
