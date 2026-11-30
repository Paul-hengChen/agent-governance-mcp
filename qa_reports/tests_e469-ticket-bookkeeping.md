# Tests — e469-ticket-bookkeeping (ticket E471, task T-E471-01)

Test file: `test/e471-ticket-bookkeeping.test.mjs` (new). Fixtures: `test/fixtures/e471/` (`manifest.md`,
`wave-table.md`, `tickets/TL.md`, `tickets/TO.md`). Placement branch: dispatch brief `Test-file placement` line
(new `test/e471-*.test.mjs` + `test/fixtures/e471/**` pre-authorized); no existing test edited.

Interface used: `node scripts/fanout.mjs check <manifest> <lane> --base main --repo <tmp repo>` and
`node scripts/fanout.mjs waves <manifest> <wave-table> --primary <tmp repo>`, against throwaway git repos under
`os.tmpdir()` built with `commit-tree` (committed refs only). Lane `la` (票 `TL`) owns `src/a.ts`; lane `lb`
(票 `TO`) is the "other lane". Ticket dir = default `docs/tickets/` (no `.current/.config.json` in the temp repo).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e471-ticket-bookkeeping.test.mjs | S1 — status and verification lines of the own ticket file are in bounds |
| S2 | test/e471-ticket-bookkeeping.test.mjs | S2 — an added ## Open question and scenarios appended under ## Added during build are in bounds |
| S3 | test/e471-ticket-bookkeeping.test.mjs | S3 — any other line of the own ticket file is out of bounds |
| S4 | test/e471-ticket-bookkeeping.test.mjs | S4 — a status: line change to a ticket file the lane's row does not name is out of bounds |
| S5 | test/e471-ticket-bookkeeping.test.mjs | S5 — a manifest whose 擁有 cells list no ticket file passes both waves and check on a status-only change |
| S6 | test/e471-ticket-bookkeeping.test.mjs | S6 — docs/lane-protocol.md §3 lists the own ticket file as lane bookkeeping and names the four parts |

Subtests carried inside the scenario tests:
- S1: (a) status + all Verification lines → exit 0, no OUT, `implicit lane bookkeeping:` line byte-identical and
  the `check.ticketBookkeeping` line directly after it, printed once; (b) status-only (`stopped — <reason>`);
  (c) guard: a lane whose 票 id has no ticket file prints no ticket-file line.
- S2: (a) `## Open question` inserted before `## Scenarios` + a new `## Added during build` section with a
  scenario; (b) scenario appended under an `## Added during build` heading the base already has.
- S3: (a) a `Then` line; (b) the `allowed paths` field; (c) a Then change mixed with in-bounds status/
  verification edits; (d) `## Decisions made during the work` added — each exit 1 with `OUT  docs/tickets/TL.md`.
- S4: other lane's ticket status-only change → exit 1, `OUT  docs/tickets/TO.md`; own unchanged ticket not reported.

## Open Interface Details

- New line text asserted verbatim from spec Copy / Strings `check.ticketBookkeeping`, for one file:
  `implicit ticket-file bookkeeping: docs/tickets/TL.md (only the status: line, Verification: lines, ## Open question, ## Added during build)`;
  position: the stdout line directly after the `implicit lane bookkeeping:` line.
- OUT match: a line equal to `OUT  <path>` or starting `OUT  <path>  ` (the existing `(禁止: …)` annotation stays allowed).
- S6 asserts structure, not the full sentence: a §3 line starting `- **lane 自己的票檔也是 lane bookkeeping**`
  naming `` `status:` ``, `` `Verification:` ``, `` `## Open question` ``, `` `## Added during build` `` and `越界`.
  Placement within §3 (after the task-id bullet) is left to the guards (e425 / e351), not pinned here.
- Own ticket file located in the repo given by `--repo` under the default `docs/tickets/`; the ticket file is
  present (same id) in both base and branch, and the working tree holds the branch version, so either a
  working-tree or a git-object lookup satisfies the tests.

## Red Reasons

- S1 — red: `check` reports `OUT  docs/tickets/TL.md` for status/Verification-only edits and prints no
  `implicit ticket-file bookkeeping:` line (T-E471-02 not built).
- S2 — red: same — `## Open question` / `## Added during build` edits are reported OUT (T-E471-02).
- S5 — red on the `check` half only (status-only edit reported OUT, T-E471-02). The `waves` half is already
  green: `compareWaves` compares owned tokens only, so `tools/fanout-waves.ts` needs no change (spec Scope 2).
- S6 — red: `docs/lane-protocol.md` §3 has no own-ticket-file bullet yet (T-E471-03).
- S3, S4 — already GREEN (today every ticket-file change is OUT). Kept as guards: they fail if the build makes
  the own ticket file wholly in bounds, accepts a non-four-part line (incl. `## Decisions made during the work`),
  or treats another lane's ticket as own.

## Command / device scenarios

None; all six are automated.

## CI Runnability

Headless; `node --test`; temp repos under `os.tmpdir()`, removed in `after`.
