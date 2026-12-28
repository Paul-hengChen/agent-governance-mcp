# Release CD

A release runs on GitHub Actions: the `Release` workflow (`.github/workflows/release.yml`) runs `.claude/skills/agc-release-engineer/scripts/release.mjs` end to end, so cutting a release uses no agent session and no agent tokens. A human makes the decisions beforehand (they are committed to `main`, see *Before you trigger*) and then dispatches the workflow. When the workflow cannot be used, the procedure by hand (`.claude/skills/agc-release-engineer/references/manual-fallback.md`) takes its place (*Manual fallback*). What comes before the workflow, the preparation of a release and its gate, is in `preparing-a-release.md` and `release-gate-spec.md` beside this file.

Contents: *Trigger* · *Inputs*, with what a dry run covers · *Secret* · *Before you trigger* · *When a run fails*, with the classes of the runner · *Manual fallback*

The run does what the procedure by hand does, in three phases of the script, each a step of one job in one checkout:

| phase | steps by hand | what it does |
|---|---|---|
| `start` | 1, 3–11 | checks the release gate, checks the human artifacts, runs pre-flight CI, derives the version, creates `release/vX.Y.Z`, bumps, builds, tests, re-audits, done-marks the backlog rows, writes the commit message |
| `prepare` | 12 | removes the root report files and the release's own spec, runs the bookkeeping checks, commits, pushes and opens the release pull request |
| `publish` | 13 | strict CI gate on the release head, merge, tag, GitHub release, self-check |

## Trigger

From a terminal, on `main`:

```bash
gh workflow run release.yml -f bump=<kind> -f tickets=<ids|none> -f dry_run=<true|false>
```

Or in the browser: Actions → Release → Run workflow, with the branch set to `main`. The first step, *Require main*, fails the run on any other ref.

- One release at a time: the job is in the concurrency group `release`. A second dispatch queues behind the running one; nothing cancels it.
- A typical real run takes 20–40 minutes. The job stops after 120 minutes. Each wait inside the run (pre-flight CI, the strict CI gate, the release pull request merge, the self-check) gives up after 900 seconds, so a stall shows as a class, not as a silent cancellation.
- A dry run comes first, every time. It rehearses the release up to the push and runs the suite twice: expect about seven minutes, and more while the CI run of the newest commit of `main` is still going (`start` waits for it, at most 900 seconds).
- Follow a run with `gh run watch` or on its Actions page. A successful phase prints one last line `release: <phase> OK (vX.Y.Z) — …`; the last real-run line is `release: publish OK (vX.Y.Z) — tag at <merge-sha>`.

## Inputs

| input | type | default | meaning |
|---|---|---|---|
| `bump` | choice: `patch`, `minor`, `major` | `patch` | the version bump kind. `major` (any `X.0.0`) only by deliberate choice: a pushed tag cannot be retracted |
| `tickets` | string, required | — | the backlog ids to done-mark, comma-separated without spaces (`E1,E2`), or `none` |
| `dry_run` | boolean | `true` | `true` rehearses the release on the runner and pushes nothing; a run that ships means unticking it (`-f dry_run=false`) |

**What a dry run covers.** `dry_run: true` rehearses the release on the runner as far as a release goes without a push, in three steps:

