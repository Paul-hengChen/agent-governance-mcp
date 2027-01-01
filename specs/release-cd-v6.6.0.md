# release-cd-v6.6.0

## Problem Statement
`main` = `origin/main` = `d8c8eff2` carries 6 backlog tickets landed since v6.5.0 (tag `v6.5.0`, `package.json` 6.5.0): E735,E736,E737,E749,E750,E751. `CHANGELOG.md` `## [Unreleased]` is empty. This gate decides the release (MINOR, 6.5.0 -> 6.6.0, a human ruling), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so that the `Release` workflow (`.claude/skills/agc-release-engineer/references/release-cd.md`, `.github/workflows/release.yml`) can run. The gate changes no code: after PASS the coordinator lands the PASS state, the finished `## [Unreleased]` entry and this spec in one `docs/*` pull request. The coordinator then runs the workflow's dry run on `main` and stops until the human says to release; only then does it run the real release with `dry_run=false`.

Why MINOR: two new commands, `agc conductor reply` and `record-of`, the config key `conductorAnswers`, and new fields and new types in the event file; no tool, prompt, role, parameter or gate is removed, and no schema version changes (human ruling).

## User Stories
- As the maintainer, I want the release gate to prove the v6.6.0 preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (the ticket list is the pre-marked set) — Given `docs/backlog.md` at HEAD, then the rows that begin with the pre-mark are exactly the 6 release tickets.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \| \*\*DONE — not yet released' docs/backlog.md | awk -F'|' '{gsub(/ /,"",$2); print $2}' | paste -sd, -` prints exactly the list under *Ticket list*.
- **AC2** (the script's pre-mark and done-mark checks pass, and no ticket waits for a person's check) — Given the list, then `checkPreMarks` returns no problem, `applyDoneMarks` (version 6.6.0) does not throw, and no ticket file has the status `stopped — awaiting manual verification`.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='E735,E736,E737,E749,E750,E751'.split(','); console.log(ids.length); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'6.6.0'}); console.log('ok')"` prints `6`, `[]`, then `ok`; `grep -l '^status: stopped — awaiting manual verification' docs/tickets/*.md; echo "exit=$?"` prints only `exit=1`.
- **AC3** (every ticket is on main and new since v6.5.0) — Given the first `merge` commit named in each listed row, then it is an ancestor of HEAD and not of `v6.5.0`, and `v6.5.0` is an ancestor of HEAD.
  proof: `bash -c 'n=0; for id in $(grep -E "^\| [A-Za-z0-9-]+ \| \*\*DONE — not yet released" docs/backlog.md | awk -F"|" "{gsub(/ /,\"\",\$2); print \$2}"); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; git merge-base --is-ancestor "$sha" v6.5.0 && echo "ALREADY-IN-v6.5.0 $id"; n=$((n+1)); done; echo "checked=$n"'` prints only `checked=6`; `git merge-base --is-ancestor v6.5.0 HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch, schema versions) — Given `package.json` 6.5.0 and tag `v6.5.0`, then `--bump minor` derives 6.6.0, no branch `release/v6.6.0` and no tag `v6.6.0` exists here or on `origin`, and the values of `CURRENT_VERSIONS` in `schema/versions.ts` are the same at `v6.5.0` and at HEAD.
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v6.6.0'; git branch --list 'release/v6.6.0'; git tag -l v6.6.0; git ls-remote --tags origin v6.6.0` prints `check:version — OK (6.5.0)` and nothing else; `node --input-type=module -e "import {execSync} from 'node:child_process'; import vm from 'node:vm'; const v=ref=>JSON.stringify(vm.runInNewContext('('+execSync('git show '+ref+':schema/versions.ts',{encoding:'utf8'}).match(/CURRENT_VERSIONS[^=]*=\s*(?:Object\.freeze\()?\s*(\{[^}]*\})/)[1]+')')); const a=v('v6.5.0'), b=v('HEAD'); console.log(a); console.log(b); console.log(a===b?'same':'DIFFERENT')"` prints the same object twice, then `same`.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with no failure and the CI run of main's newest commit succeeded.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and a `headSha` equal to `git rev-parse origin/main`.
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or each has its row in `docs/dependency-advisories.md` with no re-review trigger fired.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; when it prints `exit=1`, every HIGH or CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (the script's gate, and the dry run) — `start` reads the lane's handoff `.current/_primary/handoff.md` and checks the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the name of the feature with the release. Given the handoff is not (code-reviewer, PASS), then the script's own dry run stops `PRECONDITION_NOT_PASS`. Once the PASS state, the entry and this spec are on `main`, the dry run of the workflow rehearses the release and succeeds. That half can only run after the gate's pull request is merged: the judge records it `manual`, and the coordinator runs it.
  proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump minor --tickets E735,E736,E737,E749,E750,E751 --work-dir "$(mktemp -d)" --dry-run` ends with a line that begins `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS). After the merge: `gh workflow run release.yml -f bump=minor -f tickets=E735,E736,E737,E749,E750,E751 -f dry_run=true` on `main`; the run succeeds, its log holds a line that begins `release: start OK (v6.6.0)` and the line `release: prepare OK (v6.6.0) — committed, not pushed`, and its step `Test the release commit` passes.
- **AC8** (the entry) — Given the entry that the coordinator puts under `## [Unreleased]`, then it names MINOR and `6 backlog tickets`, cites this spec, has a section `### Upgrading`, names all 6 ids (a range such as `E1–E3` counts for each id in it) and no other id, and every path it cites passes the release's citation rule.
  proof: `node .claude/skills/agc-release-engineer/scripts/check-entry.mjs --tickets E735,E736,E737,E749,E750,E751 --also specs/release-cd-v6.6.0.md --has 'MINOR' --has '6 backlog tickets' --has 'specs/release-cd-v6.6.0.md' --has '### Upgrading'` ends `check-entry: OK` (`--also` names this spec, which is not committed yet).
