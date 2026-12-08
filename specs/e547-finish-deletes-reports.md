# e547-finish-deletes-reports

## Problem Statement
`agc feature finish --shipped` keeps a merged lane's QA and code-review reports: it copies the lane's git-ignored, untracked files under `qa_reports/`, `review_reports/` and `specs/` into the primary checkout's `<dir>/archive/<lane>/` (`SHIPPED_EVIDENCE_DIRS`, `bin/agc-init.mjs:1630`). Once a lane is merged nothing reads those reports, so keeping them only piles up files. The discussion record `docs/discussions/2026-12-08-delete-evidence-reports.md` (rulings R3, R4, R10, R15, R17) decides that `finish --shipped` stops copying the git-ignored reports. With tracked reports (`"artifacts": "repo"`) it removes the lane's reports on the base branch. `specs/` is still copied, and the instructions that say finish keeps the evidence change to match. The rule against symlinks stays.

## User Stories
- As an adopter with git-ignored reports, I want `finish --shipped` to leave `qa_reports/` and `review_reports/` behind with the worktree, so that the primary checkout does not fill up with `archive/<lane>/` folders nobody reads.
- As a maintainer of a repository with tracked reports, I want `finish --shipped` to `git rm` the merged lane's reports on the base branch, so that `main` no longer carries reports of closed work.
- As a coordinator agent, I want coord-03 and the `agc check` warnings to describe what finish actually does, so that I do not count on reports surviving the lane.

## Acceptance Criteria
Ticket: docs/tickets/E547.md

- S1: Git-ignored reports are not copied to the primary checkout.
- S2: Tracked reports of the lane are removed on the base branch.
- S3: Nothing to remove is not a failure.
- S3a: A re-run of an already closed lane still removes the reports.
- S4: The instructions no longer say finish keeps the reports.
- S5: The coordinator bundle does not grow.
- S6: The full suite passes.

Every scenario carries its own verification line in the ticket file. S5 and S6 are command-verified, and code-reviewer runs `node --test test/context-budget.test.mjs` and `npm test` verbatim. S1–S4 are automated tests that qa-engineer writes.

