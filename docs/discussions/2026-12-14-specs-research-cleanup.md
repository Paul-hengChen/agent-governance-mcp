# Cleanup of existing specs, design and research (topics C and D)

Started 2026-12-14 by spec-workshop. Topics C and D of `docs/discussions/2026-12-12-wave1-observations.md`
(*Topics for later sessions*), taken up together per R3 of `docs/discussions/2026-12-12-release-and-map-leftovers.md`;
v5.2.0 waits for C's tickets to merge (R1, R4 of the same record).

## What exists (2026-12-14, `main` at `daa628f2`)

- `git ls-files specs | wc -l` = 483, all directly under `specs/` (no subfolder).
- `git ls-files design | wc -l` = 0; `design/` does not exist on disk (`ls -d design`).
- `git ls-files research | wc -l` = 20.
- `specs/archive`, `specs/abandoned`, `research/archive` do not exist (`ls -d`).
- Already done: finish deletes the specs a lane added (E564/E565), the release spec is deleted at Step 7a (E567),
  closed manifests are deleted at the next fan-out's Stage 1 (E568), the comment rule sends long rationale to
  `docs/` (E566), `specs/qa-flow-enforcement-architecture.md` moved to `docs/` (R3 of
  `docs/discussions/2026-12-11-delete-specs-at-finish.md`).

### Reference survey (subagent, 2026-12-14; full-path matches only, a bare filename mention is not counted)

- No code, script or CI step reads a fixed spec or research file. `scripts/check-bookkeeping.mjs:384,393`
  reads every tracked `specs/fanout-*.md` (23 files; a missing one is skipped); `scripts/check-md-tables.mjs:159`
  lints every tracked `*.md`. Path builders from `active_feature`: `gates/ac-execution.ts:52`,
  `tools/lane-status.ts:480-483`, `scripts/release.mjs:434,624,787-833`.
- No test reads a real spec's content. `test/agc-adapters.test.mjs:969-976` asserts `research/` has tracked
  files, so emptying `research/` fails it.
- Prose references to specs: test 695 (257 files), tools 68, docs 38, scripts 30, gates 29, bin 17,
  prompts 9, schema 6, lib 5, index.ts 2, content 1, templates 0. Pointer comments: 833 of 1022 code/test lines;
  most-targeted `e260*-comment-rationale` / `e260c-bin-scripts` / `e260a`/`e260b` rationale files.
- Shipped to adopters: `content/skill-release-engineer.md:108` → `specs/release-sop-history.md` (pinned by
  `test/e394-release-sop.test.mjs:306-308`, `test/feature-lease.test.mjs:1366-1371`);
  `content/constitution-rationale.md:12-13`, `content/skill-design-auditor.md:55,62`, `content/skill-pm.md:104`
  → `research/*` (pinned by `test/e439-rationale-fenced-stories.test.mjs:43-49`).
- 194 specs are unreferenced (101 nowhere, 93 only in CHANGELOG / backlog / tickets / discussions).
- `research/<topic>.md` and `design/<feature>.md` remain role outputs adopters produce
  (`content/skill-researcher.md:10`, `content/skill-design-auditor.md:10`); this cleanup touches only this
  repo's files, not those rules.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-14 | Q1 — goal of C | Yes. Every existing spec on `main` is deleted, except a file something still reads at build, test or run time, which moves to `docs/` with its references retargeted. Old content stays reachable with `git show <commit>:specs/<file>`. | — |
