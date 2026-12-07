# Review — T-E532-03

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-07T07:23:01.539Z — FAIL — by code-reviewer

CHANGES_REQUESTED (round 1). Required (test defect, qa-engineer): qa_reports/tests_e532-docs-install-arming-http.md line 14 records the baseline run location as an absolute local path containing the username, a Constitution §6 information-hygiene breach in a tracked file; describe it by class (e.g. "the e532 lane worktree"), keep HEAD and date. Everything else passes: S1/S2/S3 Verification commands exit 0/0/0; K1-K10 each verified against bin/agc-init.mjs, bin/agent-governance-context.mjs, index.ts, transport/http.ts, Dockerfile; only owned paths changed; install.md pins only #v5.0.0; http-mode.md uses #<tag> and points at install.md and the Releases page; required install.md target sections and all anchors resolve; E532-NEW-1 reproduced (Dockerfile COPY set + tsc --noEmit fails TS2307). Recommended: merge E533 no later than E532 (arming.md names the driftBaselineIds/tokenBudgetPerFeature config.md sections that E533 adds). S4 device-or-person, not judged. No suite run: no code changed, no test reads the guides. Review: review_reports/review_T-E532-01.md (covers T-E532-01..03).

