# Review — T-RELCD14-01

covers: T-RELCD14-01, T-RELCD14-02, T-RELCD14-03

## Summary
v6.0.1 PATCH release gate (6.0.0 -> 6.0.1, tickets=E630): no code change; the reviewed change is the coordinator-written `## [Unreleased]` entry in `CHANGELOG.md` (working tree), judged under AC8, plus the AC1-AC8 release-precondition proofs, all run verbatim by the judge.

## AC Completeness
AC1 — implemented — backlog pipeline prints `E630`, wc -l 1, 3 rows carry `not yet released`
AC2 — implemented — checkPreMarks prints `[]`, applyDoneMarks (6.0.1) prints `ok`
AC3 — implemented — `token=4b508798` `exit=0`; v6.0.0 ancestor `exit=0`
AC4 — implemented — `check:version — OK (6.0.0)` then four empty outputs (no origin/local release/v6.0.1 branch, no v6.0.1 tag, schema/versions.ts unchanged)
AC5 — implemented — `npm test` `# fail 0`; CI on main concluded success at headSha 0f18e6ca = origin/main
AC6 — implemented — `npm audit --audit-level=high` exit=0
AC7 — implemented — pre-PASS half: `RELEASE_STOP PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (code-reviewer, In_Progress), expected (code-reviewer, PASS)`; post-merge DRY-RUN OK half is manual (needs main after the docs PR merges)
AC8 — implemented — CHANGELOG.md:19-37 prints `present`, `content-ok`; the only citation failure is `specs/release-cd-v6.0.1.md` (untracked until the docs PR commits it; the release's own check counts the stage plan), as the spec expects
AC9 — implemented — judge's PASS write followed by tw_get_state read-back (this hop)

## Correctness
ok — the CHANGELOG entry matches what E630 shipped: SubagentStop recording from the transcript with once-per-`message.id` summing (bin/agent-governance-usage-hook.mjs:51-88), PostToolUse writes nothing (:115), install guide section "SubagentStop usage hook" (docs/install.md:496), coord-06:7 and docs/agent-map.md:137,275 name SubagentStop; every other cited path changed in v6.0.0..HEAD or is marked `(context, not changed)`.
optional — CHANGELOG.md:27 — "sums each assistant message's usage" — the hook sums any transcript line carrying `message.usage` (no role filter); in practice only assistant replies carry usage, so the wording is accurate for users.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every AC proof matches the spec's expected output (AC7 post-merge half manual, AC8 lone spec-citation line expected) and the CHANGELOG entry correctly describes E630 with the required upgrade note.
