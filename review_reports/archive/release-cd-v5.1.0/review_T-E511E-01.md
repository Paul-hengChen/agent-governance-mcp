# Review — T-E511E-01 (e511e-lane-protocol-pins)

## Round 1 — APPROVED — by code-reviewer

Scope of this report: `test/e425-stop-ticket-batch.test.mjs` (AC1). Base: `git diff 501035a5..HEAD`, test
changes in `9ff26de3`. Ticket `docs/tickets/E511e.md` (S1-S3, rulings R1-R15), spec
`specs/e511e-lane-protocol-pins.md`, qa report `qa_reports/tests_e511e-lane-protocol-pins.md`.

## Summary
- e425 AC1: `LANE_LINES[38]` / `[40]` become a `block()` lookup of `## 3. 執行與驗證` and its first `- ` bullet; the startsWith / endsWith(C-LP1) / count==1 checks stay.
- The C-LP2 whole-subsection copy (`count(LANE, C["C-LP2"])` and the `"\n\n" + C-LP2 + "\n\n## 4. 新發現"` adjacency) and the "follows the last §3 bullet" check become: one `### 批次 lane` heading, inside §3, and every non-blank rule line of `C["C-LP2"]` is a whole line of that subsection.
- The `##` heading `deepEqual` becomes an in-order check that allows other sections between (R13).
- Title renamed (old title named "line 41 index kept"); no done ticket's `Verification: test` line names this test, so no ticket file changes. FROZEN constitution / coordinator lines (:237-257) untouched (R1).
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — ticket command verbatim on `git archive HEAD`: exit 0 (53 tests, 50 pass, 0 fail, 3 skip — e433 closed-range history unreachable without `.git`). Same trial on base `501035a5`: 3 fail, incl. e425 AC1.
- S2 — implemented — `## Reverse check` below; every rewritten assertion fails when its rule sentence is removed.
- S3 — implemented — full suite with the scenario-results reporter + `scripts/check-scenario-tests.mjs`, exit 0 (judge report `qa_reports/review_T-E511E-01.md`).

## Correctness
No required findings.
- The `block(s3, "### 批次 lane", startsWith("#"))` subsection ends at the next heading of any level, and `s3` itself ends at `## 4.`, so a rule line moved outside §3 or after a new `###` is caught (Reverse check R4).
- `optional`: the C-LP2 intro sentence and each bullet are checked as whole lines, so a reworded rule line fails while an added line does not; this matches R3 ("still holds the rule sentences") and the qa interface detail, accepted.

## Quality
No findings. Comment at test/e425-stop-ticket-batch.test.mjs:188 and :212 name the ruling (R2, R3, R13) in one line each; kept.

## Architecture
No architecture spec for this feature; test-only change inside the allowed path.

## Security
No findings. No new path or URL literal (e234 hygiene: grep for absolute paths / host URLs in the four files is empty).

## Performance
No findings. Linear scans over a ~180-line file.

## Reverse check
Scratch tree: `git archive HEAD` extracted under the session scratchpad (never the repo); each row restores both served files, applies one deletion to `docs/lane-protocol.md`, runs `node --test --test-name-pattern='^AC1: lane protocol' test/e425-stop-ticket-batch.test.mjs`. Baseline (no deletion): pass 1, fail 0. Failing test in every row: `AC1: lane protocol holds C-LP1 on §3's first bullet, C-LP2 as the 批次 lane subsection inside §3 and C-LP3; skeleton headings in order`.

| # | rewritten assertion | deleted rule sentence (scratch copy) | exit | failing assertion message |
|---|---|---|---|---|
| R1 | §3 first bullet ends with C-LP1 | the C-LP1 sentence after `**不是核准**。` on the §3 first bullet | 1 | §3 first bullet ends with C-LP1 |
| R2 | §3 first bullet is the human-decision bullet | `- 走 \`/teamwork\` 鏈。需要人類決定的事` (bullet opening) | 1 | the §3 first bullet is the human-decision bullet |
| R3 | one `### 批次 lane` heading | the `### 批次 lane` heading line | 1 | one ### 批次 lane heading |
| R4 | the subsection is inside §3 | whole subsection moved from §3 to after §4 | 1 | the 批次 lane subsection is inside §3 |
| R5 | C-LP2 rule line present | the `- **情境只能追加**：…` bullet | 1 | the 批次 lane subsection holds the rule: - **情境只能追加**… |
| R6 | C-LP2 rule line present | `與這張票無關的票照跑。` (in the **怎麼停** bullet) | 1 | the 批次 lane subsection holds the rule: - **怎麼停**… |
| R7 | C-LP2 rule line present | `，不能修改或刪除。` (tail of the 情境只能追加 bullet) | 1 | the 批次 lane subsection holds the rule: - **情境只能追加**… |
| R8 | skeleton headings in order | the `## 2. 檔案邊界` heading | 1 | skeleton heading present, after the previous one: ## 2. 檔案邊界 |
| R9 | skeleton headings in order | `## 6. 收工回報格式` section moved after `## 7.` | 1 | skeleton heading present, after the previous one: ## Lane report: <lane> / <票> |

## Verdict
APPROVED — every pin the ticket table lists for e425 is gone, every rule check survives (reverse check 9/9 red), and S1-S3 pass.
