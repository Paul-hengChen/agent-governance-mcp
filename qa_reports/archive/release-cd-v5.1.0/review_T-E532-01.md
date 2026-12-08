# Judge report — T-E532-01 (e532-docs-install-arming-http)

covers: T-E532-01, T-E532-02, T-E532-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e532-docs-install-arming-http.txt` (2 entries; no test file by ruling, entries name ticket scenarios whose Verification command is the check).
- `docs/tickets/E532.md | S2 — The HTTP-mode guide pins no fixed version` — scenario check, now green (exit 0) — built by T-E532-03.
- `docs/tickets/E532.md | S3 — The known errors are gone` — scenario check, now green (exit 0) — built by T-E532-02 and T-E532-03.
- Off-manifest reds: none. S1 was green at baseline and stays green (exit 0). `npm test` not run: the diff changes no code and no test reads the three guides (R11).

## AC Execution Log
- S1 — ticket S1 Verification command, run verbatim from the worktree root — exit 0 — pass
- S2 — ticket S2 Verification command, run verbatim from the worktree root — exit 0 — pass
- S3 — ticket S3 Verification command, run verbatim from the worktree root — exit 0 — pass
- S4 — device-or-person: the human reads the three guides on the pull request — not run by the judge (manual verification) — listed for manual verification
## 2026-12-07T07:23:01.539Z — FAIL — by code-reviewer

CHANGES_REQUESTED (round 1). Required (test defect, qa-engineer): qa_reports/tests_e532-docs-install-arming-http.md line 14 records the baseline run location as an absolute local path containing the username, a Constitution §6 information-hygiene breach in a tracked file; describe it by class (e.g. "the e532 lane worktree"), keep HEAD and date. Everything else passes: S1/S2/S3 Verification commands exit 0/0/0; K1-K10 each verified against bin/agc-init.mjs, bin/agent-governance-context.mjs, index.ts, transport/http.ts, Dockerfile; only owned paths changed; install.md pins only #v5.0.0; http-mode.md uses #<tag> and points at install.md and the Releases page; required install.md target sections and all anchors resolve; E532-NEW-1 reproduced (Dockerfile COPY set + tsc --noEmit fails TS2307). Recommended: merge E533 no later than E532 (arming.md names the driftBaselineIds/tokenBudgetPerFeature config.md sections that E533 adds). S4 device-or-person, not judged. No suite run: no code changed, no test reads the guides. Review: review_reports/review_T-E532-01.md (covers T-E532-01..03).


## Round 2 — APPROVED — by code-reviewer

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e532-docs-install-arming-http.txt` (2 entries).
- `docs/tickets/E532.md | S2 — The HTTP-mode guide pins no fixed version` — scenario check, green (exit 0) — built by T-E532-03.
- `docs/tickets/E532.md | S3 — The known errors are gone` — scenario check, green (exit 0) — built by T-E532-02 and T-E532-03.
- Off-manifest reds: none. S1 green (exit 0). `npm test` not run: the diff changes no code and no test reads the three guides (R11).

## AC Execution Log
- S1 — ticket S1 Verification command, run verbatim from the worktree root — exit 0 — pass
- S2 — ticket S2 Verification command, run verbatim from the worktree root — exit 0 — pass
- S3 — ticket S3 Verification command, run verbatim from the worktree root — exit 0 — pass
- S4 — device-or-person: the human reads the three guides on the pull request — not run by the judge (manual verification) — listed for manual verification
## 2026-12-07T07:24:40.310Z — PASS — by code-reviewer

suite-result: 3/3 passed (server-recorded from qa_suite_result; command: ticket docs/tickets/E532.md S1, S2, S3 Verification commands, run verbatim from the worktree root)

APPROVED (round 2). Round 1 blocker fixed: qa_reports/tests_e532-docs-install-arming-http.md:14 now names the baseline location by class (the e532 lane worktree), HEAD and date kept (b0708852). The three guides are unchanged since 90b10364 (git diff 90b10364 HEAD -- docs/ empty). Section 6 re-scan of every added line in git diff d79f7275...HEAD and the uncommitted lane sidecars: no local paths, usernames, emails or secrets. S1/S2/S3 Verification commands re-run verbatim: exit 0/0/0; expected-red entries S2 and S3 green, no off-manifest reds. Only owned paths changed. S4 device-or-person, listed for manual verification. npm test not run: no code changed, no test reads the guides (R11). Report-only carry-overs: merge E533 no later than E532; drop the http-mode.md Known problem note with the E532-NEW-1 fix. Review: review_reports/review_T-E532-01.md (covers T-E532-01..03).

