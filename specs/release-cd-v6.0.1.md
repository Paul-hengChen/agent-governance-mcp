# release-cd-v6.0.1

## Problem Statement
`main` = `origin/main` = `0f18e6ca` (PR #444 merge) carries one backlog ticket landed since v6.0.0 (tag `v6.0.0`, `package.json` 6.0.0): E630 (the usage hook records a finished subagent's token counts on `SubagentStop`). `CHANGELOG.md` `## [Unreleased]` is empty. This gate decides the release (PATCH, 6.0.0 -> 6.0.1, a human ruling: the human approved the patch bump), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so the `Release` workflow (`.claude/skills/agc-release-engineer/references/release-cd.md`, `.github/workflows/release.yml`) can run. The gate changes no code: after PASS the coordinator lands the PASS state, the finished `## [Unreleased]` entry and this spec in one `docs/*` PR, then the human does the dry run and dispatches the workflow.

Why PATCH: E630 moves which hook event writes the usage sidecar; it adds no tool, prompt or role and removes none, and `schema/versions.ts` is unchanged since v6.0.0 (AC4). It has one upgrade-relevant effect: a user who registered the opt-in usage hook under `PostToolUse` must move that registration to `SubagentStop`, per `docs/install.md`. The CHANGELOG entry states this as an upgrade note (AC8).

## User Stories
- As the maintainer, I want the release gate to prove the v6.0.1 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (ticket list is exactly the pre-marked set, minus two false positives) — Given `docs/backlog.md` at HEAD, then 3 rows carry `not yet released`; 1 is a release ticket (E630); E71 (an open ticket, not `**DONE`) and E299 (already `shipped v4.6.0`) carry the phrase only in running text and are excluded.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep 'not yet released' | awk -F'|' '{gsub(/ /,"",$2); print $2}' | grep -vxE 'E71|E299' | paste -sd, -` prints exactly `E630`; the same pipeline without `paste -sd, -`, piped to `wc -l`, prints 1; `grep -E '^\| [A-Za-z0-9-]+ \|' docs/backlog.md | grep -c 'not yet released'` prints 3.
- **AC2** (runner's pre-mark and done-mark checks pass for E630) — Given the list, then `checkPreMarks` returns no problem (the row starts `**DONE` and carries the pre-mark) and `applyDoneMarks` (version 6.0.1) does not throw.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids=['E630']; console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.0.1'}); console.log('ok')"` prints `[]` then `ok`.
- **AC3** (E630 is on main) — Given E630's first `merge \`<sha>\`` token (`4b508798`), then it is an ancestor of HEAD, and `v6.0.0` is an ancestor of HEAD.
  proof: `bash -c 'sha=$(grep -E "^\| E630 \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); echo "token=$sha"; git merge-base --is-ancestor "$sha" HEAD; echo "exit=$?"'` prints `token=4b508798` then `exit=0`; `git merge-base --is-ancestor v6.0.0 HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch, schema) — Given `package.json` 6.0.0 and tag `v6.0.0`, then `--bump patch` derives 6.0.1, no `release/v6.0.1` exists locally or on origin, no `v6.0.1` tag exists, and `schema/versions.ts` is unchanged since v6.0.0 (no schema bump). The PATCH call is a human ruling (approved).
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.0.1'; git branch --list 'release/v6.0.1'; git tag -l v6.0.1; git diff v6.0.0..HEAD --stat -- schema/versions.ts` prints `check:version — OK (6.0.0)`, then nothing, nothing, nothing, nothing.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with zero failures and the CI run for main's newest head concluded success.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and `headSha` equal to `git rev-parse origin/main` (once the docs PR for this gate has merged, that merge is the newest head; use the newest CI run on main).
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or every one has its row in `docs/dependency-advisories.md` with no fired re-review trigger.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; if it prints `exit=1`, every HIGH/CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (runner's gate behaviour) — `start` reads the checkout's lane handoff `.current/_primary/handoff.md` and checks only the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the feature name to the release. Given the handoff is not (code-reviewer, PASS), then the dry run stops `PRECONDITION_NOT_PASS`. At T-RELCD14-03 run time the handoff is (code-reviewer, In_Progress) for `release-cd-v6.0.1`, so the expected stop line is `... is (code-reviewer, In_Progress), expected (code-reviewer, PASS)`. Note: before the judge's own PASS write, the tuple of the pre-gate state (code-reviewer, PASS) for release-cd-v6.0.0 would NOT stop; the pre-PASS half is meaningful only against this feature's handoff. Once the PASS state, the CHANGELOG entry and this spec are on a main tree, the dry run reaches `release: start DRY-RUN OK (v6.0.1) — nothing changed`. The runner makes no opening state write. The post-merge half can only run on main after the gate PR merges: the judge records it `manual`; the human runs `gh workflow run release.yml -f bump=patch -f tickets=E630 -f dry_run=true` on main after the merge and expects the line `release: start DRY-RUN OK (v6.0.1)`.
  proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump patch --tickets E630 --work-dir "$(mktemp -d)" --dry-run` (work dir outside the repository) ends `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS); on the post-PASS tree (a clone of main after the docs PR merged) it ends `release: start DRY-RUN OK (v6.0.1) — nothing changed`.
- **AC8** (CHANGELOG entry) — Given the entry the coordinator writes under `## [Unreleased]`, then `unreleasedEntry()` finds it; it names the bump kind (PATCH) and the count (1 ticket); cites E630; cites `specs/release-cd-v6.0.1.md`; carries an upgrade note (users who registered the usage hook move its registration from `PostToolUse` to `SubagentStop`, see `docs/install.md`); and every code-span path it cites is either changed in `v6.0.0..HEAD` or followed by `(context, not changed)` and exists (the release's `CHANGELOG_CITATION` check).
  proof: `node --input-type=module -e "import {readFileSync,existsSync} from 'node:fs'; import {execSync} from 'node:child_process'; import {unreleasedEntry,extractCitations,checkChangelogCitations} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const e=unreleasedEntry(readFileSync('CHANGELOG.md','utf8')); console.log(e===null?'MISSING':e.length>200?'present':'short'); if(e===null)process.exit(0); const need={PATCH:/PATCH/,'1 ticket':/\b1 ticket\b/,E630:/E630/,spec:/specs\/release-cd-v6\.0\.1\.md/,SubagentStop:/SubagentStop/,PostToolUse:/PostToolUse/,install:/docs\/install\.md/}; console.log(Object.entries(need).filter(([k,r])=>!r.test(e)).map(([k])=>k).join(',')||'content-ok'); const u=new Set(execSync('git diff --name-only --no-renames v6.0.0..HEAD',{encoding:'utf8'}).split('\n').filter(Boolean)); console.log(checkChangelogCitations({citations:extractCitations(e),union:u,exists:p=>existsSync(p)}).join('; ')||'citations-ok')"` prints `present`, `content-ok`, `citations-ok`. The spec path check is satisfied by the citation rule only once this spec is committed (the docs PR carries it) or the judge treats it as in the stage plan; at the judge's run the spec is untracked, so a `specs/release-cd-v6.0.1.md` failure line alone is expected and the judge records it with that reason (the release's own check counts the stage plan).
- **AC9** (PASS write) — Given AC1-AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD14-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)`, `active_feature release-cd-v6.0.1`.
  proof: `tw_get_state` read-back shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.0.1`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing strings; CHANGELOG text is authored-here by the coordinator |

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
- Re-verifying E630's own evidence (it passed its own lane review); this gate checks release-level facts.
- E71 and E299 (excluded from `tickets`, see AC1); legacy DONE rows without a pre-mark.
- The six known-drift tasks T-REL4-02, T-E421-01, T-E421-02, T-RELCD8-01..03 (human ruled: ignore, as at 6.0.0).
- Live eval (not run).

