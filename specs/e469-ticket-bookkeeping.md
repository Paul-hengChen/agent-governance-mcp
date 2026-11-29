# e469-ticket-bookkeeping

## Problem Statement
A batch lane must change its own ticket file: it writes the `status:` line, the test author fills the
`Verification:` lines, a stop writes `## Open question`, and the planner or test author may append scenarios
under `## Added during build`. The ticket directory is not implicit lane bookkeeping today, so `fanout.mjs check`
reports the ticket file out of bounds unless the manifest lists it, and a manifest that lists it fails
`fanout.mjs waves` because the path is outside the ticket's `allowed paths`. Ruling Q3 (2026-11-30) makes the
lane's own ticket file implicit bookkeeping, limited to those four parts; any other line of it, and any other
lane's ticket file, stays out of bounds.

## User Stories
- As a batch lane, I want my ticket's status, verification, open-question and added-scenario edits to pass `fanout.mjs check`, so that a normal run is never reported as an out-of-bounds change.
- As an integrator, I want any other edit to a lane's ticket file, and any edit to another lane's ticket file, still reported out of bounds, so that the scenario contract cannot be changed silently.
- As an integrator writing a manifest, I want to leave ticket files out of the owned paths, so that `fanout.mjs waves` and `fanout.mjs check` both pass without a per-batch exception.
- As a lane reading the lane protocol, I want it to say which parts of my ticket file I may change, so that I know the boundary before I edit.

## Acceptance Criteria
Ticket: docs/tickets/E471.md

Scenarios: S1, S2, S3, S4, S5, S6 (no `## Added during build` scenarios at the cut).

