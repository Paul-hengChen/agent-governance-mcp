# Review — T-RELCD13-01

<!-- Auto-appended by tw_update_state(qa_review=...). -->

## 2026-12-19T19:44:36.374Z — FAIL — by code-reviewer

suite-result: 5262/5264 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: npm test)

Round 1 CHANGES_REQUESTED. AC1-AC6 pass by command; AC7 pre-PASS half ends RELEASE_STOP PRECONDITION_NOT_PASS on a clone of main (59e9a8f3 = origin/main), post-merge half manual. AC8 machine proof prints present / all-ids-cited / citations-ok, but on reading the entry, the BREAKING section omits a shipped upgrade break: since E602 a registered role (sr-engineer, qa-engineer, code-reviewer, pm, architect) never reads its whole-file .current/skill-<role>.md override (prompts/role-guide.ts), which docs/install.md *Upgrading to 6.0.0* (E604) leads with. Required: add the bullet given verbatim in review_reports/review_T-RELCD13-01.md before '- Upgrade action:'. Recommended: drop the stale E615 clause 'only doc-writer rows stay exempt' (E616 removes the exemption). Full suite: 5262/5264 passed, 0 failed, 2 skipped, exit 0.

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- AC1 — backlog not-yet-released pipeline (paste / wc -l / grep -c) — 25-id Ticket list exact; 25; 27 — pass
- AC2 — checkPreMarks + applyDoneMarks(6.0.0) on 25 ids — [] then ok, exit 0 — pass
- AC3 — merge-token ancestor loop under bash; merge-base --is-ancestor v5.3.0 HEAD — no output (25/25 ancestors); exit=0 — pass
- AC4 — check-version; ls-remote/branch release/v6.0.0; diff v5.3.0..HEAD schema/versions.ts — check:version OK (5.3.0), then nothing x3 — pass
- AC5 — npm test; gh run list --branch main --workflow CI --limit 1 — # fail 0, exit 0 (5262/5264, 2 skipped); CI success at 59e9a8f3 = origin/main — pass
- AC6 — npm audit --audit-level=high — exit=0 — pass
- AC7-pre — release.mjs start --bump major --tickets <25> --dry-run on a clone of main 59e9a8f3 — RELEASE_STOP PRECONDITION_NOT_PASS (release-engineer, In_Progress), exit 60 — pass
- AC7-post — not runnable before gate PR merges; human runs gh workflow run release.yml -f bump=major -f dry_run=true on main — expects release: start DRY-RUN OK (v6.0.0) — manual
- AC8 — unreleasedEntry/extractCitations proof + judge read of entry vs AC1/AC4 — present, all-ids-cited, citations-ok; BREAKING omits E602 override-not-read break — fail
- AC9 — not reached: verdict is CHANGES_REQUESTED, no PASS write — skipped this round — manual

