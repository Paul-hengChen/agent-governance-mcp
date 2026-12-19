# Test report — release-cd-v6.0.0 (T-RELCD13-01)

Evidence-only release gate (MAJOR 5.3.0 -> 6.0.0, human-approved). No ticket file; the Acceptance Criteria of `specs/release-cd-v6.0.0.md` stand in as the scenarios. Every AC is a `command` scenario: no test file is created or edited (dispatch brief, `Test-file placement`: no test file this round — the cut records no new test). code-reviewer, the judge, runs each `proof:` below at T-RELCD13-03. qa-engineer ran no probe and wrote no verdict.

Test-file placement branch acted on: the dispatch brief's `Test-file placement` line (no new or edited test file); no-new-test record written at `qa_reports/no-new-test_release-cd-v6.0.0.txt`.

## Scenario → Test Map

| scenario | kind | test |
|---|---|---|
| AC1 | command | none — judge runs proof |
| AC2 | command | none — judge runs proof |
| AC3 | command | none — judge runs proof |
| AC4 | command | none — judge runs proof |
| AC5 | command | none — judge runs proof (`npm test` is the existing full suite) |
| AC6 | command | none — judge runs proof |
| AC7 | command | none — judge runs proof |
| AC8 | command | none — judge runs proof and reads the entry |
| AC9 | command | none — judge reads back `tw_get_state` after its PASS write |

## Command Scenarios

Each `proof:` is copied verbatim from the spec.

### AC1 — ticket list is exactly the pre-marked set, minus two false positives
Given `docs/backlog.md` at HEAD, then 27 rows carry `not yet released`; 25 are release tickets; E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.

proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 25-id list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 25; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 27.

### AC2 — runner's pre-mark and done-mark checks pass for the 25
Given the list, then `checkPreMarks` returns no problem (every row starts `**DONE` or `**Stopped` as the runner accepts, and carries the pre-mark) and `applyDoneMarks` (version 6.0.0) does not throw.

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E594,E595,E601,E602,E603,E604,E605,E606,E607,E608,E609,E611,E612,E613,E614,E615,E616,E610,E617,E618,E619,E620,E621,E622,E623'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.0.0'}); console.log('ok')"` prints `[]` then `ok`.

### AC3 — every ticket is on main
Given each listed row's first `merge \`<sha>\`` token (all 25 rows carry one), then it is an ancestor of HEAD, and `v5.3.0` is an ancestor of HEAD.

proof: `for id in $(<AC1 pipeline without paste>); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE 'merge \`[0-9a-f]{7,40}\`' | head -1 | grep -oE '[0-9a-f]{7,40}'); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; done` (run under bash, not zsh: zsh does not word-split `$(...)` of one line the same way for a `${L//,/ }` list) prints nothing; `git merge-base --is-ancestor v5.3.0 HEAD; echo "exit=$?"` prints `exit=0`.

### AC4 — version, bump, branch, schema
Given `package.json` 5.3.0 and tag `v5.3.0`, then `--bump major` derives 6.0.0, no `release/v6.0.0` exists locally or on origin, and `schema/versions.ts` is unchanged since v5.3.0 (no schema bump; no tool removed; the MAJOR rests on the removed prompts, roles and `agent_id` values: E612, E613, E615, E616). The MAJOR call is a human ruling (approved).

proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.0.0'; git branch --list 'release/v6.0.0'; git diff v5.3.0..HEAD --stat -- schema/versions.ts` prints `check:version — OK (5.3.0)`, then nothing, nothing, nothing.

### AC5 — suite and CI
Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.

proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main` (once the docs PR for this gate has merged, that merge is the newest head; use the newest CI run on main).

### AC6 — audit
Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.

proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.

### AC7 — runner's gate behaviour
Given main's handoff is not yet (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`; once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.0.0) — nothing changed`. The runner makes no opening state write (E615). The post-merge half can only run on main after the gate PR merges: the judge records it `manual`; the human runs `gh workflow run release.yml -f bump=major -f tickets=<Ticket list> -f dry_run=true` on main after the merge and expects the line `release: start DRY-RUN OK (v6.0.0)`.

proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump major --tickets E594,E595,E601,E602,E603,E604,E605,E606,E607,E608,E609,E611,E612,E613,E614,E615,E616,E610,E617,E618,E619,E620,E621,E622,E623 --work-dir "$(mktemp -d)" --dry-run` (work dir outside the repository, in a checkout whose `main` equals `origin/main`) ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; on the post-PASS tree (a clone of main after the docs PR merged) it ends `release: start DRY-RUN OK (v6.0.0) — nothing changed`.

### AC8 — CHANGELOG entry
Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it, it names the bump kind (MAJOR), the 25-ticket count, covers every ticket of *Ticket list* (see *Draft CHANGELOG notes* for the gaps), states the breaking removals (E612, E613, E615, E616) as breaking with an upgrade action, cites this spec, and every code-span path it cites is either changed in `v5.3.0..HEAD` or followed by `(context, not changed)` (the release's `CHANGELOG_CITATION` check).

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); const ids='E594,E595,E601,E602,E603,E604,E605,E606,E607,E608,E609,E610,E611,E612,E613,E614,E615,E616,E617,E618,E619,E620,E621,E622,E623'.split(','); console.log(ids.filter(i=>!e.includes(i)).join(',')||'all-ids-cited'); const u=new Set(execSync('git diff --name-only --no-renames v5.3.0..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean)); console.log(extractCitations(e).filter(c=>!c.context&&!(c.path.endsWith('/')?[...u].some(f=>f.startsWith(c.path)):u.has(c.path))).map(c=>c.path).join(',')||'citations-ok')"` prints `present`, `all-ids-cited`, `citations-ok`; at cut time, before the coordinator's fill-in, it prints `present`, the 19 missing ids, then the 5 failing paths of *Draft CHANGELOG notes*; the judge reads the entry against AC1 and AC4.

### AC9 — PASS write
Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD13-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.0.0`.

proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.0.0`.

## Open Interface Details

None. Every scenario's command and expected output is fixed by the spec's `proof:` line.

## Red Reasons

None. No test was written, so no test is red; no `qa_reports/expected-red_release-cd-v6.0.0.txt` manifest is written (the no-new-test record stands in for it). Expected-Red Diff for the judge: `skipped-no-manifest`.

## Notes for the judge

- The release runner moved (E614): every proof imports or runs `.claude/skills/agc-release-engineer/scripts/release.mjs`, not `scripts/release.mjs` as in the v5.3.0 precedent.
- AC3: run the loop under bash, not zsh (spec note).
- AC7 has two end states: the pre-PASS run (`PRECONDITION_NOT_PASS`) and the post-PASS run (`DRY-RUN OK`), which needs the docs PR merged; the spec has the judge record the post-merge half `manual`, and the human runs `gh workflow run release.yml -f bump=major -f tickets=<Ticket list> -f dry_run=true` on main after the merge.
- AC8 depends on the CHANGELOG entry the coordinator writes after the sr-engineer hop (19 missing ids, 5 failing citations at cut time per *Draft CHANGELOG notes*); it is incomplete at this hop by design. The judge also checks the entry states the breaking removals (E612, E613, E615, E616) with an upgrade action.
- CI runnability: `npm test` runs headlessly (existing suite, unchanged).
