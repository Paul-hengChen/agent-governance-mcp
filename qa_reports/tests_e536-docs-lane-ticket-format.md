# Tests — e536-docs-lane-ticket-format (T-E536-01)

Ticket: `docs/tickets/E536.md`. Spec: `specs/e536-docs-lane-ticket-format.md`. Base: `bf3cf476`.

Placement branch acted on: dispatch brief `Test-file placement` line — no new test file under `test/`.
The ticket format rules that tests never read documents, so S1–S3 are checked only by the ticket's own
`Verification: command` lines (verbatim; the judge runs them from the worktree root). The ticket's
`Verification:` lines are left as they are (they are `command`, not `automated test`).

## Scenario → Test Map

| scenario | check | kind |
|---|---|---|
| S1 — The generic rulebook keeps its numbered sections and names no repo-only path | the `node -e` command on S1's Verification line in `docs/tickets/E536.md` | command (judge runs) |
| S2 — The ticket format states the no-document-read rule and its example passes the checker | the `node -e` command on S2's Verification line (extracts the first fenced block under `## Example ticket`, runs `scripts/check-tickets.mjs` on it) | command (judge runs) |
| S3 — The repo addendum keeps its section numbers and carries no history | the `node -e` command on S3's Verification line | command (judge runs) |
| S4 — The human accepts the three documents | none — device-or-person: the human reads the three documents on the pull request | device-or-person (batch lane: `stopped — awaiting manual verification` after PASS, `docs/lane-protocol.md` §3 *待人工驗收*) |

## Open Interface Details

- None decided. The commands fix every detail. Manifest entry shape for a command check (no test file):
  `docs/tickets/E536.md | <scenario heading>` — the ticket file is where the check lives.

## Red Reasons

- S1: exit 1, prints `[ '7a' ]` — `docs/lane-protocol.md:48,50` cite "release 7a" / "release SOP 7a". Sections `1234567` and the §3 `### 批次 lane` subsection already hold; none of `dist/`, `test/`, `node bin/agc-init.mjs`, `npm run` appears.
- S2: exit 1 (no output) — `docs/ticket-format.md` has 0 matches for `check-doc-reads.mjs` and 0 for `--run`; the command stops before the example check.
- S3: exit 1 — `docs/lane-protocol-addendum.md:21` holds `2417/2417` and `2415/2417`. Headings `§1 開工`, `§2 檔案邊界`, `§3 執行與驗證`, `§4 新發現`, `§5 信箱`, `§7 中途修 base` already pass the heading check.

## Notes for sr-engineer and the judge

- S2 also requires the example ticket to keep passing `scripts/check-tickets.mjs` after the edit; that half was not reached at base.
- Full suite not re-run: no test file changed; PM's base run is 5231/5234 pass, 3 skipped, 0 fail.
- CI runnability: the three commands are headless `node -e` one-liners, no interaction.
