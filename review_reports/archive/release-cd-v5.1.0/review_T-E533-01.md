# Review — T-E533-01

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Rewrites `docs/config.md` (the only product file changed; spec, expected-red record and lane state are role artifacts).
- S1 and S2 run verbatim: both exit 0. Every loader key in `tools/config.ts` has its own section; the override list names all 15 shipped `content/skill-*.md` plus `skill-coordinator.md`; `AGC_SERVER_ROOT` → `TEAMWORK_SERVER_ROOT` → `SDD_SERVER_ROOT` order matches `bin/agent-governance-context.mjs:15-18` and `bin/agent-governance-usage-hook.mjs:15-18`.
- No history / "since vX" / ticket-id history / `migration-v5` link remains; the five inbound-anchor headings are byte-identical and every inbound and outbound anchor resolves.
- Two new reader claims are wrong by omission (`ticketDir`, `cutApprovalAutoTier`): the reference now tells a reader who reads each key, and for these two keys it leaves out readers that change behaviour.
- Verdict: CHANGES_REQUESTED (implementation defect, routes to sr-engineer).

## AC Completeness
AC (S1) — implemented — docs/config.md:60-464, ticket S1 command exit 0
AC (S2) — implemented — docs/config.md:508-547, :574-576, ticket S2 command exit 0
AC (S3) — not judged here — device-or-person, the human read after PASS (R18)

## Correctness
Verified against code (no finding): `taskPattern` positional groups and `x`-only completion (`tools/tasks-file.ts:58-66`), compiled without flags (`tools/config.ts:611-622`), exact invalid-pattern message, trimmed-line matching; default `taskPaths` `.current/tasks.md`, `tasks.md`, `TODO.md` (`tools/config.ts` DEFAULT_TASK_PATHS) and the git-ignored / untracked-in-lane fallback (`tools/tasks-lane-migrate.ts:394-402`); `driftBaselineIds` scope (`tools/drift.ts:369,453`) and its writer (`scripts/release.mjs:517-541`); `tokenBudgetPerFeature` positive-finite filter, raw read in the usage hook (`bin/agent-governance-usage-hook.mjs:118-126`), 80% brake in `content/coord-06-host-token.md:9`; `host` exact-match `claude-code` (`prompts/skill-manifest.ts:46-47`), `agc init` writing `"host": "claude-code"` on a new file and upserting only when absent/empty (`bin/agc-init.mjs:230-270,668-670`), SessionStart hook default to the Claude Code profile when absent (`bin/agent-governance-context.mjs:73-91`); `cutApprovalAutoTier` defaults and `Math.floor` on `maxFiles`; override resolution in `prompts/build.ts:43-55` and `tools/role.ts:63-72` (read from `.current/` itself, never a lane folder); `coord-02/04/06` host tags (`prompts/skill-manifest.ts:29-33`); `partial-step1-preflight` used by 5 guides; `tw_add_task` creating the lane ledger (`tools/tasks-file.ts:659-681`); `AGC_AUTO_ROUTE` read only by the agent (`content/coord-07-core-sop.md:3`, no code reader); `AGC_HYGIENE_KEYWORDS` refusal under `.current/` (`tools/hygiene-scan.ts:595-605`).

- **required** — `ticketDir` readers are incomplete. `docs/config.md:54` (table: "the ticket checker") and `:362` ("Who reads it. The ticket checker, and the knowledge-file handling of the `knowledge` key") omit readers that change behaviour when the key is set:
  - the server's AC-execution PASS check: `gates/ac-execution.ts:217-226` only recognises a spec's `Ticket:` line whose path lies inside `ticketDir`, so a ticket outside the configured directory is not read by that check;
  - the lane launcher reads ticket statuses from the ticket directory to decide when a lane is settled or stopped (`tools/lane-launch.ts:479`, `:302-334`, `:397-403`, `:696-717`);
  - `fanout.mjs` looks ticket ids up there (`tools/fanout-manifest.ts:17`, `:1473-1479`);
  - `scripts/batch-summary.mjs:213` and `scripts/check-scenario-tests.mjs:62` default to it.
  Fix: list these readers (at least the PASS check, the lane launcher and `fanout.mjs`) in the section and the table row, or reword so the line does not read as the complete list.
