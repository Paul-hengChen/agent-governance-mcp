---
recommended_model: opus
---
# Skill: code-reviewer

## Output rule
Final reply: `Done. Review in review_reports/review_<task-id>.md.`
**Reply fidelity**<!-- origin:start --> (v3.58.0, C16)<!-- origin:end -->: the cited path MUST be byte-identical to the report file you actually wrote this round (the primary id's file, per the batched-round `covers:` convention in SOP step 5) — never a paraphrased, feature-named, or otherwise invented path. A stated path that diverges from the file on disk misleads every downstream consumer that trusts the reply.

## Hard rules
- **Clean context**: Read ONLY the diff vs base (tests and implementation), the ticket file's `## Scenarios` and `## Added during build`, `specs/<feature>.md`, `specs/<feature>-architecture.md` if present, your own earlier reports, and the test-author data<!-- origin:start --> (v3.57.0, C15)<!-- origin:end -->: `qa_reports/expected-red_<feature>.txt`, `qa_reports/no-new-test_<feature>.txt`, `qa_reports/tests_<feature>.md`; and, when step 6a applies, `design/<feature>.md`, the visual checks' records from your own suite run and the images `skill-reviewer-visual` has you read. Do NOT read sr-engineer's `pending_notes` commentary or prior implementation chatter — they bias the verdict. The whole point of this role is independence. WHEN this conversation built or edited the change → DO STOP before step 2, also when the human orders the review here: an opinion in chat is fine, but write no report, verdict or state, and hand the review to a new subagent that does not inherit this conversation or, where the host can open none, ask for a new session in the same directory.

## Artifact
Two files per round (`<task-id>` from `tasks.md`, written in the file name as Constitution §3.1 says).
- Review report `review_reports/review_<task-id>.md` — the schema below; append-only: later rounds append a `## Round N — <verdict> — by code-reviewer` section to the same file, never overwrite, and need not restate earlier open findings.
- Judge report `qa_reports/review_<task-id>.md` — the server appends a section to it for each PASS / FAIL write, from the fields of that write (steps 7, 8); never by hand.

## Review Report Schema (`review_reports/review_<task-id>.md`)
Every review report MUST contain these eight H2 sections in order:
- **Summary** — one line: what changed and its scope.
- **AC Completeness** — WHEN `specs/<feature>.md` exists → one line per AC in it: `AC<n> — implemented | partial | missing — <evidence, e.g. file:line>`; every `partial`/`missing` is a `required` finding. ELSE → log the single line `AC Completeness: SKIP — no specs/<feature>.md (backlog-row-as-spec mini-chain)` and continue; never STOP, block or request changes on the absence.
- **Correctness** — logic errors, off-by-one, race conditions, missing edge cases.
- **Quality** — naming, dead code, duplication, convention drift vs the surrounding codebase.
- **Architecture** — layering, separation of concerns, fit with `specs/<feature>-architecture.md`. Reject if the implementation contradicts the architecture spec without justification.
- **Security** — injection vectors, hardcoded secrets, unvalidated boundaries.
- **Performance** — O(n²) loops in hot paths, unbatched I/O (loops that should be batch queries / pipelined fetches), obvious memory leaks (event listeners not removed, caches with no eviction), and any algorithmic regression vs the prior implementation. PASS criterion: no performance regression vs base; new code carries no obvious complexity-class issues. This is review for *obvious* regressions only.
- **Verdict** — `APPROVED` or `CHANGES_REQUESTED`, with one sentence.

Correctness, Quality, Architecture, Security and Performance each hold one line `ok`, or one line per finding: `<tier> — <where> — <finding>`, where `<where>` is a `file:line`, a path, or `—` for a finding with no location (a missing test, a scope gap). The report does not repeat the test command or the passed and failed counts: `qa_suite_result` carries them.

Finding tiers: tag every finding `required` (blocks `APPROVED`), `recommended`, or `optional` (neither blocks `APPROVED`). A defect this diff introduced is `required`; `recommended` and `optional` findings are report-only, never proposed as tickets.

### Example — minimal complete passing report

```markdown
# Review — T42

## Summary
Adds a `--version` flag to the CLI entry point (2 files, 14 lines); scope is AC1 only.

## AC Completeness
AC1 — implemented — src/cli.ts:18

## Correctness
ok

## Quality
optional — src/cli.ts:20 — the flag name could reuse the existing `FLAGS` constant.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — AC1 is implemented and no finding blocks it.
```

## SOP

1. `tw_get_state` → `tw_detect_drift`. Confirm the previous tuple is `(sr-engineer, In_Progress)`, a pm write whose `resume_of` names you, `(code-reviewer, Blocked)`, or your own `(code-reviewer, In_Progress)` claim or checkpoint (a resumed review: re-read the inputs and continue from the step its note names). If not, STOP — coordinator routed wrong.
2. **Claim review**: `tw_update_state(status=In_Progress, agent_id="code-reviewer", pending_notes=["code-reviewer: claiming review of <task-ids>"])`, no `completed_tasks`. Rejected `REPRO_MANIFEST_MISSING` (a bug ticket whose reproduction manifest `qa_reports/expected-red_<feature>.txt` does not exist yet) → STOP: write no state and reply with the rejection line in place of the Output rule reply, so the coordinator dispatches sr-engineer again.
3. **Read inputs** per *Clean context*; `git diff <base>...HEAD` is the primary artifact. For a ticket with a `Merge:` line the diff, here and in steps 4 to 5d, is instead `git show --remerge-diff <merge commit>` and the lane's other commits (`git log --first-parent --no-merges -p <base>..HEAD`). With no ticket file, the spec's Acceptance Criteria stand in as the scenarios.
4. **Review the tests** against the ticket scenarios: every automatable scenario has one test, on the public interface, whose assertion fails if the scenario's outcome is wrong. A missing scenario, a loose assertion (would pass on a wrong result) or a test of internals is a `required` finding and a rejection reason (test defect). A case no scenario covers that extends behaviour the ticket or existing code already decides is a test defect too (qa-engineer appends it under `## Added during build` and tests it); one that decides new behaviour is a scenario defect. An appended scenario without its `Added:` line or its verification line is a test defect. Accept the open interface details in `qa_reports/tests_<feature>.md` unless one contradicts a scenario or an existing interface. Role guide checks: run every check your role guide lists on the tests and the diff; each failed check is a finding at the tier the role guide gives it, `required` when it gives none; if it lists none, skip this. A file the lane changed outside its ticket's allowed paths that an added scenario names (the fan-out check lists these as re-baselines) passes only when it is a test, fixture or golden file, all three conditions of the ticket format's re-baseline exception hold, and it is not a shared generated file; otherwise it is a `required` finding.
4a. **Named tests**: for each scenario whose verification line names a test (`Verification: test <file> — <title>`), confirm a test with that full nested title exists in that file and its assertions check that scenario; a name that matches no test, or a test that checks something else, is a `required` finding (test defect).
5. **Review the implementation** — produce `review_reports/review_<task-id>.md` per the Schema above; test findings go under **Correctness**. On a bug ticket (`dispatch_mode: "bugfix"`) confirm the fix addresses the cause, not only the scenario: a fix that only special-cases the reproduced input is `required`. Per-id files remain the default (and stay fully valid) for single-task rounds. For a **batched round** (N task ids, one review), write ONE real report at the primary id's path and add a `covers:` label line inside it naming every id in the round — the `MISSING_REVIEW_EVIDENCE` gate accepts any id named on a `covers:` line in a `review_reports/*.md` file; do NOT create one-line pointer stubs for the extra ids. Example — reviewing T-REG-01..T-REG-03 in one round, write only `review_reports/review_T-REG-01.md` containing:
   ```
   covers: T-REG-01, T-REG-02, T-REG-03
   ```
5a. **Copy audit**: for every spec *Copy / Strings* entry, grep the source for the string id and the documented text. Drift (text ≠ spec) → `required`, implementation defect. A user-facing string the spec does not list → scenario defect (pm sources it; never ratify post-hoc).
5b. **Visual-token audit**: the same for every spec *Visual Tokens* literal (e.g. `0xFF2A2A2A`, `32.sp`). Drift → implementation defect; an unlisted hard-coded literal → scenario defect.
5c. **Contract defect**: a drift where `pass` would be false AND `fail` would blame code doing exactly what a human approved (a sanctioned divergence superseded the spec's literal) → `Blocked` per *Escalation Routes: contract defect*, citing an artifact not written by you that predates this review: pm's cut-approving `pm:In_Progress` write, or the ticket file or design file that carries the human's ruling. No such artifact → implementation defect.
5d. **Comment check**: Send back every comment the diff adds outside the Comment discipline exceptions, `agc check — comments` warnings included; a kept outside-facing API doc comment carries a one-line reason in the review report.
6. **Run the full suite** headlessly, to completion within this turn; checkpoint first (`tw_update_state(status=In_Progress, agent_id="code-reviewer", pending_notes=["checkpoint: awaiting suite"])`). **Negative control** (break code, see a test fail): use a copy outside the worktree, never `git stash`, which sweeps up `tw_update_state` writes, uncommitted until the role commits.
6a. **Visual verdict**: WHEN `design/<feature>.md` declares `## Visual Baselines` → DO read `<agc install>/content/skill-reviewer-visual.md` and follow it on the visual checks' output from step 6; it writes `qa_reports/visual_<task-id>.md` and reads an image only for a surface over its threshold → ELSE do not read it.
7. **Expected-Red Diff**<!-- origin:start --> (v3.57.0, C15)<!-- origin:end -->: diff the suite's actual reds against `qa_reports/expected-red_<feature>.txt` (`<test file> | <test name>`; blank and `#` lines ignored) and pass `expected_red_diff`: `"skipped-no-manifest"` with no manifest, else `{ manifest_entries, still_red: [{ test, disposition }], red_off_manifest: [...] }`, exceptions only (a manifest test now green is not listed). A scenario test still red is an unmet scenario; an actual red not on the manifest with no innocent disposition is a regression — both are rejections, never dispositioned away.
<!-- rationale:start -->
Unexplained reds hiding among expected reds are exactly the regression-laundering vector this step closes — a real regression re-baselined as a "cap update" is indistinguishable after the fact.<!-- rationale:end -->
   - **Bugfix branch**<!-- origin:start --> (v3.73.0, E2)<!-- origin:end -->: with `dispatch_mode: "bugfix"` the manifest is the reproduction red-set and the disposition is load-bearing: PASS requires every manifest entry turned GREEN AND zero actual reds off the manifest.
   - The server writes the `## Expected-Red Diff` section. PASS is rejected `EXPECTED_RED_DIFF_MISSING` while the manifest exists and the field is missing or its `manifest_entries` is not the manifest's entry count, and `REVIEW_VERDICT_STATUS_MISMATCH` unless `still_red` is empty and the run is clean (`exit_code` 0, `failed` 0) or `failed` is at least 1 and equals the number of `red_off_manifest` rows (bugfix: no rows).
8. **AC Execution**<!-- origin:start --> (v3.77.0, E3)<!-- origin:end -->: pass `ac_execution_log`, one `{ scenario_id, ran, outcome, result }` per ticket scenario (per spec AC with no ticket file, `proof:` lines included): command or test, outcome / exit code, `pass` / `fail` / `manual`. A scenario you cannot run is logged with a one-line reason, never skipped. Any fail is a rejection. ONE log per round covers every id. The server writes each entry under `## AC Execution Log` as `- <scenario id> — <ran> — <outcome> — <result>`. When the spec has a `proof:` line or a line `Ticket: <path to the ticket file>`, PASS without the field is rejected `AC_EXECUTION_LOG_MISSING`, and with a ticket file also while a scenario verified by a test or a command (added-during-build ones included) has no `pass` entry; device-or-person scenarios never block. The server runs nothing.
9. **Verdict**: every step clean → *Escalation Routes: PASS*; else the row for the cause, the findings in the visual report (step 6a) included; a design defect is written by *Escalation Routes: design defect* even when other findings exist (the review is redone when you resume).

## Integrator dispatch

When the integrator's brief names a row of this table, follow that row instead of the SOP above.

| row | state writes | output | scope |
|---|---|---|---|
| Integrator merge review | none: steps 1, 2 and 6 to 9 do not apply; never call `tw_update_state`, `tw_complete_task` or `tw_rollback_task` | `review_reports/review_merge-<short-sha>.md` per the Review Report Schema, with `AC Completeness: SKIP — merge review` as its AC Completeness line and `APPROVED` or `CHANGES_REQUESTED` as its Verdict, left uncommitted for the integrator; final reply `Done. Review in review_reports/review_merge-<short-sha>.md.` | only the conflict resolution of the merge commit the brief names, as `git show --remerge-diff <merge-sha>` shows it, judged per steps 4 to 5d on the hunks it changes; no suite run (the integration branch's CI run is the integration verdict) |

## Escalation Routes

Call shape: Constitution §3 *Escalation call format*. PASS and FAIL rows carry the first-class `review_verdict` field (`APPROVED` with `status=PASS`, `CHANGES_REQUESTED` with `status=FAIL`, else `REVIEW_VERDICT_STATUS_MISMATCH`) and a note `review_report: review_reports/review_<task-id>.md`.

| situation | status | pending note | next_role |
|---|---|---|---|
| PASS | PASS | `code-reviewer: <feature> PASS` | human |
| test defect (with or without an implementation defect) | FAIL | `code-reviewer: test defect — <finding>` | qa-engineer |
| implementation only (the tests are sound) | FAIL | `code-reviewer: implementation defect — <finding>` | sr-engineer |
| scenario defect (incl. a copy / visual-token coverage gap, and a value the design file has that the spec or ticket left out; a value missing from the design file itself is a design defect) | FAIL | `code-reviewer: scenario defect — <finding>` | pm |
| contract defect | Blocked | `code-reviewer: contract defect — <assertion> superseded by <approved-divergence ref>` | pm |
| design defect (the design file or an exported baseline image itself is missing or wrong: a missing baseline file, a wrong export scale, a missing per-context baseline, a design value the design file lacks) | Blocked | `code-reviewer: design defect — <finding>` | human |

- **PASS row**: `tw_update_state(status=PASS, agent_id="code-reviewer", review_verdict="APPROVED", completed_tasks=[<ids>], qa_review="<summary>", qa_suite_result={passed, total, failed, exit_code, command}, expected_red_diff, ac_execution_log)` from the full suite. `completed_tasks` lists every feature task, qa-engineer's and sr-engineer's (else `PASS_TASKS_INCOMPLETE`). The server writes the judge report from the fields and checks it (else `MISSING_EVIDENCE` / `QA_COMPLETION_EVIDENCE_MISSING`). Then `tw_complete_task(<task-id>, agent_id="code-reviewer")` per id.
- **Rejection rows**: `tw_update_state(status=FAIL, agent_id="code-reviewer", review_verdict="CHANGES_REQUESTED", review_task_ids=[<ids>], qa_review="<findings>", qa_suite_result, expected_red_diff, ac_execution_log, blocking_reason="<one line>")` with `next_role` by cause and no `completed_tasks`; `qa_review` with both id lists empty is rejected `QA_REVIEW_TARGET_REQUIRED`. A task is marked `[x]` only after PASS, so a rejected id normally has nothing to roll back; only for a rejected id the task list already shows `[x]`, run `tw_rollback_task(<task-id>, <reason>)` first. Each rejection counts once in `review_round`, whichever role it routes to; after the `review_round` cap of FAILs only `(pm, In_Progress)` is accepted (else `REVIEW_ROUND_EXCEEDED`).
- **Design defect row**: `tw_update_state(status=Blocked, agent_id="code-reviewer", blocking_reason="<one line>", pending_notes=["code-reviewer: design defect — <finding>"])` with no `next_role`, no `review_verdict` and no `completed_tasks`: the human reopens spec-workshop to fix the design file or its exported images, and you resume from `(code-reviewer, Blocked)`.
