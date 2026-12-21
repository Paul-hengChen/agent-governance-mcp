# Repository-wide comment cleanup

Spec-workshop run, 2026-12-21. Source: the human's request in this session — the "separate run" that ruling R8 of
`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md` left for a repository-wide cleanup (that run
scoped only `tools/transitions.ts`, E633, R9: delete every comment except directives a tool reads, because humans
no longer read comments). Also takes backlog E634 (`docs/backlog.md:764`).

## Survey (main @ `7f9c2ce7`)

State of the related tickets: E631–E633 and E635–E642 are all `status: not started`; `git worktree list` shows only
the primary checkout; no fan-out manifest names them. E633 has no lane result yet.

Inventory (read-only subagent, TypeScript AST, scripts in the session scratchpad):

- 127 source files (`*.ts` outside `dist/`, `test/`, `.d.ts`; `bin/*.mjs`; `scripts/*.mjs`): 39,168 non-blank lines,
  8,515 comment-only lines (21.7%), 213 code lines with a trailing comment. Largest: `bin/agc-init.mjs` 1,049+41,
  `tools/fanout-manifest.ts` 734+5, `tools/handoff-orchestrator.ts` 412, `tools/handoff-write.ts` 305,
  `tools/handoff-parse.ts` 274, `tools/lane-status.ts` 273, `tools/config.ts` 258, `tools/registry.ts` 241.
- Outside that set: `.claude/skills/agc-release-engineer/scripts/` 3 files, 357 comment lines;
  `.current/history/2026-0{9,10}/*/` 18 old proof scripts, 179 comment lines.
- Comments a tool reads: only the 27 shebangs (`index.ts:1`, emitted to `dist/index.js:1`, the
  `agent-governance-mcp` bin; `bin/*.mjs:1`; 23 scripts). No `@ts-*`, `/// <reference`, `eslint-*`, coverage,
  license or `__PURE__` comment exists. No non-test code parses a comment.
- `gates/registry.ts:68-93` (errorCode → doc-file mapping) is parsed by tests only:
  `test/error-code-contract.test.mjs:545` checks that each code's listed files equal exactly the `content/*.md`
  files that quote it (`:218` keeps a weaker "quoted somewhere" check); `:583` pins count phrases in comments
  (`gates/registry.ts:97, 103, 168, 212, 526, 566-569`), whose numbers `:125-127` already pin.
- Exported JSDoc: 1,387 lines in 397 blocks. `package.json:6` has `main: dist/index.js` and no `exports`, `types` or
  `files`; `dist/index.js` starts the server. No consumer outside this repository sees the `.d.ts` doc comments.
- Change history: 856 comment lines match a ticket id, version tag, history wording or `specs/` citation
  (precision about 85% / 95% / 50%); ~163 citations of 63 paths that do not exist, mostly `specs/e260c-bin-scripts.md`
  ×34, `specs/e260b-rationale.md` ×24, `specs/e260a-tools-a-h-rationale.md` ×18 (`git ls-files specs` → 1 file).
- `tsconfig.json` sets no `removeComments`; `declaration`, `declarationMap`, `sourceMap` are on; 396 `dist/` files
  are committed. Every `.ts` deletion rewrites its `.js`, `.js.map`, `.d.ts`, `.d.ts.map`.

Trial (read-only subagent, scratch copies of `7f9c2ce7`): every comment removed with the TypeScript scanner, shebangs
kept — 7,205 comments, 8,722 lines. `tsc --removeComments` output of both copies is byte-identical, and the token
streams of all 127 files are identical. Suite: base 5,272 tests, 0 fail; stripped 31 failing tests in 24 files.
Covered by tickets already cut: E633 (`docs/tickets/E633.md:31-33`), E638–E642 (stale test audit ruling 7,
`docs/discussions/2026-12-03-stale-test-audit.md:608`). Not covered by any ticket:

| test | what it reads |
|---|---|
| `test/e513-trial.test.mjs:250, 253` (S8) | the usage-line comments `bin/agc-init.mjs:12-13` |
| `test/error-code-contract.test.mjs:545` (+`:553, 555`) | the mapping comment `gates/registry.ts:68-93` |
| `test/error-code-contract.test.mjs:583` (+`:585` negative) | count phrases in `gates/registry.ts` comments |
| `test/e408-core-task-alias-tail.test.mjs:99-100` | negative checks on `tools/role.ts` comments; pass vacuously after deletion |

