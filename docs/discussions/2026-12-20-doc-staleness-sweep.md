# Documentation staleness sweep before 6.0.0, and the repository About text

Spec-workshop run, 2026-12-20. Source: the human's request in this session to find every stale or wrong
statement in the project's documentation, README and other guides, bring them up to date, and rewrite the
repository's About text. The first known case: `docs/architecture.md:249` says `roleGuides` covers "today
`sr-engineer`", while `prompts/role-guide.ts:22-28` registers five roles.

Survey: three read-only subagents, split by file group (README and user docs; architecture and process docs;
adapters, templates, `CLAUDE.md`, `CONTRIBUTING.md`, `package.json`).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-20 | Q1 — Fix the findings through tickets on the normal lane chain, not by direct edits from this session? | Yes: tickets, normal chain; each ticket lists in its allowed paths the tests that pin the text it changes. | — |
| R2 | 2026-12-20 | Q2 — Land the sweep before the 6.0.0 release? | Yes: the sweep lands before 6.0.0 and ships in it. | — |
| R3 | 2026-12-20 | Q3 — Fold the `docs/architecture.md:249` fix into the sweep ticket instead of a ticket of its own? | Yes: folded into the sweep. | — |
| R4 | 2026-12-20 | Q4 — The About text is a repository setting, not a file: spec-workshop drafts it, the human approves, then spec-workshop runs `gh repo edit --description`, no ticket; `package.json` `description` is aligned to it inside the sweep? | Yes. | — |
| R5 | 2026-12-20 | Q6 — Split the fixes into four tickets by file group (A user docs: `docs/config.md`, `docs/install.md`, `docs/arming.md`, `docs/http-mode.md`; B architecture and process docs; C `docs/qa-flow-enforcement-architecture.md`; D repo-internal docs and header comments), one wave? | Yes. | — |
| R6 | 2026-12-20 | Q7 — Move the transition matrix and the judge rule of `docs/qa-flow-enforcement-architecture.md` into `docs/architecture.md`, delete the old file, repoint the `tools/transitions.ts` header? | Yes. | — |
| R7 | 2026-12-20 | Q5 — Let PR #431 merge, ship 6.0.0 as planned and move the sweep to 6.0.1? | Withdrawn: PR #431 merged, but the real release run was never dispatched, so R2 stands. | — |
| R8 | 2026-12-20 | Q9 — Fold the sweep tickets into 6.0.0 without re-running the release gate: hold the real release run, add their CHANGELOG lines under `## [Unreleased]` in one docs pull request once they merge, then a dry run with the 25 gate tickets plus the new ones; a `PRECONDITION_NOT_PASS` there means the gate is re-run? | Yes. | — |
| R9 | 2026-12-20 | Q10 — Open a ticket for the usage hook: `bin/agent-governance-usage-hook.mjs:109` accepts only `tool_name` `Task`, while Claude Code's hooks documentation names the subagent tool `Agent`; accept both and fix the documented matcher, shipped in 6.0.0? | Yes. | — |
| R10 | 2026-12-20 | Q8 — Keep the eight dated documents (`docs/retro-*`, `docs/postmortem-visual-fidelity-gate.md`, `docs/prompt-audit-2026-11-02.md`, `docs/agc-feedback-2026-11-20-tracked-claude-md.md`, `docs/backlog-refactor-report.md`, `docs/existing-test-allowlist-drift-2026-10-19.md`) where they are? | No: delete all eight, and remove their citations too; the human no longer reads them. | — |
| R12 | 2026-12-20 | Q12 — In released CHANGELOG entries, drop only the cited path of a deleted document and keep the rest of the sentence? | Yes: the citations of the deleted documents are removed. | — |
| R13 | 2026-12-20 | Q13 — Fold C into B (both write `docs/architecture.md`); the usage-hook ticket goes in wave 2 after A (both edit `docs/install.md`, `docs/arming.md`); the deletion ticket goes in wave 1? | Yes. | R5 (C is no longer a ticket of its own) |
| R14 | 2026-12-20 | Q14 — Leave `docs/gate-retro-procedure.md`'s rule that each gate retro writes `docs/retro-<date>.md` unchanged in this sweep? | Yes: unchanged; any change waits for a later run after 6.0.0. | — |
| R15 | 2026-12-20 | Q11 — Remove only the one citation in `.current/history/2026-09/e232/tasks.md`, not the whole `.current/history/` directory (read by `tools/gate-stats.ts`, `tools/metrics.ts`, `tools/lane-registry.ts`, `tools/feature-rollup.ts`)? | Yes: only that citation. | — |
| R16 | 2026-12-20 | About draft (R4): "MCP server that gives AI coding agents across IDEs and sessions one constitution, role SOPs and shared project state — and rejects invalid state writes on the server side." | Approved; set with `gh repo edit --description` the same day. `package.json` `description` is aligned in the sweep. | — |
| R17 | 2026-12-20 | Q15 — `docs/qa-flow-enforcement-architecture.md` is the machine-checked mirror of `ALLOWED_TRANSITIONS` (`scripts/check-transitions-sync.mjs:17`, run at postbuild; `Dockerfile:16`; `test/check-version.test.mjs`, `test/e539-dockerfile-sources.test.mjs`). Widen R6: the moved matrix stays machine-checked in `docs/architecture.md`, and the script, the Dockerfile, those tests and the `tools/transitions.ts` comments move to it? | Yes. | R6 (widened) |
| R18 | 2026-12-20 | Q16 — Remove the citations of `docs/qa-flow-enforcement-architecture.md` from CHANGELOG, backlog, ticket files and discussion records, as R10 does for the eight dated documents, and leave `.current/history/` alone? | Yes. | — |
| R19 | 2026-12-20 | Q17 — `docs/ticket-format.md:162-164` says only the planner and the test author append scenarios, `:260` lets whoever first finds a test re-baseline append one. Add the re-baseline exception to `:162-164`? | Yes. | — |
| R20 | 2026-12-20 | Q18 — Delete the `docs/agent-map.md` Rulings index line "The release commit deletes the release gate's own spec — R15" (agc no longer governs releases, same index R7)? | Yes. | — |
| R21 | 2026-12-20 | Q19 — `docs/agent-map.md` cites line numbers in files A, B, D and the usage-hook ticket change, and `check:agent-map` checks only bounds. Take the map out of B into its own ticket in wave 3, after every other sweep ticket merged: re-point every citation to the final lines and delete the R20 line? | Yes. | R13 (wave layout) |
| R22 | 2026-12-20 | Q20 — Mid-wave stop raised by the integrator: E625 renames test CTS-11 (`test/check-version.test.mjs`), done ticket `docs/tickets/E563.md:55` names it by its old title, and CI's `scripts/check-scenario-tests.mjs` checks every done ticket's named tests; `E563.md` was E627's. Move `docs/tickets/E563.md` from E627 to E625 (its citations removed by the R12 rule, S2's verification re-pointed to CTS-11's new title, S3 loses only the path, S4 removed), E627 S2's grep excludes `E563.md`, and E625 gains S11 for it? (This also answers the open question the e627 lane stopped on.) | Yes. | R18 (for `docs/tickets/E563.md` only: its citations move from E627 to E625) |

