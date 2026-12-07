<!-- schema_version: 2 -->
# Tasks

## Active

- [ ] T-E532-01 [P0] qa-engineer: no test file (R11/R23 — tests must not read docs); record in qa_reports/ that S1–S3 are one-off command checks, run the three ticket Verification commands on the baseline, and write qa_reports/expected-red_e532-docs-install-arming-http.txt naming S2 and S3 (S1 already green) | depends_on: none
- [ ] T-E532-02 [P0] sr-engineer: rewrite docs/install.md to describe the current tool (spec K1–K6, K10): --pr-auto-merge section, feature start nodeModulesLinks/.config.json/CLAUDE.local.md copies, feature finish [--pr <n>] and full --shipped/--abandoned behaviour incl. pending-tickets numbering traced from bin/agc-init.mjs code, SessionStart hook payload per bin/agent-governance-context.mjs:122-124; only #v5.0.0 pins; keep the eject, --adapter=local, local-artifacts, SessionStart-hook and end-of-file PostToolUse sections; S1 + S3 install checks green | depends_on: T-E532-01
- [ ] T-E532-03 [P0] sr-engineer: rewrite docs/arming.md (K7, K8, K10: usage-hook link to the PostToolUse section of docs/install.md, no ticket-id history, config.md links by key name) and docs/http-mode.md (K9: no fixed pin, use the docs/install.md pin and say where to read the current tag); S2 + S3 green | depends_on: T-E532-01
