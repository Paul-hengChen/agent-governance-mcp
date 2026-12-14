# e578-e579-agent-map-lines

## Problem Statement
Three statements in `docs/agent-map.md` no longer match the code. The Lane lifecycle (map line 216) says
`agc feature finish --abandoned` "moves the evidence to `abandoned/<ticket-id>/`". Since E565 it deletes the
lane's tracked `qa_reports/` and `review_reports/` files named with the ticket id, plus the specs the lane added,
with `git rm` in one commit on the kept branch. The fan-out manifest entry (map line 130) gives
`specs/fanout-agent-architecture-map.md` as its Instance, but that manifest is closed and the integrator deletes it
at Stage 1 of the next fan-out (E568). The feature spec entry (map line 139) says release step 7a removes a
release's own `specs/<active_feature>.md`. Step 7a removes it only when git tracks it. Rulings R2 and R5 of
`docs/discussions/2026-12-12-release-and-map-leftovers.md` decide these fixes; they cover backlog rows E570 and
E571 and the optional finding of the E569 review.

## User Stories
- As a reader of the agent map, I want the `--abandoned` clause to say what finish does now, so that I do not look
  for an `abandoned/<ticket-id>/` directory that is never created.
- As a reader of the agent map, I want the fan-out manifest Instance to open after the integrator deletes the file,
  so that the example stays reachable.
- As a reader of the agent map, I want the release 7a sentence to state its tracked-only condition, so that I know
  an untracked spec survives a release.

## Acceptance Criteria
Ticket: docs/tickets/E579.md

- S1: The three lines match the code (device-or-person). After code-reviewer PASS the ticket stops at
  `awaiting manual verification`, per `docs/lane-protocol.md` §3 *待人工驗收*.
- S3: The Instance opens and the old clause is gone (command; code-reviewer runs the ticket's Verification line
  verbatim).
- S2: Every citation resolves and the map stays under its cap (command; code-reviewer runs the ticket's
  Verification line verbatim).

### Work set (verified by the planner on this branch, base `a13e1bc6`)
The ticket's line numbers still hold on this branch: E572–E577 changed neither `bin/agc-init.mjs` nor
`scripts/release.mjs`, and E578 changed only `docs/agent-map.md`.

| map line | section | change | code to cite (verified) |
|---|---|---|---|
| 216 | Lane lifecycle, finish | Rewrite the `--abandoned` clause: it deletes the lane's tracked `qa_reports/` and `review_reports/` files named with the ticket id and the specs the lane added, with `git rm` in one commit on the kept branch, removes the worktree and keeps the branch. Drop `moves the evidence to abandoned/<ticket-id>/`. | `applyAbandonEvidence`, `bin/agc-init.mjs:2924-2945`; usage text `bin/agc-init.mjs:1503-1508` |
| 130 | Wave table and fan-out manifest | Instance becomes `git show beb8be3a:specs/fanout-agent-architecture-map.md` (R5). | `beb8be3a` holds the file (`git cat-file -e beb8be3a:specs/fanout-agent-architecture-map.md` exits 0) |
| 139 | Feature spec | The release sentence says step 7a removes `specs/<active_feature>.md` in the release commit only when git tracks it. Keep the step 8a-3 clause. | `specTracked`, `scripts/release.mjs:443-452` (inside `step7a`, `scripts/release.mjs:431-460`) |

Each changed line keeps its section's form (the bold-lead bullet or the `**Lane lifecycle**:` arrow chain, with
backticked `file:line` citations). sr-engineer re-checks the cited lines before writing them.
`check:agent-map` does not resolve the `git show <sha>:` form (`scripts/check-agent-map.mjs:80`), so S3 checks it by
command.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing string; the change is to three descriptive lines of documentation only |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The Rulings index (map section `## Rulings index`, including the `--abandoned` line R11 already gives).
- Every other map sentence and citation, including the citations E578 re-pointed and the `--abandoned` clauses of
  the feature spec and `qa_reports/*` entries (lines 139 and 143), which already match the code.
- The generated blocks (`<!-- agent-map:generated:… -->`).
- Any file other than `docs/agent-map.md` (and lane bookkeeping). No test file: `test/**` is in this lane's
  禁止 column.

## Dependencies / Prerequisites
- E578 (same lane, PASS, stopped at awaiting manual verification) is done on this branch. E579 edits other lines
  of the same file and keeps E578's citations.
- `docs/agent-map.md` is a shared generated artifact (`docs/lane-protocol-addendum.md` §2). Wave 3 gives it to
  lane e578 only (manifest *所有權重劃*).
- Map size at cut: 48,522 bytes (cap 102,400).
- Resource Audit: the ticket and rulings carry no URL, Figma, mockup or outside ticket link. The discussion record
  is a repo file. No external references.
- No design file; mode = no-design (Visual Structural Assertions omitted).
- Chain: pm → qa-engineer → sr-engineer → code-reviewer. No scenario names a test: S3 and S2 are verified by their
  commands, S1 by a person. qa-engineer writes no test and records that (no test file may be created or edited in
  this lane). Feature mode, not bugfix: no reproduction manifest.
- After code-reviewer PASS the ticket goes to `stopped — awaiting manual verification` (S1 is
  device-or-person). The integrator does not merge until the human accepts.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E579-01 | qa-engineer: confirm S1 (device-or-person), S3 and S2 (command) need no test; record no new test; check the S3 and S2 commands run | none | 0 | — | — |
| T-E579-02 | sr-engineer: rewrite the Lane lifecycle `--abandoned` clause, the fan-out manifest Instance and the feature spec release 7a sentence, citing the verified lines; S3 and S2 commands exit 0 | T-E579-01 | 1 | `docs/agent-map.md` | — |
