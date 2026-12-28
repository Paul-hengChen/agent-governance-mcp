# The spec of a release gate: template

The gate of a release is a feature of its own, `release-cd-v<version>`, that a `teamwork` session runs in the primary checkout. It changes no code. Its judge runs one proof for each criterion and writes PASS; the release script starts from that state.

Contents: the placeholders · below the line, the template: Problem Statement · User Stories · Acceptance Criteria AC1 to AC9, each with its proof · three empty tables · Out of Scope · Dependencies / Prerequisites · Cut · Task Format

To use the template, pm copies everything below the line into `specs/release-cd-v<version>.md` and replaces each placeholder:

| placeholder | stands for |
|---|---|
| `<version>`, `<last>` | the new version and the version of the newest tag, both without `v` |
| `<kind>`, `<KIND>` | the kind of bump as the workflow takes it (`patch`, `minor`, `major`), and the same in capitals |
| `<N>`, `<ids>` | the number of tickets, and their ids with commas and no spaces |
| `<head>`, `<date>` | the commit of `origin/main` when the spec is cut, and the date of that day |
| `<k>` | the number of this gate: one more than in the task ids of the last gate (`T-RELCD18-01` for 6.4.0) |
| `<reason>`, `<ruling>` | the human's own reason and rulings, from the brief |

A proof that cannot hold for this release (for example the schema versions, when the release changes one) is rewritten to say what holds instead; it is never dropped silently. The release removes the spec again, so the next gate starts from this template and not from an old spec.

---

# release-cd-v<version>

## Problem Statement
`main` = `origin/main` = `<head>` carries <N> backlog tickets landed since v<last> (tag `v<last>`, `package.json` <last>): <ids>. `CHANGELOG.md` `## [Unreleased]` is empty. This gate decides the release (<KIND>, <last> -> <version>, a human ruling), the exact `tickets` input and the CHANGELOG entry, and proves the release preconditions, so that the `Release` workflow (`.claude/skills/agc-release-engineer/references/release-cd.md`, `.github/workflows/release.yml`) can run. The gate changes no code: after PASS the coordinator lands the PASS state, the finished `## [Unreleased]` entry and this spec in one `docs/*` pull request. The coordinator then runs the workflow's dry run on `main` and stops until the human says to release; only then does it run the real release with `dry_run=false`.

Why <KIND>: <reason> (human ruling).

## User Stories
- As the maintainer, I want the release gate to prove the v<version> preconditions by command, so that the dry run and the real run have no surprise stop.

## Acceptance Criteria
- **AC1** (the ticket list is the pre-marked set) — Given `docs/backlog.md` at HEAD, then the rows that begin with the pre-mark are exactly the <N> release tickets.
  proof: `grep -E '^\| [A-Za-z0-9-]+ \| \*\*DONE — not yet released' docs/backlog.md | awk -F'|' '{gsub(/ /,"",$2); print $2}' | paste -sd, -` prints exactly the list under *Ticket list*.
- **AC2** (the script's pre-mark and done-mark checks pass, and no ticket waits for a person's check) — Given the list, then `checkPreMarks` returns no problem, `applyDoneMarks` (version <version>) does not throw, and no ticket file has the status `stopped — awaiting manual verification`.
  proof: `node --input-type=module -e "import {readFileSync} from 'node:fs'; import {checkPreMarks,applyDoneMarks} from './.claude/skills/agc-release-engineer/scripts/release.mjs'; const t=readFileSync('docs/backlog.md','utf8'); const ids='<ids>'.split(','); console.log(ids.length); console.log(JSON.stringify(checkPreMarks({backlogText:t,tickets:ids}))); applyDoneMarks({backlogText:t,tickets:ids,version:'<version>'}); console.log('ok')"` prints `<N>`, `[]`, then `ok`; `grep -l '^status: stopped — awaiting manual verification' docs/tickets/*.md; echo "exit=$?"` prints only `exit=1`.