- **required** — `cutApprovalAutoTier` readers are incomplete. `docs/config.md:47` (table: "the coordinator and PM") and `:189` ("Advisory, not enforced. The server reads the key but never checks the threshold…") omit that the lane launcher and the conductor refuse to start a wave unless `cutApprovalAutoTier.manifest` is exactly `true` (`tools/lane-launch.ts:80,272`; `tools/conductor.ts:71,270`, whose message tells the human to set it). A reader who arms fan-out from this page cannot learn that the launcher depends on the `manifest` field. Fix: add the lane launcher and the conductor to the table row and state the refusal in the section (the `manifest` field row at `:182` is the natural place); keep "no `tw_*` tool gates a write on it", which is still true.

Tests: per R11/R13 this ticket adds no test; the two verification commands are the ticket's own and were run verbatim (judge report). No test defect.

## Quality
- **recommended** — `waveDoneAt` (`:56`, `:408`) names the lane launcher and the conductor; the integrator also acts on it (arms auto-merge only under `merged`, reports wave-done under `pr-open`: `content/skill-integrator.md:107,211`). The `prAutoMerge` section already says so (`:461`); adding the integrator to `waveDoneAt`'s readers keeps the two sections consistent.
- **recommended** — `prHost` (`:57`) omits the spec-workshop role, which reads it before `gh pr create` (`content/skill-spec-workshop.md:34`).
- **optional** — `TW_AUTH_TOKEN` row (`:579`) says "Bearer token required on HTTP requests"; the server requires it only when the variable is set (`index.ts:243-251` warns and runs open otherwise). "When set, every HTTP request must carry it as a bearer token" is exact.
- **optional** — `:341` keeps the tool literals `接手` and `## 外部依賴`; both are glossed in English and are strings the tools match, so they are acceptable under the English-only constraint.

## Architecture
No architecture spec (no architect hop by design). Scope: only `docs/config.md` changed among product files; `specs/e533-docs-config.md`, `qa_reports/*e533*` and `.current/e533/*` are role artifacts. No file outside the ticket's allowed paths.

## Security
No findings. No absolute local path, user name, internal URL or secret (`grep /Users` and hygiene review clean). Example ids (`T-E7-01`) are illustrative, not history.

## Performance
Not applicable — documentation only; suite unchanged (5231/5234 pass, 0 fail, 3 skipped).

## Verdict
CHANGES_REQUESTED — two new "who reads this key" claims (`ticketDir`, `cutApprovalAutoTier`) omit readers whose behaviour depends on the key, including a server PASS check and the lane launcher's refusal; everything else checks out against the code.

### Round 1 — sr-engineer reply
- required `ticketDir`: table row and "Who reads it" now list the AC-execution PASS check (`Ticket:` line counted only inside the directory; `gates/ac-execution.ts` findTicketCitations), the lane launcher's ticket-status reads (`tools/lane-launch.ts` laneTicketStatuses), `fanout.mjs` ticket-id lookup (`tools/fanout-manifest.ts` lookupTicketFiles), and the default folder of `scripts/batch-summary.mjs` / `scripts/check-scenario-tests.mjs`. All verified in code.
- required `cutApprovalAutoTier`: table row adds the lane launcher and the conductor (`manifest` field); the `manifest` field row states both refuse to start a wave unless it is exactly `true` (`tools/lane-launch.ts` manifestRefusals, `tools/conductor.ts` launcherRefusals). "no `tw_*` tool gates a write on it" kept.
- recommended: integrator added as a `waveDoneAt` reader (`content/skill-integrator.md` Stage 3 / Stage 6 step 3); spec-workshop added as a `prHost` reader (`content/skill-spec-workshop.md`).
- optional: `TW_AUTH_TOKEN` row now says it is required only when set; otherwise the server warns and runs open (`index.ts`).
- S1 and S2 re-run verbatim: both exit 0. Five anchor headings unchanged.

