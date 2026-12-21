# Test report — release-cd-v6.0.1 (T-RELCD14-01)

Evidence-only release gate (PATCH 6.0.0 -> 6.0.1, human-approved; 1 ticket, E630). No ticket file; the Acceptance Criteria of `specs/release-cd-v6.0.1.md` stand in as the scenarios. Every AC is a `command` scenario: no test file is created or edited (dispatch brief, `Test-file placement`: no test file — this release gate writes no test). code-reviewer, the judge, runs each `proof:` below at T-RELCD14-03. qa-engineer ran no probe and wrote no verdict.

Test-file placement branch acted on: the dispatch brief's `Test-file placement` line (no new or edited test file); no-new-test record written at `qa_reports/no-new-test_release-cd-v6.0.1.txt`.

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
| AC8 | command | none — judge runs proof and reads the entry |
| AC9 | command | none — judge reads back `tw_get_state` after its PASS write |

## Command Scenarios

Each `proof:` is copied verbatim from the spec.

### AC1 — ticket list is exactly the pre-marked set, minus two false positives
Given `docs/backlog.md` at HEAD, then 3 rows carry `not yet released`; 1 is a release ticket (E630); E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.

proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly `E630`; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 1; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 3.

### AC2 — runner's pre-mark and done-mark checks pass for E630
Given the list, then `checkPreMarks` returns no problem (the row starts `**DONE` and carries the pre-mark) and `applyDoneMarks` (version 6.0.1) does not throw.

proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids=['E630']; console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.0.1'}); console.log('ok')"` prints `[]` then `ok`.

### AC3 — E630 is on main
Given E630's first `merge \`<sha>\`` token (`4b508798`), then it is an ancestor of HEAD, and `v6.0.0` is an ancestor of HEAD.

proof: `bash -c 'sha=$(grep -E "^\| E630 \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); echo "token=$sha"; git merge-base --is-ancestor "$sha" HEAD; echo "exit=$?"'` prints `token=4b508798` then `exit=0`; `git merge-base --is-ancestor v6.0.0 HEAD; echo "exit=$?"` prints `exit=0`.

### AC4 — version, bump, branch, schema
Given `package.json` 6.0.0 and tag `v6.0.0`, then `--bump patch` derives 6.0.1, no `release/v6.0.1` exists locally or on origin, no `v6.0.1` tag exists, and `schema/versions.ts` is unchanged since v6.0.0 (no schema bump). The PATCH call is a human ruling (approved).

proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.0.1'; git branch --list 'release/v6.0.1'; git tag -l v6.0.1; git diff v6.0.0..HEAD --stat -- schema/versions.ts` prints `check:version — OK (6.0.0)`, then nothing, nothing, nothing, nothing.

### AC5 — suite and CI
Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.

proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main` (once the docs PR for this gate has merged, that merge is the newest head; use the newest CI run on main).

### AC6 — audit
Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.

proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.

### AC7 — runner's gate behaviour
`start` reads the checkout's lane handoff `.current/_primary/handoff.md` and checks only the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the feature name to the release. Given the handoff is not (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`. At T-RELCD14-03 run time the handoff is (code-reviewer, In_Progress) for `release-cd-v6.0.1`, so the expected stop line is `... is (code-reviewer, In_Progress), expected (code-reviewer, PASS)`. Note: before the judge's own PASS write, the tuple of the pre-gate state (code-reviewer, PASS) for release-cd-v6.0.0 would NOT stop; the pre-PASS half is meaningful only against this feature's handoff. Once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.0.1) — nothing changed`. The runner makes no opening state write. The post-merge half can only run on main after the gate PR merges: the judge records it `manual`; the human runs `gh workflow run release.yml -f bump=patch -f tickets=E630 -f dry_run=true` on main after the merge and expects the line `release: start DRY-RUN OK (v6.0.1)`.

proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump patch --tickets E630 --work-dir "$(mktemp -d)" --dry-run` (work dir outside the repository) ends `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS); on the post-PASS tree (a clone of main after the docs PR merged) it ends `release: start DRY-RUN OK (v6.0.1) — nothing changed`.

### AC8 — CHANGELOG entry
Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it; it names the bump kind (PATCH) and the count (1 ticket); cites E630; cites `specs/release-cd-v6.0.1.md`; carries an upgrade note (users who registered the usage hook move its registration from `PostToolUse` to `SubagentStop`, see `docs/install.md`); and every code-span path it cites is either changed in `v6.0.0..HEAD` or followed by `(context, not changed)` and exists (the release's `CHANGELOG_CITATION` check).

proof: `node --input-type=module -e "import {readFileSync,existsSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations,checkChangelogCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); if(e===null)process.exit(0); const need={PATCH:/PATCH/,'1 ticket':/\b1 ticket\b/,E630:/E630/,spec:/specs\/release-cd-v6\.0\.1\.md/,SubagentStop:/SubagentStop/,PostToolUse:/PostToolUse/,install:/docs\/install\.md/}; console.log(Object.entries(need).filter(([k,r])=>!r.test(e)).map(([k])=>k).join(',')||'content-ok'); const u=new Set(execSync('git diff --name-only --no-renames v6.0.0..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean)); console.log(checkChangelogCitations({citations:extractCitations(e),union:u,exists:p=>existsSync(p)}).join('; ')||'citations-ok')"` prints `present`, `content-ok`, `citations-ok`. The spec path check is satisfied by the citation rule only once this spec is committed (the docs PR carries it) or the judge treats it as in the stage plan; at the judge's run the spec is untracked, so a `specs/release-cd-v6.0.1.md` failure line alone is expected and the judge records it with that reason (the release's own check counts the stage plan).

### AC9 — PASS write
Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD14-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.0.1`.

proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.0.1`.

## Open Interface Details

None. Every scenario's command and expected output is fixed by the spec's `proof:` line.

## Red Reasons

None. No test was written, so no test is red; no `qa_reports/expected-red_release-cd-v6.0.1.txt` manifest is written (the no-new-test record stands in for it). Expected-Red Diff for the judge: `skipped-no-manifest`.

## Notes for the judge

- Every proof imports or runs `.claude/skills/agc-release-engineer/scripts/release.mjs` (the runner's location since E614).
- AC3: the proof wraps its first half in `bash -c '...'`; run it as written.
- AC4 adds a `git tag -l v6.0.1` check (absent from the v6.0.0 precedent): five outputs, the first `check:version — OK (6.0.0)`, then four empty.
- AC7 has two end states: the pre-PASS run, which at T-RELCD14-03 is expected to stop `... is (code-reviewer, In_Progress), expected (code-reviewer, PASS)`, and the post-PASS run (`DRY-RUN OK`), which needs the docs PR merged; the spec has the judge record the post-merge half `manual`, and the human runs `gh workflow run release.yml -f bump=patch -f tickets=E630 -f dry_run=true` on main after the merge.
- AC8 depends on the CHANGELOG entry the coordinator writes after the sr-engineer hop (`## [Unreleased]` is empty at cut time, so the proof prints `MISSING`); it is incomplete at this hop by design. While the spec is untracked, a lone `specs/release-cd-v6.0.1.md` citation failure line is expected and the judge records it with that reason (spec AC8).
- CI runnability: `npm test` runs headlessly (existing suite, unchanged).
