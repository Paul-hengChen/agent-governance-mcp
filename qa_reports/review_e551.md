# Judge report — e551

covers: e551

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e551.txt (2 entries). Actual reds in `node --test test/e299-check-bookkeeping.test.mjs`: none (28/28 pass).
- test/e299-check-bookkeeping.test.mjs | E551-S1 … — scenario test, now green — built (maxBuffer on git()).
- test/e299-check-bookkeeping.test.mjs | E551-S2 … — scenario test, now green — built (maxBuffer on git()).
- Off-manifest reds: none.
Negative control: scratch copy with the HEAD script turns both entries red (the other scratch reds, WIRING and PREDICATE-PARITY, come from the scratch copy lacking package.json scripts and the sibling script; they are green in the worktree).
Scope note: full suite not run per the dispatch brief (e299 file + script run only); the change touches only scripts/check-bookkeeping.mjs, which is not compiled into dist/.

## AC Execution Log
- E551-S1 — node --test test/e299-check-bookkeeping.test.mjs (E551-S1) — ok — pass
- E551-S2 — node --test test/e299-check-bookkeeping.test.mjs (E551-S2) — ok — pass
- E551 row outcome (real repo) — node scripts/check-bookkeeping.mjs --base origin/main — exit 0, "OK (603 ticket row(s), 293 queue row(s), 928 decision row(s) checked)", no "id ordering not checked" note — pass
- E551 row outcome (default lookup) — node scripts/check-bookkeeping.mjs — exit 0, same output, no skip note — pass
