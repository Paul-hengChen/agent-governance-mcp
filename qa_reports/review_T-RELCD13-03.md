# Review — T-RELCD13-03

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

## 2026-12-19T19:49:05.768Z — PASS — by code-reviewer

suite-result: 5262/5264 passed, 0 failed, exit code 0 (server-recorded from qa_suite_result; command: npm test)

Round 2 at f92b857b: the round-1 required finding is fixed (BREAKING bullet for the E602/E604 whole-file role SOP override, verbatim); the recommended and optional cleanups were also applied. AC1-AC8 re-run at this HEAD all pass (AC7 post-merge half manual by spec); full suite clean. review_report: review_reports/review_T-RELCD13-01.md

## Expected-Red Diff

Expected-Red Diff: skipped (no manifest)

## AC Execution Log

- AC1 — AC1 backlog pipeline (with/without paste, wc -l, grep -c) — 25-id list exact; 25; 27 — pass
- AC2 — checkPreMarks + applyDoneMarks(6.0.0) node one-liner — [] then ok — pass
- AC3 — bash merge-token ancestor loop + merge-base --is-ancestor v5.3.0 HEAD — loop printed nothing; exit=0 — pass
- AC4 — check-version; ls-remote/branch --list release/v6.0.0; git diff v5.3.0..HEAD --stat schema/versions.ts — check:version — OK (5.3.0); then nothing, nothing, nothing — pass
- AC5 — npm test at f92b857b; gh run list --branch main --workflow CI --limit 1 — 5262/5264, 0 failed, exit 0; CI success at 59e9a8f3 = origin/main — pass
- AC6 — npm audit --audit-level=high — exit=0 — pass
- AC7-pre — release.mjs start --bump major --tickets <25> --dry-run in scratch clone of main 59e9a8f3 — RELEASE_STOP PRECONDITION_NOT_PASS (release-engineer, In_Progress), expected (code-reviewer, PASS) — pass
- AC7-post — post-merge dry run on main after gate PR merges (gh workflow run release.yml ... dry_run=true) — cannot run before the gate PR merges; human runs it, expects DRY-RUN OK (v6.0.0) — manual
- AC8 — AC8 unreleasedEntry/extractCitations node one-liner + full read of the entry — present, all-ids-cited, citations-ok; MAJOR, 25 tickets, spec cited, every break listed with an upgrade action — pass
- AC9 — tw_get_state read-back after this PASS write — verified by read-back right after this write — manual

