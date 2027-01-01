# Test report — release-cd-v6.6.0 (T-RELCD20-01)

Evidence-only release gate (MINOR 6.5.0 -> 6.6.0, human ruling; 6 tickets). No ticket file; the Acceptance Criteria of `specs/release-cd-v6.6.0.md` stand in as the scenarios. Every AC is a `command` scenario: no test file is created or edited. code-reviewer, the judge, runs each `proof:` below at T-RELCD20-03. qa-engineer ran no probe, did not run the suite and wrote no verdict.

Test-file placement branch acted on: the dispatch brief's `Test-file placement` line (none needed — this ticket takes no test file). No-new-test record: `qa_reports/no-new-test_release-cd-v6.6.0.txt`.

## Scenario → Test Map

| scenario | kind | test |
|---|---|---|
| AC1 | command | none — judge runs the proof |
| AC2 | command | none — judge runs the proof |
| AC3 | command | none — judge runs the proof |
| AC4 | command | none — judge runs the proof |
| AC5 | command | none — judge runs the proof (`npm test` is the existing full suite) |
| AC6 | command | none — judge runs the proof |
| AC7 | command | none — judge runs the proof (the half after the merge is recorded `manual` by the judge and run by the coordinator) |
| AC8 | command | none — judge runs the proof |
| AC9 | command | none — judge reads back `tw_get_state` after its PASS write |

## Command Scenarios

Each scenario text and each `proof:` is copied word for word from the spec by script.

### AC1 — the ticket list is the pre-marked set
Given `docs/backlog.md` at HEAD, then the rows that begin with the pre-mark are exactly the 6 release tickets.

proof: `grep -E '^\| [A-Za-z0-9-]+ \| \*\*DONE — not yet released' docs/backlog.md | awk -F'|' '{gsub(/ /,"",$2); print $2}' | paste -sd, -` prints exactly the list under *Ticket list*.

### AC2 — the script's pre-mark and done-mark checks pass, and no ticket waits for a person's check
Given the list, then `checkPreMarks` returns no problem, `applyDoneMarks` (version 6.6.0) does not throw, and no ticket file has the status `stopped — awaiting manual verification`.

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E735,E736,E737,E749,E750,E751'.split(','); console.log(ids.length); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.6.0'}); console.log('ok')"` prints `6`, `[]`, then `ok`; `grep -l '^status: stopped — awaiting manual verification' docs/tickets/*.md; echo "exit=$?"` prints only `exit=1`.

### AC3 — every ticket is on main and new since v6.5.0
Given the first `merge` commit named in each listed row, then it is an ancestor of HEAD and not of `v6.5.0`, and `v6.5.0` is an ancestor of HEAD.

proof: `bash -c 'n=0; for id in $(grep -E "^\| [A-Za-z0-9-]+ \| \*\*DONE — not yet released" docs/backlog.md | awk -F"|" "{gsub(/ /,\"\",\$2); print \$2}"); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; git merge-base --is-ancestor "$sha" v6.5.0 && echo "ALREADY-IN-v6.5.0 $id"; n=$((n+1)); done; echo "checked=$n"'` prints only `checked=6`; `git merge-base --is-ancestor v6.5.0 HEAD; echo "exit=$?"` prints `exit=0`.

### AC4 — version, bump, branch, schema versions
Given `package.json` 6.5.0 and tag `v6.5.0`, then `--bump minor` derives 6.6.0, no branch `release/v6.6.0` and no tag `v6.6.0` exists here or on `origin`, and the values of `CURRENT_VERSIONS` in `schema/versions.ts` are the same at `v6.5.0` and at HEAD.

proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.6.0'; git branch --list 'release/v6.6.0'; git tag -l v6.6.0; git ls-remote --tags origin v6.6.0` prints `check:version — OK (6.5.0)` and nothing else; `node --input-type=module -e "import {execSync} from 'node:child_process'; import vm from 'node:vm'; const v=ref=>JSON.stringify(vm.runInNewContext('('+execSync('git show '+ref+':schema/versions.ts',{encoding:'utf8'}).match(/CURRENT_VERSIONS[^=]*=\s*(?:Object\.freeze\()?\s*(\{[^}]*\})/)[1]+')')); const a=v('v6.5.0'), b=v('HEAD'); console.log(a); console.log(b); console.log(a===b?'same':'DIFFERENT')"` prints the same object twice, then `same`.

### AC5 — suite and CI
Given HEAD, then `npm test` passes with no failure and the CI run of main's newest commit succeeded.

proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and a `headSha` equal to `git rev-parse origin/main`.

### AC6 — audit
Then no HIGH or CRITICAL advisory is open, or each has its row in `docs/dependency-advisories.md` with no re-review trigger fired.

proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; when it prints `exit=1`, every HIGH or CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.

### AC7 — the script's gate, and the dry run
`start` reads the lane's handoff `.current/_primary/handoff.md` and checks the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the name of the feature with the release. Given the handoff is not (code-reviewer, PASS), then the script's own dry run stops `PRECONDITION_NOT_PASS`. Once the PASS state, the entry and this spec are on `main`, the dry run of the workflow rehearses the release and succeeds. That half can only run after the gate's pull request is merged: the judge records it `manual`, and the coordinator runs it.

proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump minor --tickets E735,E736,E737,E749,E750,E751 --work-dir "$(mktemp -d)" --dry-run` ends with a line that begins `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS). After the merge: `gh workflow run release.yml -f bump=minor -f tickets=E735,E736,E737,E749,E750,E751 -f dry_run=true` on `main`; the run succeeds, its log holds a line that begins `release: start OK (v6.6.0)` and the line `release: prepare OK (v6.6.0) — committed, not pushed`, and its step `Test the release commit` passes.

### AC8 — the entry
Given the entry that the coordinator puts under `## [Unreleased]`, then it names MINOR and `6 backlog tickets`, cites this spec, has a section `### Upgrading`, names all 6 ids (a range such as `E1–E3` counts for each id in it) and no other id, and every path it cites passes the release's citation rule.

proof: `node .claude/skills/agc-release-engineer/scripts/check-entry.mjs --tickets E735,E736,E737,E749,E750,E751 --also specs/release-cd-v6.6.0.md --has 'MINOR' --has '6 backlog tickets' --has 'specs/release-cd-v6.6.0.md' --has '### Upgrading'` ends `check-entry: OK` (`--also` names this spec, which is not committed yet).

### AC9 — the PASS write
Given AC1 to AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD20-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)` and `active_feature release-cd-v6.6.0`.

proof: the read-back of `tw_get_state` shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.6.0`.

## Open Interface Details

None. Every scenario's command and expected output is fixed by the spec's `proof:` line.

## Red Reasons

None. No test was written, so no test is red and no `qa_reports/expected-red_release-cd-v6.6.0.txt` is written; the no-new-test record stands in for it.

## Notes for the judge

- AC7: the half after the merge can only run once the gate's pull request is merged; the judge records it `manual` and the coordinator runs it.
- AC8: depends on the CHANGELOG entry that the coordinator puts under `## [Unreleased]` from the draft the human supplied, before the code-reviewer dispatch; it cannot pass before that.
- AC9: can only be read back after the judge's own PASS write.