| R2 | 2026-12-14 | Q2 — scope | Yes. C and D are cut in this session. D covers only `research/`; `design/` has no tracked file (`git ls-files design` empty), so nothing to do there. | — |
| R3 | 2026-12-14 | Q3 — leftovers | Yes. Not doing: `prd_path` (its reader checks existence, `prompts/build.ts:333`), the `archive/` / `abandoned/` folders (none exist), the task-list drift (report-only). | — |
| R4 | 2026-12-14 | (human, unprompted) — `research/` | `research/` is emptied as well: all 20 tracked files are deleted, under R1's exception rule. | — |
| R5 | 2026-12-14 | Q4 — the 833 code/test comment lines pointing at specs | Yes. Not changed in this cleanup; left to topic E (are code comments useful to agents), which decides delete or rewrite. Until then they point at deleted files. | — |
| R6 | 2026-12-14 | Q5 — pointers in shipped content and a user-visible message | Yes. Delete the pointers at `content/skill-release-engineer.md:108`, `content/constitution-rationale.md:12-13`, `content/skill-design-auditor.md:27,55,62`, `content/skill-pm.md:104` and the `research/xenova-reachability.md` mention in `tools/registry.ts:676`, moving the tests that pin them. | — |
| R7 | 2026-12-14 | Q7 — `test/agc-adapters.test.mjs` E104(ii) (`:955-985`, this repo's own `research/` has zero tracked binaries) | Yes. Delete that test. E104(i) (`:905-952`, fixture repo) and the `agc check` research-binary advisory (`bin/agc-init.mjs:1010,1032`) stay. | — |
| R8 | 2026-12-14 | Q8 — ticket size | Yes. The bulk delete (483 specs + 20 research files, one `git rm`) is one ticket, exempt from the five-file task size, with the reason stated on the ticket. R6's content, test and `tools/registry.ts` edits are a separate ticket. | — |
| R9 | 2026-12-14 | Q6a — dated historical docs that cite specs | Delete them (human: no longer of use): `docs/v4.0.0-new-tickets.md`, `docs/v4.0.0-execution-plan.md`, `docs/prompt-audit-2026-11-18.md`, `docs/prompt-audit-2026-11-18.diff`, `docs/agc-feedback-2026-09-08.md`, `docs/integrator-session-per-wave-2026-10-07.md`, `docs/integrator-revision-2026-10-08.md`, `docs/discussion-2026-11-10-gate-retro-and-full-auto.md`. Spec-workshop's recommendation (leave unchanged) was not taken. | — |
| R10 | 2026-12-14 | Q6b — agent-map Instances | Yes. `docs/agent-map.md:138` → `git show 8b5ab4ed:specs/e552-resume-ruled-ticket.md`, `:139` → `git show 6dc9abe9:specs/e560-agent-map-content.md`, `:140` → `git show 8f308947:specs/e443b-lane-launcher-architecture.md` (R5's form, as at `:130`). Placeholders such as `specs/<feature>.md` stay. | — |
| R11 | 2026-12-14 | Q6c — pointer sentences in current docs | Yes. Delete the spec pointers at `docs/architecture.md:254,285`, `docs/qa-flow-enforcement-architecture.md:5,193,588,749`, `docs/schema-versions.md:4-5`. | — |
| R12 | 2026-12-14 | Q9 — `docs/v4.0.0-new-tickets.md` is read by `scripts/check-bookkeeping.mjs:38,438` (check 3; missing file = exit 2, release step 7c stops) | Yes. Remove check (3) and its test fixtures (`test/e299-check-bookkeeping.test.mjs`, `test/e158-range-subject.test.mjs:127`, `test/e549-cite-prs-remove-reports.test.mjs:44`) together with the file. | — |
| R13 | 2026-12-14 | Q10 — root `NEW-TICKETS.md` (retired 2026-09-28) | Yes. Delete it and the two rules about it at `docs/lane-protocol-addendum.md:28,38`. `content/coord-03-core-fallback.md:57` is generic adopter text, out of scope. | — |

2026-12-14: the human confirmed that the rulings taken as recommended (R1–R3, R5–R8, R10–R13) are their own decisions.

## Corrections

- 2026-12-14: R6 also covers `content/skill-design-auditor.md:27`, a third `research/` citation the survey missed (`git grep -n -o "research/[A-Za-z0-9._-]*\.md" -- content`); same class, same ruling.
- 2026-12-14: R11 does not cover `docs/architecture.md:280`: there `specs/PRD.md` is a path the server probes (`prompts/build.ts:326`), not a pointer. It was listed in Q6c by mistake.

## Open questions

None.


## Tickets

- E586 — bulk delete of specs, research, the R9 docs and `NEW-TICKETS.md`, with the checks that read them (R1, R2, R4, R7, R8, R9, R12, R13).
- E587 — shipped content and the embedding-model error stop pointing at specs and research files (R6).
- E588 — current docs point at old specs through `git show` or not at all (R10, R11).

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E587 | — |
| 1 | E588 | — |
| 2 | E586 | E588 |

## Ticket review

- 2026-12-14, round 1, subagent: 7 challenges. #1 (blocking: E586's deletion fails `check:agent-map` on `docs/agent-map.md:138` while E588 has not merged) fixed by E586 depending on E588 (wave 2) and an S8 `check:agent-map` line; #2 refuted by the reviewer; #3 fixed by E586 S7 and an exact removal list; #4 fixed by notes in E587 and E588 (E584 shares `docs/agent-map.md`; the registry message is not a map source); #5 fixed by E587 removing the `§四#` section references and S3 checking them; #6 fixed in R7's citation; #7 fixed by rewording E587 S4 to what its command reads.
- 2026-12-14, round 2, subagent: all 7 round-1 challenges fixed or refuted; 2 new advice items. #8 (E586 S7 checks only that some manifest remains) accepted as is: every manifest at `daa628f2` is removed, so what remains is newer. #9 fixed: E588 S1 also checks no bare `specs/…:N` citation stays on lines 138–140. Reviewer replied `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-14 | human | Approved R1–R13, tickets E586–E588 and the wave table (wave 1: E587, E588; wave 2: E586 after E588) | this session |
