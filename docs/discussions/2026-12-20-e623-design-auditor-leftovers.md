# E623 — design-auditor leftovers in the design format and the design-extract skill

Short-form spec-workshop run, 2026-12-20. Source: backlog row E623 (`docs/backlog.md`), filed by the human at
wave 11 of `specs/fanout-e601-e622.md`. Ticket: `docs/tickets/E623.md`. No design source, no wave table (one
ticket, depends on E612, which is done).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-20 | Q1 — The same skill line tells the extraction to note the geometric-density flag in a *Source manifest* `reason` or an *Out of Scope* note, which the design file no longer holds (`docs/design-format.md:21-22`). Widen E623 so the flag goes in the surface's Visual Baselines row `notes` cell? | Yes: E623 widens to that clause; the flag goes in the surface's Visual Baselines row, in its `notes` cell. | — |
| R2 | 2026-12-20 | Q2 — A surface not ruled a baseline has no Visual Baselines row. Put its flag in `## Layout / Canvas`? | Yes: a surface with no Visual Baselines row carries its flag in `## Layout / Canvas`. | — |

The human accepted both recommendations unchanged and was asked once to confirm they are their own rulings.

## Review

2026-12-20 — ticket-reviewer, subagent mode, 4 rounds, 9 challenges: C1 (the reworded sentence kept the false
claim that PM writes `.current/feature-split.md`), C2 (wrong E611 scenario number), C3 (a file cannot flag:
"The extraction"), C5 (a dated record missing from the out-of-scope list), C7 and C9 (S2 verification too strict
for italic spelling, then too loose to catch a missing main clause) fixed by spec-workshop; C4 and C8 became Q1 and
Q2, ruled by the human; C6 (S3 and S4 are guards, not proof) kept. Final reply: `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-20 | human | Approve ticket E623 as written in `docs/tickets/E623.md`, rulings R1–R2 | this spec-workshop session |