- **AC3** (every ticket is on main and new since v<last>) — Given the first `merge` commit named in each listed row, then it is an ancestor of HEAD and not of `v<last>`, and `v<last>` is an ancestor of HEAD.
  proof: `bash -c 'n=0; for id in $(grep -E "^\| [A-Za-z0-9-]+ \| \*\*DONE — not yet released" docs/backlog.md | awk -F"|" "{gsub(/ /,\"\",\$2); print \$2}"); do sha=$(grep -E "^\| $id \|" docs/backlog.md | grep -oE "merge \`[0-9a-f]{7,40}\`" | head -1 | grep -oE "[0-9a-f]{7,40}"); [ -z "$sha" ] && { echo "NO-MERGE-TOKEN $id"; continue; }; git merge-base --is-ancestor "$sha" HEAD || echo "NOT-ANCESTOR $id $sha"; git merge-base --is-ancestor "$sha" v<last> && echo "ALREADY-IN-v<last> $id"; n=$((n+1)); done; echo "checked=$n"'` prints only `checked=<N>`; `git merge-base --is-ancestor v<last> HEAD; echo "exit=$?"` prints `exit=0`.
- **AC4** (version, bump, branch, schema versions) — Given `package.json` <last> and tag `v<last>`, then `--bump <kind>` derives <version>, no branch `release/v<version>` and no tag `v<version>` exists here or on `origin`, and the values of `CURRENT_VERSIONS` in `schema/versions.ts` are the same at `v<last>` and at HEAD.
  proof: `node scripts/check-version.mjs | tail -1; git ls-remote --heads origin 'release/v<version>'; git branch --list 'release/v<version>'; git tag -l v<version>; git ls-remote --tags origin v<version>` prints `check:version — OK (<last>)` and nothing else; `node --input-type=module -e "import {execSync} from 'node:child_process'; import vm from 'node:vm'; const v=ref=>JSON.stringify(vm.runInNewContext('('+execSync('git show '+ref+':schema/versions.ts',{encoding:'utf8'}).match(/CURRENT_VERSIONS[^=]*=\s*(?:Object\.freeze\()?\s*(\{[^}]*\})/)[1]+')')); const a=v('v<last>'), b=v('HEAD'); console.log(a); console.log(b); console.log(a===b?'same':'DIFFERENT')"` prints the same object twice, then `same`.
- **AC5** (suite and CI) — Given HEAD, then `npm test` passes with no failure and the CI run of main's newest commit succeeded.
  proof: `npm test 2>&1 | grep -E '^# fail'` prints `# fail 0`; `gh run list --branch main --workflow CI --limit 1 --json conclusion,headSha` shows `success` and a `headSha` equal to `git rev-parse origin/main`.
- **AC6** (audit) — Then no HIGH or CRITICAL advisory is open, or each has its row in `docs/dependency-advisories.md` with no re-review trigger fired.
  proof: `npm audit --audit-level=high >/dev/null; echo "exit=$?"` prints `exit=0`; when it prints `exit=1`, every HIGH or CRITICAL `GHSA-` id in `npm audit --audit-level=high --json` occurs in `docs/dependency-advisories.md`.
