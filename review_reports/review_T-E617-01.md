# Review — T-E617-01

covers: T-E617-01, T-E617-02, T-E617-03, T-E617-04

## Summary
The SessionStart hook passes both the composed constitution and the coordinator skill text through `fillInstallRoot`. The hook-full golden is re-baselined to `<AGC_INSTALL_ROOT>`, and the six adapter `- Watermark:` lines now point to the Constitution §1 table. In total the diff touches 1 hook file, 3 templates, 3 repo adapter files and 3 test/golden files.

## AC Completeness
AC S1 — implemented — bin/agent-governance-context.mjs:51-56,70-75,103-107 (fillInstallRoot applies to the constitution after the lite collapse, and to the composeSkill result; an import failure returns "")
AC S2 — implemented — test/compose-equivalence.test.mjs:125-140 and test/fixtures/compose-golden/hook-full.txt:80 (one `<AGC_INSTALL_ROOT>`; hook-lite unchanged)
AC S3 — implemented — templates/agent-adapters/{claude,codex,antigravity}.md (each line is byte-equal to the change-3 text)
AC S4 — implemented — CLAUDE.md, AGENTS.md and .antigravityrules (the ticket grep exits 0; each line is byte-identical to its template's line)
AC S5 — implemented — the full suite is clean (see qa_suite_result)

## Correctness
ok

## Quality
optional — test/e617-hook-install-root.test.mjs:1-12 — `agc check — comments` reports a long-block warning (12 lines). Kept: it follows the repo's qa test-header convention (Coded-by line, a WHY note for each scenario, a fixture-cleanup note), and the neighbouring e613–e621 headers run 7–15 lines.

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — S1–S5 are met with the exact change-3 text, every changed file is inside the owned/lane-artifact set, and the suite and scenario checker are clean.