1. *Start* runs `start` as a real run does: the release gate (the precondition), the CHANGELOG entry, the backlog pre-marks, that no ticket is at `stopped — awaiting manual verification`, the advisory dispositions, pre-flight CI, the version and the bumps, the branch `release/vX.Y.Z`, the build, the suite and the audit on the bumped tree, and the done-marks.
2. *Prepare (rehearsal)* runs `prepare --no-push`: everything `prepare` does up to and including the release commit (the removal of the root report files and of the release's own spec, the drift baseline, the bookkeeping checks, the adapter stamps, the staging, citation and spec checks), and it stops before the push. Its last line is `release: prepare OK (vX.Y.Z) — committed, not pushed`.
3. *Test the release commit* runs `npm test` on that commit, the tree that the release pull request will hold. It runs without the `AGC_*` variables of the run, as `start` runs its own suite.

Nothing is pushed, no pull request is opened, no tag is made and no issue is filed; the branch and the commit exist in the runner's checkout only and go away with it. `publish` is not rehearsed, because it needs a real pull request: a real run is the only run that exercises the push, the pull request, the strict CI gate, the merge, the tag and the GitHub release. A dry run that fails has reached nothing on GitHub: read its log, fix the cause on `main` through a pull request and dispatch the dry run again.

The script's own `--dry-run` is another thing: it prints what a phase would do and carries nothing out. The workflow does not use it; the preparation of a release does (`preparing-a-release.md`, *Check the tree*). In the procedure by hand, `publish --dry-run`'s CI gate reports the release head's CI state and never waits for it; only a completed red run stops it.

**Commit summary.** The release commit's first line is `chore(release): vX.Y.Z — <summary>`. `<summary>` is the release gate's `active_feature` when `tickets` is `none`, else `<active_feature> (<E1>, <E2>)`: the ids as passed, joined by a comma and a space. The same text is the tag message and the GitHub release title.

**Identity.** The release commit and the tag are authored as `github-actions[bot]` (author, committer and tagger). The pushes, pull requests and merges are made with the `RELEASE_TOKEN` secret, so GitHub shows the token's owner as the actor.

## Secret

`RELEASE_TOKEN` must exist before the first real run. It is a fine-grained personal access token for this repository with:

- Contents: read and write
- Pull requests: read and write
- Actions: read
- Metadata: read

A human creates it and stores it under the repository's Settings → Secrets and variables → Actions as `RELEASE_TOKEN`. It is never written to any file, commit, issue or log. It is also the checkout credential, so every `git fetch` / `git push` and every `gh` call of the release steps uses it.

Why not the job's own `GITHUB_TOKEN`: a push or pull request made with it starts no workflow runs, so the required checks `test (20)` / `test (22)` would never run and the release pull request could never merge. The job token is used for one thing only: filing the failure issue.

A missing or expired secret fails the run at checkout. The failure issue then has the class `NO_STOP_LINE` and `Phase: setup`.

## Before you trigger

The run makes no human decision; every decision is committed to `main` first. Check each item:

- [ ] One `docs/*` pull request, merged to `main`, carries both the release gate feature's PASS state write from its judge (`.current/_primary/handoff.md`), `(code-reviewer, PASS)`, and the release's CHANGELOG entry under `## [Unreleased]`.
- [ ] Each HIGH or CRITICAL `npm audit --audit-level=high` advisory has its row in `docs/dependency-advisories.md`, and no row's re-review trigger has fired. The runner only matches advisory ids; whether a trigger fired is a human check.
- [ ] Each backlog row named in `tickets` starts `**DONE` and carries the `not yet released` pre-mark.
- [ ] No ticket on `main` has the status `stopped — awaiting manual verification`. A person checks such a ticket first; until then `start` and `prepare` stop with `DONE_MARK` and name it.
- [ ] No `release/vX.Y.Z` branch is left over, locally or on `origin`, for the version this bump derives.
- [ ] A dry run with the same `bump` and `tickets` passed: its log holds `release: prepare OK (vX.Y.Z) — committed, not pushed`, and its step *Test the release commit* passed. It covers everything up to the push (see *Inputs*).

After a successful release, `## [Unreleased]` is empty, so dispatching again by mistake stops at once (`CHANGELOG_ENTRY_MISSING`) instead of releasing twice.

## When a run fails

A real run that fails files one GitHub issue titled `Release failed: <CLASS_ID>`. Its body has four lines:

```text
RELEASE_STOP <CLASS_ID>: <detail>
Run: <link to the workflow run>
Inputs: bump=<kind> tickets=<ids|none> dry_run=false
Phase: <start|prepare|publish|setup>
```

- Line 1 is the script's stop line, byte for byte. The class id names what stopped; the detail says why. `Phase` names the step that failed; `setup` means a step before the script ran (the ref guard, checkout, Node setup, `npm ci` or the build).
- `NO_STOP_LINE` (title and line 1 `No RELEASE_STOP line was printed; read the run log.`): the script never reached its stop line, for example a setup failure or a crash before the script started. Read the run log from the `Run:` link.
- A dry run never files an issue; read its log. The stop line, when the script printed one, is in the log of the step that failed; the step *Test the release commit* prints none, and its log names the failing tests. A run cancelled by hand or by the 120-minute limit is cancelled, not failed, and files no issue either.

**Dispatch again, or resume by hand.** The runner's working tree and its local branch are gone when the job ends. Look on `origin` for `release/vX.Y.Z`:

- Not there (every `start` stop, and a `prepare` stop before its push): nothing reached GitHub. Fix the cause on `main` through a pull request and dispatch again.
- There (a `prepare` stop after its push, or any stop in `publish`): do not dispatch again. Resume by hand (*Manual fallback*) from the phase in `Phase:` — `prepare` is step 12 of the procedure by hand, `publish` step 13.

**Runner-only classes.** These classes exist only in the runner phase (`start`) and have no row in the table of the procedure by hand:

| code | class | phase | meaning | what to do |
|---|---|---|---|---|
| 60 | PRECONDITION_NOT_PASS | start | `.current/_primary/handoff.md` on `main` is not the judge's `(code-reviewer, PASS)`, has no usable `active_feature`, or cannot be parsed; the detail names the tuple | merge the release gate's PASS write to `main` (see *Before you trigger*), then dispatch again |
| 63 | PREFLIGHT_CI_RED | start | the lenient pre-flight CI check found a completed red run for `main`'s head | make `main` green through a pull request, then dispatch again |
| 64 | RELEASE_BRANCH_EXISTS | start | `release/vX.Y.Z` already exists locally or on `origin` | never reuse or delete it; find the earlier run or session that made it and finish that release by hand (*Manual fallback*) |
| 70 | CHANGELOG_ENTRY_MISSING | start | `CHANGELOG.md` has no `## [Unreleased]` heading, or nothing under it | commit the release's entry under `## [Unreleased]` in a `docs/*` pull request, then dispatch again |
| 71 | LOCKFILE_DRIFT | start | `npm install --package-lock-only` changed more of `package-lock.json` than its two version fields | bring the lockfile in line with `package.json` on `main` through a pull request, then dispatch again |
| 72 | BUILD_FAILED | start | `npx tsc` or the transitions-sync check exited non-zero after the bumps | fix the build on `main`, then dispatch again |
| 73 | TEST_FAILED | start | `npm test` exited non-zero; the detail carries the fail count and the first failing test | route the failure to qa-engineer, fix it on `main` (never edit a test to fit a version), then dispatch again |
| 74 | AUDIT_FAILED | start | `npm audit --audit-level=high --json` printed no parseable report, or an error object | usually a registry outage: dispatch again later; if it persists, run the audit locally |
| 75 | ADVISORY_UNDISPOSED | start | a HIGH or CRITICAL advisory id is not in `docs/dependency-advisories.md`; the detail names the package and the id | record a disposition through pm in a `docs/*` pull request, then dispatch again |

Every other class (`INTERNAL`, `USAGE` and the classes of `prepare` and `publish`) has its row, with the status and the next role, in the *Escalation Routes* table of the procedure by hand (`.claude/skills/agc-release-engineer/references/manual-fallback.md`). A class raised in `start` that also has a row there (for example `VERSION_INCOHERENT`, `DONE_MARK`, `MAIN_DIVERGED`) stopped before anything reached GitHub: fix the cause on `main` and dispatch again. When `DONE_MARK` names a ticket at `stopped — awaiting manual verification`, the cause is a missing check: a person checks that ticket and its new status is merged to `main` before the next dispatch.

## Manual fallback

The manual path is the procedure by hand, `.claude/skills/agc-release-engineer/references/manual-fallback.md`, run by a maintainer's session. It runs the same script phases (`prepare`, `publish`) and does its steps 1 and 3–11 itself. Use it when:

- the `RELEASE_TOKEN` secret is missing or expired and cannot be replaced in time;
- the runner or the workflow is broken;
- a run stopped after `release/vX.Y.Z` reached `origin` and must be resumed by hand (*When a run fails*).

The two paths share one rule set: the same exit classes, the same stop line (`RELEASE_STOP <CLASS_ID>: <detail>`), and the same human decisions committed before anything runs.

**`gh` version.** The release scripts need `gh` 2.40.0 or newer. `gh run list --commit`, which the strict CI gate (`verify-release.mjs --ci-check --strict --sha`) runs, first shipped in `gh` 2.40.0 (its release notes: "Filtering `run list` results by commit sha", cli/cli#8350); `gh` 2.39.2 has no such flag. Every other `gh` flag and JSON field the scripts use is present in the `gh` 2.40.0 source: `run list` with `--branch`, `--workflow`, `--status`, `--limit` and the fields `conclusion`, `headSha`, `headBranch`, `url`, `updatedAt`; `pr view` with the fields `number`, `state`, `mergeable`, `mergeStateStatus`, `statusCheckRollup`, `mergeCommit`, `headRefOid`; `pr create`; `pr merge --auto --merge`; `release create --verify-tag`; `release view --json tagName`; `auth status`. Each phase that calls `gh` (`start`, `prepare`, `publish`) runs `gh --version` before any other `gh` call and stops with exit 14 `GH_UNAVAILABLE`, naming the installed and the required version, when `gh` is older or prints no version.

**A failed pull-request lookup.** `gh pr view` reports a missing pull request with its own message (`no pull requests found …`); any other failure is a failed lookup. The scripts try a failed lookup 3 times, 10 seconds apart (`AGC_RELEASE_GH_RETRY_SECONDS` sets the wait), then stop with exit 14 `GH_UNAVAILABLE` and `gh`'s error, never with `PR_CANNOT_MERGE`. Re-run the phase once `gh` answers.
