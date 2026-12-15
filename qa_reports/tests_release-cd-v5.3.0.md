# Test report — release-cd-v5.3.0 (T-RELCD12-01)

Evidence-only release gate. No ticket file; the Acceptance Criteria of `specs/release-cd-v5.3.0.md` stand in as the scenarios. Every AC is a `command` scenario: no test file is created or edited (dispatch brief, `Test-file placement`: no test file — evidence-only release gate). code-reviewer, the judge, runs each `proof:` below at T-RELCD12-03. qa-engineer ran no probe and wrote no verdict.

Test-file placement branch acted on: the dispatch brief's `Test-file placement` line (no new or edited test file); no-new-test record written at `qa_reports/no-new-test_release-cd-v5.3.0.txt`.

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
Given `docs/backlog.md` at HEAD, then 13 rows carry `not yet released`; 11 are release tickets; E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.

proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 11-id list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 11.

### AC2 — runner's pre-mark and done-mark checks pass for the 11
Given the list, then `checkPreMarks` returns no problem (every row starts `**DONE` and carries the pre-mark) and `applyDoneMarks` (version 5.3.0) does not throw.

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E580,E581,E582,E583,E584,E585,E589,E590,E591,E592,E593'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'5.3.0'}); console.log('ok')"` prints `[]` then `ok`.

### AC3 — every ticket is on main
Given each listed row's first `merge \`<sha>\`` token (all 11 rows carry one, on `integ/*` branches or `main`), then it is an ancestor of HEAD, and `v5.2.0` is an ancestor of HEAD.

proof: `for id in $(<AC1 pipeline without paste>); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE 'merge \`[0-9a-f]{7,40}\`' | head -1 | grep -oE '[0-9a-f]{7,40}'); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; done` (run under bash, not zsh) prints nothing; `git merge-base --is-ancestor v5.2.0 HEAD; echo "exit=$?"` prints `exit=0`.

### AC4 — version, bump, branch
Given `package.json` 5.2.0 and tag `v5.2.0`, then `--bump minor` derives 5.3.0, no `release/v5.3.0` exists locally or on origin, and the only `schema/versions.ts` change since v5.2.0 is `handoff: 17` -> `handoff: 18` (lazy, drop-only migration; no tool removed, no state-file format break for a v5.3.0 server). The MINOR-vs-MAJOR call on that bump is a human ruling (recorded: MINOR).

proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v5.3.0'; git branch --list 'release/v5.3.0'; git diff v5.2.0..HEAD -- schema/versions.ts | grep -E '^[-+] '` prints `check:version — OK (5.2.0)`, nothing, nothing, then exactly `-  handoff: 17,` and `+  handoff: 18,`.

### AC5 — suite and CI
Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.

proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main` (once the docs PR for this gate has merged, that merge is the newest head; use the newest CI run on main).

### AC6 — audit
Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.

proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0` (7 low/moderate at cut time: 1 low, 6 moderate); if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.

### AC7 — runner's gate behaviour
Given main's handoff is not yet PASS, then the dry run stops `PRECONDITION_NOT_PASS`; once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v5.3.0) — nothing changed`.

proof: `node scripts/release.mjs start --bump minor --tickets E580,E581,E582,E583,E584,E585,E589,E590,E591,E592,E593 --work-dir "$(mktemp -d)" --dry-run` (work dir outside the repository, in a worktree or clone whose `main` equals `origin/main`) ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; run the same command on the post-PASS tree (a clone of main after the docs PR merged, or a worktree of that commit with `npm ci` and `npm run build`) and it ends `release: start DRY-RUN OK (v5.3.0) — nothing changed`.

### AC8 — CHANGELOG entry
Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it, it names the bump kind (MINOR), the 11-ticket count, the groups of *Draft CHANGELOG entry*, cites this spec, and states the upgrade-relevant change (handoff schema 17 -> 18). Every code-span path it cites is either changed in `v5.2.0..HEAD` or followed by `(context, not changed)` (the release's `CHANGELOG_CITATION` check).

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {unreleasedEntry} from './scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short')"` prints `present`; the judge reads the entry against AC1 and AC4.

### AC9 — PASS write
Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD12-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v5.3.0`.

proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v5.3.0`.

## Open Interface Details

None. Every scenario's command and expected output is fixed by the spec's `proof:` line.

## Red Reasons

None. No test was written, so no test is red; no `qa_reports/expected-red_release-cd-v5.3.0.txt` manifest is written (the no-new-test record stands in for it). Expected-Red Diff for the judge: `skipped-no-manifest`.

## Notes for the judge

- AC7 has two end states: the pre-PASS run (`PRECONDITION_NOT_PASS`) and the post-PASS run (`DRY-RUN OK`), which needs the docs PR merged; the spec's Dependencies say the post-PASS state was not reachable at cut time.
- AC8 depends on the CHANGELOG entry the coordinator writes after the sr-engineer hop (human ruling); it is absent at this hop by design.
- CI runnability: `npm test` runs headlessly (existing suite, unchanged).
