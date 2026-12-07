# Judge report — T-E526-01 (e526-doc-reads-lane-a)

## Round 1 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest `qa_reports/expected-red_e526-doc-reads-lane-a.txt` holds no entries (comments only). Actual reds in the full suite (`npm test`): none (5353 tests, 5350 pass, 0 fail, 3 skipped, all skipped tests outside the owned files). Manifest and actual reds are both empty, so there is no difference to dispose of.

## AC Execution Log
- S1 — command node -e "…scripts/check-doc-reads.mjs over the nine owned files…" (ticket line run verbatim) — exit 0 — pass
- S2 — command node -e "…node --test over the nine owned files…" (ticket line run verbatim) — 94 tests, 94 pass, 0 fail, exit 0 — pass
- S3 — test test/e289-render-addendum.test.mjs — AC-E289-6 the rendered prompt (key unset and key set) leaks no lane-protocol.md line — ok (in the S2 run) — pass
- S3 (additional coverage) — test/e177a-manifest.test.mjs AC7; test/e290-lane-protocol-generic.test.mjs AC-E290-8, AC-E290-9; test/e294-lane-enterworktree.test.mjs both AC-E294-5 tests — all ok (in the S2 run) — pass
- S4 — test test/e289-render-addendum.test.mjs — AC-E289-9 LANE_PROTOCOL_ABSENT only while the key is set; never when unset — ok (in the S2 run; test block unchanged by the diff) — pass
- Full suite — npm test — exit 0; 5353 tests, 5350 pass, 0 fail, 3 skipped — pass
## 2026-12-07T06:05:18.191Z — PASS — by code-reviewer

suite-result: 5350/5353 passed (server-recorded from qa_suite_result; command: npm test)

T-E526-01 APPROVED. S1 verbatim exit 0; S2 verbatim 94/94 pass (base 110 - 16 deleted); S3 covered by six rewritten temp-install-root render tests (named on the ticket: e289 AC-E289-6); S4 AC-E289-9 unchanged and green. Every deleted assertion read a tracked .md outside content/templates or ran a checker on the tree; surviving non-document assertions byte-unchanged; sole-use helpers only removed; e289 installRoot() default byte-identical. Rulings: e290 renderHere() copy of the addendum into a temp primary is not an R11 read (no assertion depends on its text; render checks existence only) and AC-E290-7 counts as unchanged; e296 AC15 own spec deletion accepted. One recommended (non-blocking): renderHere could write a placeholder instead of copying. Full suite 5350/5353 pass, 0 fail, 3 skipped. Expected-red: empty manifest, no reds.

