# Review — T-E569-01

covers: T-E569-01, T-E569-02, T-E569-03

## Round 1 — APPROVED — by code-reviewer

## Summary
Doc-only change to `docs/agent-map.md` (14 lines, base 57c52708..HEAD 37eccbfb): four Artifact genealogy Deleted clauses rewritten (manifest :130, feature spec :139, architecture spec :140, `qa_reports/*` :143; `review_reports/*` :144 unchanged and inherits via "as `qa_reports/*`") and 13 citations into files changed by E563–E568 re-pointed; qa records no new test.

## AC Completeness
S1 — implemented — map :130, :139, :140, :143 state the ruled deletions (R9, R11, R13–R17) with citations that each resolve to the described code: `bin/agc-init.mjs:2566-2568` isLaneAddedSpecRel, `:3352-3376` planLaneSpecRemoval, `:4465-4470` --shipped specPlan + removal, `:4537-4540` --abandoned specPlan, `:2924-2945` applyAbandonEvidence, `:2608,2613` the --shipped / --abandoned R17 knowledge skips, `:3326-3341` planShippedReportRemoval, `:4571-4572` abandon report plan + apply, `scripts/release.mjs:410,431-460,434,833`, `content/skill-integrator.md:94`, `tools/fanout-manifest.ts:1204-1210` isManifestClosed; no line says a spec or manifest is never deleted. Result manual (device-or-person).
S2 — implemented — `npm run check:agent-map && test $(wc -c < docs/agent-map.md) -le 102400` exit 0; map 47,724 bytes.

## Correctness
ok — independent sweep of every base-map citation into `git diff --name-only 6b50f8c4 57c52708` found exactly the 13 moved citations the spec lists plus the in-place edits it excludes (`content/skill-integrator.md:94` and its `85-*` ranges, `docs/release-cd.md:10` and `3-13`, `tools/transitions.ts:177-335` / `177-407`, all equal line counts, subjects unchanged); each HEAD citation into those files reads the content it describes (e.g. `bin/agc-init.mjs:1519-1522` is now exactly the mailbox-deletion usage text, `:1532-1535` the reseed usage, `scripts/release.mjs:547` step 7c check-bookkeeping, `:1503-1507` s9 TEST_FAILED, `:1277,1563` the release-engineer state writes). The `:2613` deviation from the spec's `:2612` is correct (`:2612` is a closing brace).
recommended — docs/agent-map.md:216 — prose "which moves the evidence to `abandoned/<ticket-id>/`" is stale under R11 and now sits beside a citation (`bin/agc-init.mjs:1503-1508`) that says the opposite; out of scope per the ticket, already filed as E569-NEW-1 in `.current/e569/pending-tickets.md`.
optional — docs/agent-map.md:139 — "A release's own `specs/<active_feature>.md` is removed by release step 7a" holds for a tracked spec only (`scripts/release.mjs:449` stages only `specTracked`; R22); a real release spec is always tracked, so not misleading in practice.
optional — docs/agent-map.md:130 — Instance `specs/fanout-agent-architecture-map.md` is closed and will be deleted at the next Stage 1; out of scope, filed as E569-NEW-2.

## Quality
ok — each changed clause keeps the section's form (deletion + code citation); ranges and comma lists are separate backticked citations as the check regex requires; only the listed map lines changed (word diff confirms no other text moved).

## Architecture
ok — no architecture spec; change stays inside the ticket's allowed path plus lane bookkeeping.

## Security
ok

## Performance
ok

## Verdict
APPROVED — the four rewritten Deleted lines state the ruled deletions with citations that resolve to the merged code, every shifted citation is re-pointed to its original subject, S2 passes, and nothing outside scope changed.
