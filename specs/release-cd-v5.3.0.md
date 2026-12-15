# release-cd-v5.3.0

## Problem Statement
`main` = `origin/main` = `8ef44b8a` (PR #379 merge) carries 11 backlog tickets landed since v5.2.0 (tag `v5.2.0`, `package.json` 5.2.0, `CHANGELOG.md` `## [Unreleased]` empty). Wave-1 follow-ups E580-E585 and E589-E590 and gate-retro follow-ups E591-E593 are all merged (PR #355-#379 lineage, wave pull requests #378 and #379). This gate decides the release (MINOR, 5.2.0 -> 5.3.0), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so the `Release` workflow (`docs/release-cd.md`) can run. The gate changes no code: after PASS the coordinator lands the PASS state, the `## [Unreleased]` entry and this spec in one `docs/*` PR, then the human does the dry run and dispatches the workflow.

Highlights since v5.2.0: the handoff schema goes 17 -> 18 (the dead visual round counter is retired, E591), the lease-override audit and scope-decision gate codes fold into the lease and cut-approval rejections (E592), the lane launcher, `fanout check` and `agc feature finish` follow-ups (E580-E583, E585), `lane-status` fix (E590), and the agent map and coordinator brief updates (E584, E589, E593).

## User Stories
- As the maintainer, I want the release gate to prove the v5.3.0 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (ticket list is exactly the pre-marked set, minus two false positives) — Given `docs/backlog.md` at HEAD, then 13 rows carry `not yet released`; 11 are release tickets; E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 11-id list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 11.
- **AC2** (runner's pre-mark and done-mark checks pass for the 11) — Given the list, then `checkPreMarks` returns no problem (every row starts `**DONE` and carries the pre-mark) and `applyDoneMarks` (version 5.3.0) does not throw.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E580,E581,E582,E583,E584,E585,E589,E590,E591,E592,E593'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'5.3.0'}); console.log('ok')"` prints `[]` then `ok`.
- **AC3** (every ticket is on main) — Given each listed row's first `merge \`<sha>\`` token (all 11 rows carry one, on `integ/*` branches or `main`), then it is an ancestor of HEAD, and `v5.2.0` is an ancestor of HEAD.
  proof: `for id in $(<AC1 pipeline without paste>); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE 'merge \`[0-9a-f]{7,40}\`' | head -1 | grep -oE '[0-9a-f]{7,40}'); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; done` (run under bash, not zsh) prints nothing; `git merge-base --is-ancestor v5.2.0 HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch) — Given `package.json` 5.2.0 and tag `v5.2.0`, then `--bump minor` derives 5.3.0, no `release/v5.3.0` exists locally or on origin, and the only `schema/versions.ts` change since v5.2.0 is `handoff: 17` -> `handoff: 18` (lazy, drop-only migration; no tool removed, no state-file format break for a v5.3.0 server). The MINOR-vs-MAJOR call on that bump is a human ruling (cut reply, item 2).
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v5.3.0'; git branch --list 'release/v5.3.0'; git diff v5.2.0..HEAD -- schema/versions.ts | grep -E '^[-+] '` prints `check:version — OK (5.2.0)`, nothing, nothing, then exactly `-  handoff: 17,` and `+  handoff: 18,`.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main` (once the docs PR for this gate has merged, that merge is the newest head; use the newest CI run on main).
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0` (7 low/moderate at cut time: 1 low, 6 moderate); if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (runner's gate behaviour) — Given main's handoff is not yet PASS, then the dry run stops `PRECONDITION_NOT_PASS`; once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v5.3.0) — nothing changed`.
  proof: `node scripts/release.mjs start --bump minor --tickets E580,E581,E582,E583,E584,E585,E589,E590,E591,E592,E593 --work-dir "$(mktemp -d)" --dry-run` (work dir outside the repository, in a worktree or clone whose `main` equals `origin/main`) ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; run the same command on the post-PASS tree (a clone of main after the docs PR merged, or a worktree of that commit with `npm ci` and `npm run build`) and it ends `release: start DRY-RUN OK (v5.3.0) — nothing changed`.
- **AC8** (CHANGELOG entry) — Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it, it names the bump kind (MINOR), the 11-ticket count, the groups of *Draft CHANGELOG entry*, cites this spec, and states the upgrade-relevant change (handoff schema 17 -> 18). Every code-span path it cites is either changed in `v5.2.0..HEAD` or followed by `(context, not changed)` (the release's `CHANGELOG_CITATION` check).
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {unreleasedEntry} from './scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short')"` prints `present`; the judge reads the entry against AC1 and AC4.
- **AC9** (PASS write) — Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD12-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v5.3.0`.
  proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v5.3.0`.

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
- The six known-drift tasks T-REL4-02, T-E421-01, T-E421-02, T-RELCD8-01..03 (human ruled: ignore).
- Live eval (not run).