- **AC7** (the script's gate, and the dry run) — `start` reads the lane's handoff `.current/_primary/handoff.md` and checks the tuple (`last_agent` code-reviewer, `status` PASS) and that `active_feature` can name a spec file; it does not compare the name of the feature with the release. Given the handoff is not (code-reviewer, PASS), then the script's own dry run stops `PRECONDITION_NOT_PASS`. Once the PASS state, the entry and this spec are on `main`, the dry run of the workflow rehearses the release and succeeds. That half can only run after the gate's pull request is merged: the judge records it `manual`, and the coordinator runs it.
  proof: `node .claude/skills/agc-release-engineer/scripts/release.mjs start --bump <kind> --tickets <ids> --work-dir "$(mktemp -d)" --dry-run` ends with a line that begins `RELEASE_STOP PRECONDITION_NOT_PASS` while the handoff is not (code-reviewer, PASS). After the merge: `gh workflow run release.yml -f bump=<kind> -f tickets=<ids> -f dry_run=true` on `main`; the run succeeds, its log holds a line that begins `release: start OK (v<version>)` and the line `release: prepare OK (v<version>) — committed, not pushed`, and its step `Test the release commit` passes.
- **AC8** (the entry) — Given the entry that the coordinator puts under `## [Unreleased]`, then it names <KIND> and `<N> backlog tickets`, cites this spec, has a section `### Upgrading`, names all <N> ids (a range such as `E1–E3` counts for each id in it) and no other id, and every path it cites passes the release's citation rule.
  proof: `node .claude/skills/agc-release-engineer/scripts/check-entry.mjs --tickets <ids> --also specs/release-cd-v<version>.md --has '<KIND>' --has '<N> backlog tickets' --has 'specs/release-cd-v<version>.md' --has '### Upgrading'` ends `check-entry: OK` (`--also` names this spec, which is not committed yet).
- **AC9** (the PASS write) — Given AC1 to AC8 hold, when code-reviewer writes the PASS (the server writes `qa_reports/review_T-RELCD<k>-01.md` from the passed fields), then `tw_get_state` reads back `(code-reviewer, PASS)` and `active_feature release-cd-v<version>`.
  proof: the read-back of `tw_get_state` shows `last_agent code-reviewer`, `status PASS`, `active_feature release-cd-v<version>`.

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
- <ruling: what the release ships without, in the human's words; delete the line when there is nothing>
- Live eval (not run).

## Dependencies / Prerequisites
- The secret `RELEASE_TOKEN` is in place (human check).
- Human rulings recorded (not open items):
  - the bump is <KIND>, <last> -> <version> (`--bump <kind>`);
  - `tickets` = the <N> backlog rows that begin with the pre-mark;
  - <ruling: each further ruling of the brief, one per line>;
  - after PASS the coordinator, not the human, runs the dry run, and the real run waits for the human's word.
- CHANGELOG: before the code-reviewer dispatch the coordinator puts the whole text of the draft the human supplied under `## [Unreleased]` without changing a character, then deletes the draft. Its first paragraph already cites this spec, so nothing is added.
- The `docs/*` pull request adds named files only, never `git add -A`: the working tree may hold untracked files that are not to be staged, changed or deleted; the brief names them.
- If the real run fails, the coordinator reports the `RELEASE_STOP` line (or, with none, the name of the failed step) and whether `origin` has `release/v<version>`, and neither runs it again nor takes it over.
- The release removes this spec in its `prepare` phase, so the spec has to be committed (the `docs/*` pull request carries it) for the range check to find it.

### Cut-time probes (<date>, main @ `<head>` = `origin/main`)
- One line for each of AC1 to AC8: what its proof printed when the spec was cut, or `not run` with the reason. AC5's `npm test` and AC7's half after the merge are not run at the cut.

### Ticket list (<N>; the `tickets` input)
`<ids>`

## Cut
| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-RELCD<k>-01 | qa-engineer: write qa_reports/tests_release-cd-v<version>.md listing AC1-AC9, each as a command scenario with its proof word for word (no test; the judge runs them), and qa_reports/no-new-test_release-cd-v<version>.txt; run no probe, write no verdict; hand off to sr-engineer | none | 2 | — |
| T-RELCD<k>-02 | sr-engineer: read the spec and the test report, confirm that nothing is to build (no change of code, tests, served texts or documents), hand off to code-reviewer | T-RELCD<k>-01 | 0 | — |
| T-RELCD<k>-03 | code-reviewer: run the proof of each of AC1-AC8, one by one, check the entry the coordinator placed (AC8), write PASS over T-RELCD<k>-01..03, read it back (AC9) | T-RELCD<k>-02 | 0 | — |

`touches` is `—` on every row: the tasks write only the bookkeeping of the chain.

## Task Format
- [ ] T-RELCD<k>-01 [P0] qa-engineer: test report listing AC1-AC9 as command scenarios + no-new-test record, hand off to sr-engineer | depends_on: none
- [ ] T-RELCD<k>-02 [P0] sr-engineer: confirm nothing to build, hand off to code-reviewer | depends_on: T-RELCD<k>-01
- [ ] T-RELCD<k>-03 [P0] code-reviewer: run every AC proof, check the CHANGELOG entry, PASS, AC9 read-back | depends_on: T-RELCD<k>-02