There is no R11: a row numbered R11 recorded the About approval before the human had given it and was removed the
same day; the approval is R16.

R1–R4: the human accepted all four recommendations unchanged ("全部 yes"). R5, R6, R8, R9: accepted unchanged ("Q6-Q10 都可以"); R10 changes the recommendation. R12–R20: accepted unchanged, except R15, where the human first said history could go too and then took the recommendation. R21: accepted unchanged. R22: accepted unchanged ("yes").


## Tickets

`docs/tickets/E624.md` (A, user guides), `docs/tickets/E625.md` (B with C: architecture and process guides, the
transition-matrix move), `docs/tickets/E626.md` (D, contributor docs and header comments), `docs/tickets/E627.md`
(the eight dated reports and the citations), `docs/tickets/E628.md` (the usage hook), `docs/tickets/E629.md` (the
agent map's citations).

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E624 | — |
| 1 | E625 | — |
| 1 | E626 | — |
| 1 | E627 | — |
| 2 | E628 | E624 |
| 3 | E629 | E624, E625, E626, E627, E628 |

## Review

2026-12-20 — ticket-reviewer, subagent mode, 2 rounds, 2 challenges and 6 suggestions, none against a ruling: C1
(tracked `dist/` source maps missing from E625 and E626 allowed paths; now globs) and C2 (E629 S2 failed on a joined
`:N,M` citation) fixed by spec-workshop; A1 (keep `docs/config.md` headings or update their anchor links), A2 (E625
line citation), A3 (E628 S4 covers the remaining `Task` wording), A4 (E627 keeps the history task line and its id),
A5 (the missing R11 explained), A6 (E625's done-mark names the retired document by description) fixed. Final reply:
`close`.

2026-12-20 — ticket-reviewer on the R22 amendment (E625, E627), subagent mode, 1 round, 0 challenges and 5
suggestions, none against a ruling: S11 checks CTS-11's full title, E625 Context names E563's allowed-paths entries,
R22 notes it answers the e627 lane's open question (fixed); the manifest's e625 scope cell (S1–S11, E563.md now
E625's) is left to the integrator's manifest edit; R22's `replaces` cell kept as written. Final reply: `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-20 | human | Approve rulings R1–R21 (no R11), tickets E624–E629 as written in `docs/tickets/`, the backlog rows E624–E629 and the wave table above | this spec-workshop session |
| 2026-12-20 | human | Approve ruling R22 and the amended tickets E625 (E563.md moved in, S11) and E627 (E563.md moved out, S2 exclusion) | this spec-workshop session |
