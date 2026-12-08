# release-cd-v5.1.0

## Problem Statement
`main` = `origin/main` = `dbe527a2` (PR #309 merge) carries 99 backlog tickets landed since v5.0.0 (tag `v5.0.0` = `c0ac30a0`, `package.json` 5.0.0, `CHANGELOG.md` `## [Unreleased]` empty, latest CI on main run 47813500036 green). The human ordered (2026-12-07) that E520 (README, merge 962eb94) and E521 (install.md pins, f976224) land first and that the v5.1.0 release cut then be cut again from scratch; an earlier aborted `release-cd-v5.1.0` cut was discarded and is not reconstructed. Both are ancestors of main. This gate decides the release (MINOR, 5.0.0 -> 5.1.0), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so the `Release` workflow (`docs/release-cd.md`) can run. The gate itself changes no code: after PASS the coordinator lands the PASS state plus the `## [Unreleased]` entry in one `docs/*` PR, then the human does the dry run and dispatches the workflow.

Highlights since v5.0.0: the conductor and ticket-reviewer prompts (15 prompts now), the lane launcher / fan-out waves / conductor / integrator tooling (E443a/b, E465-E516), `agc pr-host` and per-repo merge policy (E489, E498), scenario-level acceptance and CI test-existence checks (E424, E427), the doc-reading tests removed and the docs brought up to date (E522-E546), README rewrite (E520), install pins (E521), Dockerfile fix (E539).

## User Stories
- As the maintainer, I want the release gate to prove the v5.1.0 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (ticket list is exactly the pre-marked set, minus two false positives) — Given `docs/backlog.md` at HEAD, then 101 rows carry `not yet released`; 99 are release tickets; E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 99-id list under *Ticket list* and `... | wc -l` prints 99.
- **AC2** (runner's pre-mark and done-mark checks pass for the 99) — Given the list, then `checkPreMarks` returns no problem and `applyDoneMarks` (version 5.1.0) does not throw.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='<list>'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'5.1.0'}); console.log('ok')"` prints `[]` then `ok`.
- **AC3** (every ticket is on main) — Given each listed row's first `merge \`<sha>\`` token, then it is an ancestor of HEAD, and `v5.0.0` is an ancestor of HEAD; E520 (962eb94) and E521 (f976224) are ancestors.
  proof: `git merge-base --is-ancestor 962eb94 HEAD && git merge-base --is-ancestor f976224 HEAD && git merge-base --is-ancestor v5.0.0 HEAD; echo "exit=$?"` prints `exit=0`; the per-row loop (`git merge-base --is-ancestor <sha> HEAD` for each row's merge sha) prints no `NOT-ANCESTOR` line.
- **AC4** (version, bump, branch) — Given `package.json` 5.0.0 and tag `v5.0.0`, then `--bump minor` derives 5.1.0, no `release/v5.1.0` exists locally or on origin, and the changes warrant MINOR (two new registered prompts `conductor` and `ticket-reviewer`; no schema_version change; no removed tool).
  proof: `node scripts/check-version.mjs; git ls-remote --heads origin 'release/v5.1.0'; git branch --list 'release/v5.1.0'; git diff v5.0.0..HEAD -- schema/versions.ts | wc -l` prints `check:version — OK (5.0.0)`, nothing, nothing, `0`.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with zero failures and the CI run for HEAD concluded success.
  proof: `npm test 2>&1 | grep -E '^# (pass|fail)'` prints `# fail 0`; `gh run list --branch main --limit 1 --json conclusion,headSha` shows `success` for the HEAD sha.
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0` (7 low/moderate at cut time).
- **AC7** (runner's gate behaviour) — Given main's handoff is not yet PASS, then the dry run stops `PRECONDITION_NOT_PASS`; after the PASS state is on main the dry run reaches `release: start DRY-RUN OK (v5.1.0) — nothing changed`.
  proof: `node scripts/release.mjs start --bump minor --tickets <list> --work-dir <empty dir> --dry-run` ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; after the post-PASS tree is in a detached HEAD worktree it ends `release: start DRY-RUN OK (v5.1.0)`.
- **AC8** (CHANGELOG entry) — Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it, it names the version bump kind, the 99-ticket count, the wave groups of *Draft CHANGELOG entry*, and states there are no upgrade-blocking changes (or names them).
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {unreleasedEntry} from './scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short')"` prints `present`; the judge reads the entry against AC1.
- **AC9** (PASS write) — Given AC1-AC8 hold, when code-reviewer writes `review_reports/review_T-RELCD10-01.md` and the PASS write, then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v5.1.0`.
  proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v5.1.0`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing strings; CHANGELOG text is authored-here by the coordinator from *Draft CHANGELOG entry* |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any code, test, content or doc edit by a task; the CHANGELOG entry and the PASS state reach main through the coordinator's one `docs/*` PR.
- Re-verifying each ticket's own evidence (each passed its own lane review); this gate checks release-level facts.
- E71 and E299 (excluded from `tickets`, see AC1); legacy DONE rows without a pre-mark.
- Live eval (not run).

## Dependencies / Prerequisites
- E520 and E521 merged (they are). `RELEASE_TOKEN` secret in place (human check).
- Cut-time probes (2026-12-08, main @ dbe527a2): `npm test` 5262 tests, 5259 pass, 0 fail, 3 skipped; `npm audit --audit-level=high` exit 0 (7 vulnerabilities: 1 low, 6 moderate); `release.mjs start --bump minor --tickets <99> --work-dir <tmp> --dry-run` stops `PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (release-engineer, In_Progress), expected (code-reviewer, PASS)` (expected; it stops before the CHANGELOG, pre-mark and advisory steps, so those were probed directly: AC2 holds, `CHANGELOG.md` has an empty `[Unreleased]`); with the 101 pre-marked ids the pre-mark check fails `E71 row desc does not start with **DONE`.
- `origin` still holds `release/v4.23.0` (a48165b, the v4.23.0 maintenance release); it does not collide with `release/v5.1.0`.
- Items needing a human ruling: see the cut reply (E71/E299 exclusion; E541-E546 included though their rows lack `ships in`; confirm MINOR; leftover `release/v4.23.0`).

### Ticket list (99; the `tickets` input, in backlog order)
`E424,E425,E426,E427,E428,E430,E443a,E443b,E446,E447,E449,E463,E464,E465,E466,E468,E469,E470,E471,E472,E473,E474,E475,E476,E477,E478,E479,E480,E481,E482,E483,E484,E485,E486,E487,E488,E489,E490,E491,E492,E493,E494,E495,E496,E497,E498,E499,E500,E501,E502,E503,E504,E505,E506,E507,E508,E509,E510,E511a,E511b,E511c,E511d,E511e,E511f,E512,E513,E514,E515,E516,E517,E518,E519,E520,E521,E522,E523,E524,E525,E526,E527,E528,E529,E530,E531,E532,E533,E534,E535,E536,E537,E538,E539,E540,E541,E542,E543,E544,E545,E546`

### Draft CHANGELOG entry (`## [Unreleased]`, written by the coordinator)
MINOR release. It ships 99 backlog tickets landed on `main` since v5.0.0, in these groups:
- Gate and ticket flow (E424-E430, E446, E447, E449): per-scenario acceptance check, stop-one-ticket-and-carry-on batches, planning role treats scenarios as fixed, CI check that every named test exists and passed, optional ticket-file to issue-tracker mirror, constitution section 7 verify-before-assert.
- Fan-out, lane launcher, conductor and integrator (E443a, E443b, E463-E519): manifest waves and batch render, launcher parallel limit and usage-limit handling, the new `conductor` prompt, `agc pr-host`, merge policy per repository, re-baselined-test handling, hyphenated ticket ids, many SOP and launcher fixes. Includes the `ticket-reviewer` prompt (E481) and spec-workshop sourcing (E480).
- Tests and docs (E520-E546): README rewrite (E520), install pins (E521), tests no longer read repository documents (E522-E531, E538, script E522), the docs describe the current tool (E532-E537), Dockerfile build stage now copies gates/, schema/ and lib/ (E539), `--port`/`--db` without a value now errors (E544), fan-out tools keep extensionless root files (E541).
- Semver: MINOR; two prompts added (15 in all); no schema_version change, no tool removed, no state-format change. Release gate `specs/release-cd-v5.1.0.md`.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-RELCD10-01 | qa-engineer: write qa_reports/tests_release-cd-v5.1.0.md listing AC1-AC9 each as a command scenario with its proof: verbatim (no test; judge runs them) + qa_reports/no-new-test_release-cd-v5.1.0.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — | — |
| T-RELCD10-02 | sr-engineer: read the spec and the test report, confirm nothing to build (no code, test, content or doc change), hand off to code-reviewer | T-RELCD10-01 | 0 | — | — |
| T-RELCD10-03 | code-reviewer: execute every AC proof AC1-AC8 (AC Execution Log in qa_reports/review_T-RELCD10-01.md; Expected-Red Diff "skipped (no manifest)"), verify the coordinator-written CHANGELOG entry (AC8), review_reports/review_T-RELCD10-01.md, PASS over T-RELCD10-01..03, AC9 read-back + post-PASS worktree dry run | T-RELCD10-02 | 2 | — | — |

`touches` is `—` on every row: the tasks write only governance bookkeeping. `CHANGELOG.md` is written by the coordinator between T-RELCD10-02 and the T-RELCD10-03 dispatch.

## Task Format
- [ ] T-RELCD10-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD10-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD10-01
- [ ] T-RELCD10-03 [P0] code-reviewer: execute every AC proof, verify CHANGELOG entry, review report, PASS, AC9 read-back + post-PASS dry run | depends_on: T-RELCD10-02
