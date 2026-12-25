# Test report — release-cd-v6.1.0 (T-RELCD15-01)

Evidence-only release gate (MINOR 6.0.1 -> 6.1.0, human ruling; 43 tickets). No ticket file; the Acceptance Criteria of `specs/release-cd-v6.1.0.md` stand in as the scenarios. Every AC is a `command` scenario: no test file is created or edited. code-reviewer, the judge, runs each `proof:` below at T-RELCD15-03. qa-engineer ran no probe and wrote no verdict.

Test-file placement branch acted on: the dispatch brief's `Test-file placement` line (no test file; the human ruled that no new test is written). No-new-test record: `qa_reports/no-new-test_release-cd-v6.1.0.txt`.

## Scenario → Test Map

| scenario | kind | test |
|---|---|---|
| AC1 | command | none — judge runs proof |
| AC2 | command | none — judge runs proof |
| AC3 | command | none — judge runs proof |
| AC4 | command | none — judge runs proof |
| AC5 | command | none — judge runs proof (`npm test` is the existing full suite) |
| AC6 | command | none — judge runs proof |
| AC7 | command | none — judge runs proof (post-merge half `manual`) |
| AC8 | command | none — judge runs proof |
| AC9 | command | none — judge reads back `tw_get_state` after its PASS write |

## Command Scenarios

Each scenario text and each `proof:` is copied verbatim from the spec by script.

### AC1 — ticket list is exactly the pre-marked set, minus two false positives
Given `docs/backlog.md` at HEAD, then 45 rows carry `not yet released`; 43 are release tickets; E71 (an open ticket, its description does not start `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.

proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 43; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 45.

### AC2 — runner's pre-mark and done-mark checks pass for the 43
Given the list, then `checkPreMarks` returns no problem and `applyDoneMarks` (version 6.1.0) does not throw.

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=[...r(631,647),'E691',...r(693,717)]; console.log(ids.length); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.1.0'}); console.log('ok')"` prints `43`, `[]`, then `ok`.

### AC3 — every ticket is on main and new since v6.0.1
Given each listed row's first `merge \`<sha>\`` token (all 43 rows carry one; E634 names the merge of lane e647, E693 that of lane e691), then it is an ancestor of HEAD and not of `v6.0.1`, and `v6.0.1` is an ancestor of HEAD.

proof: `bash -c 'n=0; for id in $(grep -E "^\| [A-Za-z0-9-]+ \|" docs/backlog.md | grep "not yet released" | awk -F"|" "{gsub(/ /,\"\",\$2); print \$2}" | grep -vxE "E71|E299"); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; git merge-base --is-ancestor "$sha" v6.0.1 && echo "ALREADY-IN-v6.0.1 $id"; n=$((n+1)); done; echo "checked=$n"'` prints only `checked=43`; `git merge-base --is-ancestor v6.0.1 HEAD; echo "exit=$?"` prints `exit=0`.

### AC4 — version, bump, branch, schema values
Given `package.json` 6.0.1 and tag `v6.0.1`, then `--bump minor` derives 6.1.0, no `release/v6.1.0` branch and no `v6.1.0` tag exists locally or on origin, and the values of `CURRENT_VERSIONS` in `schema/versions.ts` are the same at `v6.0.1` and at HEAD. The file itself does differ (comment lines were deleted), so an empty diff is not required.

proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.1.0'; git branch --list 'release/v6.1.0'; git tag -l v6.1.0; git ls-remote --tags origin v6.1.0` prints `check:version — OK (6.0.1)` and nothing else; `node --input-type=module -e "import {execSync} from 'node:child_process'; import vm from 'node:vm'; const v=ref=>JSON.stringify(vm.runInNewContext('('+execSync('git show '+ref+':schema/versions.ts',{encoding:'utf8'}).match(/CURRENT_VERSIONS[^=]*=\s*(?:Object\.freeze\()?\s*(\{[^}]*\})/)[1]+')')); const a=v('v6.0.1'), b=v('HEAD'); console.log(a); console.log(b); console.log(a===b?'same':'DIFFERENT')"` prints the same object twice (`{"handoff":18,"tasks":2,"sqlite":2,"config":2}`), then `same`.

### AC5 — suite and CI
Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.

proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main`.

### AC6 — audit
Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.

proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.

### AC7 — runner's gate behaviour
`start` reads the checkout's lane handoff `.current/_primary/handoff.md` and checks the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the feature name to the release. Given the handoff is not (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`. Once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.1.0) — nothing changed`. The post-merge half can only run after the gate PR merges: the judge records it `manual`; the coordinator runs `gh workflow run release.yml -f bump=minor -f tickets=<Ticket list> -f dry_run=true` on main and expects that line.

proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump minor --tickets E631,E632,E633,E634,E635,E636,E637,E638,E639,E640,E641,E642,E643,E644,E645,E646,E647,E691,E693,E694,E695,E696,E697,E698,E699,E700,E701,E702,E703,E704,E705,E706,E707,E708,E709,E710,E711,E712,E713,E714,E715,E716,E717 --work-dir "$(mktemp -d)" --dry-run` ends `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS).

### AC8 — CHANGELOG entry
Given the entry the coordinator puts under `## [Unreleased]`, then `unreleasedEntry()` finds it; it names MINOR and `43 backlog tickets`, cites this spec, has an `Upgrading` section, names all 43 ids (a range such as `E638–E642` counts for each id in it) and no other id, every code-span path it cites passes the release's `CHANGELOG_CITATION` rule, and the draft file is gone. The proof adds this spec to the changed set because the docs PR carries it.

