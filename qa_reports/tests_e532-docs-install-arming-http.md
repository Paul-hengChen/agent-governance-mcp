# Tests: e532-docs-install-arming-http (qa-engineer)

Placement branch: dispatch brief `Test-file placement` line. The cut (`specs/e532-docs-install-arming-http.md`, Acceptance Criteria and Dependencies) decides that S1–S3 are one-off command checks: their ticket Verification commands, run verbatim from the worktree root, are the proof. No test file is created or changed, because tests must not read tracked `.md` documents (R11, R23 of `docs/discussions/2026-12-07-install-pins-e521.md`). code-reviewer runs the three commands after the build.

## Scenario → Test Map

| scenario | test file | check | baseline exit | turned green by |
|---|---|---|---|---|
| S1 | none (R11/R23) | ticket S1 Verification command | 0 (already green after E521: 10 pins, all `#v5.0.0`) | already green; T-E532-02 must keep it green |
| S2 | none (R11/R23) | ticket S2 Verification command | 1 | T-E532-03 |
| S3 | none (R11/R23) | ticket S3 Verification command | 1, `bad = [pr-auto-merge, --pr, arming README, http version label]` | T-E532-02 (`pr-auto-merge`, `--pr`) and T-E532-03 (`arming README`, `http version label`); green only after both |
| S4 | none | device-or-person: the human reads the three guides on the pull request | not run | after code-reviewer PASS the ticket goes to `stopped — awaiting manual verification` |

Baseline run: worktree `/Users/paulchen/paul/agent-governance-mcp-lanes/e532`, HEAD `a1a36137` (the three guides are unchanged from `d79f7275`), 2026-12-07. Results match the PM baseline in the spec.

## Open Interface Details

- Manifest entries name the ticket scenario (`docs/tickets/E532.md | <scenario title>`) instead of a test file, because there is no test; the command to run is that scenario's Verification line. Each entry has a `#` reason block above it.
- Ticket `Verification:` lines are not edited: they are already `command …`, not `automated test`, and the brief limits edits to `qa_reports/` and `.current/e532/**`.
- `npm test` was not run: no test reads the three allowed paths, so the suite cannot change.

## Red Reasons

- S2: `docs/http-mode.md` pins `#v3.94.0` (lines 8 and 25) and does not name `install.md`.
- S3: `docs/install.md` names neither `--pr-auto-merge` nor `--pr`; `docs/arming.md` points at the README for the usage hook; `docs/http-mode.md` carries the `v3.94.0` label.

CI runnability: the three checks are single `node -e` commands, headless, no interaction.