### Behaviour fixed at the cut (from the ticket Context and the lane row's 範圍切線, not new decisions)
- `SHIPPED_EVIDENCE_DIRS` becomes `["specs"]`. `specs/` is copied exactly as today (AC16 of `test/e213-shipped-ignored-shape.test.mjs` stays). `isFinishOwnPath` (`bin/agc-init.mjs:2750`) keeps reading the constant, so its `archive` branch now covers `specs/` only. That is correct, because finish no longer writes `qa_reports/archive/` or `review_reports/archive/`.
- The removal set is the files tracked on `--base`, directly under `qa_reports/` or `review_reports/` (first level only, no recursion), whose name holds the ticket id as a token. The token rule is the one `planAbandonEvidence` uses (`bin/agc-init.mjs:2845`): `(?:^|[_.-])<id>(?:[_.-]|$)`, case ignored. Reuse that rule rather than copy it. With git-ignored reports nothing is tracked, so the set is empty and nothing is removed. No extra config read is needed to tell the two modes apart.
- When `executeLaneClose` makes its base commit, the removed paths go into that same commit. That commit uses the `git commit -m … -- <rels>` pathspec form, so the removed paths must be among the `rels`. When finish makes no commit of its own, the removal is a commit of its own on `--base`. That happens when `close.alreadyClosed` is set (the re-run, `bin/agc-init.mjs:4615-4621`), or when `rels` is empty because neither `tasks.md` nor `.current/<lane>/` is tracked. If the lane-close commit fails, its rollback also restores the removed paths (index and working tree).
- `assertPrimaryWritable` (`bin/agc-init.mjs:4605`) is given the removal paths too. It also runs whenever the removal set is non-empty, including on an `alreadyClosed` re-run with no pending tickets, where today it is skipped. Its "what" wording is an interface detail.
- An empty removal set is a silent no-op. Exit status, worktree removal and branch deletion stay as they are today.
- The removal step runs in the shipped branch after `commitPendingOnShipped` and with or instead of the lane-close commit, before the worktree is removed. Like every other refusal, the removal plan is computed before the first mutation.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| e547.removed-line | `agc feature finish — removed <n> tracked report(s) of <ticket-id> on <base>: <path>, <path>…` (stdout, one line, only when the set is non-empty) | authored-here — mirrors the existing `agc feature finish — …` stdout lines; qa-engineer pins it |
| e547.own-commit-msg | `chore(lanes): remove reports of lane <ticket-id> (shipped)` (used only when the removal is a commit of its own) | authored-here — same `chore(lanes): … lane <id> (shipped)` shape as the two lane-close messages at `bin/agc-init.mjs:4093-4095` |
| e547.check-warning-tail | in both `agc check` warnings (`bin/agc-init.mjs:1125`, `:1129`), the clause after `replace it with a real directory in the worktree: ` becomes `evidence must be written inside the worktree itself while the lane runs` (replacing `` `agc feature finish` harvests git-ignored evidence into the primary checkout before it removes the worktree``) | docs/tickets/E547.md Context ("evidence must still be written into the worktree itself while the lane runs") |
| e547.coord03-17 | in `content/coord-03-core-fallback.md:17`, the clause `` `agc feature finish` harvests git-ignored evidence into primary before it removes the worktree, so a lane worktree is torn down only by `agc feature finish`, never by a hand-run `git worktree remove`.`` becomes `` a lane worktree is torn down only by `agc feature finish`, never by a hand-run `git worktree remove`.`` Every other sentence of the paragraph is unchanged. The result is shorter (S5). | docs/tickets/E547.md S4, S5 |
| e547.usage-shipped | in `STR_USAGE_FEATURE`'s `--shipped` paragraph (`bin/agc-init.mjs:1491-1497`), after `commits both on --base,` insert `git rm-ing in that commit (or one of its own) the tracked qa_reports/ + review_reports/ files named with the ticket id,` re-wrapped to the existing 10-space-indented lines | docs/tickets/E547.md Context |
| e547.lane-protocol-44 | `docs/lane-protocol.md:44`: the `--shipped` clause no longer copies `qa_reports/` or `review_reports/`. Only git-ignored, untracked `specs/` files are copied to `specs/archive/<lane>/`, and with tracked reports `--shipped` `git rm`s, on base, the first-level `qa_reports/` and `review_reports/` files whose name holds the lane name (case ignored). The `--abandoned` and `.current/<lane>/` clauses are unchanged. | docs/tickets/E547.md Context; lane row 範圍切線 |
| e547.lane-protocol-48 | `docs/lane-protocol.md:48`: `在發版流程把證據歸檔之前` becomes `在發版流程刪除證據之前` (E548 makes the release remove the reports instead of archiving them). The rest of the line is unchanged. | docs/tickets/E547.md Context ("that reason changes to match E548") |
| e547.install-finish | `docs/install.md` finish steps (`:281-292`): step 2 lists the removed report paths among the paths that must be clean. Step 4's "no commit is made at all" bullet says the report removal is still committed when there is one. Step 5 copies only `specs/` and adds the tracked-report `git rm` (same commit, or one of its own; nothing to remove is not a failure). | docs/tickets/E547.md Context |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `finish --abandoned` (unchanged), and projects that work in the primary checkout without lanes (R6).
- The integrator's `review_reports/review_merge-<short-sha>.md` (R11). It holds no ticket id token, so the token rule never selects it (S2 asserts this).
- Code that reads `qa_reports/archive/` (R12), and archive folders an earlier `finish` already made in a primary checkout.
- Every file outside the lane row's 擁有 cell, including `package.json`, `scripts/release.mjs`, `scripts/check-bookkeeping.mjs`, `content/skill-release-engineer.md`, `content/skill-integrator.md`, `tools/evidence-lookup.ts`, `tools/lane-status.ts`, `CHANGELOG.md` and `specs/fanout-*.md`.
- Release bookkeeping (version, CHANGELOG, backlog done-marking): release-engineer, post-PASS.

