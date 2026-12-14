# Test report — release-cd-v5.2.0 (T-RELCD11-01)

Author: qa-engineer. This is a test report, not a verdict. No test was written and no probe was run.

Test-file placement (SOP step 4a): the dispatch brief's `Test-file placement` line says no new test file, because this is an evidence-only release gate and every scenario is a command scenario. Branch acted on: no new test file; the no-new-test record is written instead (`qa_reports/no-new-test_release-cd-v5.2.0.txt`).

Scenario source: the Acceptance Criteria of `specs/release-cd-v5.2.0.md` (no ticket file). Per SOP step 4b, AC1–AC9 are all `command` scenarios. code-reviewer, the judge, runs each `proof:` below and records the outcome in the AC Execution Log. Each proof is copied verbatim from the spec; the spec remains the authority for expectations. Runnability notes (where a proof cannot run exactly as written) are listed per AC and collected under `## Runnability Notes`; the proofs themselves were not changed.

## Scenario → Test Map

### AC1 — ticket list is exactly the pre-marked set, minus two false positives

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 31-id list under *Ticket list*; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 31.
- runnability: R1 (the `wc -l` form is described, not written).

### AC2 — runner's pre-mark and done-mark checks pass for the 31

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E547,E548,E549,E550,E551,E552,E556,E557,E558,E559,E560,E561,E562,E563,E564,E565,E566,E567,E568,E569,E572,E573,E574,E575,E576,E577,E578,E579,E586,E587,E588'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'5.2.0'}); console.log('ok')"` prints `[]` then `ok`.

### AC3 — every ticket is on main

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `for id in $(<AC1 pipeline without paste>); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE 'merge \`[0-9a-f]{7,40}\`' | head -1 | grep -oE '[0-9a-f]{7,40}'); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; done` (run under bash) prints only `NO-MERGE-TOKEN E551`; `git merge-base --is-ancestor 5e858732 HEAD && git merge-base --is-ancestor v5.1.0 HEAD; echo "exit=$?"` prints `exit=0`.
- runnability: R2 (`<AC1 pipeline without paste>` placeholder), R3 (the escaped backticks in the `grep -oE` pattern).

### AC4 — version, bump, branch

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v5.2.0'; git branch --list 'release/v5.2.0'; git diff v5.1.0..HEAD -- schema/versions.ts | wc -l` prints `check:version — OK (5.1.0)`, nothing, nothing, `0`.
- the MINOR judgement (new opt-in `architectureMap` config key, new optional `tw_update_state` judge-report fields, new `agc` and launcher behaviour; no `schema_version` change; no removed tool) is a reading check by the judge, not a command output.

### AC5 — suite and CI

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse HEAD` (when the docs PR for this gate has merged, the HEAD is that merge; use the newest CI run on main).
- runnability: R4 (HEAD of the gate branch is not on main until the docs PR merges).

### AC6 — audit

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0` (7 low/moderate at cut time: 1 low, 6 moderate); if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.

### AC7 — runner's gate behaviour

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node scripts/release.mjs start --bump minor --tickets E547,E548,E549,E550,E551,E552,E556,E557,E558,E559,E560,E561,E562,E563,E564,E565,E566,E567,E568,E569,E572,E573,E574,E575,E576,E577,E578,E579,E586,E587,E588 --work-dir "$(mktemp -d)" --dry-run` (the work dir outside the repository) ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; run the same command in a detached-HEAD worktree of the post-PASS tree (`git worktree add --detach <dir> <commit>`, then `npm ci` and `npm run build` there, with `main` and `origin/main` checked out as the runner requires, or on a clone of main after the docs PR merged) and it ends `release: start DRY-RUN OK (v5.2.0) — nothing changed`.
- runnability: R5 (two phases; the post-PASS phase needs the PASS commit).

### AC8 — CHANGELOG entry

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {unreleasedEntry} from './scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short')"` prints `present`; the judge reads the entry against AC1.
- reading checks (judge): the entry names MINOR, the 31-ticket count, the groups of the spec's *Draft CHANGELOG entry*, cites `specs/release-cd-v5.2.0.md`, states no upgrade-blocking changes; every code-span path it cites is changed in `v5.1.0..HEAD` or followed by `(context, not changed)`.
- runnability: R6 (depends on the coordinator's CHANGELOG write).

### AC9 — PASS write

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v5.2.0`.

## Runnability Notes

The proofs were read against the spec text and the public interfaces only; none was executed.

- R1 (AC1): the `wc -l` form is the AC1 pipeline up to and including `grep -vxE 'E71|E299'`, without `| paste -sd, -`, then `| wc -l`. With `paste` left in, `wc -l` prints 1, not 31.
- R2 (AC3): `$(<AC1 pipeline without paste>)` is a placeholder; substitute the R1 pipeline (no `paste`, no `wc -l`) inside `$( )`. Run the loop under bash, as the spec says.
- R3 (AC3): the spec writes the pattern as `'merge \`[0-9a-f]{7,40}\`'` inside single quotes, so grep receives a backslash before each backtick. The cut-time probe on this host (macOS, BSD grep) found E551 as the only `NO-MERGE-TOKEN`, so the pattern works there. Under GNU grep, `` \` `` is a buffer-start anchor and the pattern would match nothing (every row would print `NO-MERGE-TOKEN`); if the judge runs on GNU grep, drop the two backslashes. An all-`NO-MERGE-TOKEN` output is a runnability failure, not an AC3 failure.
- R4 (AC5): on the gate branch, `git rev-parse HEAD` is not a main commit, so the newest CI run on main will not carry it. Compare `headSha` with `git rev-parse origin/main` (expected `e3139859...` at gate time unless main moved), or apply the spec's parenthetical after the docs PR merges.
- R5 (AC7): the pre-PASS phase runs from this checkout now. The post-PASS phase needs the commit that carries the PASS state, the CHANGELOG entry and the spec; `release.mjs` rejects a `--work-dir` inside the repository, so keep `"$(mktemp -d)"`. In the detached worktree, run `npm ci` and `npm run build` first, as the spec says.
- R6 (AC8): until the coordinator writes the `## [Unreleased]` entry (between T-RELCD11-02 and the T-RELCD11-03 dispatch), the proof prints `MISSING` by design. Run it at T-RELCD11-03 time, not before.

## Open Interface Details

None. No test was written, so no interface detail was decided.

## Red Reasons

None. No test was written; there is no red test and no expected-red manifest.

## CI Runnability

Not affected: no test file was added or changed.
