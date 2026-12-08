# Judge report — T-E500-01, T-E500-02 (e500-rebaseline-unowned)

covers: T-E500-01, T-E500-02

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: qa_reports/expected-red_e500-rebaseline-unowned.txt (4 entries). Suite: `node scripts/test-lock.mjs -- npm test` — 5269 tests, 5266 pass, 0 fail, 3 skipped.
- test/e500-check-rebaseline.test.mjs | S1 — check lets a named, unowned test through — scenario test, now green — built
- test/e500-check-rebaseline.test.mjs | S2 — check lets a fixture named in a Then line through too — scenario test, now green — built
- test/e500-cut-rebaseline.test.mjs | S8 — check --cut lets a named, unowned test through outside a linked worktree and runs no git — scenario test, now green — built
- test/e500-cut-rebaseline.test.mjs | S9 — check --cut inside a lane's linked worktree lets the named test through as outside a worktree — scenario test (both subtests), now green — built
- Actual reds off the manifest: none.

## AC Execution Log
- S1 — test test/e500-check-rebaseline.test.mjs — S1 — check lets a named, unowned test through — ok (node --test test/e500-*.test.mjs, 24/24, exit 0) — pass
- S2 — test test/e500-check-rebaseline.test.mjs — S2 — check lets a fixture named in a Then line through too — ok — pass
- S3 — test test/e500-check-rebaseline.test.mjs — S3 — check reports the test out of bounds when another lane of the same wave owns it — ok — pass
- S4 — test test/e500-check-rebaseline.test.mjs — S4 — check reports the test out of bounds when the manifest has no wave column and another lane owns it — ok — pass
- S5 — test test/e500-check-rebaseline.test.mjs — S5 — check reports the test out of bounds when the forbidden cell names it exactly — ok — pass
- S6 — test test/e500-check-rebaseline.test.mjs — S6 — check reports the test out of bounds with no added scenario or only a partial match — ok (3 subtests) — pass
- S7 — test test/e500-check-rebaseline.test.mjs — S7 — check reports the test out of bounds when it is named only outside this lane's added scenarios — ok (2 subtests) — pass
- S8 — test test/e500-cut-rebaseline.test.mjs — S8 — check --cut lets a named, unowned test through outside a linked worktree and runs no git — ok — pass
- S9 — test test/e500-cut-rebaseline.test.mjs — S9 — check --cut inside a lane's linked worktree lets the named test through as outside a worktree — ok (2 subtests) — pass
- S10 — test test/e500-cut-rebaseline.test.mjs — S10 — check --cut reports the test outside the owned set when another same-wave lane owns it or the forbidden cell names it — ok (2 subtests) — pass
- S11 — test test/e500-check-rebaseline.test.mjs — S11 — check never treats a ticket file or a manifest as a re-baseline — ok — pass
- S12 — test test/e500-cut-rebaseline.test.mjs — S12 — check --cut reports exactly as today with a glob touches token or a failed ticket lookup — ok (2 subtests) — pass
- S13 — test test/e500-cut-rebaseline.test.mjs — S13 — check --cut with no .git entry above the spec reports the test outside the owned set as today — ok — pass
- S14 — command node --test test/e471-ticket-bookkeeping.test.mjs test/e177a-check-cli.test.mjs test/e296-manifest-tier.test.mjs test/e178b-fanout-unmatched.test.mjs test/e178b-cut-prereview.test.mjs test/e390-check-recorded-base.test.mjs test/e316-cut-heading-variants.test.mjs test/e447-mode-off.test.mjs test/e447-cut-reseed.test.mjs — 111/111 pass, 0 fail — pass

Done-definition extras:
- `node --test test/e503-*.test.mjs` — 8/8 pass.
- `node scripts/fanout.mjs check specs/fanout-merged-waves.md e500` — exit 0, 14 file(s) changed, 0 out of bounds.
- `npm test` (via test-lock, prebuild included) — 5266/5269 pass, 0 fail, 3 skipped; `git status` afterwards shows no `dist/` change (committed build is current).
- Ad hoc wave control: S3 fixture with the owning lane moved to 波次 2 → `check` prints the re-baseline line (other-wave owner does not count, R11).
## 2026-12-06T04:19:59.009Z — PASS — by code-reviewer

suite-result: 5266/5269 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

APPROVED. S1-S13 each covered by a named CLI-level test (24/24 green; expected-red S1/S2/S8/S9 now green, no off-manifest reds); S14 nine suites 111/111; e503 8/8; fanout check e500 exit 0. Implementation matches the ticket rule: R15 backtick-span or backtick-stripped word equality over heading/Given/When/Then/And/Added:/Verification: lines of own added scenarios only; other-lane owner via matchesGlob with the same-wave rule; exact forbidden token only; ticket-dir, checked manifest and specs/fanout-*.md excluded; glob touches skipped; check --cut uses findGitEntry + raw config + lookupTicketFiles with explicit dir, no git (shim-verified); out.rebaseline wording and placement exact. rawTicketDir divergence from config.ts (Windows-absolute forms not rejected) is fail-closed: accepted. Recommended: add an other-wave-owner scenario (verified correct ad hoc).