## Scope
1. **`check` (S1–S5)** — `tools/fanout-manifest.ts` `checkLane`: after the owned-token and existing implicit
   bookkeeping tests, a changed path that is one of the lane's own ticket files is in bounds when the only
   differences between its base version and its branch version lie in the four parts below; otherwise it is an
   `OUT` line as today (with the `禁止` annotation as today).
   - **Own ticket files**: for each ticket id in the lane's `票` cell, the top-level ticket file in the ticket
     directory (`ticketDir` from the repo's `.current/.config.json`, default `docs/tickets/`) whose `id` field
     equals that id — the same match rule `lookupTicketFiles` uses. A ticket id with no such file, a duplicate or
     an unparsable file contributes no own ticket file; that is never an input error (existing check runs whose
     fixtures have no ticket directory must keep their exit codes and output).
   - **The four parts** (ruling Q3; shapes per `docs/ticket-format.md`): the `status:` line of the field block;
     every `Verification:` line; the `## Open question` section (its heading through the line before the next
     `## ` heading); the `## Added during build` section (its heading through end of file). Adding, changing or
     removing these counts as in bounds; a change to any other line (a scenario's Given/When/Then, the field
     block's `allowed paths`, `## Context`, `## Decisions made during the work`, …) is out of bounds. A ticket
     file added or deleted on the branch is out of bounds.
   - **Output**: the existing `implicit lane bookkeeping: …` line stays byte-identical. When the lane has at
     least one own ticket file, `check` prints one new line (Copy / Strings `check.ticketBookkeeping`) directly
     after it; when it has none, no line is added (pinned full-output tests stay green).
2. **`waves` (S5)** — a manifest whose lane rows list no ticket file must pass `fanout.mjs waves`. It already does
   (`compareWaves` compares only owned tokens with allowed paths); `tools/fanout-waves.ts` changes only if the
   test author's S5 test is red, and then only so that S5 passes.
3. **`docs/lane-protocol.md` (S6)** — one new bullet in §3, directly after the `- **lane 的 task id 一律是
   `T-<ticket>-NN`**…` bullet (the probe shows every lane-protocol reader stays green there; inserting in §2 moves
   `test/e425-stop-ticket-batch.test.mjs` AC1 line indexes, and after the commit bullet breaks
   `test/e351-lane-protocol-gaps.test.mjs`, not owned). Text: Copy / Strings `lp.ownTicketFile`.
4. `dist/tools/fanout-manifest.*` rebuilt (and `dist/tools/fanout-waves.*` only if Scope 2 changes the source).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| check.ticketBookkeeping | `implicit ticket-file bookkeeping: <file>[, <file>…] (only the status: line, Verification: lines, ## Open question, ## Added during build)` — `<file>` = each own ticket file's repo-relative path, in `票` cell order | authored-here — a separate line so the pinned `implicit lane bookkeeping:` line stays byte-identical (manifest reader-test table); names the four parts of ruling Q3 |
| lp.ownTicketFile | `- **lane 自己的票檔也是 lane bookkeeping**：派工清單裡這條 lane 的票，在票檔目錄（`ticketDir`，預設 `docs/tickets/`）裡的票檔，lane 可以改，但只限四個部分：`status:` 行、`Verification:` 行、`## Open question` 一節、`## Added during build` 一節（`fanout.mjs check` 與 `fanout.mjs waves` 都照這條，清單的擁有欄不必列票檔）。改到這個票檔的其他任何一行，或改到別條 lane 的票檔，仍算越界。` | authored-here — ruling Q3 wording; no bare ticket id, no repo-only path (`docs/tickets/` is the generic default already named in §3; `docs/ticket-format.md` is agc's own) |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Test Plan (scenario → test)
| scenario | test (qa-engineer names the file under `test/e471-*.test.mjs`; fixtures under `test/fixtures/e471/**`) |
|---|---|
| S1 | temp git repo with `docs/tickets/<id>.md`, lane `票` cell naming it, branch changes only `status:` and `Verification:` lines → `check` exit 0, no `OUT` line for the ticket file, the new `implicit ticket-file bookkeeping:` line present |
| S2 | branch adds `## Open question` (between field block and `## Scenarios`) and appends a scenario under `## Added during build` → exit 0, no `OUT` |
| S3 | two cases: a scenario's `Then` line changed; the `allowed paths` field changed → exit 1, `OUT  docs/tickets/<id>.md` |
| S4 | branch changes only the `status:` line of a ticket file whose id is not in the lane's `票` cell → exit 1, that file on an `OUT` line |
| S5 | manifest whose 擁有 cells list no ticket file, wave table + ticket files present: `fanout.mjs waves` exit 0; `fanout.mjs check` on a lane that changed only its status line exit 0 |
| S6 | read `docs/lane-protocol.md`: a line names the lane's own ticket file as lane bookkeeping and names all four parts (`status:`, `Verification:`, `## Open question`, `## Added during build`) |
| guards (unedited, must stay green) | `test/e177a-check-cli.test.mjs` (implicit line, ~l.99), `test/e178b-fanout-unmatched.test.mjs` `AC18 exit codes and line order` (~l.167), `test/e425-stop-ticket-batch.test.mjs` AC1, `test/e351-lane-protocol-gaps.test.mjs`, every other `docs/lane-protocol.md` reader |

## Out of Scope
- A manifest that lists a ticket file in its 擁有 cell: both commands keep today's behaviour (an owned token grants the whole file to `check`; `waves` compares it with `allowed paths`). Ruling Q3 is about implicit bookkeeping; no new rule for an explicit listing.
- `check --cut`: unchanged (a cut's `touches` lists no ticket file; the ticket file's four parts are bookkeeping).
- `## Decisions made during the work` in a ticket file stays out of bounds: ruling Q3 names four parts only (not reopened; noted for the integrator).
- The `implicit lane bookkeeping: …` line, any server write, gate or error code.

## Dependencies / Prerequisites
- Builds on E469 (PASS on this branch, `specs/e469-install-path.md`), which changed `tools/fanout-manifest.ts` render code; this feature touches only `checkLane` and its output helper.
- **Forbidden tests (must stay green unedited):** `test/e177a-check-cli.test.mjs`, `test/e178b-fanout-unmatched.test.mjs` — their fixtures have no ticket directory, so the conditional new line is not printed and nothing errors.
- External refs: none (no URL, design or tracker reference in the ticket).
- The lane's own ticket-file edits (`status:`, `Verification:` lines) on this branch are the bookkeeping this ticket defines; before it merges they are accepted by the integrator's transition rule (`specs/fanout-conductor-s9.md`, *票檔行*).

## Probe
PM probe, 2026-11-30, on `4de0cc41`, reverted with `git checkout` afterwards:
1. Unconditional extra line after the implicit line in `checkLane` + a bullet appended at the end of §2 of
   `docs/lane-protocol.md`; full suite (`node scripts/test-lock.mjs -- npm test`): 5016 tests, 2 red —
   `test/e178b-fanout-unmatched.test.mjs` `AC18 exit codes and line order` (forbidden; full-output deep-equal →
   hence the line is conditional on ≥1 own ticket file) and `test/e425-stop-ticket-batch.test.mjs` AC1 (owned;
   pins §3 at line 39 → hence no §2 insertion).
2. Bullet after the §3 commit bullet: lane-protocol readers 328/329, red `test/e351-lane-protocol-gaps.test.mjs`
   `AC-E351-1` (not owned) → rejected.
3. Bullet after the §3 task-id bullet: all 31 lane-protocol reader files green (329/329) → chosen.

No existing test moves with the chosen design; only new `test/e471-*.test.mjs` (+ fixtures) are written.

## Lane Tasks
T-E471-01 (qa-engineer, S1–S6 tests), T-E471-02 (sr-engineer, `checkLane` + output line + dist), T-E471-03
(sr-engineer, lane-protocol bullet).

## Cut

| id | desc | depends_on | est. files | touches | design-link |
| ---|---|---|---|---|--- |
| E471 | A lane's own ticket file is implicit bookkeeping limited to the `status:` line, `Verification:` lines, `## Open question` and `## Added during build` (S1–S6): `check` compares base and branch versions and prints a separate ticket-file bookkeeping line; `waves` needs no ticket file in 擁有; lane protocol §3 says so | none | ~6 | `tools/fanout-manifest.ts`, `dist/tools/fanout-manifest.*`, `tools/fanout-waves.ts`, `dist/tools/fanout-waves.*`, `docs/lane-protocol.md`, `test/e471-*.test.mjs`, `test/fixtures/e471/**` | — |
