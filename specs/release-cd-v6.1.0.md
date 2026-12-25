# release-cd-v6.1.0

## Problem Statement
`main` = `origin/main` = `ddf28167` (PR #499 merge) carries 43 backlog tickets landed since v6.0.1 (tag `v6.0.1`, `package.json` 6.0.1): E631-E647, E691 and E693-E717. `CHANGELOG.md` `## [Unreleased]` is empty. This gate decides the release (MINOR, 6.0.1 -> 6.1.0, a human ruling), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so the `Release` workflow (`.claude/skills/agc-release-engineer/references/release-cd.md`, `.github/workflows/release.yml`) can run. The gate changes no code: after PASS the coordinator lands the PASS state, the finished `## [Unreleased]` entry, this spec and the deletion of the CHANGELOG draft in one `docs/*` PR. The coordinator then runs the workflow dry run on main and stops until the human says 「正式發版」; only then does it run the real release with `dry_run=false`.

Why MINOR: the release adds unattended mode (off until turned on) with its config key, its conductor commands and a subagent template, and removes no tool, prompt, role, parameter or gate (human ruling, R9 of `docs/discussions/2026-12-25-doc-check-and-readme-highlights.md`). The schema version values are unchanged since v6.0.1 (AC4).

## User Stories
- As the maintainer, I want the release gate to prove the v6.1.0 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (ticket list is exactly the pre-marked set, minus two false positives) — Given `docs/backlog.md` at HEAD, then 45 rows carry `not yet released`; 43 are release tickets; E71 (an open ticket, its description does not start `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 43; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 45.
- **AC2** (runner's pre-mark and done-mark checks pass for the 43) — Given the list, then `checkPreMarks` returns no problem and `applyDoneMarks` (version 6.1.0) does not throw.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=[...r(631,647),'E691',...r(693,717)]; console.log(ids.length); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.1.0'}); console.log('ok')"` prints `43`, `[]`, then `ok`.
- **AC3** (every ticket is on main and new since v6.0.1) — Given each listed row's first `merge \`<sha>\`` token (all 43 rows carry one; E634 names the merge of lane e647, E693 that of lane e691), then it is an ancestor of HEAD and not of `v6.0.1`, and `v6.0.1` is an ancestor of HEAD.
  proof: `bash -c 'n=0; for id in $(grep -E "^\| [A-Za-z0-9-]+ \|" docs/backlog.md | grep "not yet released" | awk -F"|" "{gsub(/ /,\"\",\$2); print \$2}" | grep -vxE "E71|E299"); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; git merge-base --is-ancestor "$sha" v6.0.1 && echo "ALREADY-IN-v6.0.1 $id"; n=$((n+1)); done; echo "checked=$n"'` prints only `checked=43`; `git merge-base --is-ancestor v6.0.1 HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch, schema values) — Given `package.json` 6.0.1 and tag `v6.0.1`, then `--bump minor` derives 6.1.0, no `release/v6.1.0` branch and no `v6.1.0` tag exists locally or on origin, and the values of `CURRENT_VERSIONS` in `schema/versions.ts` are the same at `v6.0.1` and at HEAD. The file itself does differ (comment lines were deleted), so an empty diff is not required.
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.1.0'; git branch --list 'release/v6.1.0'; git tag -l v6.1.0; git ls-remote --tags origin v6.1.0` prints `check:version — OK (6.0.1)` and nothing else; `node --input-type=module -e "import {execSync} from 'node:child_process'; import vm from 'node:vm'; const v=ref=>JSON.stringify(vm.runInNewContext('('+execSync('git show '+ref+':schema/versions.ts',{encoding:'utf8'}).match(/CURRENT_VERSIONS[^=]*=\s*(?:Object\.freeze\()?\s*(\{[^}]*\})/)[1]+')')); const a=v('v6.0.1'), b=v('HEAD'); console.log(a); console.log(b); console.log(a===b?'same':'DIFFERENT')"` prints the same object twice (`{"handoff":18,"tasks":2,"sqlite":2,"config":2}`), then `same`.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main`.
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (runner's gate behaviour) — `start` reads the checkout's lane handoff `.current/_primary/handoff.md` and checks the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the feature name to the release. Given the handoff is not (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`. Once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.1.0) — nothing changed`. The post-merge half can only run after the gate PR merges: the judge records it `manual`; the coordinator runs `gh workflow run release.yml -f bump=minor -f tickets=<Ticket list> -f dry_run=true` on main and expects that line.
  proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump minor --tickets E631,E632,E633,E634,E635,E636,E637,E638,E639,E640,E641,E642,E643,E644,E645,E646,E647,E691,E693,E694,E695,E696,E697,E698,E699,E700,E701,E702,E703,E704,E705,E706,E707,E708,E709,E710,E711,E712,E713,E714,E715,E716,E717 --work-dir "$(mktemp -d)" --dry-run` ends `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS).
- **AC8** (CHANGELOG entry) — Given the entry the coordinator puts under `## [Unreleased]`, then `unreleasedEntry()` finds it; it names MINOR and `43 backlog tickets`, cites this spec, has an `Upgrading` section, names all 43 ids (a range such as `E638–E642` counts for each id in it) and no other id, every code-span path it cites passes the release's `CHANGELOG_CITATION` rule, and the draft file is gone. The proof adds this spec to the changed set because the docs PR carries it.
  proof: `node --input-type=module -e "import {readFileSync,existsSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations,checkChangelogCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); if(e===null)process.exit(0); const need={MINOR:/MINOR/,'43 backlog tickets':/\b43 backlog tickets\b/,spec:/specs\/release-cd-v6\.1\.0\.md/,Upgrading:/^### Upgrading/m}; console.log(Object.entries(need).filter(([k,x])=>!x.test(e)).map(([k])=>k).join(',')||'content-ok'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=[...r(631,647),'E691',...r(693,717)]; const got=new Set([...e.matchAll(/\bE(\d+)\b(?:\s*[–-]\s*E(\d+)\b)?/g)].flatMap(m=>m[2]?r(+m[1],+m[2]):['E'+m[1]])); console.log('missing='+(ids.filter(i=>!got.has(i)).join(',')||'none')); console.log('extra='+([...got].filter(i=>!ids.includes(i)).join(',')||'none')); const s='specs/release-cd-v6.1.0.md'; const u=new Set([...execSync('git diff --name-only --no-renames v6.0.1..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean),s]); console.log(checkChangelogCitations({citations:extractCitations(e),union:u,exists:p=>existsSync(p)}).join('; ')||'citations-ok')"` prints `present`, `content-ok`, `missing=none`, `extra=none`, `citations-ok`; `test ! -e docs/discussions/2026-12-25-release-notes-6.1.0-draft.md; echo "exit=$?"` prints `exit=0`.
- **AC9** (PASS write) — Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD15-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.1.0`.
  proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.1.0`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing strings; the CHANGELOG text comes from the draft named under *Dependencies / Prerequisites* |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- Any code, test, content or doc edit by a task; the CHANGELOG entry, the draft deletion, the PASS state and this spec reach main through the coordinator's one `docs/*` PR.
- Re-verifying each ticket's own evidence (each passed its own lane review); this gate checks release-level facts.
- E71 and E299 (excluded from `tickets`, see AC1); legacy DONE rows without a pre-mark.
- The six known-drift tasks T-REL4-02, T-E421-01, T-E421-02, T-RELCD8-01..03 (human ruled: ignore).
- Live eval (not run).

## Dependencies / Prerequisites
- `RELEASE_TOKEN` secret in place (human check).
- Human rulings recorded (not open items):
  - bump is MINOR, 6.0.1 -> 6.1.0 (`--bump minor`; R9 of `docs/discussions/2026-12-25-doc-check-and-readme-highlights.md`);
  - `tickets` = the 43 backlog rows marked `not yet released`; E71 and E299 excluded;
  - the six known-drift tasks are ignored;
  - AC4 compares schema version values, not the file diff;
  - after PASS the coordinator, not the human, runs the dry run, and the real run waits for the human's 「正式發版」.
- CHANGELOG: before the code-reviewer dispatch the coordinator moves everything below the `---` line of `docs/discussions/2026-12-25-release-notes-6.1.0-draft.md` under `## [Unreleased]`, adds a sentence citing `specs/release-cd-v6.1.0.md` to the first paragraph, and deletes the draft. Line 49 of the R9 discussion record names the draft; it stays as a historical mention.
- The runner is `.claude/skills/agc-release-engineer/scripts/release.mjs`; `.github/workflows/release.yml` runs it with `start --bump "$BUMP" --tickets "$TICKETS" --work-dir ... --dry-run`. `start` makes no governed state write. The release removes this spec at its spec step, so the spec must be committed (the docs PR carries it) for the range check to find it.

### Cut-time probes (2026-12-25, main @ `ddf28167d96d21c0c9da5cc2a422b2419d06a05c` = `origin/main`)
- AC1: pipeline prints the 43-id list; `wc -l` 43; 45 rows carry `not yet released`.
- AC2: `43`, `[]`, `ok`.
- AC3: `checked=43` and no other line; `v6.0.1` is an ancestor (`exit=0`).
- AC4: `check:version — OK (6.0.1)`, no branch or tag line; values `{"handoff":18,"tasks":2,"sqlite":2,"config":2}` twice, `same`. For information, `git diff --stat v6.0.1..HEAD -- schema/versions.ts` prints `1 file changed, 15 deletions(-)`.
- AC5 (CI half): the newest CI run on main is `success` with `headSha` `ddf28167d96d21c0c9da5cc2a422b2419d06a05c`. `npm test` not run at cut time (code-reviewer runs it).
- AC6: `exit=0`.
- AC7: before this feature's first state write the handoff was the v6.0.1 `(code-reviewer, PASS)`, so the command passed that check and ended `RELEASE_STOP CHANGELOG_ENTRY_MISSING`; after it, the command ends `RELEASE_STOP PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (pm, In_Progress), expected (code-reviewer, PASS) — commit the release gate's (code-reviewer, PASS) write to main first`. At the judge's run the tuple is `(code-reviewer, In_Progress)`.
- AC8 (can only succeed later): on the present `CHANGELOG.md` the first proof prints `MISSING` and the second `exit=1`. On a temporary copy outside the repository with the draft inserted as described, the first proof prints `present`, `content-ok`, `missing=none`, `extra=none`, `citations-ok`.
- Other runner stops, probed: `verify-release.mjs --ci-check` prints `check:release — CI-CHECK PASSED (ddf28167d96d)`; no ticket file has status `stopped — awaiting manual verification` (`unchecked=[]`).
- Not run: the `DRY-RUN OK` end state and AC9.

### Ticket list (43; the `tickets` input)
`E631,E632,E633,E634,E635,E636,E637,E638,E639,E640,E641,E642,E643,E644,E645,E646,E647,E691,E693,E694,E695,E696,E697,E698,E699,E700,E701,E702,E703,E704,E705,E706,E707,E708,E709,E710,E711,E712,E713,E714,E715,E716,E717`

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-RELCD15-01 | qa-engineer: write qa_reports/tests_release-cd-v6.1.0.md listing AC1-AC9 each as a command scenario with its proof: verbatim (no test; judge runs them) + qa_reports/no-new-test_release-cd-v6.1.0.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — |
| T-RELCD15-02 | sr-engineer: read the spec and the test report, confirm nothing to build (no code, test, content or doc change), hand off to code-reviewer | T-RELCD15-01 | 0 | — |
| T-RELCD15-03 | code-reviewer: execute every AC proof AC1-AC8 (AC Execution Log; Expected-Red Diff "skipped-no-manifest"), verify the coordinator-written CHANGELOG entry (AC8), PASS over T-RELCD15-01..03, AC9 read-back | T-RELCD15-02 | 0 | — |

`touches` is `—` on every row: the tasks write only governance bookkeeping.

## Task Format
- [ ] T-RELCD15-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD15-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD15-01
- [ ] T-RELCD15-03 [P0] code-reviewer: execute every AC proof, verify CHANGELOG entry, PASS, AC9 read-back | depends_on: T-RELCD15-02
