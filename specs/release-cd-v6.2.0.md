# release-cd-v6.2.0

## Problem Statement
`main` = `origin/main` = `9d611d82` (PR #514 merge) carries 5 backlog tickets landed since v6.1.0 (tag `v6.1.0`, `package.json` 6.1.0): E718-E722. `CHANGELOG.md` `## [Unreleased]` is empty. This gate decides the release (MINOR, 6.1.0 -> 6.2.0, a human ruling), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so the `Release` workflow (`.claude/skills/agc-release-engineer/references/release-cd.md`, `.github/workflows/release.yml`) can run. The gate changes no code: after PASS the coordinator lands the PASS state, the finished `## [Unreleased]` entry and this spec in one `docs/*` PR. The coordinator then runs the workflow dry run on main and stops until the human says 「正式發版」; only then does it run the real release with `dry_run=false`.

Why MINOR: the release adds the config key `launchOptions` and `scripts/usage-report.mjs`, and removes no tool, prompt, role, parameter or gate (human ruling). The schema version values are unchanged since v6.1.0 (AC4).

## User Stories
- As the maintainer, I want the release gate to prove the v6.2.0 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (ticket list is exactly the pre-marked set, minus two false positives) — Given `docs/backlog.md` at HEAD, then 7 rows carry `not yet released`; 5 are release tickets; E71 (an open ticket, its description does not start `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 5; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 7.
- **AC2** (runner's pre-mark and done-mark checks pass for the 5) — Given the list, then `checkPreMarks` returns no problem and `applyDoneMarks` (version 6.2.0) does not throw.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=r(718,722); console.log(ids.length); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.2.0'}); console.log('ok')"` prints `5`, `[]`, then `ok`.
- **AC3** (every ticket is on main and new since v6.1.0) — Given each listed row's first `merge \`<sha>\`` token (all 5 rows carry one), then it is an ancestor of HEAD and not of `v6.1.0`, and `v6.1.0` is an ancestor of HEAD.
  proof: `bash -c 'n=0; for id in $(grep -E "^\| [A-Za-z0-9-]+ \|" docs/backlog.md | grep "not yet released" | awk -F"|" "{gsub(/ /,\"\",\$2); print \$2}" | grep -vxE "E71|E299"); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; git merge-base --is-ancestor "$sha" v6.1.0 && echo "ALREADY-IN-v6.1.0 $id"; n=$((n+1)); done; echo "checked=$n"'` prints only `checked=5`; `git merge-base --is-ancestor v6.1.0 HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch, schema values) — Given `package.json` 6.1.0 and tag `v6.1.0`, then `--bump minor` derives 6.2.0, no `release/v6.2.0` branch and no `v6.2.0` tag exists locally or on origin, and the values of `CURRENT_VERSIONS` in `schema/versions.ts` are the same at `v6.1.0` and at HEAD.
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.2.0'; git branch --list 'release/v6.2.0'; git tag -l v6.2.0; git ls-remote --tags origin v6.2.0` prints `check:version — OK (6.1.0)` and nothing else; `node --input-type=module -e "import {execSync} from 'node:child_process'; import vm from 'node:vm'; const v=ref=>JSON.stringify(vm.runInNewContext('('+execSync('git show '+ref+':schema/versions.ts',{encoding:'utf8'}).match(/CURRENT_VERSIONS[^=]*=\s*(?:Object\.freeze\()?\s*(\{[^}]*\})/)[1]+')')); const a=v('v6.1.0'), b=v('HEAD'); console.log(a); console.log(b); console.log(a===b?'same':'DIFFERENT')"` prints the same object twice (`{"handoff":18,"tasks":2,"sqlite":2,"config":2}`), then `same`.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main`.
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (runner's gate behaviour) — `start` reads the checkout's lane handoff `.current/_primary/handoff.md` and checks the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the feature name to the release. Given the handoff is not (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`. Once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.2.0) — nothing changed`. The post-merge half can only run after the gate PR merges: the judge records it `manual`; the coordinator runs `gh workflow run release.yml -f bump=minor -f tickets=<Ticket list> -f dry_run=true` on main and expects that line.
  proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump minor --tickets E718,E719,E720,E721,E722 --work-dir "$(mktemp -d)" --dry-run` ends `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS).
- **AC8** (CHANGELOG entry) — Given the entry the coordinator puts under `## [Unreleased]`, then `unreleasedEntry()` finds it; it names MINOR and `5 backlog tickets`, cites this spec, has an `Upgrading` section, names all 5 ids (a range such as `E718–E722` counts for each id in it) and no other id, and every code-span path it cites passes the release's `CHANGELOG_CITATION` rule. The proof adds this spec to the changed set because the docs PR carries it.
  proof: `node --input-type=module -e "import {readFileSync,existsSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations,checkChangelogCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); if(e===null)process.exit(0); const need={MINOR:/MINOR/,'5 backlog tickets':/\b5 backlog tickets\b/,spec:/specs\/release-cd-v6\.2\.0\.md/,Upgrading:/^### Upgrading/m}; console.log(Object.entries(need).filter(([k,x])=>!x.test(e)).map(([k])=>k).join(',')||'content-ok'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=r(718,722); const got=new Set([...e.matchAll(/\bE(\d+)\b(?:\s*[–-]\s*E(\d+)\b)?/g)].flatMap(m=>m[2]?r(+m[1],+m[2]):['E'+m[1]])); console.log('missing='+(ids.filter(i=>!got.has(i)).join(',')||'none')); console.log('extra='+([...got].filter(i=>!ids.includes(i)).join(',')||'none')); const s='specs/release-cd-v6.2.0.md'; const u=new Set([...execSync('git diff --name-only --no-renames v6.1.0..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean),s]); console.log(checkChangelogCitations({citations:extractCitations(e),union:u,exists:p=>existsSync(p)}).join('; ')||'citations-ok')"` prints `present`, `content-ok`, `missing=none`, `extra=none`, `citations-ok`.
- **AC9** (PASS write) — Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD16-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.2.0`.
  proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.2.0`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing strings; the CHANGELOG text is the draft the human supplied |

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
- Opening a lane: the gate stays in the primary checkout, because the runner reads `.current/_primary/handoff.md`.
- Re-verifying each ticket's own evidence (each passed its own lane review); this gate checks release-level facts.
- E71 and E299 (excluded from `tickets`, see AC1); legacy DONE rows without a pre-mark.
- The six known-drift tasks T-REL4-02, T-E421-01, T-E421-02, T-RELCD8-01..03 (human ruled: ignore).
- Live eval (not run).

## Dependencies / Prerequisites
- `RELEASE_TOKEN` secret in place (human check).
- Human rulings recorded (not open items):
  - bump is MINOR, 6.1.0 -> 6.2.0 (`--bump minor`);
  - `tickets` = the 5 backlog rows marked `not yet released`; E71 and E299 excluded;
  - the six known-drift tasks are ignored;
  - after PASS the coordinator, not the human, runs the dry run, and the real run waits for the human's 「正式發版」.
- CHANGELOG: before the code-reviewer dispatch the coordinator puts the draft the human supplied under `## [Unreleased]` without changing a single character, then deletes the draft. Its first paragraph already cites this spec, so nothing is added.
- The docs PR adds named files only, never `git add -A`: the working tree holds untracked files that are never staged.
- If the real run fails, the coordinator reports the `RELEASE_STOP` line and whether origin has `release/v6.2.0`, and neither reruns nor takes over.
- The runner is `.claude/skills/agc-release-engineer/scripts/release.mjs`; `.github/workflows/release.yml` runs it with `start --bump "$BUMP" --tickets "$TICKETS" --work-dir ... --dry-run`. `start` makes no governed state write. The release removes this spec at its spec step, so the spec must be committed (the docs PR carries it) for the range check to find it.

### Cut-time probes (2026-12-26, main @ `9d611d82c7ced8f37e5f20dff90df7490a5c56af` = `origin/main`)
- AC1: pipeline prints `E718,E719,E720,E721,E722`; `wc -l` 5; 7 rows carry `not yet released`.
- AC2: `5`, `[]`, `ok`.
- AC3: `checked=5` and no other line; `v6.1.0` is an ancestor (`exit=0`).
- AC4: `check:version — OK (6.1.0)`, no branch or tag line; values `{"handoff":18,"tasks":2,"sqlite":2,"config":2}` twice, `same`. For information, `git diff --stat v6.1.0..HEAD -- schema/versions.ts` prints nothing.
- AC5 (CI half): the newest CI run on main is `success` with `headSha` `9d611d82c7ced8f37e5f20dff90df7490a5c56af`. `npm test` not run at cut time (code-reviewer runs it).
- AC6: `exit=0`.
- AC7: before this feature's first state write the handoff was the v6.1.0 `(code-reviewer, PASS)`, so the command passed that check and ended `RELEASE_STOP CHANGELOG_ENTRY_MISSING`; after it, the command ends `RELEASE_STOP PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (pm, In_Progress), expected (code-reviewer, PASS) — commit the release gate's (code-reviewer, PASS) write to main first`. At the judge's run the tuple is `(code-reviewer, In_Progress)`.
- AC8 (can only succeed later): on the present `CHANGELOG.md` the proof prints `MISSING`. On a temporary copy outside the repository with the draft the human supplied inserted as described, the proof prints `present`, `content-ok`, `missing=none`, `extra=none`, `citations-ok`.
- Other runner stops, probed: `verify-release.mjs --ci-check` prints `check:release — CI-CHECK PASSED (9d611d82c7ce)`; no ticket file has status `stopped — awaiting manual verification` (`unchecked=[]`).
- Not run: the `DRY-RUN OK` end state and AC9.

### Ticket list (5; the `tickets` input)
`E718,E719,E720,E721,E722`

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-RELCD16-01 | qa-engineer: write qa_reports/tests_release-cd-v6.2.0.md listing AC1-AC9 each as a command scenario with its proof: verbatim (no test; judge runs them) + qa_reports/no-new-test_release-cd-v6.2.0.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — |
| T-RELCD16-02 | sr-engineer: read the spec and the test report, confirm nothing to build (no code, test, content or doc change), hand off to code-reviewer | T-RELCD16-01 | 0 | — |
| T-RELCD16-03 | code-reviewer: execute every AC proof AC1-AC8 (AC Execution Log; Expected-Red Diff "skipped-no-manifest"), verify the coordinator-written CHANGELOG entry (AC8), PASS over T-RELCD16-01..03, AC9 read-back | T-RELCD16-02 | 0 | — |

`touches` is `—` on every row: the tasks write only governance bookkeeping.

## Task Format
- [ ] T-RELCD16-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD16-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD16-01
- [ ] T-RELCD16-03 [P0] code-reviewer: execute every AC proof, verify CHANGELOG entry, PASS, AC9 read-back | depends_on: T-RELCD16-02
