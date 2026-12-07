# Review — T-E532-01 (e532-docs-install-arming-http)

covers: T-E532-01, T-E532-02, T-E532-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Rewrites `docs/install.md`, `docs/arming.md` and `docs/http-mode.md` to describe only the current tool (K1–K10), plus the PM spec, the qa-engineer no-test-file record and expected-red manifest, and one lane finding (E532-NEW-1).
- Every behaviour claim I sampled in the three guides matches the code (`bin/agc-init.mjs`, `bin/agent-governance-context.mjs`, `index.ts`, `transport/http.ts`, `Dockerfile`, `scripts/release.mjs`, `tools/drift.ts`, `bin/agent-governance-usage-hook.mjs`).
- S1, S2 and S3 Verification commands, run verbatim from the worktree root: exit 0, 0, 0. S4 is device-or-person and is not judged here.
- Only owned paths changed.
- Verdict: CHANGES_REQUESTED. The one blocker is a Constitution §6 information-hygiene breach in a qa-engineer artifact: an absolute local path that contains the username.

## AC Completeness
- S1 — implemented — `docs/install.md`: every `#v` pin is `#v5.0.0` (lines 25, 34, 56, 88, 101, 114, 130, 387, 399, 422, 465); S1 exit 0.
- S2 — implemented — `docs/http-mode.md` §"Which version to run" uses `#<tag>`, points at `install.md` and at the Releases page; S2 exit 0.
- S3 — implemented — `--pr-auto-merge` (install.md:211-224), `--pr <n>` (install.md:271-273), arming.md links `install.md#posttooluse-usage-hook-claude-code-only-opt-in`, no `v3.`/`v4.` labels; S3 exit 0.
- S4 — device-or-person — not judged; the ticket stops at `stopped — awaiting manual verification` after a PASS.

Known errors K1–K10, each checked against code:
- K1 — fixed — install.md:211-224 matches `bin/agc-init.mjs` parser :481-484, validation :503-504 (anything but `true`/`false`, or no value, is a usage error), upsert :723-760 (JSON boolean, overwrite, `prAutoMerge <v> recorded` notice, malformed config left untouched with a warning). Integrator behaviour (merged / pr-open / no key) matches `content/skill-integrator.md` step 3.
- K2 — fixed — install.md:259-268 matches the help text :1478-1490, `LANE_EXCLUDE_RULES` :1532, hooksPath warning :2305-2335, base-sha record :2429, primary-status snapshot :2722.
- K3 — fixed — heading and text match `runFeatureFinish` :4481-4500 (`--pr` numeric, `--shipped` only, never queried on a host).
- K4 — fixed — `--shipped` steps 1–8 match the code order :4543-4637 (merge guard, `assertPrimaryWritable`, pending on base, `planLaneClose` / `executeLaneClose` incl. refusal when the history dir exists, evidence harvest, worktree remove, mailbox, `branch -d`, `deleteRemoteLaneBranch` :4438-4479 with hints, `GIT_TERMINAL_PROMPT=0`).
- K5 — fixed — new "Lane findings" subsection and `--abandoned` step 2 match `applyPendingOnAbandoned` :4373-4424 (backlog commit on `--base`, pending file committed on the lane branch), `readUnallocatedFindings` revs per path, worktree-only file preserved to history, `target_repo:` listing, knowledge-local numbering without commit.
- K6 — fixed — install.md:383-388 matches `bin/agent-governance-context.mjs:122-127` (lite unless `AGC_DEFAULT_SKILL=full`), the fenced state block, the misconfigured hint and `AGC_SERVER_ROOT` / `TEAMWORK_SERVER_ROOT`; size via `| wc -c`; no dated history.
- K7 — fixed — arming.md:17-19 links the install.md usage-hook section; the anchor resolves.
- K8 — fixed — arming.md:3-7 carries no ticket id or anecdote.
- K9 — fixed — no fixed pin in http-mode.md.
- K10 — fixed — the `since|v[34]\.|E\d{2,3}` grep over the three files leaves only current-behaviour matches (install.md:275, 289, 337, 338).

