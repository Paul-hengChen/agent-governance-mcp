# Review — T-E540-01

covers: T-E540-01, T-E540-02, T-E540-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- S1 (T-E540-02): the `CONTRIBUTING.md` opening paragraph now names the lane task list `.current/<lane>/tasks.md` beside the handoff (`.current/_primary/tasks.md` for the primary checkout). It says the root `tasks.md` is only an index that the `tw_*` tools never write and that it gets one pointer line under `## Closed Lanes` when a lane closes. "sits at the root" is gone.
- S2 (T-E540-03): `docs/install.md:407` now says a value below 60 can make the cold-start `npx` install time out, the most common cause of a hook that does nothing. No `30` is left on that line.
- T-E540-01 (qa): an expected-red manifest of the two ticket commands. No test file was written, by decision, because both scenarios verify by command.
- Scope: `git diff 2e0fa883..HEAD` changes `CONTRIBUTING.md` and `docs/install.md` (one line each) plus lane bookkeeping. `node scripts/fanout.mjs check specs/fanout-v510-tail.md e540 --base 2e0fa883` reports 8 files changed, 0 out of bounds.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented. `CONTRIBUTING.md:3` meets every Then/And bullet:
  - `.current/<lane>/tasks.md`, "beside the handoff": present.
  - "only an index that the `tw_*` tools never write": present.
  - "one pointer line under `## Closed Lanes` when a lane closes": present.
  - "sits at the root": absent.
  - The ticket command exits 0.
- S2 — implemented. `docs/install.md:407` meets every bullet:
  - The line still begins `` `timeout` is **seconds** ``.
  - It says "below 60" and gives the cold-start `npx` time-out cause.
  - `"timeout": 60` (`:400`) and the checklist item `is ≥ 60?` (`:428`) are unchanged.
  - The ticket command exits 0.

  I grepped the whole file for SessionStart `timeout` sentences that name a threshold (`grep -n -i timeout docs/install.md`). There are three: `:7` (`< 60s`), `:407` (below 60) and `:428` (≥ 60). All three name 60. The `~30–60s` at `:7` is the duration of the first pull, not a threshold. `:499` `"timeout": 10` belongs to the PostToolUse usage hook and is unchanged.

## Correctness
No findings. Both new sentences match the repo:
- The root `tasks.md:2` marks itself `tasks_role: index … tw_* never writes this file`.
- `docs/install.md:284` documents the `## Closed Lanes` pointer line written on lane close.

Test review: by decision, both scenarios carry `Verification: command` lines and no `test/` file. The qa manifest lists both commands verbatim, and `qa_reports/tests_e540-doc-contradictions.md` states the coverage limits. Those limits (the index wording for S1, the whole-document threshold sweep for S2) were judged by reading the files, as recorded above. No test defect.

## Quality
No findings. The wording stays in the documents' plain register. No other sentence changed, and the install pins are untouched.

## Architecture
No architecture spec exists for this feature, and the change is docs only.

## Security
No findings. The lane evidence files (`.current/e540/**`, `qa_reports/*e540*`, `specs/e540-*.md`) contain no absolute local paths.

## Performance
No findings. The change is docs only.

## Verdict
APPROVED. S1 and S2 are met in full, both ticket commands exit 0, the change stays in scope and the full suite is green.

Full suite: `node scripts/test-lock.mjs -- npm test` exits 0, with 5237 tests: 5234 pass, 0 fail, 3 skipped. That matches the PM base probe exactly. The only uncommitted changes in the tree during the run were the reviewer's own claim write to `.current/e540/`.

Side note, not lane-caused: `node scripts/check-md-tables.mjs` exits 1 on `docs/ticket-format.md:342` and `specs/e532-docs-install-arming-http.md:35`. Both sites have the same content at base `2e0fa883`, and neither file is in this lane's diff (last touched by `722bc9c4`). They are pre-existing.
