# QA review — T-E534-01

covers: T-E534-01, T-E534-02, T-E534-03

## Round 1 — code-reviewer judge report

## Expected-Red Diff
Manifest: `qa_reports/expected-red_e534-docs-claude-contributing.txt` (one entry).
- `docs/tickets/E534.md | S2 — The known errors are gone` — scenario command, now green (exit 0) — built by bd61a434.
- No actual red off the manifest: S1 green before and after; no `test/` file changed (R11), so the regression suite is unchanged by this lane and was not re-run (docs-only diff; `npm run build` not affected — `dist/` untouched).

## AC Execution Log
- S1 — ticket S1 `node -e` command (adapter block vs `fd387d58:CLAUDE.md`), run verbatim from the worktree root — exit 0 — pass
- S2 — ticket S2 `node -e` command (AGC_SERVER_ROOT present, no flat handoff path, no v3./v4. label, no twelve tools), run verbatim — exit 0 — pass
- S3 — device-or-person: the human reads CLAUDE.md and CONTRIBUTING.md on the pull request and accepts them — not run by the judge; pending human acceptance
- extra — `node bin/agc-init.mjs check` — exit 0 ("agc check — OK (5.0.0) — all adapters current") — pass
## 2026-12-07T07:22:08.210Z — PASS — by code-reviewer

APPROVED. S1 exit 0 and S2 exit 0 (ticket commands verbatim); agc check exit 0. Every known-error item fixed (AGC_SERVER_ROOT main + aliases, prd_path, stamps by release.mjs step7d, lane handoff path, 13 tools, no test-first overlay, capture-constitution-golden.mjs recipe, measuring command runs, check-version five places + advisory tag, tools read git, complete tools/ listings, history/version tags removed per R27). Spot-checks true vs code: 15 prompts, 13 tools, 17 pipeline steps, caps 4/6/14/2, pre-flight-guarded tools = enforcePreFlight callers, tag table = CONSTITUTION_SEGMENTS. Scope: only CLAUDE.md, CONTRIBUTING.md + lane bookkeeping; no test/ change (R11), full suite not re-run (docs-only). No hygiene issues. One recommended (non-blocking): CONTRIBUTING.md:3 'tasks.md sits at the root' — root file is an index; tw ledger is .current/<lane>/tasks.md. S3 (device-or-person) pending human acceptance on the PR.