## Dependencies / Prerequisites
None blocking. There is no design file (mode = no-design), so Visual Structural Assertions are omitted. Resource Audit: the ticket cites only repository paths and a discussion record, with no URL, Figma or tracker link, so it has zero external references. Fan-out manifest: `specs/fanout-delete-evidence-reports.md`, lane e547, wave 1, the only lane in this wave that owns shared generated files (`content/coord-03-core-fallback.md`, the compose golden, `test/context-budget.test.mjs`). `bin/agc-init.mjs` is not compiled, so there is no `dist/` diff.

Chain (manifest "交給 lane 的 PM"): the v5 chain. qa-engineer writes or changes the tests first and writes `qa_reports/expected-red_e547-finish-deletes-reports.txt`. sr-engineer implements and does not change qa-engineer's tests. code-reviewer judges, runs the command scenarios, writes PASS and calls `tw_complete_task`. No `chain_path` field. No `git commit --amend`. Before finishing, grep the evidence files for absolute paths.

PM probe: full suite `node scripts/test-lock.mjs -- npm test` on base `7d866a88` exited 0: 5262 tests, 5259 pass, 0 fail, 3 skipped. The baseline is green, so every red test after qa-engineer's step comes from this lane.

### Expected-red tests (after qa-engineer, before sr-engineer), per file
All of these are in the lane's 擁有 cell. The manifest's 讀者測試 checked that none of the forbidden-column tests reads the changed strings (`test/e425-stop-ticket-batch.test.mjs:72`, `test/agc-feature-finish-history.test.mjs`, `test/e180-abandoned-harvest.test.mjs`, `test/e447-lane-seed-finish.test.mjs:220-222`, `test/e447-mode-off.test.mjs:122`, `test/e447-init-knowledge.test.mjs:265` stay green).
- `test/e213-shipped-ignored-shape.test.mjs`: AC6–AC12 and AC17a rewritten to assert that nothing is copied from `qa_reports/` or `review_reports/` and no harvest line names them (S1). AC16 (`specs/`) stays green. A dangling-symlink case kept in AC17b moves under `specs/`, since only `specs/` is still harvested.
- `test/e351-lane-protocol-gaps.test.mjs:51`: `SHIPPED_EVIDENCE_DIRS` is expected to be `["specs"]`.
- `test/e385-worktree-evidence.test.mjs:71-76,146,156`: the coord-03 paragraph and the two warning tails per `e547.coord03-17` and `e547.check-warning-tail`.
- `test/e130-lane-default.test.mjs:172`: the AC6 harvester assertion is replaced by S4's two keep-assertions (real directory in the worktree, never symlinked back; torn down only by `agc feature finish`) plus a `doesNotMatch` on the finish-harvests wording.
- `test/e547-*.test.mjs` (new): S2, S3, S3a end-to-end in a temp repository with tracked reports, the `e12` / `e120` / `review_merge-abc1234.md` fixture from the ticket, including the untracked-ledger own-commit case, plus S4 over coord-03 and both `agc check` warnings.
- `test/fixtures/compose-golden/skill-coordinator-monolith.txt` and the teamwork cap in `test/context-budget.test.mjs`: red after T-E547-05 (golden and cap set from a scratch coord-03 edit) until sr-engineer applies the same edit in T-E547-04.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E547-01 | qa-engineer: S1, S2, S3, S3a, S4. Rewrite the pinned assertions listed under Expected-red tests and add `test/e547-finish-deletes-reports.test.mjs` for S2, S3, S3a (incl. untracked-ledger own commit, `e120` and `review_merge-*` survive) and S4. Write `qa_reports/expected-red_e547-finish-deletes-reports.txt` naming every red test. Does not touch the golden or the cap. | none | 5 | `test/e213-shipped-ignored-shape.test.mjs`, `test/e351-lane-protocol-gaps.test.mjs`, `test/e385-worktree-evidence.test.mjs`, `test/e130-lane-default.test.mjs`, `test/e547-finish-deletes-reports.test.mjs` | — |
| T-E547-05 | qa-engineer: S5. Apply `e547.coord03-17` to coord-03 on a scratch copy (`agc trial` or a temp copy, never the lane tree), regenerate the goldens there with `node scripts/capture-constitution-golden.mjs`, copy back only `skill-coordinator-monolith.txt` (any other golden diff is a stop). Measure the teamwork bundle and set the `test/context-budget.test.mjs` cap to the measured size with one `E547 re-baseline` history line (zero headroom, never higher). Add both to the expected-red manifest until sr-engineer edits coord-03. | T-E547-01 | 2 | `test/fixtures/compose-golden/skill-coordinator-monolith.txt`, `test/context-budget.test.mjs` | — |
| T-E547-02 | sr-engineer: S1, S6. `SHIPPED_EVIDENCE_DIRS = ["specs"]`. Confirm the shipped harvest and its output lines name no `qa_reports/` or `review_reports/` file; `specs/` behaviour unchanged. | T-E547-01, T-E547-05 | 1 | `bin/agc-init.mjs` | — |
| T-E547-03 | sr-engineer: S2, S3, S3a, S6. Plan the tracked-report removal set (token rule reused from `planAbandonEvidence`, first level, tracked on `--base`) before the first mutation. Add it to `assertPrimaryWritable` and run that check whenever the set is non-empty. `git rm` the set into the lane-close commit's `rels`, or make a commit of its own (`e547.own-commit-msg`) on `alreadyClosed` or empty `rels`. Rollback restores the set. Print `e547.removed-line`. An empty set is a no-op. | T-E547-02 | 1 | `bin/agc-init.mjs` | — |
| T-E547-04 | sr-engineer: S4, S5, S6. Text per Copy / Strings: both `agc check` warnings, `STR_USAGE_FEATURE` `--shipped` paragraph, coord-03:17 (must match the scratch edit T-E547-05 used, byte for byte, so the golden and cap go green), `docs/lane-protocol.md:44,48`, `docs/install.md` finish steps 2, 4, 5. No-symlink rule kept. Run the full suite last (S6). | T-E547-03, T-E547-05 | 4 | `bin/agc-init.mjs`, `content/coord-03-core-fallback.md`, `docs/lane-protocol.md`, `docs/install.md` | — |

