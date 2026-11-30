# Judge report — T-E476-01

covers: T-E476-01, T-E476-02, T-E476-03, T-E476-04

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e472-origin-main-reads.txt (5 entries). Suite run: `node scripts/test-lock.mjs -- npm test` at cd97659b, exit 0, 5070 tests, 5067 pass, 0 fail, 3 skipped. Actual reds: none.
- test/e476-origin-main-reads.test.mjs | S1 — scenario test, now green — built (T-E476-03)
- test/e476-origin-main-reads.test.mjs | S2 — scenario test, now green — built (T-E476-02)
- test/e476-origin-main-reads.test.mjs | S3 — scenario test, now green — built (T-E476-04)
- test/e476-origin-main-reads.test.mjs | S4 — scenario test, now green — built (T-E476-03)
- test/e466-prompt.test.mjs | S2 (re-pinned fixture) — now green — SOP line 10 matches the re-pin (T-E476-04)
- Off-manifest reds: none.

## AC Execution Log
- S1 — test test/e476-origin-main-reads.test.mjs — S1: on a checked-out branch whose manifest and .current/.config.json differ from origin/main, wave-done takes the wave list and waveDoneAt from origin/main and opens the next wave's integrator — ok 3304 — pass
- S2 — test test/e476-origin-main-reads.test.mjs — S2: open --manifest of a manifest that exists in the working tree but not on origin/main is refused naming the path, and no window opens — ok 3305 — pass
- S3 — test test/e476-origin-main-reads.test.mjs — S3: the composed conductor prompt and the SOP file say the manifest and .current/.config.json are read only through conductor.mjs, from origin/main, never from the working tree — ok 3306 — pass
- S4 — test test/e476-origin-main-reads.test.mjs — S4: with waveDoneAt pr-open in the working tree and no .current/.config.json on origin/main, wave-done uses the default merged, reports the open pull request unmet and keeps the integrator open — ok 3307 — pass