## Correctness
- required — **Constitution §6 information hygiene**: `qa_reports/tests_e532-docs-install-arming-http.md:14` records the baseline run location as an absolute local worktree path that contains the local username. The file is tracked and in this diff, so it would reach the pull request. Fix: describe it by class (e.g. "the e532 lane worktree") and keep the HEAD and date. Owner: qa-engineer (test-author artifact). This is the only blocker.
- Tests: no test file by ruling (R11, R23). The S1–S3 Verification commands are the proof and fail on a wrong result (S2 and S3 were red at baseline, per the manifest). Accepted.
- Pointers that must keep a target in install.md all do: local artifacts (§"Keeping governance artifacts out of git", line 133) and `--adapter=local` (line 163) for `bin/agc-init.mjs:54,910`; the eject disposition table (line 362) for `:4753`; the opt-in SessionStart hook (line 379) for `templates/agent-adapters/claude.md:14`. The usage-hook section is last, after "Upgrade / pin a version".
- Anchors checked by GitHub slug rules: in-file `#lane-findings-pending-ticketsmd`, `#sessionstart-hook-claude-code-only--opt-in-not-recommended-as-default`, `#when-claudemd-is-a-team-file-agc-init---adaptersharedlocal`, `#mark-the-workspace`; arming `#1-token-usage-sidecar-usagejsonl--tokenbudgetperfeature`; config.md `#artifacts--…`, `#knowledge--…`, `#prhost--…`, `#cutapprovalautotier--…`, `#staledispatchnotifyfile--…`. All resolve on this branch, and the same headings exist in the e533 lane's rewritten config.md.
- http-mode.md claims match code: port validation (`index.ts:212-223`), default `agc.db` in cwd (`:226`), better-sqlite3 error (`:232-237`), startup stderr lines (`:258-261`), `/healthz` and `/health` before the origin and token checks, 403 / 401, no-Origin allowed, `/mcp` routing (`transport/http.ts:92-135`), Docker entrypoint `--port 3000`.
- E532-NEW-1 verified independently: the Dockerfile builder stage copies no `gates/`, `schema/` or `lib/`, while `tsconfig.json` includes them and `prompts/build.ts`, `tools/config.ts` and others import them. Copying exactly the Dockerfile's COPY set to a scratch directory and running `tsc --noEmit` fails with TS2307 (I counted 30 such lines; the finding says 70 — the count differs, the defect holds). The finding is correct and correctly filed rather than fixed out of scope.

## Quality
- recommended — `docs/arming.md` §1 and §2 send the reader to the `tokenBudgetPerFeature` and `driftBaselineIds` sections of `docs/config.md` by key name. Those sections do not exist on this branch; they arrive with E533 (same wave). Naming by key rather than anchor is the ruled form, so this resolves when E533 merges; the integrator should merge E533 no later than E532.
- optional — `docs/install.md:7` says a hook `timeout` under 60 s looks broken on first install, while `:407` says under 30 is the #1 cause. Both are carried-over wording; harmonise if touched again.
- recommended — the http-mode.md "Known problem" note must be removed with the E532-NEW-1 fix; the finding's body already says so.

## Architecture
No architecture spec for this feature; documentation only, no code layer touched.

## Security
- http-mode.md keeps the guidance to set `TW_AUTH_TOKEN` whenever the port is exposed, and states accurately that `/healthz` bypasses the token and origin checks. `hunter2` is an obvious placeholder.
- §6 hygiene: the three guides and the spec are clean; the one breach is listed under Correctness.

## Performance
No findings. Documentation only.

## Verdict
CHANGES_REQUESTED — the guides are correct and S1–S3 pass, but a tracked qa-engineer report carries an absolute local path with the username (Constitution §6), which must be rewritten by class before the lane can PASS.

## Round 2 — APPROVED — by code-reviewer

## Summary
- Round 1's one blocker is fixed: `qa_reports/tests_e532-docs-install-arming-http.md:14` now names the baseline location by class ("the e532 lane worktree"), keeping HEAD `a1a36137` and the date (commit b0708852).
- The three guides are byte-identical to 90b10364, the state approved on every other count in round 1 (`git diff 90b10364 HEAD -- docs/` is empty).
- §6 re-scan of every added line in `git diff d79f7275...HEAD` (absolute home paths, username, email addresses, key/token/secret/password assignments, `sk-`/`ghp_` tokens): no hits. The uncommitted handoff and dispatch sidecar diffs carry none either.
- S1, S2, S3 Verification commands re-run verbatim from the worktree root: exit 0, 0, 0. S4 is device-or-person, not judged.
- Only owned paths changed: the three guides, `specs/e532-*`, `qa_reports/`, `review_reports/`, `.current/e532/`.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — unchanged since round 1; 11 `#v5.0.0` pins, no other tag; exit 0.
- S2 — implemented — unchanged since round 1; exit 0.
- S3 — implemented — unchanged since round 1; exit 0.
- S4 — device-or-person — not judged; ticket goes to `stopped — awaiting manual verification`.

## Correctness
No findings. The round 1 required finding is resolved; the fix changes one line and nothing else in the report.

## Quality
Round 1's recommended and optional findings stand as report-only (merge E533 no later than E532; remove the http-mode.md "Known problem" note with the E532-NEW-1 fix; harmonise the hook-timeout wording if touched again).

## Architecture
No architecture spec; documentation only.

## Security
No findings. §6 re-scan clean.

## Performance
No findings. Documentation only.

## Verdict
APPROVED — the only round 1 blocker is fixed, the guides are unchanged from the state that passed every other check, S1–S3 exit 0, and the lane diff is clean of local paths and personal data.
