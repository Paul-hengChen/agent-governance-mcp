# Tests — e604-core-sop-wins (T-E604-01)

Ticket: docs/tickets/E604.md. Placement branch: the dispatch brief's `Test-file placement` line pre-authorized a new
`test/e604-*.test.mjs`; no existing file covers S1/S2 as one scenario test, so S1 and S2 live in
`test/e604-core-sop-wins.test.mjs`.

## Scenario → Test Map

| scenario | verification |
|---|---|
| S1 | `test/e604-core-sop-wins.test.mjs` — "E604 S1: every brief tells the subagent to load the core SOP — the Role guide line is an invariant line of the claude-code Dispatch Brief Template, directly after the dispatch_mechanism line, and Red-test manifest still directly follows Test-file placement" |
| S2 | `test/e604-core-sop-wins.test.mjs` — "E604 S2: the constitution ranks core SOP above role guide — every composition (...) serves the new Document Priority line followed by the conflict rule, and a design composition's Self-converge relaxation no longer names skill-sr-engineer; the goldens hold the same lines" |
| S3 | command (judge runs it): the grep chain on the ticket's S3 Verification line; plus the judge reads the three docs for the prose |
| S4 | command: `node scripts/test-lock.mjs -- npm test` |
| S5 (added) | command `node --test test/compose-equivalence.test.mjs` — 11 regenerated constitution goldens |
| S6 (added) | `test/skill-manifest.test.mjs` — t-golden-byte-identity (regenerated `skill-coordinator-monolith.txt`) |
| S7 (added) | command `node --test test/context-budget.test.mjs test/e516-spec-workshop-git-grant.test.mjs test/e517-coord-batch-stop-lease.test.mjs test/e269-budget-title-sync.test.mjs` |

## How the re-baselines were computed

`node bin/agc-init.mjs trial` on HEAD, with a script that applied the ticket's exact text edits (brief line after
the dispatch_mechanism line in coord-02; const-15 Document Priority line; const-04 Self-converge wording; the two
rationale pointers, rationale not composed), ran `tsc`, `scripts/capture-constitution-golden.mjs`, and measured the
five e516 caps the way `test/context-budget.test.mjs` does. Full suite run in the copy before and after the edits:
the only new reds were the context-budget caps (bundle 20222 > 20177, non-design 7788 > 7779) and the e516/e517
equality checks. A second trial run with this commit's `test/` copied in over the edited content: zero reds
besides the copy's own no-`.git` reds (e178a AC16, e522 S1-S3/S6, e538 S1/S2, release-staging Partition — red
before the edits too).

Measured post-change: lean always-on 6252 (was 6253), design-arm constitution 9690 (was 9691), teamwork bundle
20222 (was 20177), non-design constitution 7788 (was 7779), spec-workshop 2429 (unchanged), design-only strip
saving 1902 (floor was 1912).

Golden diff (old vs regenerated): every constitution golden differs only in the Document Priority line; the design
goldens, `hook-lite.txt`, `hook-full.txt` and `constitution-monolith.txt` also in the const-04 Self-converge line;
`skill-coordinator-monolith.txt` only by the added Role guide line.

Pins named in the cut that did NOT move (checked in the trial, no edit): e593, e43, subagent-templates, e392,
e440, e437, e295 (brief-template pins are structural or label-based and survive one more line);
context-budget:793 (`**Self-converge relaxation**: inside sr-engineer` is still a prefix of the new line); e393
AC-B (const-04 keeps `§3 builder ≠ judge`); constitution-deliverable-guard B3 (heading, `.antigravityrules` and
the conflict rule kept); e516/e517/e269 files (they read the caps and titles from context-budget, so only
context-budget changes).

## Open Interface Details

- S3 verification is a command, not a test: tests never read documents (docs/ticket-format.md; e538 enforces it).
  The command checks only fixed tokens, leaving the prose to sr-engineer: `docs/install.md` holds
  `Upgrading to 6.0.0`, `.current/skill-`, `SKILL.md`, `roleGuides`, `skills:`, `allowed-tools`,
  `~/.claude/skills/`; `docs/architecture.md` holds `roleGuides`; `docs/config.md` holds
  `.current/skill-sr-engineer.md`. The ticket Context item 3 places the Claude Code notes (precedence, `skills:`,
  three costs) in `docs/install.md`, so the tokens are checked there. Recorded in the ticket's
  `## Decisions made during the work`.
- S2 "the regenerated goldens differ from the old ones only in those lines" cannot be a test (tests may not read
  git history, T-E77-02); the test checks the goldens hold the new lines and not the old ones, compose-equivalence
  checks byte identity, and the line-level diff is recorded above for the judge.
- The design-only strip saving floor in the non-design context-budget test moves 1912 → 1902 (same assertion,
  measured value): const-15 grows on both arms while const-04 shrinks only on the design arm.

## Red Reasons

- e604 S1: coord-02 has no `Role guide:` line yet.
- e604 S2: const-15 still serves the undivided-Skill Document Priority line; const-04 still names skill-sr-engineer.
- compose-equivalence (11) and e573 S1: goldens hold the post-change composition; the content is unchanged.
- skill-manifest golden byte-identity: golden holds the Role guide line coord-02 lacks.
- context-budget AC2 lean (≤ 6252) and AC8 design-arm (≤ 9690): unchanged content measures 6253 / 9691.
- e516 S5, e517 S3: caps equal the post-change measure, not the current one.
- context-budget bundle (≤ 20222) and non-design (≤ 7788, saving ≥ 1902) are green now (headroom against the
  current smaller content) and stay green after; they are re-baselined but not red.

## CI Runnability

All tests run headless under `npm test`; no human interaction.
