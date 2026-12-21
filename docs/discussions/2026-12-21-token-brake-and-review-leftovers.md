# Token brake fallback (E631) and the review leftovers of the documentation sweep

Spec-workshop run, 2026-12-21. Source: the human's request in this session to cut backlog row E631 and the
usage hook test leftovers, and to verify every code-reviewer optional or recommended item the four waves of
`specs/fanout-e624-e629.md` left unticketed, folding the ones that still apply into the same wave.

## Survey

- E631 (`docs/backlog.md:761`): `content/coord-06-host-token.md:3` (retrospective) reads "the workspace's"
  `agent-*.jsonl`; `:7` (token brake, when `usage.jsonl` is absent) hand-sums "each completed dispatch's
  `agent-*.jsonl` entry". The same fallback is described in `docs/install.md:504`, `docs/arming.md:30` and
  `docs/config.md:138`. Checked on this host: `find ~/.claude/projects -name 'agent-*.jsonl'` finds subagent
  transcripts only under `<projects dir>/<project>/<session>/subagents/`; none in the workspace.
- Tests that read the coordinator text: `test/fixtures/compose-golden/skill-coordinator-monolith.txt` (whole
  output); `test/e408-core-task-alias-tail.test.mjs:69-73` (coord-06 must keep a `Task` line);
  `test/e453-served-text-v5.test.mjs:111` (file list only); `test/context-budget.test.mjs` (size caps).
  `docs/agent-map.md:137` cites `content/coord-06-host-token.md:7`.
- Leftover review items, recovered from the reviewers' reports in git history (read-only subagent, 2026-12-21):

