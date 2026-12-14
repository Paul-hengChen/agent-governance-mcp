# Review — T-E581-02 (same batched round as review_T-E581-01.md)

covers: T-E581-01, T-E581-02

## Round 1 — APPROVED — by code-reviewer

## Summary
`fanout check` now reads lane ticket files through one `git cat-file --batch` per revision (`filesAt`, tools/fanout-manifest.ts:2443) and computes the merge-base once. The tests are new (test/e581-fanout-cat-file-batch.test.mjs) and dist is rebuilt. Every changed path is inside the ticket's allowed paths or lane bookkeeping.

## AC Completeness
S1 — implemented — tools/fanout-manifest.ts:2391 (branch listing read by one batch), :2273 (merge-base files batched before the loop); test S1 red at base f7dfa2ea, green at HEAD
S2 — implemented — check output unchanged; the S2 golden is green against the base f7dfa2ea build (independent re-run) and at HEAD

## Correctness
ok — independent probe outside the worktree (dist copy with `filesAt`/`fileAt` exported) compared both readers per path: missing before and after present, empty, no trailing newline, multibyte UTF-8, invalid UTF-8, tree path (fallback to show), LF path (fallback), space/tab/CR/leading-space paths, duplicate entries, nonexistent revision. All results were byte-identical, and an empty list spawns nothing.
ok — `compared` (tools/fanout-manifest.ts:2272) is exactly the set of paths the old loop passed to `ticketChangeIsBookkeeping`, so the merge-base is computed only when it was computed before, with the same fallback to `base`.
optional — test/e581-fanout-cat-file-batch.test.mjs (S2) — TM (deleted on the branch) never reaches a read: it is not in the branch listing, so it prints a plain OUT line. The fixture still matches the scenario as worded. The "missing at a revision" path is covered by TN at the merge-base, but only as the last entry of the batch. The probe above covers a missing entry in the middle.
optional — test/e581-fanout-cat-file-batch.test.mjs (S1) — the S1 test counts `--batch` processes and `show <rev>:<file>` calls. A per-file `cat-file blob <rev>:<file>` would also pass it. The scenario's literal wording allows that too, so this is not a test defect.

## Quality
recommended — test/e581-fanout-cat-file-batch.test.mjs:1 — `agc check — comments` long-block warning (12-line header, limit 7). Kept: it states the WHAT/WHY with the ticket and ruling references in the same style as the sibling fanout test headers. Trimming it to about 7 lines would be cleaner.

## Architecture
ok — no export change (dist .d.ts unchanged). The branch texts read once in `ownTicketFiles` are reused by `ticketChangeIsBookkeeping` and `branchRebaselineContext`, as the spec's call-site table requires.

## Security
ok — paths go to `cat-file` over stdin via execFileSync, so no shell is involved. A path with a line feed cannot be injected as a second request because it is routed to `fileAt`.

## Performance
ok — N+3 git processes per lane become at most 2 batch processes plus fallbacks. Output is bounded by GIT_MAX_BUFFER (64 MiB). On overflow every file is absent, which matches a failing show.

## Verdict
APPROVED — both scenarios are proven by tests that are red/green as required against the base and HEAD, and nothing that `check` prints or decides moved.
