# Tests — e561-agent-map-release (qa-engineer, T-E561-01)

Placement: dispatch brief `Test-file placement` line — existing file `test/e558-check-agent-map.test.mjs`, only its S7 size test modified; no new test file.

## Scenario → Test Map

| scenario | test |
|---|---|
| S4 | `test/e558-check-agent-map.test.mjs` — `S7 — an oversized map fails the check: 102,401 bytes exits 1 naming the size and the 102,400-byte cap; 102,400 bytes exits 0` (re-pinned: `CAP` 102400, title, regexes `/102,?401/` and `/102,?400/`, WHY comment citing R1 of the 2026-12-11 record) |
| S5 | command scenario, no test: code-reviewer runs `npm run build && npm run check:agent-map` verbatim |
| S1, S2, S3, S6 | device-or-person, no test: code-reviewer checks against the ticket's Context corrections 1–14 |
| S7 | device-or-person, the human's alone (fresh session, questions 4–17) |

Ticket edit: only S4's `Verification:` line in `docs/tickets/E561.md`, now naming the test path and the new title.

## Open Interface Details

None. The checker's message format is unchanged except the cap number (spec Copy / Strings `checker.size-error`); the regexes accept the number with or without a thousands comma, as before.

## Red Reasons

- S7 size test: red against the unchanged checker — at 102,401 bytes it exits 1 but its message names the 40,960-byte cap, not 102,400 (and at 102,400 bytes it would still exit 1). T-E561-02 raises the cap.

## Run

`node --test test/e558-check-agent-map.test.mjs` on a clean tree after the commit: 4 tests, 3 pass, 1 fail — the fail is the manifest entry only (`the size line names the 102,400-byte cap`; actual `... over the 40,960-byte cap (40960) ...`). The file runs headlessly; no human interaction.