| # | item | source | still applies |
|---|---|---|---|
| L1 | `test/e262-architect-hop-order.test.mjs:28` `W2` holds the old lane-protocol line (sr-engineer) and is asserted only against itself (`:52-53`); `docs/lane-protocol.md:119` now says qa-engineer | `b85d07a0:review_reports/review_T-E625-01.md:23-24` | yes |
| L2 | `docs/tickets/E563.md:49` S2 Given "a scratch copy of the repository" no longer says the matrix file is removed | `d948dbac:review_reports/review_T-E625-01.md:54` | yes |
| L3 | `docs/config.md:17` "one of those five roles" leans on the previous item for its antecedent | `2882e063:review_reports/review_T-E624-01.md:21` | yes |
| L4 | `CONTRIBUTING.md:21` lists seven of the eight `GateDefinition` fields; `documentedInProse` (`gates/registry.ts:65`) is missing | `33bca4cc:review_reports/review_T-E626-01.md:21` | yes |
| L5 | old `t-hook-noop-*` tests check only the flat `usage.jsonl` | `ad966424:review_reports/review_T-E628-01.md:17` | no: `assertNoLine` (`test/usage-accounting.test.mjs:421-424`) checks the lane path too (E630) |
| L6 | the `agent-*.jsonl` fallback stops at an all-zero entry | `d4360e4c:review_reports/review_T-E628-04.md:19` | no: E630 removed that fallback from the hook |
| L7 | test id `t-hook-no-usage-anywhere-all-zeros` | `d4360e4c:review_reports/review_T-E628-04.md:23` | partly: the title (`test/usage-accounting.test.mjs:518`) now says the input is all zeros and no record is written |
| L8 | lines wider than their paragraph in `docs/install.md` (:499 141 cols, :505 117) and `docs/arming.md` (:19, :27, :29, :33, 103–130 cols) | `ad966424:review_reports/review_T-E628-01.md:21` | yes (lines rewritten by E630) |
| L9 | `docs/agent-map.md:131,149` cite `content/skill-qa-engineer.md:45`, which covers one of the three files each entry names; `:44-47` would cover all | `ec798536:review_reports/review_T-E629-01.md:16` | yes (optional widening) |
| L10 | the hook keeps the first line's usage per `message.id` (`bin/agent-governance-usage-hook.mjs:79-82`); a host that streams growing counts across lines of one id would undercount | `8d077ad9:review_reports/review_T-E630-01.md:21` | measured: 200 subagent transcripts of the last 5 days on this host, 4825 ids spanning several lines, 0 with differing usage |
| L11 | the hook's header comment is 9 lines (`bin/agent-governance-usage-hook.mjs:2-10`, limit 7) and `:10` cites `specs/e260c-bin-scripts.md`, which does not exist | integrator note `f153d5b4:specs/fanout-e624-e629.md:98`; the dangling citation found in this survey | yes (latent: `agc check` scans only added lines) |
| L12 | `npm run check:md-tables` fails at `docs/discussions/2026-12-16-role-guide-pm.md:40-43,47` (unescaped `\|` in cells); CI does not run it | `978bf884:qa_reports/review_T-E627-01.md:9` | yes |
| L13 | `tools/transitions.ts` comment ratio 33.9% (limit 30%), long blocks at :318, :402, :523 | integrator note `a220b198:specs/fanout-e624-e629.md:99` | yes (latent, as L11) |

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-21 | Q1 — Delete the token brake's fallback (`content/coord-06-host-token.md:7`: hand-sum each dispatch's `agent-*.jsonl` when `usage.jsonl` is absent) and say instead that without the hook the brake does not run; drop the same sentence from `docs/install.md:504`, `docs/arming.md:30`, `docs/config.md:139` (the sentence is at `:138`; corrected after review)? | Yes. | — |
| R2 | 2026-12-21 | Q2 — The retrospective (`content/coord-06-host-token.md:3`) reads the hook's `.current/<lane>/usage.jsonl` (history included) first and, when absent, the subagent transcripts in Claude Code's own projects directory, named by class, never by absolute path? | Yes. | — |
| R3 | 2026-12-21 | Q3 — L10: keep the hook's first-line-per-`message.id` rule unchanged and open no ticket (4825 multi-line ids measured, 0 with differing usage)? | Yes. | — |
| R4 | 2026-12-21 | Q4 — L5, L6, L7: close without a ticket (L5, L6 resolved by E630; L7's title already states the input)? | Yes. | — |
| R5 | 2026-12-21 | Q5 — Fold L8 (re-wrap the over-wide lines of `docs/install.md:499-505` and `docs/arming.md:19-33`) into E631, which edits the same paragraphs? | Yes. | — |
| R6 | 2026-12-21 | Q6 — Fold L3 (`docs/config.md:17`) and L9 (`docs/agent-map.md:131,149` → `content/skill-qa-engineer.md:44-47`) into E631, so the two tickets share no file? | Yes. | — |
| R7 | 2026-12-21 | Q7 — Cut a new ticket E632 for L1, L2, L4, L11 (header trimmed to 7 lines, dangling `specs/e260c-bin-scripts.md` citation removed) and L12? | Yes. | — |
| R8 | 2026-12-21 | Q8 — L13: scope only `tools/transitions.ts` in this run; a repo-wide comment cleanup (8488 comment lines, 21.7% of non-blank source lines over 127 files) gets its own spec-workshop run later? (The first Q8, "backlog line only", was withdrawn unanswered: the human asked to delete the comments instead.) | Yes. | — |
| R9 | 2026-12-21 | Q9 — Delete every comment in `tools/transitions.ts`, doc comments and the header's mirror reminder included (postbuild `check:transitions-sync` enforces the mirror); keep only directives a tool reads? | Yes. | — |
| R10 | 2026-12-21 | Q10 — Cut it as ticket E633 on the normal chain (qa-engineer updates the tests that match comment text, code-reviewer judges), not a direct edit from this session? | Yes. | — |
| R11 | 2026-12-21 | Q11 — Record one backlog line, not cut, for the other ten citations of the missing `specs/e260c-bin-scripts.md` (`scripts/check-md-tables.mjs` 7, `scripts/capture-constitution-golden.mjs` 2, `scripts/lane-status.mjs` 1), to be taken up by the later repo-wide comment cleanup (R8)? | Yes: backlog line E634. | — |

## Tickets

`docs/tickets/E631.md` (the coordinator's token reads, R1, R2; with L3, L8, L9 per R5, R6),
`docs/tickets/E632.md` (L1, L2, L4, L11, L12 per R7), `docs/tickets/E633.md` (every comment in
`tools/transitions.ts`, R8–R10). Closed without a ticket: L5, L6, L7 (R4), L10 (R3). Backlog line only: E634 (R11).

Test survey for E633: a read-only subagent removed every comment of `tools/transitions.ts` in a scratch copy with
the TypeScript parser, rebuilt and ran the full suite against an unchanged copy; four assertions in three test
files matched comment text (listed in the ticket), and `docs/agent-map.md` holds 12 citations of the file that
`check:agent-map` does not catch going stale.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E631 | — |
| 1 | E632 | — |
| 2 | E633 | E631, E632 |

2026-12-21, later: superseded for fan-out by the 60-ticket wave table of `docs/discussions/2026-12-21-repo-comment-cleanup.md` (R19), which keeps every dependency here and adds E631's wait for E643; one conductor run takes all three records.


R6's citation `:44-47` was narrowed to `:44-46` in E631 after review: `:44`–`:46` hold the three files, `:47`
is the next item.

2026-12-21, later: E631 now also waits for E643 (`docs/discussions/2026-12-21-repo-comment-cleanup.md` R17), which
changes constitution §6 first and shares `test/context-budget.test.mjs` and a compose golden with E631.

E633 waits for E631 because both edit `docs/agent-map.md`, and for E632 because E632's shorter hook header moves
the hook line `docs/agent-map.md:137` cites, which E633 re-points; E631 and E632 share no file.

## Review

2026-12-21, ticket-reviewer as a subagent, 2 rounds, 10 challenges (2 blocking, 8 advice), all closed by fixes in
the files: E631 S1's command could never pass (it matched the kept hook file name; now it matches the fallback);
E632's shorter hook header moves the line `docs/agent-map.md:137` cites, so E633, which owns the map, re-points it
and now depends on E632 as well; `docs/config.md:138` not `:139`; both `:137` and `:141` of the map cite the
brake line; `:44-46` not `:44-47`; the teamwork-bundle cap may need a re-baseline; two stale comments in
`test/usage-accounting.test.mjs` go to E631; the other `specs/e260c-bin-scripts.md` citations in `scripts/` are
out of scope; E633 S4 checks both ends of each old range; E633 S2 holds on the committed lane head. Round 2: `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-21 | human | Rulings R1–R11, ticket files E631, E632, E633, backlog lines E631–E634, and the wave table (wave 1 E631, E632; wave 2 E633 after E631 and E632) | this spec-workshop session ("核准") |