Checks: `check:agent-map` fails on the stripped copy — 22 of the 126 citations of stripped files in
`docs/agent-map.md` point past the end of the file (e.g. `tools/registry.ts:1237`, `bin/agc-init.mjs:4658`); the
other 104 silently point at the wrong line (`scripts/check-agent-map.mjs:112-115` checks only end of file).
`check:agent-map` runs in `pretest` (`package.json:24`) and CI (`.github/workflows/ci.yml:42`). Other living citations:
`docs/dependency-advisories.md` 7. `content/`, `templates/`, `.claude/skills/`, `CLAUDE.md`, `CONTRIBUTING.md`,
`README*`: none. `check:md-tables` already fails at base (E632 L12).

Comment scanner of `agc check` (`tools/comment-scan.ts`): long block > 7 lines and ratio > 30% in files of ≥ 50
non-blank lines (`:16-23`, `:106-113`); scans only lines added since the merge-base with upstream / `origin/main`
(`:227-257`); advisory only (`bin/agc-init.mjs:1337-1361`, exit code depends only on adapter stamps); no config
keys (`docs/config.md:242`); runs nowhere else (not CI, not a gate); ships to adopters and scans their diff
(`docs/install.md:161`, `content/skill-code-reviewer.md:77`). A whole-file mode would reuse `AddedLines = "all"`
(`:38`, `:104`).

Constitution §6 Comment discipline (`content/const-15-core-tail.md:31-36`) is a `core` segment
(`prompts/constitution-manifest.ts:33`). Editing it moves `test/e258a-comment-rule.test.mjs` (clauses, ≤ 6 lines),
11 of 12 compose goldens in `test/fixtures/compose-golden/`, and four zero-headroom caps in
`test/context-budget.test.mjs` (`:215`, `:649`, `:708`, `:1058`); `tools/comment-scan.ts:56-58` and
`test/e566-comment-scan-advice.test.mjs:23-29` quote it. The role guides `.claude/skills/agc-*` say nothing about
comments.

Budget: `content/const-01-core-head.md:18` — `task_size` ≤ 5 files / 300 lines per sr-engineer task. Precedent:
build output is not counted (`docs/tickets/E636.md:6` lists 2 source files and 8 `dist/` files).

Overlap with pending tickets: `docs/agent-map.md` (E631, E633, E637); sources edited by E632
(`bin/agent-governance-usage-hook.mjs`), E633 (`tools/transitions.ts`), E635 (`tools/lane-migrate.ts`,
`tasks-lane-migrate.ts`, `lane-paths.ts`, `config.ts`), E636 (`tools/comment-scan.ts`, `tools/ticket-file.ts`); the
test files of E638–E642.

Trial of the release scripts (read-only subagent, added after R1): every comment removed from the 3 files of
`.claude/skills/agc-release-engineer/scripts/` (357 comments, 367 lines; `release.mjs` 230, `verify-release.mjs` 124,
`gh-compat.mjs` 13), token streams unchanged; the 24 test files that load them pass with the same results as base
(394 tests, 0 fail). No negative assertion on their text becomes vacuous; nothing reads these comments at run time.

