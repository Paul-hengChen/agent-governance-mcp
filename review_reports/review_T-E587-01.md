# Review — T-E587-01

covers: T-E587-01, T-E587-02, T-E587-03

## Round 1 — APPROVED — by code-reviewer

## Summary
Drops the seven shipped pointers to this repository's `specs/` and `research/` files (E1–E8: four content files, one error message and one comment in `tools/registry.ts`, rebuilt `dist/tools/registry.js{,.map}`) and moves the S2/S3 test pins in three owned test files; base `1e05b74f`.

## AC Completeness
S1 — implemented — `git grep` over content/templates finds no concrete specs/research path (command exit 0)
S2 — implemented — content/skill-release-engineer.md ends on the `host-killed phase at the \`fix_try\` cap` row; test/e394-release-sop.test.mjs "E587 S2: ..." passes
S3 — implemented — content/skill-design-auditor.md:27, :55 citations gone, :62 fence removed; content/skill-pm.md:104 origin fragment gone; test/e439-rationale-fenced-stories.test.mjs "E587 S3: ..." passes
S4 — implemented — tools/registry.ts:651, :676; dist/tools/registry.js rebuilt (command exit 0, `npm run build` leaves no diff)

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
APPROVED — every E1–E8 edit matches the spec's before/after text, the stories stay, the map-cited line ranges do not move, and both named tests exist, check their scenarios and pass.

Notes (not findings): the diff touches only owned paths plus the coordinator's Verification-line edit to `docs/tickets/E587.md` (allowed lane bookkeeping). `check:agent-map` and `check:md-tables` exit 0. The S2 test pins the last line, the table's closing row and the single trailing newline. The S3 test pins the absence of the citations inside the fences and across the whole design-auditor file, plus the site-8 rule running straight into the next bullet. Both would fail on the base text. All 9 expected-red manifest entries are green.
