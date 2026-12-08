# Test report — release-cd-v5.1.0 (T-RELCD10-01)

Author: qa-engineer. This is a test report, not a verdict. No test was written and no probe was run.

Test-file placement (SOP step 4a): the dispatch brief's `Test-file placement` line says no test file this round, because the cut is evidence-only and every scenario is a command scenario. Branch acted on: no new test file; the no-new-test record is written instead (`qa_reports/no-new-test_release-cd-v5.1.0.txt`).

Scenario source: the Acceptance Criteria of `specs/release-cd-v5.1.0.md` (no ticket file). Per SOP step 4b, AC1–AC9 are all `command` scenarios. code-reviewer, the judge, runs each `proof:` below and records the outcome. Each proof is copied verbatim from the spec; the spec remains the authority for expectations. `<list>` in the proofs means the 99-id list under the spec's *Ticket list*. Runnability notes (proofs that cannot run exactly as written) are listed per AC and collected under `## Runnability Notes`; the proofs themselves were not changed.

## Scenario → Test Map

### AC1 — ticket list is exactly the pre-marked set, minus two false positives

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly the 99-id list under *Ticket list* and `... | wc -l` prints 99.
- runnability: R1 (the `...` in the `wc -l` form).

### AC2 — runner's pre-mark and done-mark checks pass for the 99

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='<list>'.split(','); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'5.1.0'}); console.log('ok')"` prints `[]` then `ok`.
- runnability: R2 (`<list>` placeholder).

### AC3 — every ticket is on main

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `git merge-base --is-ancestor 962eb94 HEAD && git merge-base --is-ancestor f976224 HEAD && git merge-base --is-ancestor v5.0.0 HEAD; echo "exit=$?"` prints `exit=0`; the per-row loop (`git merge-base --is-ancestor <sha> HEAD` for each row's merge sha) prints no `NOT-ANCESTOR` line.
- runnability: R3 (the per-row loop is described, not written).

### AC4 — version, bump, branch

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node scripts/check-version.mjs; git ls-remote --heads origin 'release/v5.1.0'; git branch --list 'release/v5.1.0'; git diff v5.0.0..HEAD -- schema/versions.ts | wc -l` prints `check:version — OK (5.0.0)`, nothing, nothing, `0`.
- runnability: R4 (check-version prints parity lines before the OK line).

### AC5 — suite and CI

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `npm test 2>&1 | grep -E '^# (pass|fail)'` prints `# fail 0`; `gh run list --branch main --limit 1 --json conclusion,headSha` shows `success` for the HEAD sha.
- runnability: R5 (the grep also prints `# pass N`; `gh run list` is not filtered to the CI workflow).

### AC6 — audit

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0` (7 low/moderate at cut time).

### AC7 — runner's gate behaviour

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node scripts/release.mjs start --bump minor --tickets <list> --work-dir <empty dir> --dry-run` ends `RELEASE_STOP PRECONDITION_NOT_PASS` before PASS; after the post-PASS tree is in a detached HEAD worktree it ends `release: start DRY-RUN OK (v5.1.0)`.
- runnability: R6 (`<list>` and `<empty dir>` placeholders; the worktree step is not written out).

### AC8 — CHANGELOG entry

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {unreleasedEntry} from './scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short')"` prints `present`; the judge reads the entry against AC1.
- runnability: R7 (depends on the coordinator's CHANGELOG write, which lands between T-RELCD10-02 and the T-RELCD10-03 dispatch).

### AC9 — PASS write

- test: none, command scenario — no test; proof run by code-reviewer
- proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v5.1.0`.

## Runnability Notes

The proofs were read against the public interfaces (`scripts/release.mjs` usage text and exports, `scripts/check-version.mjs` output lines) only; none was executed.

- R1 (AC1): `... | wc -l` must reuse the pipeline up to and including `grep -vxE 'E71|E299'`, without `paste -sd, -`; with `paste` in front, `wc -l` prints 1, not 99.
- R2 (AC2): `'<list>'` is a placeholder; substitute the 99-id comma list from *Ticket list* verbatim.
- R3 (AC3): the per-row loop is not written as a command. The judge must build it: for each of the 99 listed backlog rows, take the row's first `merge \`<sha>\`` token, run `git merge-base --is-ancestor <sha> HEAD`, and print `NOT-ANCESTOR <id> <sha>` on non-zero exit (and flag a listed row with no `merge` token, which the proof does not cover).
- R4 (AC4): `scripts/check-version.mjs` prints `check:version — dist/index.js parity OK (...)` and `check:version — package-lock.json parity OK (...)` (when those files exist) before `check:version — OK (5.0.0)`; the expected text is the last line of its output, not its only line.
- R5 (AC5): `grep -E '^# (pass|fail)'` prints a `# pass <n>` line too; the expectation applies to the `# fail` line. `gh run list --branch main --limit 1` returns the newest run of any workflow on main; if a non-CI workflow ran later, add `--workflow CI` (or check `headSha` equals `git rev-parse HEAD` and the run is the CI workflow).
- R6 (AC7): `<list>` and `<empty dir>` are placeholders. `release.mjs` rejects a `--work-dir` inside the repository (usage error), so use a fresh directory outside the repo root (e.g. `mktemp -d`). The post-PASS form must be run from a detached-HEAD worktree of the post-PASS commit (e.g. `git worktree add --detach <dir> <commit>`, then run the same command there with a new empty `--work-dir`); the spec does not spell out that worktree command.
- R7 (AC8): until the coordinator writes the `## [Unreleased]` entry, the proof prints `MISSING` by design (spec Dependencies: `CHANGELOG.md` has an empty `[Unreleased]` at cut time). Run it at T-RELCD10-03 time, not before.

## Open Interface Details

None. No test was written, so no interface detail was decided.

## Red Reasons

None. No test was written; there is no red test and no expected-red manifest.

## CI Runnability

Not affected: no test file was added or changed.
