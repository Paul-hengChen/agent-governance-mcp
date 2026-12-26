# Test report — release-cd-v6.2.0 (T-RELCD16-01)

Evidence-only release gate (MINOR 6.1.0 -> 6.2.0, human ruling; 5 tickets). No ticket file; the Acceptance Criteria of `specs/release-cd-v6.2.0.md` stand in as the scenarios. Every AC is a `command` scenario: no test file is created or edited. code-reviewer, the judge, runs each `proof:` below at T-RELCD16-03. qa-engineer ran no probe, did not run the suite and wrote no verdict.

Test-file placement branch acted on: the dispatch brief's `Test-file placement` line (no test file; the human ruled that this release gate writes no new test and changes no code). No-new-test record: `qa_reports/no-new-test_release-cd-v6.2.0.txt`.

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
Given `docs/backlog.md` at HEAD, then 7 rows carry `not yet released`; 5 are release tickets; E71 (an open ticket, its description does not start `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.

proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 5; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 7.

### AC2 — runner's pre-mark and done-mark checks pass for the 5
Given the list, then `checkPreMarks` returns no problem and `applyDoneMarks` (version 6.2.0) does not throw.

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=r(718,722); console.log(ids.length); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.2.0'}); console.log('ok')"` prints `5`, `[]`, then `ok`.

### AC3 — every ticket is on main and new since v6.1.0
Given each listed row's first `merge \`<sha>\`` token (all 5 rows carry one), then it is an ancestor of HEAD and not of `v6.1.0`, and `v6.1.0` is an ancestor of HEAD.

proof: `bash -c 'n=0; for id in $(grep -E "^\| [A-Za-z0-9-]+ \|" docs/backlog.md | grep "not yet released" | awk -F"|" "{gsub(/ /,\"\",\$2); print \$2}" | grep -vxE "E71|E299"); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; git merge-base --is-ancestor "$sha" v6.1.0 && echo "ALREADY-IN-v6.1.0 $id"; n=$((n+1)); done; echo "checked=$n"'` prints only `checked=5`; `git merge-base --is-ancestor v6.1.0 HEAD; echo "exit=$?"` prints `exit=0`.

### AC4 — version, bump, branch, schema values
Given `package.json` 6.1.0 and tag `v6.1.0`, then `--bump minor` derives 6.2.0, no `release/v6.2.0` branch and no `v6.2.0` tag exists locally or on origin, and the values of `CURRENT_VERSIONS` in `schema/versions.ts` are the same at `v6.1.0` and at HEAD.

proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.2.0'; git branch --list 'release/v6.2.0'; git tag -l v6.2.0; git ls-remote --tags origin v6.2.0` prints `check:version — OK (6.1.0)` and nothing else; `node --input-type=module -e "import {execSync} from 'node:child_process'; import vm from 'node:vm'; const v=ref=>JSON.stringify(vm.runInNewContext('('+execSync('git show '+ref+':schema/versions.ts',{encoding:'utf8'}).match(/CURRENT_VERSIONS[^=]*=\s*(?:Object\.freeze\()?\s*(\{[^}]*\})/)[1]+')')); const a=v('v6.1.0'), b=v('HEAD'); console.log(a); console.log(b); console.log(a===b?'same':'DIFFERENT')"` prints the same object twice (`{"handoff":18,"tasks":2,"sqlite":2,"config":2}`), then `same`.

### AC5 — suite and CI
Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.

proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main`.

### AC6 — audit
Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.

proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.

### AC7 — runner's gate behaviour
`start` reads the checkout's lane handoff `.current/_primary/handoff.md` and checks the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the feature name to the release. Given the handoff is not (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`. Once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.2.0) — nothing changed`. The post-merge half can only run after the gate PR merges: the judge records it `manual`; the coordinator runs `gh workflow run release.yml -f bump=minor -f tickets=<Ticket list> -f dry_run=true` on main and expects that line.

proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump minor --tickets E718,E719,E720,E721,E722 --work-dir "$(mktemp -d)" --dry-run` ends `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS).

### AC8 — CHANGELOG entry
Given the entry the coordinator puts under `## [Unreleased]`, then `unreleasedEntry()` finds it; it names MINOR and `5 backlog tickets`, cites this spec, has an `Upgrading` section, names all 5 ids (a range such as `E718–E722` counts for each id in it) and no other id, and every code-span path it cites passes the release's `CHANGELOG_CITATION` rule. The proof adds this spec to the changed set because the docs PR carries it.

proof: `node --input-type=module -e "import {readFileSync,existsSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations,checkChangelogCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); if(e===null)process.exit(0); const need={MINOR:/MINOR/,'5 backlog tickets':/\b5 backlog tickets\b/,spec:/specs\/release-cd-v6\.2\.0\.md/,Upgrading:/^### Upgrading/m}; console.log(Object.entries(need).filter(([k,x])=>!x.test(e)).map(([k])=>k).join(',')||'content-ok'); const r=(a,b)=>Array.from({length:b-a+1},(_,i)=>'E'+(a+i)); const ids=r(718,722); const got=new Set([...e.matchAll(/\bE(\d+)\b(?:\s*[–-]\s*E(\d+)\b)?/g)].flatMap(m=>m[2]?r(+m[1],+m[2]):['E'+m[1]])); console.log('missing='+(ids.filter(i=>!got.has(i)).join(',')||'none')); console.log('extra='+([...got].filter(i=>!ids.includes(i)).join(',')||'none')); const s='specs/release-cd-v6.2.0.md'; const u=new Set([...execSync('git diff --name-only --no-renames v6.1.0..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean),s]); console.log(checkChangelogCitations({citations:extractCitations(e),union:u,exists:p=>existsSync(p)}).join('; ')||'citations-ok')"` prints `present`, `content-ok`, `missing=none`, `extra=none`, `citations-ok`.

### AC9 — PASS write
Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD16-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.2.0`.

proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.2.0`.

## Open Interface Details

None. Every scenario's command and expected output is fixed by the spec's `proof:` line.

## Red Reasons

None. No test was written, so no test is red and no `qa_reports/expected-red_release-cd-v6.2.0.txt` is written; the no-new-test record stands in for it. The judge's `expected_red_diff` value is `skipped-no-manifest`.

## Notes for the judge

- AC7: the post-merge half (`DRY-RUN OK` on main) can only run after the gate PR merges; the spec has the judge record it `manual`.
- AC8: depends on the CHANGELOG entry that the coordinator puts under `## [Unreleased]` from the draft the human supplied, before the code-reviewer dispatch; until then its proof prints `MISSING` (spec, *Cut-time probes*).
- AC9: can only be read back after the judge's own PASS write.