- **AC9** (the PASS write) — Given AC1 to AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD20-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)` and `active_feature release-cd-v6.6.0`.
  proof: the read-back of `tw_get_state` shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v6.6.0`.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| N/A | — | no user-facing strings; the CHANGELOG text is the draft the human supplied |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | the feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | the feature has no non-primitive widgets |

## Out of Scope
- Any edit of code, tests, served texts or documents by a task; the CHANGELOG entry, the PASS state and this spec reach `main` through the coordinator's one `docs/*` pull request.
- Opening a lane: the gate stays in the primary checkout, because the release script reads `.current/_primary/handoff.md`.
- Checking each ticket's own evidence again (each passed its own review); this gate checks the facts of the release.
- Rows of the backlog that are done and carry no pre-mark.
- The release ships without having been tried in a real run, and the entry's Upgrading section says so: tmux windows; `--mail`, `--ratify`, `--overturn`; a `reply` in the middle of a run; a `reply` after a run that a person started by hand; the line `conductor not opened`, and a failed write of the conductor's note or state; a run started by a ticket id from a chat program.
- Live eval (not run).

## Dependencies / Prerequisites
- The secret `RELEASE_TOKEN` is in place (human check).
- Human rulings recorded (not open items):
  - the bump is MINOR, 6.5.0 -> 6.6.0 (`--bump minor`);
  - `tickets` = the 6 backlog rows that begin with the pre-mark;
  - the ticket list is E735, E736, E737, E749, E750 and E751;
  - E751 is merged into `main` (pull request #563; the human confirmed it);
  - shipped without having been tried in a real run, and the entry's Upgrading section says so: tmux windows; `--mail`, `--ratify`, `--overturn`; a `reply` in the middle of a run; a `reply` after a run that a person started by hand; the line `conductor not opened`, and a failed write of the conductor's note or state; a run started by a ticket id from a chat program;
  - after PASS: one `docs/*` pull request with the PASS state, the entry and this spec; after its merge the coordinator runs the workflow's dry run on `main` (`bump=minor`, the same tickets, `dry_run=true`), reports the result and stops; the real run (`-f dry_run=false`) only after the human says to release;
  - when any run fails: the coordinator reports the `RELEASE_STOP` line, or the name of the failed step when there is none, and whether `origin` has the branch `release/v6.6.0`; it does not run it again and does not take it over by hand;
  - the 6 known drift tasks (T-REL4-02, T-E421-01, T-E421-02, T-RELCD8-01, T-RELCD8-02, T-RELCD8-03) stay ignored;
  - after PASS the coordinator, not the human, runs the dry run, and the real run waits for the human's word.
- CHANGELOG: before the code-reviewer dispatch the coordinator puts the whole text of the draft the human supplied under `## [Unreleased]` without changing a character, then deletes the draft. Its first paragraph already cites this spec, so nothing is added.
- The `docs/*` pull request adds named files only, never `git add -A`: the working tree may hold untracked files that are not to be staged, changed or deleted; the brief names them.
- If the real run fails, the coordinator reports the `RELEASE_STOP` line (or, with none, the name of the failed step) and whether `origin` has `release/v6.6.0`, and neither runs it again nor takes it over.
- The release removes this spec in its `prepare` phase, so the spec has to be committed (the `docs/*` pull request carries it) for the range check to find it.

### Cut-time probes (2027-01-01, main @ `d8c8eff2` = `origin/main`)
- AC1: printed `E735,E736,E737,E749,E750,E751`.
- AC2: printed `6`, `[]`, `ok`; the status `grep` printed only `exit=1`.
- AC3: printed only `checked=6`; the ancestry check printed `exit=0`.
- AC4: printed only `check:version — OK (6.5.0)`; the schema proof printed `{"handoff":18,"tasks":2,"sqlite":2,"config":2}` twice, then `same`.
- AC5: `npm test` not run at the cut. CI: `success`, `headSha` `d8c8eff2f45661c3f5dee66c460da13d619589d2`, equal to `origin/main`.
- AC6: printed `exit=0`.
- AC7: the script's dry run, run after the cut's state write, ended `RELEASE_STOP PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (pm, In_Progress), expected (code-reviewer, PASS) — commit the release gate's (code-reviewer, PASS) write to main first` (exit 60); the half after the merge is not run at the cut.
- AC8: not run — the entry is not under `## [Unreleased]` yet; the coordinator places it before the code-reviewer dispatch.

### Ticket list (6; the `tickets` input)
`E735,E736,E737,E749,E750,E751`

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-RELCD20-01 | qa-engineer: write qa_reports/tests_release-cd-v6.6.0.md listing AC1-AC9, each as a command scenario with its proof word for word (no test; the judge runs them), and qa_reports/no-new-test_release-cd-v6.6.0.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — |
| T-RELCD20-02 | sr-engineer: read the spec and the test report, confirm that nothing is to build (no change of code, tests, served texts or documents), hand off to code-reviewer | T-RELCD20-01 | 0 | — |
| T-RELCD20-03 | code-reviewer: run the proof of each of AC1-AC8, one by one, check the entry the coordinator placed (AC8), write PASS over T-RELCD20-01..03, read it back (AC9) | T-RELCD20-02 | 0 | — |

`touches` is `—` on every row: the tasks write only the bookkeeping of the chain.

## Task Format
- [ ] T-RELCD20-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD20-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD20-01
- [ ] T-RELCD20-03 [P0] code-reviewer: run every AC proof, check the CHANGELOG entry, PASS, AC9 read-back | depends_on: T-RELCD20-02
