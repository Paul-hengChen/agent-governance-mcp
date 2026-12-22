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
| R19 | 2026-12-21 | Q19 (after approval, before fan-out) — The conductor opens one record and `fanout.mjs waves` reads its single wave table, while E631–E642 sit in two other records' tables and interlock with this one (E631 waits for E643, E644 for E636, E646 for E637). Replace this record's wave table with one table of all 60 tickets (E631–E633, E635–E642, E643–E690, E692) in 27 waves following R17's start order, and note in the other two records that their tables are superseded, so one conductor run takes all three? | Yes. | this record's 25-wave table; the wave tables of `docs/discussions/2026-12-21-token-brake-and-review-leftovers.md` and `docs/discussions/2026-12-03-stale-test-audit.md` |
| R20 | 2026-12-22 | Q20 (before wave 2 starts) — E644 S5 verifies with `scripts/check-no-comments.mjs`, which E646 creates in wave 5, while E644 runs in wave 2 and waits only for E636 (R17). Change S5's command to one that runs in wave 2 (the TypeScript parser in one `node -e` line; it lists the 12 comment lines of today's `tools/comment-scan.ts` and exits 0 on a file without comments), keeping the waves as they are? | Yes. | R14, for E644 S5 only |
| R21 | 2026-12-22 | Q21 — The scan's lexers class a line that holds code and a comment as code in all 11 languages (`foo(); // why`; tried with `analyzeText`), so R12's "every added comment line" does not reach a trailing comment. E644 leaves the lexers alone and states this limit in the ticket? | Yes. | R12, for a comment on a line that also holds code only |
| R22 | 2026-12-22 | Q22 (check of the 52 open tickets, after wave 2 started) — `scripts/check-scenario-tests.mjs` matches the test titles that done tickets name, and code-reviewer needs it to exit 0 before PASS (R19 and R20 of `docs/discussions/2026-12-03-stale-test-audit.md`). E656 deletes the test E606 S9 names; E647 makes the title E513 S8 names untrue; E689 changes the `pretest` test E646 S7 will name; E633 S3 (`automated test`) could name a test that E642 retitles one wave later. Give E647, E656 and E689 the done ticket's file (E513, E606, E646) and verify E633 S3 with a command? | Yes. | — |
| R23 | 2026-12-22 | Q23 — `docs/agent-map.md` cites `docs/install.md:265` and `:380-382`, below the scan paragraph E645 rewrites at `:161`; in wave 3 E633 owns the map, so E645 cannot re-point them. E645 keeps the paragraph on one line? | Yes. | — |
| R24 | 2026-12-22 | Q24 (wave 4 running; the human asked whether the agent map could change once, in a last ticket, instead of in every wave) — Merge the 43 deletion tickets (E647–E688, E690) into one ticket: a script deletes every comment at once and the same ticket re-points `docs/agent-map.md`, so the map changes once? Moving only the map edits to a last ticket does not work as it stands: with the comments gone, 22 citations of the map point past the end of their file, and `check:agent-map` fails in `pretest` (`package.json:24`) and CI (`.github/workflows/ci.yml:42`). The cost: nobody reads the large diff line by line; the judge relies on the script checks and the full suite. | Yes. | R8 (its 5 files and 300 lines, for this ticket only) and R13, for the deletion tickets; R19, for waves 6–25 |
| R25 | 2026-12-22 | Q25 — Fold E689 (`pretest` and CI run the full comment check) and E692 (the `CLAUDE.md` line) into the merged ticket too? Both edit `docs/agent-map.md` again (`docs/tickets/E689.md:6`, `docs/tickets/E692.md:6`); folded in, the map changes once and the run ends with wave 6. The cost: about 15 files edited by hand in one ticket. | Yes. | R8's 5-file limit that put the `CLAUDE.md` line in its own ticket; R19, for waves 26–27 |
| R26 | 2026-12-22 | Q26 — The ticket that switches `pretest` to the full check also deletes the `--ratchet` mode of `scripts/check-no-comments.mjs` and its test? The ratchet guarded clean files during the 20 deletion waves; after the switch only its own test calls it, the case E635 and E636 deleted. E646 still builds it: wave 4 is about to merge, too late to change E646 first. | Yes. | R18, for the ratchet after the full check joins `pretest` |
| R27 | 2026-12-22 | Q27 — Delete the ticket files that are folded in (E648–E688, E690, and by R25 E689 and E692) and mark their backlog rows "Covered by E647", as E570 and E571 are (`docs/backlog.md:700-701`)? Their text stays readable in git history (`git show 463161f7:docs/tickets/E648.md`). | Yes. | — |
| R28 | 2026-12-22 | Q28 (ticket-reviewer found that E647 credited R24 with an exemption it does not state) — One task is at most 5 files and 300 lines (`content/const-01-core-head.md:18`), and sr-engineer must stop on a larger one (`content/skill-sr-engineer.md:11`); E647's script changes 128 files and deletes about 8,800 lines at once. For E647 only, the lines the script deletes and `dist/` do not count toward that limit, while the files edited by hand do? | Yes. | — (an exception to the constitution's `task_size` budget, for E647 only) |
| R29 | 2026-12-22 | Q29 (open question of the wave 5 integrator) — E646's scenario S15, added while it was built, greps `docs/agent-map.md` for `check-no-comments.mjs --ratchet`; that command stops holding once E647 deletes the ratchet. Leave the line in the done ticket as history and E647 as it is? No check reads it: `scripts/check-scenario-tests.mjs:163` looks at `test` lines only. | Yes. | — |