## Scenario → task map
Each task fits within the `task_size` budget (one sr-engineer session; T-E547-03 is the largest and touches one function's flow plus one planner). Every scenario has a qa task and an implementation task:
- S1 → T-E547-01 + T-E547-02
- S2, S3, S3a → T-E547-01 + T-E547-03
- S4 → T-E547-01 + T-E547-04
- S5 → T-E547-05 (qa-engineer regenerates the golden and re-baselines the cap) + T-E547-04 (the coord-03 edit that turns them green; command-verified)
- S6 → T-E547-02, T-E547-03, T-E547-04 (T-E547-04 runs the full suite last)

Cut amended by the coordinator after the integrator pre-review: the original T-E547-04 named 6 files (over the `task_size` budget) and had sr-engineer change two test files (Constitution §2). The golden regeneration and cap re-baseline moved to a qa-engineer task, T-E547-05, done on a scratch copy before sr-engineer starts.

## Gate Summary (this cut)
- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: already done by the fan-out manifest. This lane has one ticket and runs serially inside the lane.
- Scope Decision: `single-feature`.
- Resource Audit: zero external references.
- Question Batch / Ambiguity: none. The ticket Context, the lane row's 範圍切線 and the integrator's scope cut fix the behaviour. The authored strings follow existing message shapes.
- Cut-Approval: batch lane, manifest tier. This cut has no option for the human to choose and no needs-human-ruling item.

manifest-tier: no option choice, no needs-human-ruling item
