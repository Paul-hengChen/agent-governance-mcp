# Review — T-E518-01

covers: T-E518-01, T-E518-02, T-E518-03, T-E518-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- Close pass in `tools/lane-launch.ts` gains a second read for a finished lane whose worktree has a `stopped — …` ticket: the manifest's integration branch (local `refs/heads/<name>`, else `refs/remotes/origin/<name>`, no fetch) or, under `"knowledge": "local"`, the primary checkout. Closes only when every id reads exactly `done`; otherwise prints `kept <lane> — ticket stopped` and leaves the record.
- New exports `refTicketStatuses`, `integrationRef`, `OUT.kept`; `integrationBranchOf` imported from `fanout-handoff.js` (no cycle). `dist/tools/lane-launch.*` rebuilt; a fresh `npm run build` leaves no diff.
- Tests: `test/e518-branch-read.test.mjs` (S1–S4, S8), `test/e518-unreadable-local.test.mjs` (S5 three cases, S6 three cases), harness `test/fixtures/e518/flow.mjs`, real temp git primary and a real bare `origin`.
- Owned-path scope respected (diff vs base `21999284` touches only allowed paths plus `.current/e518/`, `qa_reports/`, `specs/e518-*`).
- Verdict: APPROVED.

## AC Completeness
Spec AC = ticket scenarios S1–S8 (`Ticket: docs/tickets/E518.md`).
AC S1 — implemented — tools/lane-launch.ts `doneElsewhere` + `close` (local branch via `integrationRef` -> `branchTip`)
AC S2 — implemented — tools/lane-launch.ts `integrationRef` origin fallback (`refs/remotes/origin/<name>`)
AC S3 — implemented — tools/lane-launch.ts `close`: `stopped && !doneElsewhere` -> `OUT.kept`
AC S4 — implemented — tools/lane-launch.ts `doneElsewhere`: `all.every((s) => s === "done")`
AC S5 — implemented — `integrationBranch === undefined` / `ref === undefined` -> false; missing id -> `undefined` status -> false
AC S6 — implemented — tools/lane-launch.ts `doneElsewhere` knowledge-local branch (`laneTicketStatuses(primary, …)`)
AC S7 — implemented — S7 command 28/28 pass
AC S8 — implemented — local branch existing short-circuits origin in `integrationRef`

## Correctness
Tests vs scenarios: every automatable scenario has one test on the public CLI (`runLaneLaunchCli … --close-finished`), titles start with the scenario id and match `qa_reports/tests_e518-close-stopped-lane.md`. Assertions are tight: keep cases check zero window writes, record deep-equal to the pre-run copy, exactly one `kept` line, no `closed`/`not closed` line, exit 0; close cases check `/exit` as the only submitted line, `windowClosed: true`, the `closed` line and no `kept` line. S8 and S5 case 2 put `done` on `origin` so a wrong fall-through would close (fails the test); S5 case 2 also pins match-by-id (file `t1.md` carrying `id: T1-RENAMED`); S5 case 3 provides a branch of the usual name reading `done`, so a guessed name would fail; S6 makes the branch read the opposite of the primary in every case, so consulting the branch would fail. Negative-control reasoning: `doneElsewhere` constant true fails S3/S4/S5/S8; constant false fails S1/S2/S6-done — both directions are covered (qa's recorded red run confirms the tests were red before the build).

Implementation: decision 2 holds (second read only when `stopped` is true, which already requires worktree present; a gone worktree skips it). Decision 4 holds: `branchTip` checks `refs/heads/<name>` only; origin is read only when it is undefined. Decision 7 holds: keep returns before `closeWindow`, record untouched.

No required findings.

- optional — tools/lane-launch.ts `refTicketStatuses`: `git ls-tree --name-only` without `-z` returns C-quoted names when a ticket file name has non-ASCII or special characters under the default `core.quotePath`; such a file would fail `cat-file` and be skipped, which keeps the window (safe direction). Ticket files are ASCII ids in practice.

## Quality
Naming and structure match the surrounding code (`branchTip`, `laneTicketStatuses` mirrored). The `ls-tree` file filter mirrors the worktree read (`.md`, not `readme.md`, non-recursive).

Comment check (`agc check — comments`): three `long-block` warnings, all on test/fixture file headers (`test/e518-branch-read.test.mjs:1` 13 lines, `test/e518-unreadable-local.test.mjs:1` 13 lines, `test/fixtures/e518/flow.mjs:1` 10 lines). Kept — reason: they map the file to the ticket scenarios and spec decisions in WHAT/WHY form, the established header convention of the repo's scenario test files; no warning touches `tools/lane-launch.ts`. recommended (non-blocking): trim on a later touch.

## Architecture
No architecture spec (spec decisions 1–7 bind instead). One-module rule (decision 1) holds: only `tools/lane-launch.ts` and its `dist/` output change; `scripts/lane-launch.mjs`, the conductor and the integrator SOP are untouched. `integrationBranchOf` reused rather than re-parsed.

## Security
Branch name from the manifest reaches git only as an argv element (no shell) and always under a `refs/heads/` or `refs/remotes/origin/` prefix, so it cannot be read as an option; `ls-tree`/`cat-file` take the resolved SHA. No network (no fetch), no secrets, no writes.

## Performance
The second read runs only for finished, not-yet-closed lanes with a stopped worktree ticket: one or two `rev-parse`, one `ls-tree`, one `cat-file` per ticket file in the directory. Per-lane cost is linear in the ticket-directory size; acceptable for a one-shot CLI pass. No hot-path change for lanes without a stopped ticket.

## Verdict
APPROVED — all eight scenarios are covered by tight tests that pass, the implementation follows spec decisions 1–7, and the S7 suites, the full suite, `npm audit` and the hygiene scan are clean.