## Dependencies / Prerequisites
- Wave pull requests #378 and #379 merged to `main`; `RELEASE_TOKEN` secret in place (human check).
- Cut-time probes (2026-12-15, main @ `8ef44b8a` = `origin/main`): AC2 holds (`[]`, `ok`, 11 ids); AC3 loop (bash) prints `ok` for all 11 tokens and `v5.2.0` is an ancestor; `npm audit --audit-level=high` exit 0 (7 vulnerabilities: 1 low, 6 moderate); `check-version` OK (5.2.0); no `release/v5.3.0` branch locally or on origin; `schema/versions.ts` differs from v5.2.0 by `handoff: 17` -> `18` only (E591, commit `e60b2418`); CI for main head `8ef44b8a` concluded `success`; `start --bump minor --dry-run` in the primary checkout ends `RELEASE_STOP PRECONDITION_NOT_PASS` (handoff was `(release-engineer, In_Progress)`), as expected before PASS. Not run at cut time: `npm test` (code-reviewer runs it at T-RELCD12-03) and the `DRY-RUN OK` end state (needs the PASS state and the CHANGELOG entry on main).
- The release removes this spec at its step 7a (E567) and the root report files (E548); the spec must be committed (the docs PR carries it) so the range check finds it.
- Items needing a human ruling: see the cut reply (CHANGELOG ordering; MINOR vs MAJOR for the handoff schema bump).

### Ticket list (11; the `tickets` input, in backlog order)
`E580,E581,E582,E583,E584,E585,E589,E590,E591,E592,E593`

### Draft CHANGELOG entry (`## [Unreleased]`, written by the coordinator)
MINOR release. It ships 11 backlog tickets landed on `main` since v5.2.0, in these groups:
- Handoff schema 18 and gate codes (E591, E592): the handoff `schema_version` goes 17 -> 18 and drops the dead `visual_round` and `visual_rounds_total` counters (migrated lazily on first read, nothing seeded; the `VISUAL_ROUND_EXCEEDED` cap that could never fire goes with them); `tw_gate_stats` counts a renamed gate code under its new name; the lease-override audit and scope-decision codes fold into the lease and cut-approval rejections.
- Lane launcher and batches (E580, E582, E583): the launcher handles queued requests after an error, cleans crash leftovers and keeps a just-created lock; a test covers the acceptance relaunch of a lane with two stopped tickets; the queued-resume test is named for what it checks.
- Fan-out and lane finish (E581, E585, E590): `fanout check` reads every lane ticket file through one `git cat-file --batch` process; `agc feature finish` removes the reports a multi-ticket lane added, not only those named with the lane; `lane-status` no longer reports an evidence mismatch for a lane's second ticket.
- Agent map and coordinator brief (E584, E589, E593): the map's citations point at the merged lines and its Resume clause names the relaunch after a send-back; the coordinator's dispatch brief tells qa-engineer to leave a red-test manifest or a no-new-test record.
- Semver: MINOR; the handoff `schema_version` rises 17 -> 18. A server at v5.2.0 or older refuses a handoff written at 18 as written by a newer server, so upgrade every server that shares a workspace before the first write. No tool removed, no other state-format change. Release gate `specs/release-cd-v5.3.0.md`. Cite only paths changed since v5.2.0 or mark them `(context, not changed)`.

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-RELCD12-01 | qa-engineer: write qa_reports/tests_release-cd-v5.3.0.md listing AC1-AC9 each as a command scenario with its proof: verbatim (no test; judge runs them) + qa_reports/no-new-test_release-cd-v5.3.0.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — | — |
| T-RELCD12-02 | sr-engineer: read the spec and the test report, confirm nothing to build (no code, test, content or doc change), hand off to code-reviewer | T-RELCD12-01 | 0 | — | — |
| T-RELCD12-03 | code-reviewer: execute every AC proof AC1-AC8 (AC Execution Log; Expected-Red Diff "skipped-no-manifest"), verify the coordinator-written CHANGELOG entry (AC8), PASS over T-RELCD12-01..03, AC9 read-back | T-RELCD12-02 | 0 | — | — |

`touches` is `—` on every row: the tasks write only governance bookkeeping. `CHANGELOG.md` is written by the coordinator (not a task role) under `## [Unreleased]` between T-RELCD12-02 and the T-RELCD12-03 dispatch, so code-reviewer verifies it (AC8) before PASS; it lands in the same `docs/*` PR as the PASS state and this spec.

## Task Format
- [ ] T-RELCD12-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD12-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD12-01
- [ ] T-RELCD12-03 [P0] code-reviewer: execute every AC proof, verify CHANGELOG entry, PASS, AC9 read-back | depends_on: T-RELCD12-02