Earlier rule (found on the human's question): E258 (`docs/backlog.md:381`, v4.3.0) added constitution §6 Comment
discipline and the advisory `agc check` scan; E259 (`:382`) extended the scan to other languages; E260 (`:383`,
v4.4.1) trimmed the existing comments to that rule and moved the kept rationale to `specs/e260a-*`…`specs/e260i-*`,
since deleted — the source of the dead citations above. E260's human ruling D1 kept the `gates/registry.ts`
mapping table as the one block over 20 lines; E266 (`:389`), which proposed moving it into code, was closed
2026-11-09.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-21 | Q1 — Delete every comment in the 127 source files, exported `/** */` included, keeping only the 27 shebangs; also the 3 scripts in `.claude/skills/agc-release-engineer/scripts/`; leave `.current/history/` proof scripts and `test/` comments out of scope; the mapping comment `gates/registry.ts:68-93` goes to Q2? | Yes. | — |
| R2 | 2026-12-21 | Q2 — Delete the mapping comment `gates/registry.ts:68-93` with `test/error-code-contract.test.mjs:545` (exact file set) and `:583`/`:585` (count phrases); keep `:218`; do not move the mapping into code? | Yes. | E260 human ruling D1 (keep the table, `docs/backlog.md:383`); E266's closing reason (`:389`) no longer applies — added by R6 |
| R3 | 2026-12-21 | Q3 — Each deletion ticket re-points, in the same ticket, the citations of its own files in `docs/agent-map.md` and `docs/dependency-advisories.md`, mechanically from the `git diff -U0` hunks; a citation of a comment line moves to the code line its entry describes? | Yes. | — |
| R4 | 2026-12-21 | Q4 — Leave the shipped constitution §6 Comment discipline (`content/const-15-core-tail.md:31-36`) unchanged; "humans do not read comments" applies to this repository only, whose rule lives in a repository-local place (next batch)? | Yes (replaced by R5). | — |
| R5 | 2026-12-21 | Q4 (reopened after the human said why: humans no longer read comments, AI-written comments vary in form and accuracy, and agents should learn the code by reading it rather than be misled by comments) — Change constitution §6 Comment discipline (`content/const-15-core-tail.md:31-36`), shipped to every adopter, to: no comments, except directives a tool reads (shebang, compiler or linter directives, build tags), legally required license headers, and doc comments of an API published to outside consumers that a doc generator reads; a WHY the code cannot show becomes a test that fails when the constraint breaks, else goes to the commit message; the `agc check` scan flags every added comment outside the exceptions (advisory), and code-reviewer sends each back; the shipped-rule change is its own ticket? | Yes. | R4 |
| R6 | 2026-12-21 | Q9 — R2's replaces column names E260 human ruling D1 (`docs/backlog.md:383`) and that E266's closing reason (`:389`) no longer applies? | Yes. | — |
| R7 | 2026-12-21 | Q7 — Delete `test/e513-trial.test.mjs:250,253` (S8) and `test/e408-core-task-alias-tail.test.mjs:99-100`, each in the ticket that deletes the comment it reads? | Yes. | — |
| R8 | 2026-12-21 | Q8 — Cut by source file: ≤ 5 files (source, docs and tests counted, `dist/` not) and ≤ 300 deleted lines per ticket; a file over 300 comment lines split by line range into consecutive tickets (`bin/agc-init.mjs` 4, `tools/fanout-manifest.ts` 3, `tools/handoff-orchestrator.ts` 2, `tools/handoff-write.ts` 2); tickets that edit the same source file or `docs/agent-map.md` never share a wave; every ticket waits for E633 and E635–E642 to merge; E634 is closed by the scripts tickets? | Yes. | — |
| R9 | 2026-12-21 | Q5 — Add `scripts/check-no-comments.mjs` (`npm run check:no-comments`): the TypeScript scanner over R1's scope fails on any comment other than a shebang; wired into `pretest` (`package.json:24`) and CI (`.github/workflows/ci.yml`) in the last wave, after every deletion has merged? | Yes. | — |
| R10 | 2026-12-21 | Q6 — One line in this repository's `CLAUDE.md` Dev workflow section naming `check:no-comments` and what `pretest` checks; the rule itself lives in §6 (R5), not repeated there? | Yes. | — |
| R11 | 2026-12-21 | Q10 — This repository's `test/` comments (442 files, about 10,515 comment lines, 9.0%, rough scanner count) get one backlog line, not cut, for a later run after E638–E642 merge; `check:no-comments` does not scan `test/` yet? | Yes. | — |
| R12 | 2026-12-21 | Q11 — The shipped `agc check` scan flags every added comment line except a line-1 shebang, a per-language directive list (`eslint-`, `@ts-`, `prettier-ignore`, `istanbul`/`c8`, `# type:`, `# noqa`, `# pylint:`, `//go:`, `//nolint`, `swiftlint:`, `#pragma`) and a top-of-file block holding `SPDX-License-Identifier`, `Copyright` or `License`; doc comments of an outside-facing API are flagged too and code-reviewer decides, recording why; the 30% ratio and 7-line block rules go? | Yes. | — |
| R13 | 2026-12-21 | Q12 — Cut as computed: 2 rule tickets, 1 tool ticket, 19 deletion tickets for the 39 files `docs/agent-map.md` or `docs/dependency-advisories.md` cite (one per wave), 23 for the rest, 1 closing ticket — 46 tickets, 21 waves? | Yes (counts corrected in review: now 49 tickets in 25 waves of this table, after `tools/registry.ts` and `tools/comment-langs.ts` were found missing). | — |
| R14 | 2026-12-21 | Q13 — `scripts/check-no-comments.mjs` is written in wave 1 but wired into `pretest` and CI only in the last wave (R9); it checks listed files for any comment but a shebang, and with `--same-code <base>` that each file's code tokens equal those at `<base>`; every deletion ticket verifies with it? | Yes. | — |
| R15 | 2026-12-21 | Q14 — E644 may list 7 files (the scanner and the six test files that pin its ratio and block rules), over R8's 5; E643's compose goldens and `test/fixtures/e606/expected-core.md` are expected output and not counted, like `dist/`? | Yes. | — |
| R16 | 2026-12-21 | Q15 — E646 gains a third mode, `--cites <base> <doc>`: the k-th citation of a file pairs with the k-th at `<base>`, each range end and list entry checked (a code-line citation names the line's new number, a comment- or blank-line citation now names a code line); and exit code 2 when it cannot run? | Yes. | — |
| R17 | 2026-12-21 | Q16 — Start order: E643 (§6 text) waits for no ticket and merges before E631–E642, so their lanes already read "no comments"; E631's `depends on` gains E643 (shared `test/context-budget.test.mjs` and `skill-coordinator-monolith.txt` golden); E644 waits only for E636; E645 for E631, E632, E644; the deletion tickets still wait for E633 and E635–E642? | Yes. | `docs/discussions/2026-12-21-token-brake-and-review-leftovers.md` wave table, for E631 only (it now waits for E643) |
| R18 | 2026-12-21 | Q17 — E646 adds a ratchet mode (a file of R1's scope that had no comment at `git merge-base HEAD origin/main`, or is new, must have none now) and wires it into `pretest`, waiting for E637 because it also edits `docs/agent-map.md`; E689 later swaps it for the full check and adds CI? | Yes. | R9, for when the first check joins `pretest` only |

## Tickets

| ticket | scope | rulings |
|---|---|---|
| `docs/tickets/E643.md` | constitution §6 says no comments, with the three exceptions; code-reviewer step 5d sends added comments back | R5, R12 |
| `docs/tickets/E644.md` | the `agc check` scan flags every added comment outside the exceptions; ratio and block rules go | R5, R12 |
| `docs/tickets/E645.md` | `docs/install.md`, `docs/config.md`, `CONTRIBUTING.md` describe the new scan | R12 |
| `docs/tickets/E646.md` | `scripts/check-no-comments.mjs`: find comments, `--same-code`, `--cites`, `--ratchet`; the ratchet joins `pretest` | R3, R9, R14, R16, R18 |
| `docs/tickets/E647.md`–`E665.md`, `E690.md` | delete the comments of the 38 files the two docs cite (the 39th, `tools/transitions.ts`, is E633's), re-point their citations; one per wave | R1–R3, R7, R8, R13 |
| `docs/tickets/E666.md`–`E688.md` | delete the comments of the other source files and the release scripts | R1, R8, R13 |
| `docs/tickets/E689.md` | `check:no-comments` replaces the ratchet in `pretest` and joins CI; the agent map names it | R9, R18 |
| `docs/tickets/E692.md` | `CLAUDE.md` names `check:no-comments`; no longer calls the scan a length scan | R10 |

Every in-scope file (R1: 130 files) is in exactly one ticket's allowed paths, except `tools/transitions.ts` (E633).
Backlog line only: E691 (this repository's `test/` comments, R11). E634 is closed by E683, E684 and E686, which
delete its ten `specs/e260c-bin-scripts.md` citations in `scripts/` (E647 deletes the others, in `bin/agc-init.mjs`).

Deletion tickets (targets, about how many lines, whether they edit the cited docs). A target `<path>#<from>..<to>` is
the part of the file between two top-level declarations (E646):

| ticket | targets | lines | cites |
|---|---|---|---|
| E647 | `bin/agc-init.mjs#..isSafelyLinkedOutside` | ~270 | yes |
| E648 | `bin/agc-init.mjs#isSafelyLinkedOutside..runFeatureReseed` | ~293 | yes |
| E649 | `bin/agc-init.mjs#runFeatureReseed..executeFindingsPreserve` | ~270 | yes |
| E650 | `bin/agc-init.mjs#executeFindingsPreserve..`, `tools/metrics.ts` | ~284 | yes |
| E651 | `tools/fanout-manifest.ts#..PATH_START` | ~253 | yes |
| E652 | `tools/fanout-manifest.ts#PATH_START..ownedLine`, `tools/exemptions.ts` | ~277 | yes |
| E653 | `tools/fanout-manifest.ts#ownedLine..`, `tools/dispatch-log.ts`, `tools/usage-accounting.ts` | ~279 | yes |
| E654 | `tools/handoff-orchestrator.ts#..ALL_AGENT_NAMES` | ~254 | yes |
| E655 | `tools/handoff-orchestrator.ts#ALL_AGENT_NAMES..`, `tools/telemetry.ts`, `scripts/batch-summary.mjs`, `scripts/check-scenario-tests.mjs` | ~193 | yes |
| E656 | `gates/registry.ts`, `tools/role.ts` | ~151 | yes |
| E657 | `tools/handoff-parse.ts` | ~275 | yes |
| E658 | `tools/rag.ts`, `tools/storage-sqlite.ts`, `tools/drift.ts` | ~275 | yes |
| E659 | `tools/config.ts`, `tools/tasks.ts` | ~278 | yes |
| E660 | `tools/lane-launch.ts`, `tools/lane-registry.ts` | ~285 | yes |
| E661 | `gates/visual.ts`, `gates/ac-execution.ts`, `gates/code-review.ts`, `gates/feature-lease.ts` | ~287 | yes |
| E662 | `tools/lane-paths.ts`, `tools/handoff-types.ts` | ~294 | yes |
| E663 | `prompts/build.ts`, `tools/conductor.ts`, `scripts/check-agent-map.mjs` | ~285 | yes |
| E664 | `gates/qa-review.ts`, `tools/gate-stats.ts`, `index.ts`, `tools/fanout-waves.ts` | ~264 | yes |
| E665 | `gates/expected-red.ts`, `gates/open-tasks.ts`, `guards/session.ts`, `bin/agent-governance-usage-hook.mjs` | ~114 | yes |
| E666 | `tools/handoff-write.ts#..writeHandoffState` | ~289 | — |
| E667 | `tools/handoff-write.ts#writeHandoffState..`, `tools/tasks-file.ts`, `tools/evidence-lookup.ts`, `tools/stale-notify.ts`, `tools/storage.ts` | ~295 | — |
| E668 | `tools/lane-status.ts`, `tools/rag-coalesce.ts` | ~293 | — |
| E669 | `tools/lane-ticket-allocation.ts`, `tools/join-precondition.ts`, `tools/handoff.ts` | ~291 | — |
| E670 | `tools/tasks-lane-migrate.ts`, `tools/lane-migrate.ts` | ~290 | — |
| E671 | `tools/fanout-handoff.ts`, `tools/evidence-file.ts`, `tools/skill-frontmatter.ts` | ~275 | — |
| E672 | `tools/feature-rollup.ts`, `tools/merge-invariants.ts`, `tools/hygiene-scan.ts` | ~294 | — |
| E673 | `tools/ticket-file.ts`, `tools/trial.ts`, `tools/pr-host.ts`, `tools/sync.ts`, `transport/http.ts` | ~130 | — |
| E674 | `schema/migrations-handoff.ts`, `schema/migrations-sqlite.ts`, `schema/migrations-tasks.ts`, `schema/versions.ts`, `schema/migrations-config.ts` | ~178 | — |
| E675 | `lib/render-boundary.ts`, `lib/tsconfig-source-dirs.ts`, `lib/watermark-check.ts`, `guards/file-lock.ts`, `bin/agent-governance-context.mjs` | ~163 | — |
| E676 | `gates/cut-approval.ts`, `gates/evidence-schema.ts`, `gates/external-refs.ts`, `gates/lease-override.ts`, `gates/pipeline.ts` | ~81 | — |
| E677 | `prompts/constitution-manifest.ts`, `prompts/partials-manifest.ts`, `prompts/role-guide.ts`, `prompts/skill-manifest.ts`, `prompts/text-transforms.ts` | ~97 | — |
| E678 | `prompts/install-root.ts`, `prompts/architect.ts`, `prompts/code-reviewer.ts`, `prompts/conductor.ts`, `prompts/coordinator-lite.ts` | ~17 | — |
| E679 | `prompts/coordinator.ts`, `prompts/integrator.ts`, `prompts/pm.ts`, `prompts/qa-engineer.ts`, `prompts/spec-workshop.ts` | ~12 | — |
| E680 | `prompts/sr-engineer.ts`, `prompts/ticket-reviewer.ts`, `gates/scope-decision.ts`, `tools/comment-lang-c.ts`, `tools/comment-lang-hash.ts` | ~20 | — |
| E681 | `tools/comment-lang-js.ts`, `tools/comment-lang-nested.ts`, `tools/comment-lex.ts`, `tools/comment-python.ts`, `tools/comment-tags.ts` | ~21 | — |
| E682 | `tools/comment-types.ts`, `scripts/smoke-rag.mjs`, `scripts/conductor.mjs`, `scripts/check-tickets.mjs`, `scripts/feature-rollup.mjs` | ~23 | — |
| E683 | `scripts/check-md-tables.mjs`, `scripts/mailbox-watch.mjs`, `scripts/check-bookkeeping.mjs`, `scripts/check-doc-reads.mjs` | ~278 | — |
| E684 | `scripts/test-lock.mjs`, `scripts/capture-constitution-golden.mjs`, `scripts/measure-context-cost.mjs`, `scripts/check-transitions-sync.mjs`, `scripts/smoke-qa-flow.mjs` | ~218 | — |
| E685 | `scripts/agent-map.mjs`, `scripts/check-version.mjs`, `scripts/summarize-metrics.mjs`, `scripts/scenario-results-node.mjs`, `scripts/fanout.mjs` | ~87 | — |
| E686 | `scripts/join-precondition.mjs`, `scripts/lane-launch.mjs`, `scripts/lane-status.mjs`, `scripts/merge-invariants.mjs`, `.claude/skills/agc-release-engineer/scripts/gh-compat.mjs` | ~41 | — |
| E687 | `.claude/skills/agc-release-engineer/scripts/release.mjs` | ~230 | — |
| E688 | `.claude/skills/agc-release-engineer/scripts/verify-release.mjs`, `tools/comment-langs.ts` | ~128 | — |
| E690 | `tools/registry.ts` | ~246 | yes |

Facts found while cutting:

- E643's goldens (`test/fixtures/compose-golden/*.txt`) and `test/fixtures/e606/expected-core.md` are expected
  output under `test/fixtures/`, not counted toward R8's 5 files, like `dist/`.
- `test/e558-wiring.test.mjs:21-30` pins `pretest` exactly and the last CI step; it is in E646's and E689's allowed
  paths; `test/e427-ci-wiring.test.mjs:64-71` allows one step after "Check ticket scenario tests", so it is in
  E689's too, and the `CLAUDE.md` line (R10) moved to E692 to keep E689 at 5 files. `docs/agent-map.md:173, 185` cite `package.json` lines and say what `pretest` runs, so both edit the map.
- Earlier precedent: E629 (`specs/fanout-e624-e629.md`) re-pointed all agent-map citations in one closing lane;
  R3 chose per-ticket re-pointing instead, because deletions push 22 citations past the end of their files and
  `pretest` fails in every lane until they are re-pointed.

## Start order across the three records

| step | tickets | waits for |
|---|---|---|
| 1 | E643; E632, E635, E636, E638, E639, E640, E641 | — |
| 2 | E631, E644 | E643; E636 |
| 3 | E633, E645 | E631, E632; E631, E632, E644 |
| 4 | E637, E642 | E633 |
| 5 | E646 | E637 |
| 6–26 | E647–E688 and E690 (waves 4–23 below), then E689 (wave 24), then E692 (wave 25) | E633, E635–E642, E646, and the chain below |

R17 changes one row of another record's plan: E631 (`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md`,
wave 1) now waits for E643; `docs/tickets/E631.md` carries the dependency and a dated note.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E643 | — |
| 2 | E644 | — |
| 3 | E645 | E644 |
| 3 | E646 | — |
| 4 | E647 | E646 |
| 4 | E666 | E646 |
| 4 | E668 | E646 |
| 4 | E669 | E646 |
| 4 | E683 | E646 |
| 4 | E688 | E646, E644 |
| 5 | E648 | E646, E647 |
| 5 | E667 | E646, E666 |
| 5 | E670 | E646 |
| 5 | E671 | E646 |
| 5 | E672 | E646 |
| 5 | E684 | E646 |
| 6 | E649 | E646, E648 |
| 6 | E673 | E646 |
| 6 | E674 | E646 |
| 6 | E675 | E646 |
| 6 | E685 | E646 |
| 7 | E650 | E646, E649 |
| 7 | E676 | E646 |
| 7 | E677 | E646 |
| 7 | E678 | E646 |
| 7 | E686 | E646 |
| 8 | E651 | E646, E650 |
| 8 | E679 | E646 |
| 8 | E680 | E646, E644 |
| 8 | E681 | E646, E644 |
| 8 | E682 | E646, E644 |
| 8 | E687 | E646 |
| 9 | E652 | E646, E651 |
| 10 | E653 | E646, E652 |
| 11 | E654 | E646, E653 |
| 12 | E655 | E646, E654 |
| 13 | E656 | E646, E655 |
| 14 | E657 | E646, E656 |
| 15 | E658 | E646, E657 |
| 16 | E659 | E646, E658 |
| 17 | E660 | E646, E659 |
| 18 | E661 | E646, E660 |
| 19 | E662 | E646, E661 |
| 20 | E663 | E646, E662 |
| 21 | E664 | E646, E663 |
| 22 | E665 | E646, E664 |
| 23 | E690 | E646, E665 |
| 24 | E689 | E643, E644, E645, E646, E647, E648, E649, E650, E651, E652, E653, E654, E655, E656, E657, E658, E659, E660, E661, E662, E663, E664, E665, E666, E667, E668, E669, E670, E671, E672, E673, E674, E675, E676, E677, E678, E679, E680, E681, E682, E683, E684, E685, E686, E687, E688, E690 |
| 25 | E692 | E689 |

Dependencies on tickets of the other two records (E631–E642) are in the ticket files' `depends on`, not in this
table: `fanout.mjs waves` accepts only dependencies within one table. Wave 1 (E643) starts at once; wave 2 (E644)
after E636; wave 3 (E645, E646) after E631, E632 and E637; waves 4–23 after E633 and E635–E642. Waves 4–23 each
hold one ticket that edits `docs/agent-map.md` (E647–E665, then E690, chained); the other deletion tickets fill
waves 4–8. Same-wave allowed paths are disjoint (trial manifest: `fanout.mjs validate` and `fanout.mjs waves` exit 0;
scratch work, not committed).

## Review

2026-12-21, ticket-reviewer as a subagent, 5 rounds, 24 challenges (8 blocking, 16 advice); the two that touched
rulings went to the human (R15: E644's 7 files; R16: `--cites`), every other was closed by a fix in the files:
`tools/registry.ts` and `tools/comment-langs.ts` had no ticket (E690 added, E688 widened); E644 lacked
`test/e259-comment-scan-brace.test.mjs`; E643 lacked the `test/e556-fields-schema.test.mjs:311` byte cap; E689 S3
could pass when the script could not run (exit codes 0/1/2); E689 broke `test/e427-ci-wiring.test.mjs:64-71`
(test added, the `CLAUDE.md` line moved to E692); E692 moved three `CLAUDE.md` citations of the map (map added,
`--cites` covers any changed file); E689 left the map's CI entry stale (`:183`; `--cites` allows a range to widen
over appended lines and reports a changed citation count). Advice adopted: declaration boundaries, the ratchet's
base-ref fallback and no-git exit 0, cwd repository, grep commands for E647/E656 S4, named re-baseline tests in
E643, E631's note on the moved cap, bookkeeping fixes. Round 5: `close`.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-21 | human | Rulings R1–R18 (every recommendation accepted unchanged; the human was asked to confirm the rulings are theirs), ticket files E643–E690 and E692, the dependency and dated note added to E631, backlog lines E643–E692 (E691 not cut) and the E634 fold note, and the wave table (25 waves) with the start order across the three records | this spec-workshop session ("approve") |
