# Review — T-E511F-01

covers: T-E511F-01, T-E511F-02, T-E511F-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Test-only change (ticket docs/tickets/E511f.md, ruling R13): three tests stop pinning the served file's last line, last `##` section and exact `##` heading list.
- e285 AC-E285-5 now checks that the watermark bullet is inside `## Output`. e286 AC5 drops "section 7 is the last section" and keeps the exactly-once check. e290 AC-E290-2 replaces `deepEqual` with an in-order walk that allows other `##` sections between and after the eight headings.
- Diff `501035a5...HEAD` touches only the owned set: three test files, `specs/e511f-last-line-pins.md`, `qa_reports/{tests,no-new-test}_e511f-last-line-pins.*` and `.current/e511f/**`. No served file, ticket file, `dist/` or source file changed.
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — the S1 command, run verbatim on `git archive HEAD` (da186e57), exited 0 with 26/26 passing
AC S2 — implemented — every rewritten assertion fails when its rule is removed; see `## Reverse check` below
AC S3 — implemented — the S3 command, run verbatim, exited 0: `check-scenario-tests: ok — 145 named test(s) in 30 done ticket(s) passed`
Per-file rewrite e285 — implemented — test/e285-integrator-session-handoff.test.mjs:81-86
Per-file rewrite e286 — implemented — test/e286-integrator-trust-and-git.test.mjs:113-116 (title renamed)
Per-file rewrite e290 — implemented — test/e290-lane-protocol-generic.test.mjs:24-43 (title renamed)
Renamed titles — implemented — a grep of docs/tickets/ for `Verification` lines naming AC-E285-5, AC-E290-2 or either old/new AC5 title finds no match, so no done ticket's verification line had to change

## Correctness
No required findings.
- e285: the assertion matches the whole bullet text, `— @integrator` included, so rewording the rule is caught as well as deleting it. The existing order check (differences above watermark) stays.
- e286: exactly-once now has a message. A missing heading gives 0 !== 1 and a duplicate gives 2 !== 1; both were observed.
- e290: `heads.indexOf(h, at + 1)` returns -1 when a heading is missing or out of order, and `j > at` then fails, because `at` starts at -1 and only grows: once one heading is found, a missing later heading gives -1 < at. Edge case: if the first heading is missing, `j = -1` and `at = -1`, so `-1 > -1` is false and the check fails as it should. The match is exact line equality, as with the old `deepEqual`.
- Residual pins in the three files (grep for endsWith/lastIndexOf/deepEqual/length-1/hash): e285:125 and :135 check that a sub-bullet ends with a sentence, and e286:48 / :159 check placement relative to a bullet or a table. These are rule placements inside a section, not the file's last line, last section or heading list, and S1 shows they survive an edit at the top and end of the file. None remain in R13's scope.
- Tests in Scenarios: all three scenarios are `command` scenarios, and there is no named test (step 4a n/a). Coverage tooling does not apply (test-only).

## Quality
No findings. The new `// E511f (R13)` comments are one line each, say why the pin was loosened, and match the convention in the file. comment-check: each comment is two lines or fewer, so it is kept.

## Architecture
No architecture spec (test-only). No layering change.

## Security
No findings. No source, input or secret is involved.

## Performance
No findings. A linear scan over about 9 headings.

## Reverse check
Each mutation was made in a scratch `git archive HEAD` copy under the session scratchpad. The repo's served files were never edited. The named test was run by `--test-name-pattern`.

| rewritten assertion | served file | deleted / mutated rule | failing test (message) |
|---|---|---|---|
| e285 watermark bullet inside `## Output` | content/skill-integrator.md | deleted line 269 `- End every reply with the watermark `— @integrator` (no tier: an MCP-prompt invocation is not a subagent, Constitution §1).` | AC-E285-5: every local full suite runs in the verifier; repeated tables shown as differences (`the watermark bullet is inside ## Output`) |
| e285 (same; checks section placement) | content/skill-integrator.md | moved that bullet out of `## Output` into an appended `## Trial section` (the old ends-with pin would have passed this) | AC-E285-5 (`the watermark bullet is inside ## Output`) |
| e286 section 7 heading occurs exactly once | docs/lane-protocol.md | deleted heading `## 7. 中途修 base（整合者把目標分支 merge 進 lane）` | AC5: lane-protocol section 7 occurs exactly once and carries the pause / ack / resume rule (`the section 7 heading occurs exactly once`, 0 !== 1) |
| e286 (same) | docs/lane-protocol.md | appended a second copy of that heading | AC5 (same message, 2 !== 1) |
| e290 eight headings in order | docs/lane-protocol.md | deleted heading `## 4. 新發現` | AC-E290-2: generic file keeps the eight base ## headings in order (`heading missing or out of order: ## 4. 新發現`) |
| e290 (same) | docs/lane-protocol.md | swapped `## 2. 檔案邊界` and `## 3. 執行與驗證` | AC-E290-2 (`heading missing or out of order: ## 3. 執行與驗證`) |
| e290 (same) | docs/lane-protocol.md | deleted heading `## 7. 中途修 base（整合者把目標分支 merge 進 lane）` | AC-E290-2 (`heading missing or out of order: ## 7. …`) |
| control (gaps allowed) | docs/lane-protocol.md | inserted `## Extra` between §3 and §4 | AC-E290-2 passes, as intended |

## Verdict
APPROVED. The three pins now check their rules instead of the file's shape: S1 passes on the trial-edited tree, every rewritten assertion fails when its rule is removed, and the full suite plus the named-test check pass.
