# release-cd-v5.2.0

## Problem Statement
`main` = `origin/main` = `e3139859` (PR #362 merge) carries 31 backlog tickets landed since v5.1.0 (tag `v5.1.0`, `package.json` 5.1.0, `CHANGELOG.md` `## [Unreleased]` empty). The human ruled (`docs/discussions/2026-12-12-release-and-map-leftovers.md` R1, R4) that themes B and C ship as one release once both are merged; both are (PR #360-#362). This gate decides the release (MINOR, 5.1.0 -> 5.2.0), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so the `Release` workflow (`docs/release-cd.md`) can run. The gate itself changes no code: after PASS the coordinator lands the PASS state, the `## [Unreleased]` entry and this spec in one `docs/*` PR, then the human does the dry run and dispatches the workflow.

Highlights since v5.1.0: evidence and specs are deleted instead of archived (E547-E549, E563-E565, E567, E568, E586-E588), the server writes the judge report from fields code-reviewer passes (E556, E557), the agent architecture map with a generated skeleton, checks and prompt index (E558-E562, E569, E578, E579), launcher and batch fixes (E550, E552, E575, E577), and smaller fixes (E551, E559, E566, E572-E574, E576).

## User Stories
- As the maintainer, I want the release gate to prove the v5.2.0 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (ticket list is exactly the pre-marked set, minus two false positives) — Given `docs/backlog.md` at HEAD, then 33 rows carry `not yet released`; 31 are release tickets; E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 31-id list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 31.
- **AC2** (runner's pre-mark and done-mark checks pass for the 31) — Given the list, then `checkPreMarks` returns no problem (every row starts `**DONE` and carries the pre-mark) and `applyDoneMarks` (version 5.2.0) does not throw.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E547,E548,E549,E550,E551,E552,E556,E557,E558,E559,E560,E561,E562,E563,E564,E565,E566,E567,E568,E569,E572,E573,E574,E575,E576,E577,E578,E579,E586,E587,E588'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'5.2.0'}); console.log('ok')"` prints `[]` then `ok`.
- **AC3** (every ticket is on main) — Given each listed row's first `merge \`<sha>\`` token, then it is an ancestor of HEAD; E551 has no such token (it merged by PR #321, merge commit `5e858732`) and is checked by that sha; `v5.1.0` is an ancestor of HEAD.
  proof: `for id in $(<AC1 pipeline without paste>); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE 'merge \`[0-9a-f]{7,40}\`' | head -1 | grep -oE '[0-9a-f]{7,40}'); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; done` (run under bash) prints only `NO-MERGE-TOKEN E551`; `git merge-base --is-ancestor 5e858732 HEAD && git merge-base --is-ancestor v5.1.0 HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch) — Given `package.json` 5.1.0 and tag `v5.1.0`, then `--bump minor` derives 5.2.0, no `release/v5.2.0` exists locally or on origin, and the changes warrant MINOR (new opt-in config key `architectureMap`, new optional `tw_update_state` judge-report fields, new `agc` and launcher behaviour; no `schema_version` change; no removed tool).
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v5.2.0'; git branch --list 'release/v5.2.0'; git diff v5.1.0..HEAD -- schema/versions.ts | wc -l` prints `check:version — OK (5.1.0)`, nothing, nothing, `0`.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with zero failures and the CI run for HEAD concluded success.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse HEAD` (when the docs PR for this gate has merged, the HEAD is that merge; use the newest CI run on main).
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0` (7 low/moderate at cut time: 1 low, 6 moderate); if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (runner's gate behaviour) — Given main's handoff is not yet PASS, then the dry run stops `PRECONDITION_NOT_PASS`; after the PASS state, the CHANGELOG entry and this spec are on a main-equivalent tree, the dry run reaches `release: start DRY-RUN OK (v5.2.0) — nothing changed`.
  proof: `node scripts/release.mjs start --bump minor --tickets E547,E548,E549,E550,E551,E552,E556,E557,E558,E559,E560,E561,E562,E563,E564,E565,E566,E567,E568,E569,E572,E573,E574,E575,E576,E577,E578,E579,E586,E587,E588 --work-dir "$(mktemp -d)" --dry-run` (the work dir outside the repository) ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; run the same command in a detached-HEAD worktree of the post-PASS tree (`git worktree add --detach <dir> <commit>`, then `npm ci` and `npm run build` there, with `main` and `origin/main` checked out as the runner requires, or on a clone of main after the docs PR merged) and it ends `release: start DRY-RUN OK (v5.2.0) — nothing changed`.
- **AC8** (CHANGELOG entry) — Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it, it names the bump kind (MINOR), the 31-ticket count, the groups of *Draft CHANGELOG entry*, cites this spec, and states there are no upgrade-blocking changes (or names them). Every code-span path it cites is either changed in `v5.1.0..HEAD` or followed by `(context, not changed)` (the release's `CHANGELOG_CITATION` check).
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {unreleasedEntry} from './scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short')"` prints `present`; the judge reads the entry against AC1.
- **AC9** (PASS write) — Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD11-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v5.2.0`.
  proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v5.2.0`.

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
- Any code, test, content or doc edit by a task; the CHANGELOG entry, the PASS state and this spec reach main through the coordinator's one `docs/*` PR.
- Re-verifying each ticket's own evidence (each passed its own lane review); this gate checks release-level facts.
- E71 and E299 (excluded from `tickets`, see AC1); legacy DONE rows without a pre-mark.
- The six known-drift tasks T-REL4-02, T-E421-01, T-E421-02, T-RELCD8-01..03 (human ruled 2026-12-14: ignore).
- Live eval (not run).

## Dependencies / Prerequisites
- Human authority: `docs/discussions/2026-12-12-release-and-map-leftovers.md` R1, R4. Themes B and C merged (PR #355, #357, #360-#362). `RELEASE_TOKEN` secret in place (human check).
- Cut-time probes (2026-12-14, main @ `e3139859`, branch `docs/2026-12-14-release-v5.2.0-gate`): AC2 holds (`[]`, `ok`, 31 ids); the AC3 loop flags only E551 (no merge token; PR #321 `5e858732` is an ancestor); `npm audit --audit-level=high` exit 0 (7 vulnerabilities: 1 low, 6 moderate); `schema/versions.ts` unchanged since v5.1.0; `check-version` OK (5.1.0); no `release/v5.2.0` branch. `npm test` and the dry run were not run at cut time (the dry run stops `PRECONDITION_NOT_PASS` until the PASS state is on main; code-reviewer runs `npm test` at T-RELCD11-03).
- The release removes this spec at its step 7a (E567) and the root report files (E548); the spec must be committed (the docs PR carries it) so the range check finds it.
- Items needing a human ruling: see the cut reply (CHANGELOG authoring role and timing; confirm MINOR; E551 lacks a merge token).

### Ticket list (31; the `tickets` input, in backlog order)
`E547,E548,E549,E550,E551,E552,E556,E557,E558,E559,E560,E561,E562,E563,E564,E565,E566,E567,E568,E569,E572,E573,E574,E575,E576,E577,E578,E579,E586,E587,E588`

### Draft CHANGELOG entry (`## [Unreleased]`, written by the coordinator)
MINOR release. It ships 31 backlog tickets landed on `main` since v5.1.0, in these groups:
- Evidence and specs are deleted, not archived (E547-E549, E563-E565, E567, E568, E586-E588): `agc feature finish --shipped` and `--abandoned` delete a lane's reports and specs, the release removes the root QA and review reports and the release gate's own spec, the integrator deletes closed fan-out manifests, the existing specs, research reports and retired docs are deleted with the checks that read them, and shipped SOP text no longer points at them.
- Judge report and review flow (E556, E557, E576): the server writes the judge report from fields code-reviewer passes and checks them, the report is one line per section, the batch summary runs per lane, and the repo addendum has code-reviewer check named scenario tests before PASS.
- Agent architecture map (E558-E562, E569, E578, E579): a generated skeleton checked before tests and in CI, the hand-written parts, the opt-in `architectureMap` config key whose section index reaches spec-workshop, ticket-reviewer and pm, and spec-workshop cites every current-state claim; the ticket reviewer checks premises against a real instance.
- Lane launcher and batches (E550, E552, E575, E577): a lane the integrator sends back, a stopped ticket the human ruled on, and an accepted stopped ticket get a session again; a relaunch or resume while another launcher run is active is queued.
- Fixes and rules (E551, E566, E572-E574): `check:bookkeeping` checks id order on a large backlog, the comment rule sends long rationale to `docs/`, `fanout check` reads a lane's ticket files from the lane branch, the compose golden script writes its install-root stand-in, the git rule says to try an edit with `agc trial`.
- Semver: MINOR; no schema_version change, no tool removed, no state-format change. Release gate `specs/release-cd-v5.2.0.md`. Cite only paths changed since v5.1.0 or mark them `(context, not changed)`.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-RELCD11-01 | qa-engineer: write qa_reports/tests_release-cd-v5.2.0.md listing AC1-AC9 each as a command scenario with its proof: verbatim (no test; judge runs them) + qa_reports/no-new-test_release-cd-v5.2.0.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — | — |
| T-RELCD11-02 | sr-engineer: read the spec and the test report, confirm nothing to build (no code, test, content or doc change), hand off to code-reviewer | T-RELCD11-01 | 0 | — | — |
| T-RELCD11-03 | code-reviewer: execute every AC proof AC1-AC8 (AC Execution Log; Expected-Red Diff "skipped-no-manifest"), verify the coordinator-written CHANGELOG entry (AC8), PASS over T-RELCD11-01..03, AC9 read-back + post-PASS worktree dry run | T-RELCD11-02 | 0 | — | — |

`touches` is `—` on every row: the tasks write only governance bookkeeping. `CHANGELOG.md` is written by the coordinator (not a task role; the v5.1.0 gate did the same) under `## [Unreleased]` between T-RELCD11-02 and the T-RELCD11-03 dispatch, so code-reviewer verifies it (AC8) before PASS; it lands in the same `docs/*` PR as the PASS state and this spec.

## Task Format
- [ ] T-RELCD11-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD11-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD11-01
- [ ] T-RELCD11-03 [P0] code-reviewer: execute every AC proof, verify CHANGELOG entry, PASS, AC9 read-back + post-PASS dry run | depends_on: T-RELCD11-02
