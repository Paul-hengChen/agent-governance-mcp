# Release timing and agent-map leftovers

Goal: settle topics A (whether to release E563–E569) and B (E570, E571 and the release step 7a map line) left
by `docs/discussions/2026-12-12-wave1-observations.md` (*Topics for later sessions*), and how topics C–E are
taken up.

## Current state

- Latest tag `v5.1.0` (2026-12-08, `git tag --sort=-creatordate`). Twenty done tickets carry the backlog
  pre-mark `not yet released`: E547–E552, E556–E569 (`docs/backlog.md`). `CHANGELOG.md:17` `[Unreleased]` is
  empty. A release needs a `docs/*` pull request with the release gate's code-reviewer PASS and the CHANGELOG
  entry, then `release.yml` (`docs/release-cd.md:61`).
- E570: `docs/agent-map.md:216` (Lane lifecycle) says `agc feature finish --abandoned` "moves the evidence to
  `abandoned/<ticket-id>/`"; since E565 it deletes the lane's tracked reports and added specs with `git rm` in
  one commit on the kept branch (`bin/agc-init.mjs:2924`, `applyAbandonEvidence`).
- E571: the fan-out manifest entry's Instance is `specs/fanout-agent-architecture-map.md`
  (`docs/agent-map.md:130`), a closed manifest that the integrator deletes at Stage 1 of the next fan-out
  (E568) — the E572–E578 fan-out.
- Step 7a: `docs/agent-map.md:139` says release step 7a deletes the release's spec; it deletes it only when
  tracked (`scripts/release.mjs:440-452`).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-12 | Q16 — release v5.2.0 now, before E572–E578 | No. The human releases after topics B and C are resolved. Spec-workshop's recommendation (release now) was not taken. | — |
| R2 | 2026-12-12 | Q17 — E570, E571 and the 7a line as one ticket | Yes. One ticket, E579, changes only `docs/agent-map.md`; it goes in wave 3 of `docs/discussions/2026-12-12-wave1-observations.md` in the same lane as E578, since the map belongs to one lane per wave (`docs/lane-protocol-addendum.md:14`). This changes that record's approved wave table and needs a new approval. | — |
| R3 | 2026-12-12 | Q18 — how topics C–E are taken up | Yes. C and D (existing specs cleanup; `design/` and `research/`) in one later session, D following C's approach; each topic of E (are code comments useful to agents; remove doc-writer) in its own session. Not started in this session. | — |
| R4 | 2026-12-12 | Q19 — what "resolved" means for the release (R1) | Yes. Topics B and C are resolved when their tickets are merged to `main`. So v5.2.0 also carries E572–E579 (E579 sits in wave 3 with E578, with no dependency of its own) and C's tickets. | R1 (defines it) |
| R5 | 2026-12-12 | Q20 — E571's replacement Instance | Yes. The fan-out manifest entry's Instance becomes `git show beb8be3a:specs/fanout-agent-architecture-map.md` (`beb8be3a` = last commit touching the file, `git log -1 -- specs/fanout-agent-architecture-map.md`), not an open manifest, which the next fan-out deletes once closed (E568). | — |

## Open questions

Status 2026-12-12: every question is ruled (R1–R5). Ticket E579 cut (`docs/tickets/E579.md`) and approved (`## Approval`).

## Tickets and waves

E579 joins the fan-out of `docs/discussions/2026-12-12-wave1-observations.md`, whose wave table lists it.

| wave | ticket | depends on |
|---|---|---|
| 3 | E579 | — |

Ticket review: 2026-12-12, `ticket-reviewer` subagent, 1 round, 0 challenges, `close`. Advice applied: E579 S3 checks the Instance and the old clause by command (`check:agent-map` skips the `git show` form, `scripts/check-agent-map.mjs:80`); S1's citation clause limited to the two code-backed lines; R4 names E579 in the release; the wave1 record's status line and grouping note point here.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-12 | human | Approved rulings R1–R5, ticket E579 in wave 3 in E578's lane, the edit adding E579 to the wave table and ticket table of `docs/discussions/2026-12-12-wave1-observations.md`, and the backlog rows E570, E571 marked covered by E579. | spec-workshop session, 2026-12-12 |
