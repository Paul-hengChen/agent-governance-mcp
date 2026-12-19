# release-cd-v6.0.0

## Problem Statement
`main` = `origin/main` = `59e9a8f3` (PR #430 merge) carries 25 backlog tickets landed since v5.3.0 (tag `v5.3.0`, `package.json` 5.3.0). `CHANGELOG.md` `## [Unreleased]` already holds sections for E612-E616 and E620 and lacks the rest. This gate decides the release (MAJOR, 5.3.0 -> 6.0.0, a human ruling: the human explicitly approved the major bump), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so the `Release` workflow (`.claude/skills/agc-release-engineer/references/release-cd.md`, `.github/workflows/release.yml`) can run. The gate changes no code: after PASS the coordinator lands the PASS state, the finished `## [Unreleased]` entry and this spec in one `docs/*` PR, then the human does the dry run and dispatches the workflow.

Why MAJOR: this release removes prompts, roles and `agent_id` values (release-engineer E615, researcher E613, doc-writer E616, design-auditor E612) and the `tw_switch_role` roles of the same names, so a caller that passes one of them breaks. `schema/versions.ts` is unchanged since v5.3.0 (AC4): the break is in the prompt and role surface, not in a state-file format. Highlights: role guides (E602-E609: core SOP plus a user-named `roleGuides` guide; stack packs E594/E595 shipped then withdrawn by E601), the design file from spec-workshop (E611, E622), post-split wording of the Constitution and coordinators (E610, E617-E619, E621), the release tooling moved into this repository's release skill (E614) and the integrator rework (E620).

## User Stories
- As the maintainer, I want the release gate to prove the v6.0.0 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (ticket list is exactly the pre-marked set, minus two false positives) — Given `docs/backlog.md` at HEAD, then 27 rows carry `not yet released`; 25 are release tickets; E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 25-id list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 25; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 27.
- **AC2** (runner's pre-mark and done-mark checks pass for the 25) — Given the list, then `checkPreMarks` returns no problem (every row starts `**DONE` or `**Stopped` as the runner accepts, and carries the pre-mark) and `applyDoneMarks` (version 6.0.0) does not throw.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E594,E595,E601,E602,E603,E604,E605,E606,E607,E608,E609,E611,E612,E613,E614,E615,E616,E610,E617,E618,E619,E620,E621,E622,E623'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.0.0'}); console.log('ok')"` prints `[]` then `ok`.
- **AC3** (every ticket is on main) — Given each listed row's first `merge \`<sha>\`` token (all 25 rows carry one), then it is an ancestor of HEAD, and `v5.3.0` is an ancestor of HEAD.
  proof: `for id in $(<AC1 pipeline without paste>); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE 'merge \`[0-9a-f]{7,40}\`' | head -1 | grep -oE '[0-9a-f]{7,40}'); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; done` (run under bash, not zsh: zsh does not word-split `$(...)` of one line the same way for a `${L//,/ }` list) prints nothing; `git merge-base --is-ancestor v5.3.0 HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch, schema) — Given `package.json` 5.3.0 and tag `v5.3.0`, then `--bump major` derives 6.0.0, no `release/v6.0.0` exists locally or on origin, and `schema/versions.ts` is unchanged since v5.3.0 (no schema bump; no tool removed; the MAJOR rests on the removed prompts, roles and `agent_id` values: E612, E613, E615, E616). The MAJOR call is a human ruling (approved).
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.0.0'; git branch --list 'release/v6.0.0'; git diff v5.3.0..HEAD --stat -- schema/versions.ts` prints `check:version — OK (5.3.0)`, then nothing, nothing, nothing.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main` (once the docs PR for this gate has merged, that merge is the newest head; use the newest CI run on main).
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (runner's gate behaviour) — Given main's handoff is not yet (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`; once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.0.0) — nothing changed`. The runner makes no opening state write (E615). The post-merge half can only run on main after the gate PR merges: the judge records it `manual`; the human runs `gh workflow run release.yml -f bump=major -f tickets=<Ticket list> -f dry_run=true` on main after the merge and expects the line `release: start DRY-RUN OK (v6.0.0)`.
  proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump major --tickets E594,E595,E601,E602,E603,E604,E605,E606,E607,E608,E609,E611,E612,E613,E614,E615,E616,E610,E617,E618,E619,E620,E621,E622,E623 --work-dir "$(mktemp -d)" --dry-run` (work dir outside the repository, in a checkout whose `main` equals `origin/main`) ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; on the post-PASS tree (a clone of main after the docs PR merged) it ends `release: start DRY-RUN OK (v6.0.0) — nothing changed`.
- **AC8** (CHANGELOG entry) — Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it, it names the bump kind (MAJOR), the 25-ticket count, covers every ticket of *Ticket list* (see *Draft CHANGELOG notes* for the gaps), states the breaking removals (E612, E613, E615, E616) as breaking with an upgrade action, cites this spec, and every code-span path it cites is either changed in `v5.3.0..HEAD` or followed by `(context, not changed)` (the release's `CHANGELOG_CITATION` check).
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); const ids='E594,E595,E601,E602,E603,E604,E605,E606,E607,E608,E609,E610,E611,E612,E613,E614,E615,E616,E617,E618,E619,E620,E621,E622,E623'.split(','); console.log(ids.filter(i=>!e.includes(i)).join(',')||'all-ids-cited'); const u=new Set(execSync('git diff --name-only --no-renames v5.3.0..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean)); console.log(extractCitations(e).filter(c=>!c.context&&!(c.path.endsWith('/')?[...u].some(f=>f.startsWith(c.path)):u.has(c.path))).map(c=>c.path).join(',')||'citations-ok')"` prints `present`, `all-ids-cited`, `citations-ok`; at cut time, before the coordinator's fill-in, it prints `present`, the 19 missing ids, then the 5 failing paths of *Draft CHANGELOG notes*; the judge reads the entry against AC1 and AC4.
- **AC9** (PASS write) — Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD13-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.0.0`.
  proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.0.0`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing strings; CHANGELOG text is authored-here by the coordinator from *Draft CHANGELOG notes* |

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
- `RELEASE_TOKEN` secret in place (human check).
- Human ruling recorded: bump is MAJOR, 5.3.0 -> 6.0.0 (explicitly approved by the human). Not an open item.
- Release tooling moved (E614): the runner is `.claude/skills/agc-release-engineer/scripts/release.mjs` (`verify-release.mjs`, `gh-compat.mjs`, `references/release-cd.md` beside it); `.github/workflows/release.yml` runs it with `start --bump "$BUMP" --tickets "$TICKETS" --work-dir ... --dry-run`. The exports `checkPreMarks`, `applyDoneMarks`, `unreleasedEntry`, `extractCitations`, `checkChangelogCitations` exist there. `start` reads the checkout's lane handoff `.current/_primary/handoff.md` and requires (code-reviewer, PASS) (`PRECONDITION_NOT_PASS` otherwise); it makes no opening write (E615). Success line: `release: start DRY-RUN OK (v6.0.0) — nothing changed`.
- Cut-time probes (2026-12-20, main @ `59e9a8f3` = `origin/main`):
  - AC1: pipeline prints the 25-id list below; 27 rows carry `not yet released`.
  - AC2: `checkPreMarks` -> `[]`, `applyDoneMarks` (6.0.0) -> `ok`, 25 ids.
  - AC3: loop (bash) prints nothing (all 25 merge tokens are ancestors of HEAD); `v5.3.0` is an ancestor (`exit=0`).
  - AC4: `check:version — OK (5.3.0)`; no `release/v6.0.0` on origin or locally; `git diff v5.3.0..HEAD -- schema/versions.ts` is empty (no schema bump).
  - AC6: `npm audit --audit-level=high` exit 0.
  - AC5 (CI half): CI on main head `59e9a8f3` concluded `success`.
  - AC7: `start --bump major --dry-run` in the primary checkout ends `RELEASE_STOP PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (release-engineer, In_Progress), expected (code-reviewer, PASS)`, as expected before PASS.
  - AC8 (citation pre-check on today's Unreleased text): 14 citations, 5 would fail `CHANGELOG_CITATION`, see *Draft CHANGELOG notes*.
  - Not run at cut time: `npm test` (code-reviewer runs it at T-RELCD13-03) and the `DRY-RUN OK` end state (needs the PASS state and the CHANGELOG entry on main).
- The release removes this spec at its spec step and the root report files; the spec must be committed (the docs PR carries it) so the range check finds it.
- Items needing a human ruling: see the cut reply (none blocking).

### Ticket list (25; the `tickets` input, in backlog order)
`E594,E595,E601,E602,E603,E604,E605,E606,E607,E608,E609,E611,E612,E613,E614,E615,E616,E610,E617,E618,E619,E620,E621,E622,E623`

### Draft CHANGELOG notes (`## [Unreleased]`, written by the coordinator)
Entry shape: MAJOR release, 25 tickets, groups below; the entry cites `specs/release-cd-v6.0.0.md` and states the upgrade-relevant changes.

Coverage of the existing `## [Unreleased]` text (89 lines) by ticket:
- Covered: E612 (design-auditor removed), E613 (researcher removed), E614 (release tooling moved), E615 (release-engineer removed), E616 (doc-writer removed), E620 (integrator session).
- Missing (19): E594, E595, E601 (stack packs added then removed: net no change; one line), E602-E609 (role guides: `roleGuides` config key, bundled guides keep only agc's process for sr-engineer, qa-engineer, code-reviewer, pm, architect; E608 pm cut table drops the `design-link` column, `check --cut` accepts only the five-column header), E610 (post-split Constitution and coordinator wording), E611 (design file from spec-workshop, ticket `design` field), E617 (SessionStart hook fills the agc install root; adapter watermark lines), E618 (coordinator SOP), E619 (coordinator-lite), E621 (conductor SOP), E622 (spec-workshop design export, `agc feature start` design check, ticket-reviewer no round limit), E623 (design-auditor leftovers in design texts).
- Breaking (state clearly, with the upgrade action, under a `### Breaking` or `**BREAKING**` heading at the top of the entry): `/release-engineer` (E615), `/researcher` (E613), `/doc-writer` (E616) and design-auditor (E612) prompts removed, with their `tw_switch_role` roles and subagent templates; `agent_id: "release-engineer"` rejected `AGENT_ID_REQUIRED`; E608 cut-table header changed to five columns. Existing sections say "6.0.0" but not "breaking"; add one summary line.
- Semver line: MAJOR; no handoff or other schema bump (`schema/versions.ts` unchanged); breaking change is in the prompt and role surface. Cite only paths changed since v5.3.0 or mark them `(context, not changed)`.

Citation pre-check of the current Unreleased text: these code spans would fail `CHANGELOG_CITATION` (no change to the file in `v5.3.0..HEAD`) and need `(context, not changed)` after them, or must be dropped: `.current/skill-doc-writer.md`, `.current/skill-release-engineer.md`, `.current/skill-researcher.md`, `.current/skill-design-auditor.md`, `research/`. All other 9 citations pass.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-RELCD13-01 | qa-engineer: write qa_reports/tests_release-cd-v6.0.0.md listing AC1-AC9 each as a command scenario with its proof: verbatim (no test; judge runs them) + qa_reports/no-new-test_release-cd-v6.0.0.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — |
| T-RELCD13-02 | sr-engineer: read the spec and the test report, confirm nothing to build (no code, test, content or doc change), hand off to code-reviewer | T-RELCD13-01 | 0 | — |
| T-RELCD13-03 | code-reviewer: execute every AC proof AC1-AC8 (AC Execution Log; Expected-Red Diff "skipped-no-manifest"), verify the coordinator-written CHANGELOG entry (AC8), PASS over T-RELCD13-01..03, AC9 read-back | T-RELCD13-02 | 0 | — |

`touches` is `—` on every row: the tasks write only governance bookkeeping. `CHANGELOG.md` is written by the coordinator (not a task role) under `## [Unreleased]` between T-RELCD13-02 and the T-RELCD13-03 dispatch, so code-reviewer verifies it (AC8) before PASS; it lands in the same `docs/*` PR as the PASS state and this spec.

## Task Format
- [ ] T-RELCD13-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD13-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD13-01
- [ ] T-RELCD13-03 [P0] code-reviewer: execute every AC proof, verify CHANGELOG entry, PASS, AC9 read-back | depends_on: T-RELCD13-02
