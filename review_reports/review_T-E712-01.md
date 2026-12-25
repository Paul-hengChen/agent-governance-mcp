# Review — T-E712-01

covers: T-E712-01, T-E712-02, T-E712-03, T-E712-04, T-E712-05, T-E712-06

## Summary
Corrects `CLAUDE.md`, `CONTRIBUTING.md`, six project skills and the release guide against the code, takes `multi-agent-scripts/` out of the release script's list, and deletes that folder and `pnpm-lock.yaml`; two test files and five fixtures move with it. No server code changes.

## AC Completeness
S1 — implemented — CLAUDE.md:28, CONTRIBUTING.md:140; `index.ts` sends every entry through `buildPromptForRole()` and nothing outside `prompts/` and the tests names a `build<Role>Prompt()` wrapper
S2 — implemented — CLAUDE.md:46, CONTRIBUTING.md:142; same order as `handleUpdateStateCore`, and `verifyFreshness` is in `guards/session.ts`, called inside the lock by `tools/handoff-write.ts`
S3 — implemented — layout lists of both documents; each changed line read against its file
S4 — implemented — CLAUDE.md:175, CONTRIBUTING.md:22 and :24; the sources named are the ones `scripts/agent-map.mjs` reads
S5 — implemented — .claude/skills/agc-release-engineer/SKILL.md, *Git*, *Artifact* and *Escalation Routes*; `tools/transitions.ts:251` rejects an unknown agent id with that code
S6 — implemented — .claude/skills/agc-release-engineer/references/release-cd.md:116; same arguments as `release.mjs:834`
S7 — implemented — .claude/skills/agc-research/SKILL.md, .claude/skills/agc-design-extract/SKILL.md; fixtures byte-equal
S8 — implemented — the architect, sr-engineer and pm role guides; each statement agrees with the core SOP it adds to; fixtures byte-equal
S9 — implemented — neither path is tracked, nothing in the listed places names them (checked by command, ruling R13)
S10 — implemented — .claude/skills/agc-design-extract/SKILL.md; same rule as docs/design-format.md, *Mode*
S11 — implemented — .claude/skills/agc-release-engineer/scripts/release.mjs:38; 18 folders and 15 metadata paths
S12 — implemented — test/release-staging.test.mjs, the partition test

## Correctness
ok

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every scenario is met, the changed statements agree with the code, and no finding blocks it.