proof: `node --input-type=module -e "import {readFileSync,existsSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations,checkChangelogCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); if(e===null)process.exit(0); const need={MINOR:/MINOR/,'43 backlog tickets':/\b43 backlog tickets\b/,spec:/specs\/release-cd-v6\.1\.0\.md/,Upgrading:/^### Upgrading/m}; console.log(Object.entries(need).filter(([k,x])=>!x.test(e)).map(([k])=>k).join(',')||'content-ok'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=[...r(631,647),'E691',...r(693,717)]; const got=new Set([...e.matchAll(/\bE(\d+)\b(?:\s*[–-]\s*E(\d+)\b)?/g)].flatMap(m=>m[2]?r(+m[1],+m[2]):['E'+m[1]])); console.log('missing='+(ids.filter(i=>!got.has(i)).join(',')||'none')); console.log('extra='+([...got].filter(i=>!ids.includes(i)).join(',')||'none')); const s='specs/release-cd-v6.1.0.md'; const u=new Set([...execSync('git diff --name-only --no-renames v6.0.1..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean),s]); console.log(checkChangelogCitations({citations:extractCitations(e),union:u,exists:p=>existsSync(p)}).join('; ')||'citations-ok')"` prints `present`, `content-ok`, `missing=none`, `extra=none`, `citations-ok`; `test ! -e docs/discussions/2026-12-25-release-notes-6.1.0-draft.md; echo "exit=$?"` prints `exit=0`.

### AC9 — PASS write
Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD15-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.1.0`.

proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.1.0`.

## Open Interface Details

None. Every scenario's command and expected output is fixed by the spec's `proof:` line.

## Red Reasons

None. No test was written, so no test is red and no `qa_reports/expected-red_release-cd-v6.1.0.txt` is written; the no-new-test record stands in for it. The judge's `expected_red_diff` value is `skipped-no-manifest`.

## Notes for the judge

- AC7: the post-merge half (`DRY-RUN OK` on main) can only run after the gate PR merges; the spec has the judge record it `manual`.
- AC8: depends on the CHANGELOG entry that the coordinator writes, and on the draft's deletion, both before the code-reviewer dispatch; until then its proof prints `MISSING` and `exit=1` (spec, *Cut-time probes*).
- AC9: can only be read back after the judge's own PASS write.