## Tickets

| ticket | scope | rulings |
|---|---|---|
| `docs/tickets/E643.md` | constitution §6 says no comments, with the three exceptions; code-reviewer step 5d sends added comments back | R5, R12 |
| `docs/tickets/E644.md` | the `agc check` scan flags every added comment outside the exceptions; ratio and block rules go | R5, R12, R20, R21 |
| `docs/tickets/E645.md` | `docs/install.md`, `docs/config.md`, `CONTRIBUTING.md` describe the new scan | R12, R21, R23 |
| `docs/tickets/E646.md` | `scripts/check-no-comments.mjs`: find comments, `--same-code`, `--cites`, `--ratchet`; the ratchet joins `pretest` | R3, R9, R14, R16, R18 |
| `docs/tickets/E647.md` | a script deletes every comment of the source files, the two docs' citations follow, `check:no-comments` replaces the ratchet in `pretest` and joins CI, `CLAUDE.md` names it; replaces the first cut's 43 deletion tickets, E689 and E692 | R1–R3, R7, R9, R10, R14, R22, R24–R28 |

E647's allowed paths cover all 130 in-scope files (R1); `tools/transitions.ts` (E633) and `tools/comment-scan.ts` (E644)
are already clean. Backlog line only: E691 (this repository's `test/` comments, R11). E634 is closed by E647, which
deletes its ten `specs/e260c-bin-scripts.md` citations in `scripts/`. The first cut's per-ticket table and the folded
ticket files are in git history (`git show 463161f7:docs/discussions/2026-12-21-repo-comment-cleanup.md`).

Facts found while cutting:

- E643's goldens (`test/fixtures/compose-golden/*.txt`) and `test/fixtures/e606/expected-core.md` are expected
  output under `test/fixtures/`, not counted toward R8's 5 files, like `dist/`.
- `test/e558-wiring.test.mjs:21-30` pins `pretest` exactly and the last CI step; it is in E646's and E647's allowed
  paths; `test/e427-ci-wiring.test.mjs:64-71` allows one step after "Check ticket scenario tests", so it is in E647's
  too. `docs/agent-map.md:173, 185` cite `package.json` lines and say what `pretest` runs, so both edit the map.
- Earlier precedent: E629 (`specs/fanout-e624-e629.md`) re-pointed all agent-map citations in one closing lane;
  R3 chose per-ticket re-pointing instead, because deletions push 22 citations past the end of their files and
  `pretest` fails in every lane until they are re-pointed. R24 keeps that: the one ticket deletes and re-points.
- Full suite on the stripped copy of `463161f7` (5,144 tests): 7 fail. Four are in `test/e431-test-first-server-path.test.mjs`
  and `test/e462-stale-comments-wording.test.mjs` and pass with E642's version of those files; the other three are the
  `test/e513-trial.test.mjs` and `test/error-code-contract.test.mjs` tests that E647 changes.
- Simulated `package.json`, `ci.yml` and `CLAUDE.md` edits (the 51 test files that name one of them, 969 tests): 2 fail, the
  two wiring tests E647 owns.
- `docs/gate-retro-procedure.md:102-105` points at the mapping comment of `gates/registry.ts` (R2); the first cut missed it,
  E647 owns it now.
- Trial for R24 (`463161f7`, scratch copies, nothing committed here): a script on the TypeScript parser changed 128 of the
  130 files in under a second, 7,320 comments and 8,796 lines gone; code tokens equal in all 130 files; the compiler's
  output for the 99 `.ts` files and the 31 `.mjs` files is the same with and without its remove-comments option, so none
  is left; `npx tsc` passes. Of the 133 citations of these files that `check:agent-map` reads in `docs/agent-map.md` (126)
  and `docs/dependency-advisories.md` (7), 12 do not move, 104 were re-pointed by a script and 17 named a comment or blank
  line; `check:agent-map` fails with 22 problems before the re-pointing and passes after it. Two more, `docs/agent-map.md:196`
  and the `:418` of `docs/dependency-advisories.md:83`, are in forms it does not read; E647 names them.
- Time, for the choice in R24: of the 14 lanes of waves 1–4, ten took 20 to 36 minutes from the first dispatch to the
  judge's last write, two took 56 and 71, and two waited overnight for a ruling; a wave adds about 17 minutes, and three
  lanes run at once (`tools/lane-launch.ts:25`). At 30 minutes a lane that is about 18 hours for waves 6–25 as first cut,
  about 10 with only the map edits moved to a last ticket, about 1 for one ticket.

## Start order across the three records

R19 merges the three records' tickets into the one wave table below, in R17's order: wave 1 E643 with E632,
E635, E636, E638–E641; wave 2 E631 (after E643) and E644 (after E636); wave 3 E633 and E645; wave 4 E637 and
E642; wave 5 E646; wave 6 E647, the last (R24, R25). `docs/tickets/E631.md` carries the dependency on E643 and a dated
note. E646 starts before this amendment merges, so its file is left alone: its Context still names the folded tickets,
its scenarios do not depend on them.

For the integrator (R24–R28, in place of R22's paragraph), before wave 6 opens, in `specs/fanout-e631-e692.md`:

- the Lanes table and the Dispatch pins drop the lanes of the 44 folded tickets (E648–E690 and E692);
- e647's row is written anew: a branch named after E647's new title; the owned column with every allowed path of E647
  (`docs/tickets/E513.md`, `docs/tickets/E606.md` and `docs/tickets/E646.md` included; `fanout.mjs waves` does not report one
  that is missing) and the lane's bookkeeping paths; the forbidden column without those paths; and the scope cut as E647
  says. The scope cut goes into the lane's prompt word for word (`tools/fanout-manifest.ts:1955`), and today's says one part
  of `agc-init.mjs` and comments only; `fanout.mjs validate` and `waves` report none of this;
- the counts and ranges follow in every section: 16 tickets, 6 waves, this record's new rulings, `docs/agent-map.md` owned
  by e647 in wave 6, e647 closing E634;
- the line that every task stays within `task_size` names E647's exception (R28);
- after `fanout.mjs waves` exits 0 again, two new Decisions rows, the human's (this amendment) and the integrator's;
- the two open questions tied to waves 7 and 10 (`planMoves`; the unused doc-tag rules of `tools/comment-*.ts`) stay open,
  tied to no wave;
- E646's row in `docs/backlog.md` sits right above E647's, so wave 5's done-mark and this amendment conflict there: keep both;
- the human's instruction of 2026-12-22 stands: try `scripts/check-no-comments.mjs` in its four modes on real files first.

The human told the conductor to stop after wave 5; wave 6 opens when the human says so.

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E632 | — |
| 1 | E635 | — |
| 1 | E636 | — |
| 1 | E638 | — |
| 1 | E639 | — |
| 1 | E640 | — |
| 1 | E641 | — |
| 1 | E643 | — |
| 2 | E631 | E643 |
| 2 | E644 | E636 |
| 3 | E633 | E631, E632 |
| 3 | E645 | E631, E632, E644 |
| 4 | E637 | E633 |
| 4 | E642 | E633 |
| 5 | E646 | E637 |
| 6 | E647 | E633, E635, E636, E637, E638, E639, E640, E641, E642, E643, E644, E645, E646 |

One table for all three records (R19), cut from 27 waves to 6 by R24 and R25;
`docs/discussions/2026-12-21-token-brake-and-review-leftovers.md` and `docs/discussions/2026-12-03-stale-test-audit.md` note
that their tables are superseded. Trial manifest (the live one with the folded lanes dropped; scratch work, not
committed): `fanout.mjs validate` and `fanout.mjs waves` exit 0, 16 tickets, 23 dependencies kept.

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


2026-12-21, amendment R19 (one 60-ticket, 27-wave table): ticket-reviewer as a subagent, 1 round, 4 advice, no
blocking; `close`. Adopted: the agent-map chain is waves 6–25 (record text fixed); E632's "wave 2" for E633 now
reads wave 3. Left as is: the backlog `depends on` cells of E647–E690 list only the internal dependencies, as at
the first approval; the ticket files carry the full lists, which the fan-out reads.

2026-12-22, amendment R20–R21 (E644 S5's command, the trailing-comment limit): ticket-reviewer as a subagent, 2
rounds, 4 challenges (1 blocking, 3 advice); `close`. Blocking, fixed: E645 told the adopter docs that every added
comment is flagged, which R21 makes false (Context, S1 and its command changed). Advice adopted: E644 names
`analyzeText` as the check behind the limit; E645 S1's new grep ignores case. Left to the integrator:
`specs/fanout-e631-e692.md` names this record's rulings as R1–R19.

2026-12-22, amendment R22–R23 (check of the 52 open tickets): every comment of the 130 source files was removed in a
scratch copy and the full suite run (5142 tests, 8 red, all in files that E633, E642, E647 or E656 may edit); every
Verification script exists by its ticket's wave. ticket-reviewer as a subagent, 2 rounds, 4 challenges (1 blocking, 3
advice); `close`. Blocking, fixed: the manifest's owned columns lack the three done-ticket files (paragraph for the
integrator before the wave table). Advice adopted: E645 S1 checks that the paragraph is one line; E656 S4 checks E606's
new line; E657 names the two `yaml.load` calls, whose citations in `docs/dependency-advisories.md` were already off.
Not simulated: E646 and E689 as built.

2026-12-22, amendment R24–R28 (one deletion ticket, 6 waves): ticket-reviewer as a subagent, 2 rounds, 11 challenges (3
blocking, 8 advice); `close`. Blocking: E647 credited R24 with an exemption from the `task_size` budget (to the human, R28);
the map citation `docs/agent-map.md:196` is in a form `--cites` does not read (named in E647, S3 greps for it); S1 relied on
the script finding every file by itself (the files are also listed by name). Every advice adopted: the integrator list covers
e647's whole manifest row, S5, S6 and S10 check more, the two lines that lose only a trailing comment and the SQL text that
points at a deleted comment are named, lane times recounted, `CLAUDE.md`'s entry for `tools/handoff-types.ts` changes too. Not
simulated: `scripts/check-no-comments.mjs`, which E646 builds.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-21 | human | Rulings R1–R18 (every recommendation accepted unchanged; the human was asked to confirm the rulings are theirs), ticket files E643–E690 and E692, the dependency and dated note added to E631, backlog lines E643–E692 (E691 not cut) and the E634 fold note, and the wave table (25 waves) with the start order across the three records | this spec-workshop session ("approve") |
| 2026-12-21 | human | Amendment R19: one wave table of 60 tickets (E631–E633, E635–E642, E643–E690, E692) in 27 waves, replacing this record's 25-wave table; superseded notes in the token-brake and stale-test-audit records; backlog wave texts; E632's wave number for E633 | this spec-workshop session ("approve") |
| 2026-12-22 | human | Amendment R20–R21 (the human confirmed the rulings are their own): E644 S5 verifies with a command that runs in wave 2; E644 and E645 state that a trailing comment on a code line is not flagged; waves and dependencies unchanged | this spec-workshop session ("核准，裁定是我的") |
| 2026-12-22 | human | Amendment R22–R23 (the human confirmed the rulings are their own): ticket files E633, E645, E647, E656 and E689 amended, E689 at 6 files; E657 names the two already wrong citations; the integrator paragraph on the manifest's owned columns; waves and dependencies unchanged | this spec-workshop session ("核准，裁定是我的") |
| 2026-12-22 | human | Amendment R24–R28 (every recommendation accepted unchanged; the human was asked to confirm the rulings are theirs): one ticket E647 deletes every comment, re-points the two documents, switches `pretest` and CI to the full check and edits `CLAUDE.md`; ticket files E648–E690 and E692 deleted, their backlog rows covered by E647; the wave table cut from 27 waves to 6 (16 tickets); the integrator list for the manifest | this spec-workshop session ("核准") |