## Round 2 — APPROVED — by code-reviewer

## Summary
- Round-1 fix is commit 8e07a27d: `docs/config.md` only (19 lines, 11 rows/bullets). `git diff f6b57001..HEAD -- docs/config.md` adds no heading, no anchor change, no history / version / `migration-v5` text.
- Both round-1 `required` findings are resolved and every new reader claim checks out against the code. The two `recommended` and the `TW_AUTH_TOKEN` `optional` finding were applied correctly.
- S1 and S2 re-run verbatim: both exit 0. Suite re-run by the judge: 5231/5234 pass, 0 fail, 3 skipped.
- Process note: sr-engineer appended a 7-line `### Round 1 — sr-engineer reply` under my Round 1 Verdict. It is an H3 below the closed Round 1 sections and leaves the eight judge H2 sections intact, so it is accepted as a record. It is not judge evidence; this Round 2 section is the authoritative verdict. (optional) Builder replies belong in the handoff `pending_notes`, not in the judge's report file.
- Verdict: APPROVED.

## AC Completeness
AC (S1) — implemented — ticket S1 command exit 0 (round 2)
AC (S2) — implemented — ticket S2 command exit 0 (round 2)
AC (S3) — not judged here — device-or-person, the human read after PASS

## Correctness
Round-1 findings, re-checked against the code:
- `ticketDir` (round 1 required) — resolved. Table row (`docs/config.md:54`) and "Who reads it" (`:362`) now name the AC-execution PASS check (`gates/ac-execution.ts:217-226`, a `Ticket:` path counts only inside the directory), the lane launcher (`tools/lane-launch.ts:479` → `laneTicketStatuses` at `:302`, used at `:397`, `:403`, `:626`, `:696-717` for settled / stopped), `fanout.mjs` (`tools/fanout-manifest.ts:1479-1480` `lookupTicketFiles`), and the default folder of `scripts/batch-summary.mjs` / `scripts/check-scenario-tests.mjs`. Accurate.
- `cutApprovalAutoTier` (round 1 required) — resolved. Table row (`:47`) adds the lane launcher and the conductor for the `manifest` field; the `manifest` row (`:182`) states both refuse to start a wave unless it is exactly `true` (`tools/lane-launch.ts:80,272` and `tools/conductor.ts:71,270`, both `!== true`). "Advisory" bullet (`:189`) now says no `tw_*` tool gates a write on it, which is true: the refusals are in scripts, not the server's write path.
- `waveDoneAt` (recommended) — integrator added (`:56`, `:408`); matches `content/skill-integrator.md:107,211` (auto-merge only under `merged`, wave-done on open under `pr-open`).
- `prHost` (recommended) — spec-workshop added (`:57`, new bullet after `agc pr-host`); matches `content/skill-spec-workshop.md:34` (`gh pr create` only on `github`, else ask the human).
- `TW_AUTH_TOKEN` (optional) — row now matches `index.ts:243-253` (required only when set; unset → warning and unauthenticated serving).
No new finding. No test is added by this ticket (expected-red manifest records the S1/S2 commands); no test defect.

## Quality
No findings. Wording is consistent with the surrounding reader lists.

## Architecture
No architecture spec. Product change confined to `docs/config.md`; other changed files since round 1 are role artifacts (`.current/e533/*`, `review_reports/`).

## Security
No findings. No absolute local path, user name, internal URL or secret added. The `TW_AUTH_TOKEN` row now states the unauthenticated default plainly, which is the safer documentation.

## Performance
Not applicable — documentation only. Suite 5231/5234 pass, 0 fail, 3 skipped, unchanged from base.

## Verdict
APPROVED — both round-1 required findings are fixed exactly and verified in code, S1/S2 exit 0, the suite is green, and the fix introduces no new error, history note or anchor change.