## Dependencies / Prerequisites
- `RELEASE_TOKEN` secret in place (human check).
- Human rulings recorded (not open items): bump is PATCH, 6.0.0 -> 6.0.1 (`--bump patch`); `tickets` = `E630` only; the six known-drift tasks are ignored.
- The runner is `.claude/skills/agc-release-engineer/scripts/release.mjs`; `.github/workflows/release.yml` runs it with `start --bump "$BUMP" --tickets "$TICKETS" --work-dir ... --dry-run`. Exports `checkPreMarks`, `applyDoneMarks`, `unreleasedEntry`, `extractCitations(entry)` (returns `{path, context}`), `checkChangelogCitations({citations, union, exists})` exist there. `start` makes no opening write. Success line: `release: start DRY-RUN OK (v6.0.1) — nothing changed`.
- Cut-time probes (2026-12-21, main @ `0f18e6ca5db252b6f43511a9734165273054f818` = `origin/main`):
  - AC1: pipeline prints `E630`, `wc -l` 1, 3 rows carry `not yet released`.
  - AC2: `checkPreMarks` -> `[]`, `applyDoneMarks` (6.0.1) -> `ok`.
  - AC3: token `4b508798` is an ancestor of HEAD; `v6.0.0` is an ancestor (`exit=0`).
  - AC4: `check:version — OK (6.0.0)`; no `release/v6.0.1` on origin or locally; no `v6.0.1` tag; `git diff v6.0.0..HEAD -- schema/versions.ts` empty.
  - AC6: `npm audit --audit-level=high` exit 0.
  - AC5 (CI half): CI on main head `0f18e6ca` concluded `success`.
  - AC7 (pre-PASS): `start --bump patch --tickets E630 --dry-run` ends `RELEASE_STOP PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (pm, In_Progress), expected (code-reviewer, PASS)`.
  - AC8 (pre-check): `unreleasedEntry()` returns null (empty `## [Unreleased]`): prints `MISSING` at cut time, as expected before the coordinator's fill-in.
  - Not run at cut time: `npm test` (code-reviewer runs it at T-RELCD14-03) and the `DRY-RUN OK` end state.
