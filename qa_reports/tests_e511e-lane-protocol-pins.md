# Tests: e511e-lane-protocol-pins (ticket docs/tickets/E511e.md)

This ticket changes tests only. The rewritten assertions find text by heading or by the text itself, and the rule checks stay. Before this change, S1 failed 3 tests on the base tree (see the spec). After it, every test is green. There is no red test by design, so this lane has no expected-red manifest.

Placement: the brief's `Test-file placement` line lists four existing files. I edited only those four and created no new test file.

## Scenario → Test Map

| scenario | file | test (exact title) |
|---|---|---|
| S1, S3 | test/e425-stop-ticket-batch.test.mjs | AC1: lane protocol holds C-LP1 on §3's first bullet, C-LP2 as the 批次 lane subsection inside §3 and C-LP3; skeleton headings in order |
| S1, S3 | test/e433-test-first-rules.test.mjs | AC13: lane-protocol test-ownership lines name the bug-ticket exception; every other line and heading is unchanged |
| S1, S3 | test/e443b-served-text.test.mjs | A2-21: docs/lane-protocol.md §1 step 1 exempts a launcher-started lane (confirm location only), §3 批次 lane names the launcher |
| S1, S3 | test/e178a-integrator-role.test.mjs | AC1: content/skill-integrator.md — frontmatter, purpose, work-overview, permission table, you-are-not list, no-tier watermark |
| S1, S3 | test/e178a-integrator-role.test.mjs | AC15: provenance repointed to skill-integrator.md; PROMPT_TEMPLATE_3B's provenance comment names it, cites the E177a golden, and no longer cites .claude/commands/integrator.md |
| S2 | — (command scenario; code-reviewer writes `## Reverse check`) | my own spot-check is below |

S1, S2 and S3 are `command` scenarios that the judge runs verbatim. No `Verification: test` line needed editing.

## Changes per pin

- e425 AC1:
  - `LANE_LINES[38]` and `[40]` are replaced by the `## 3. 執行與驗證` section block and its first `- ` bullet. The startsWith and endsWith(C-LP1) checks stay.
  - The C-LP2 whole-subsection copy and the "directly before `## 4.`" and "follows the last bullet" adjacency checks are replaced. The test now checks that `### 批次 lane` occurs once and lies inside §3, and that every non-blank line of `C["C-LP2"]` after its heading is a line of that subsection.
  - The `##` heading `deepEqual` becomes an in-order check that allows other sections between the headings.
  - The title is renamed because "line 41 index kept" is gone.
  - The FROZEN constitution and coordinator lines are untouched (R1).
- e433 AC13:
  - `lp.split("\n")[36]` is replaced by the one line that starts with `- 測試檔歸 qa-engineer`.
  - The closed-range diff and the addendum `[14]` read stay (R1).
  - The title stays. "every other line and heading is unchanged" still describes the kept closed-range diff between the fixed commits.
- e443b A2-21: `LP_S1_LINES` and its assert are deleted, and the title drops "§1 keeps its line count". The header comment is updated. The CLAUDE.md line count (A2-25) stays.
- e178a:
  - AC1: the check that the SOP ends with the watermark rule now requires a line inside the `## Output` section (up to the next `## `) that holds `` `— @integrator` `` and the no-tier sentence.
  - AC15: `slice(0, 400)` is replaced by the text before the first `## ` line.
  - The `stage4Layers` literal (AC10) is untouched, and test/e292-integrator-sop.test.mjs stays green.

## Open Interface Details

- I took the rule sentences of C-LP2 to be the existing `C["C-LP2"]` literal's lines after its heading, each required as a whole line in the subsection. Other lines may be added, and the order is not checked. Reason: this keeps every rule check without the byte-identical-subsection half.
- "names `content/skill-integrator.md` before its first `##` heading" is read as the joined lines before the first line that starts with `## `.

## Red Reasons

None. These are pin rewrites with no behaviour change, and every rewritten test is green on HEAD.

## Runs (committed tree, clean worktree)

- Commit under test: test changes in the E511e T-E511E-01/02 commit. The run was on HEAD `110bc435`.
- Four files, run on their own: 53 tests, 53 pass, 0 fail.
- S1 (the ticket's Verification command, verbatim): exit 0, with 53 tests, 50 pass, 0 fail and 3 skipped. The skips are expected: the `git archive` copy has no `.git`, so the closed-range history tests (e433 `rangeSkipReason`) skip loudly.
- Full suite (`node scripts/test-lock.mjs -- npm test`): exit 0, with 5177 tests, 5174 pass, 0 fail and 3 skipped. The skips existed before this change: e130 AC4 and AC14 (121ddc8 not resolvable) and E417 F6 (git older than 2.44).
- test/e292-integrator-sop.test.mjs and test/e234-hygiene-scan.test.mjs: green.
- CI runnability: headless, with no interaction needed.

## Reverse spot-check (qa-engineer's own; the judge's `## Reverse check` is authoritative)

Each row edits a scratch `git archive HEAD` copy of a served file and runs the named test alone. Every row failed as expected.

| mutation in scratch copy | failing test |
|---|---|
| lane-protocol: drop C-LP1 from the §3 first bullet | e425 AC1 |
| lane-protocol: delete the `**情境只能追加**` bullet | e425 AC1 |
| lane-protocol: delete `與這張票無關的票照跑。` in the 批次 lane subsection | e425 AC1 |
| lane-protocol: move the 批次 lane subsection after §4 | e425 AC1 |
| lane-protocol: rename `## 2. 檔案邊界` | e425 AC1 |
| lane-protocol: `由 sr-engineer 寫重現測試` → `由 sr-engineer 寫測試` | e433 AC13 |
| skill-integrator: strip the no-tier clause from the watermark line | e178a AC1 |
| skill-integrator: move the watermark line to before `## Output` | e178a AC1 |
| lane-protocol: drop `content/skill-integrator.md` from the top blockquote | e178a AC15 |
