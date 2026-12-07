# QA test report: e535-docs-architecture-schema (T-E535-01)

Ticket: `docs/tickets/E535.md`. Spec: `specs/e535-docs-architecture-schema.md`.
Baseline taken on branch `feat/e535-docs-architecture-schema` @ `df9771ba`, worktree root
`/Users/paulchen/paul/agent-governance-mcp-lanes/e535`, with `docs/architecture.md` and
`docs/schema-versions.md` unchanged. Date 2026-12-07.

## Test-file placement

Branch taken: the dispatch brief's `Test-file placement` line. Ruling R11
(`docs/discussions/2026-12-07-install-pins-e521.md`) says no test reads these two
documents, so no `test/` file is added or changed. S1 and S2 are `Verification: command`
scenarios and S3 is `device-or-person`; per SOP step 4b none of them gets a test file.
The judge runs them.

## Scenario → Test Map

| scenario | verification kind | test file / test name | who runs it |
|---|---|---|---|
| S1 — The known errors are gone | command (one-shot `node -e`, as written in the ticket) | none (no test file, R11) | code-reviewer, from the worktree root |
| S2 — The architecture document carries no version label | command (one-shot `node -e`, as written in the ticket) | none (no test file, R11) | code-reviewer, from the worktree root |
| S3 — The human accepts the two documents | device-or-person | none | the human, on the pull request |

The ticket's `Verification:` lines are left as they are: none reads `automated test`, so
SOP step 6's verification-field rewrite does not apply.

## Red baseline (unchanged documents)

Both commands were copied verbatim from `docs/tickets/E535.md` and run from the worktree root.

### S1: exit 1

Reported list (stderr):

```
[
  'tw_void_task',
  'skill-coordinator.md',
  'arch migration-v5',
  'schema migration-v5',
  'lane file pending-tickets.md',
  'lane file base-sha',
  'lane file knowledge-seed.json'
]
```

This is the same as the spec's cut-time baseline (seven entries, in the same order).

The baseline does not list `hop_count` or `sr_return_count`, because both names already appear
in `docs/architecture.md`, in the pipeline box at lines 77-78 and 102-103 and in the prose at
line 142. The rewrite must keep both names somewhere in the document (error A5 also asks for
them in the counters list). If a from-scratch rewrite drops the pipeline box, S1 turns red on
these names.

### S2: exit 1

The only match is `docs/architecture.md:232`, `13 templates ship pre-pinned (v3.20.0+). After install:`
(error A7). It matches the spec's cut-time baseline.

## Plan for verifying after the rewrite

1. **S1**: run the ticket's S1 command exactly as written, from the worktree root. Exit 0 is
   required, with nothing on stderr. Limit: the check only looks for substrings. For example,
   `handoff.md` and `tasks.md` are already present in the schema document, and the command does
   not check that the nine lane files appear together in one list. Error B1 (a complete
   nine-file list) and the other errors (A1–A15, B1–B10) are checked by the judge reading
   against the spec's *Errors to remove* list and *Facts checked against the code* table. S1
   does not check them.
2. **S2**: run the ticket's S2 command exactly as written. Exit 0 is required. It covers only
   `docs/architecture.md`. The `vN` labels in the history tables of `docs/schema-versions.md`
   stay, by design (spec *Decisions made at the cut*, R27).
3. **S3 (device-or-person)**: no machine check. After code-reviewer PASS, the ticket status
   becomes `stopped — awaiting manual verification` (`docs/lane-protocol.md` §3, batch lane).
   The human reads both documents on the pull request, and the integrator does not merge until
   the human accepts them.
4. **Regression**: only two `.md` files change and no test reads them, so `npm test` should
   stay as it was. code-reviewer runs the suite once to confirm this. It is not a scenario.

## Open Interface Details

None. Every scenario's verification is fixed by the ticket's exact command or by the human's reading.

## Red Reasons

No test file is red, because no test file was written or changed (R11). The scenarios that are
red now are command checks, not tests:
- S1: the unchanged documents still contain the known errors (seven-entry list above).
- S2: `docs/architecture.md:232` still carries the `v3.20.0` version label.

## Manifest / no-new-test record

There is no `qa_reports/expected-red_e535-docs-architecture-schema.txt`, because there is no red
test file to list. The feature is in feature mode, not `dispatch_mode: "bugfix"`, so the
bug-fix gate (`REPRO_MANIFEST_MISSING`) does not apply. The brief limited this hop's output to
this report, so no `no-new-test_` record was written either. The reason it would carry
(R11: no scenario is automatable as a test) is recorded here.

## CI Runnability

No change to the suite. The S1 and S2 commands run headless with `node` only.

Record update (follow-up hop, 2026-12-07): `qa_reports/no-new-test_e535-docs-architecture-schema.txt` now exists (S1, S2, S3, one line each), so the sr-engineer hand-off no longer trips `REPRO_MANIFEST_MISSING`.