- The release removes this spec at its spec step and the root report files; the spec must be committed (the docs PR carries it) so the range check finds it.
- Items needing a human ruling: none.

### Ticket list (1; the `tickets` input)
`E630`

### Draft CHANGELOG notes (`## [Unreleased]`, written by the coordinator)
Entry shape: PATCH release, 1 ticket (E630), cites `specs/release-cd-v6.0.1.md`. Content: the usage hook (`bin/agent-governance-usage-hook.mjs`) records a finished subagent's token counts on `SubagentStop`, summing its transcript's `message.usage` once per `message.id`; `PostToolUse` writes nothing. Upgrade note: users who registered the usage hook under `PostToolUse` move the registration to `SubagentStop` (see `docs/install.md`). Changed since v6.0.0 and citable: `bin/agent-governance-usage-hook.mjs`, `docs/install.md`, `docs/config.md`, `docs/arming.md`, `docs/agent-map.md`, `content/coord-06-host-token.md`, `CLAUDE.md`, `CONTRIBUTING.md`. Cite no other path without `(context, not changed)`.

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-RELCD14-01 | qa-engineer: write qa_reports/tests_release-cd-v6.0.1.md listing AC1-AC9 each as a command scenario with its proof: verbatim (no test; judge runs them) + qa_reports/no-new-test_release-cd-v6.0.1.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — |
| T-RELCD14-02 | sr-engineer: read the spec and the test report, confirm nothing to build (no code, test, content or doc change), hand off to code-reviewer | T-RELCD14-01 | 0 | — |
| T-RELCD14-03 | code-reviewer: execute every AC proof AC1-AC8 (AC Execution Log; Expected-Red Diff "skipped-no-manifest"), verify the coordinator-written CHANGELOG entry (AC8), PASS over T-RELCD14-01..03, AC9 read-back | T-RELCD14-02 | 0 | — |

`touches` is `—` on every row: the tasks write only governance bookkeeping. `CHANGELOG.md` is written by the coordinator under `## [Unreleased]` between T-RELCD14-02 and the T-RELCD14-03 dispatch, so code-reviewer verifies it (AC8) before PASS.

## Task Format
- [ ] T-RELCD14-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD14-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD14-01
- [ ] T-RELCD14-03 [P0] code-reviewer: execute every AC proof, verify CHANGELOG entry, PASS, AC9 read-back | depends_on: T-RELCD14-02
