# QA test report — e509-batch-stop-lease (T-E509-01)

Ticket: docs/tickets/E509.md (S1–S5). Spec: specs/e509-batch-stop-lease.md (design constraints 1–5).
Test file: `test/e509-batch-stop-lease.test.mjs` (new; placement pre-authorized by the dispatch brief's
`Test-file placement` line, `test/e509-*.test.mjs` only).

## Scenario → Test Map

| scenario | file mode | SQLite mode |
|---|---|---|
| S1 | `E509 file mode > S1 — a batch stop releases the lease (file mode)` | `E509 SQLite mode > S1 — a batch stop releases the lease (SQLite mode)` |
| S2 | `E509 file mode > S2 — an ordinary Blocked still holds the lease (file mode)` | `E509 SQLite mode > S2 — an ordinary Blocked still holds the lease (SQLite mode)` |
| S3 | `E509 file mode > S3 — Blocked with no blocking reason still holds the lease (file mode)` | `E509 SQLite mode > S3 — Blocked with no blocking reason still holds the lease (SQLite mode)` |
| S4 | `E509 file mode > S4 — the prefix must open the reason (file mode)` | `E509 SQLite mode > S4 — the prefix must open the reason (SQLite mode)` |
| S5 | `E509 file mode > S5 — FAIL with a stopped reason still holds the lease (file mode)` | `E509 SQLite mode > S5 — FAIL with a stopped reason still holds the lease (SQLite mode)` |

Registry checks (spec constraints 3 and 4), suite `E509 registry: FEATURE_LEASE_HELD entry`:

- `R1 — the hint text is byte-unchanged` (hintStatic equals today's text exactly)
- `R2 — armCondition still names isFeatureLeaseHeld, unchanged` (exact equality)
- `R3 — no gate is added or removed (GATE_REGISTRY.length stays 33)`
- `R4 — triggerEdge names the batch stop as the exception, with no role:Status pair`
- `R5 — clearingArtifact lists the batch stop`

All tests go through `handleUpdateState` (the update-state write path): the incumbent handoff is seeded
with `writeHandoffState` (file mode, `last_updated` forced to 1 minute ago via `forceSeedStamp`) or
`SqliteHandoffStorage.writeState` (SQLite mode), then a `pm:In_Progress` write for `e900-b` arrives.

## Open Interface Details

- Incumbent agent: `sr-engineer` for the Blocked scenarios, `code-reviewer` for S5 (FAIL). Both have an
  allowed transition to `pm:In_Progress`, so the feature lease is the only gate that can reject the
  incoming write; a held lease is asserted as the `FEATURE_LEASE_HELD` code, not just any error.
- Incoming write: `pm:In_Progress`, `cut_approved: true`, `scope_decision: "single-feature"` — the lane's
  next ticket's first pm write. Verified out-of-tree that this exact write is accepted when the S1
  incumbent's lease is stale (31 min), so S1 is red only because of the lease.
- SQLite `last_updated`: SQLite stamps it at write time (seconds old, not 1 minute). Both are inside the
  30-minute window, so the scenario's "written 1 minute ago" holds in substance.
- Registry wording is sr-engineer's choice (spec Copy / Strings); R4/R5 assert only content: the literal
  prefix `stopped — ` (U+2014), the words `Blocked` (and `blocking_reason` in triggerEdge), no
  `role:Status` pair in triggerEdge, no absolute path or host URL; R5 also checks the existing release
  routes (PASS, LEASE_TTL_MIN, worktree) stay listed.
- Each scenario has two tests (one per storage mode), because the spec requires `blocking_reason` to reach
  the gate in both modes.
- Ticket `Verification:` lines were NOT rewritten: `docs/tickets/E509.md` is outside this ticket's
  allowed paths and the brief's bounds. The map above names the tests instead.

## Red Reasons

- S1 (file mode): `FEATURE_LEASE_HELD` — the predicate treats every fresh Blocked as held and the
  orchestrator does not pass `blocking_reason` to the gate yet.
- S1 (SQLite mode): same reason; `blocking_reason` is stored but not passed to the gate.
- R4: `triggerEdge` still reads "(status != PASS; Blocked counts as held)", no batch-stop exception.
- R5: `clearingArtifact` does not list the batch stop yet.

Green now (guards that must stay green after the build): S2–S5 in both modes, R1, R2, R3.

No compile errors: every red test is a runtime assertion failure, so
`qa_reports/expected-red_e509-batch-stop-lease.txt` is not written (per the dispatch brief).
Update: the manifest was added later (the qa → sr hand-off requires it regardless) — `qa_reports/expected-red_e509-batch-stop-lease.txt` lists the 4 tests red at 013adaf9.

## CI Runnability

`node --test test/e509-batch-stop-lease.test.mjs` runs headless, no human interaction; temp workspaces
under `os.tmpdir()` are removed in `finally`. SQLite tests skip loudly when better-sqlite3 is absent.

## Regression

`npm test` (prebuild + full `node --test`): 5260 tests, 5253 pass, 4 fail, 3 skipped. The 4 failures are
exactly the 4 red tests above (S1 file, S1 SQLite, R4, R5); no other test changed state.
