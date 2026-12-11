# Delete specs/ when work ends

Goal: fewer leftover files. Treat `specs/` like `qa_reports/` and `review_reports/` (`docs/discussions/2026-12-08-delete-evidence-reports.md` R3, R4): a spec is written while the work runs and deleted when the work ends.

## Current state

- `agc feature finish --shipped` keeps specs: git-ignored specs are copied into the primary checkout's `specs/archive/<ticket>/` (E214, `bin/agc-init.mjs:1627-1633`; pinned by `test/e547-finish-deletes-reports.test.mjs:139-154`).
- Reports are removed by commit on the base branch when tracked, first level of `qa_reports/` / `review_reports/`, file name holding the ticket id as a token (`bin/agc-init.mjs:3405-3419`, `:2849`).
- `finish --abandoned` keeps specs in place so a re-picked ticket finds them (`bin/agc-init.mjs:1614-1616`).
- Nothing reads a spec at run time after the work ends, except the release script's CHANGELOG citation check (`scripts/release.mjs:693-724`, see R19); one spec is a build input (`scripts/check-transitions-sync.mjs:17`, wired at `postbuild`, `package.json:22`) and one is cited by shipped prompt text (`content/skill-release-engineer.md:108`).
- `specs/` holds 535 files: 299 named with a ticket id (51 of them a lettered sub-ticket such as `e443b-`), 236 with none (74 `fanout-*`, 35 `release-*`, the rest misc.) (`ls specs | grep`).
- Related paused rulings: R91 and R99 of `docs/discussions/2026-12-09-stop-producing-artifacts.md` (stop producing `tasks.md` / the feature spec — paused). This record is about deleting at the end, not about stopping production.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-11 | Q1 — which specs a finished task deletes | Every spec of the task is deleted when the task ends, the architecture spec included. A lettered series (e.g. E443A, E443B, split from E443) is deleted together, once every ticket of the series has ended. | — |
| R2 | 2026-12-11 | Q2 — git-ignored specs (`"knowledge": "local"`) at `finish --shipped` | They go with the worktree, like the reports (E547); they are no longer copied to `specs/archive/<ticket>/`. Accepted cost: no git history, so they cannot be recovered. | — |
| R3 | 2026-12-11 | Q3 — the transitions matrix spec, a `postbuild` input | `git mv` the whole of `specs/qa-flow-enforcement-architecture.md` to `docs/`, and retarget every reference: `scripts/check-transitions-sync.mjs:17`, `Dockerfile:16`, the six comments in `tools/transitions.ts`, `test/e539-dockerfile-sources.test.mjs:21`, `test/check-version.test.mjs:270`, `test/e437-repo-only-paths.test.mjs:31,117`. | — |
| R4 | 2026-12-11 | Q4 — the 535 existing specs | This change touches only what `finish` does; the existing specs are cleaned up separately. | — |
| R5 | 2026-12-11 | Q5 — how a series counts as ended | At the `finish --shipped` of a series ticket, when every other ticket of the series has a finish record (its lane directory under `.current/history/<YYYY-MM>/`, the launcher's test `tools/lane-launch.ts:409-414`), the specs of the whole series are deleted, the parent's included (e.g. `specs/ticket-cut-e443.md`); otherwise all are kept. Accepted cost: a series ticket that never ran in a lane leaves the series' specs in place. | — |

| R6 | 2026-12-11 | Q6 — fan-out manifests `specs/fanout-*.md` | The integrator deletes the manifest at Stage 6 in the commit that would close it, only when no later wave in it remains to open (`content/skill-integrator.md:212`). Before a wave that is not the last closes, the manifest stays: its `## 接手步驟` section is what the next session takes over from (`content/skill-integrator.md:213,273`). The pending human decisions go into the Stage 6 final report (`content/skill-integrator.md:220`). | — |
| R7 | 2026-12-11 | Q7 — release specs `specs/release-cd-v*.md` | The release script deletes the release's spec at close-out, in the step that already removes the reports (`scripts/release.mjs:405`, Step 7a). | — |
| R8 | 2026-12-11 | Q8 — the comment rule's home for long rationale | `content/const-15-core-tail.md:33` changes "a tracked spec/design file" to a file under `docs/`. The ticket lists the pins it moves: `test/e258a-comment-rule.test.mjs` and the `test/fixtures/compose-golden/*` files holding the sentence (12 files in all, `grep -rl 'Long rationale lives in a tracked spec' test`). | — |
| R9 | 2026-12-11 | Q9 — `finish --abandoned` | Specs are deleted on abandon too: after iteration the old discussion no longer holds, and a re-picked ticket is re-planned from the current state. Git-ignored specs are no longer copied to `specs/abandoned/<ticket>/` (`bin/agc-init.mjs:1620-1625`). | — |

| R10 | 2026-12-11 | Q10 — a naming rule for future specs | No new rule. Since 2026-11-01 every spec named with no ticket id was a `fanout-`, `release-` or `ticket-cut-` file, covered by R5–R7 (`git log --since=2026-11-01 --diff-filter=A -- specs/`). | — |
| R11 | 2026-12-11 | Q11 — the rest of `finish --abandoned` | In the commit on the kept branch, the lane's qa / review reports and its tracked specs are deleted instead of moved to `abandoned/<ticket>/` (`bin/agc-init.mjs:1500-1503`), for R9's reason. The branch itself is still kept. | — |
| R12 | 2026-12-11 | Q12 — `design/` and `research/` | Not in this change. They will be treated the same way later, in a change of their own. | — |
| R13 | 2026-12-11 | Q13 — R1 reopened: the ticket-id token rule deletes 17 fan-out manifests named with ticket ids (e.g. `fanout-e480.md`), a spec two tickets share (`e421-e108-*` at E108's finish), and false hits (`e3` matches `e260g-test-e3-l-comment-trim.md`) | A finish deletes the files its lane's branch **added** directly under `specs/` (`git diff --diff-filter=A <merge-base>..<branch> -- specs/`, first level), never `specs/fanout-*.md`; no file-name token match. Files no lane added (e.g. `specs/ticket-cut-e443.md`) are left to the separate cleanup (R4). | R1 (how a task's specs are found) |
| R14 | 2026-12-11 | Q14 — R6 reopened: deleting the manifest at its last-wave close breaks the conductor's `wave-done` (it reads the manifest from `origin/<target>`, `tools/conductor.ts:637-641,695-696`; also `:718`, `:742` → `tools/lane-launch.ts:939`) and Stage 6's own `validate` / handoff steps (`content/skill-integrator.md:212-213,220`) | The integrator deletes, at Stage 1 of the **next** fan-out, every manifest on the target branch that is closed (`isManifestClosed`, `tools/fanout-manifest.ts:1204-1210`). Pending human decisions stay in the closing wave's final report. Accepted cost: the last fan-out's manifest stays until the next fan-out. | R6 |
| R15 | 2026-12-11 | Q15 — R7 reopened: Step 7a is in `prepare`, not close-out (`scripts/release.mjs:1538` vs `:1128-1150`), and step 8a-3 requires `specs/<active_feature>.md` on disk (`:789-799`), so deleting it in 7a stops every release with `SPEC_UNCLASSIFIABLE` (exit 33) | Step 7a deletes the release spec, named from the handoff's `active_feature` (not from the version: `release-cd-v5.0.0-r2.md` exists), and step 8a-3 counts a spec in 7a's removal set as present. | R7 |
| R16 | 2026-12-11 | Q16 — R5 under R13: a series rule now needs a membership source (none exists in tools/ or bin/) and a record of deferred files (the first sibling's branch is gone by the last finish) | R5 is withdrawn. Each lane deletes only the specs it added, at its own finish, without waiting for its series. A later sibling that wants an earlier sibling's spec reads it with `git show <commit>:<path>`. | R5 |
| R17 | 2026-12-11 | Q17 — R2 under R13: with `"knowledge": "local"` specs are not in git, so R13's `git diff` cannot see them | A spec directly under `specs/` that is not in the lane's seed record (`bin/agc-init.mjs:2593`) counts as added by the lane and is not copied back at finish, `specs/fanout-*.md` excepted; a seeded spec the lane changed is still copied back. `--abandoned` follows the same rule and no longer copies to `specs/abandoned/`. | R2 (knowledge-mode path) |
| R18 | 2026-12-11 | Q18 — ticket review B1: after a mid-wave base fix merges the target branch into a lane (`content/skill-integrator.md:127-137`), R13's diff also lists specs that came in by that merge | A spec counts as added by the lane only when one of the lane's own non-merge commits on its first-parent chain added it: `git log --first-parent --no-merges --diff-filter=A <fork point>..<branch> -- specs/`, first level, never `specs/fanout-*.md`. A release spec that came in by merge is left for its release (R15). | R13 (how "added" is computed) |
| R19 | 2026-12-11 | Q19 — ticket review B2: step 8a-2 checks every CHANGELOG citation against the release range (`scripts/release.mjs:693-724`), so citing a lane spec added and deleted inside one range stops `prepare` | No new rule. The CHANGELOG entry is written in the release gate's `docs/*` pull request (`docs/release-cd.md:63`), and the last two releases cite no lane spec (`CHANGELOG.md:22` cites only the release's own spec, covered by R15). Such a citation stops `prepare` with `CHANGELOG_CITATION` and its author rewrites it. | — |
| R20 | 2026-12-11 | Q20 — an untracked release spec (ticket review advice A2: `planNamedPaths`, `scripts/release.mjs:593-598`, would add it to the release commit) | Step 7a also deletes an untracked `specs/<active_feature>.md` from disk, so the release commit never adds it. | — |
| R21 | 2026-12-11 | Q21 — R17 on `--abandoned` (ticket review advice A10) | With `"knowledge": "local"`, `--abandoned` copies nothing under `specs/` back: neither a spec the lane created nor a seeded spec it changed; those edits go with the worktree, for R9's reason. | — |
| R22 | 2026-12-11 | Q22 — ticket review B3: with R20, step 8a-3 finds an untracked release spec neither in the range nor staged (`scripts/release.mjs:757,787-789`) and stops every such release; `test/e394-release-script.test.mjs:1255,1270` assert today's add | R20 is withdrawn. An untracked `specs/<active_feature>.md` is added by the release commit as today; R15's deletion applies to a tracked release spec only. A real release spec is always tracked, committed in the release gate's `docs/*` pull request (`docs/release-cd.md:63`). Accepted cost: a release run without that pull request leaves its spec on `main`. | R20 |

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E563 | — |
| 1 | E564 | — |
| 1 | E565 | — |
| 1 | E566 | — |
| 1 | E567 | — |
| 1 | E568 | — |
| 2 | E569 | E563, E564, E565, E566, E567, E568 |

Lane notes for the integrator: E564 and E565 both change `bin/agc-init.mjs`, `docs/install.md` and `docs/lane-protocol.md`; E566, E567 and E568 all change `content/**`, a shared generated artifact one lane owns per wave (`docs/lane-protocol.md:36`, `docs/lane-protocol-addendum.md:14`). E563, E564 and E566 each list `dist/**` (the committed build output).

Facts found while cutting, not rulings: R13's and R18's fork point is the lane's recorded fork point (`base-sha`, `bin/agc-init.mjs:2427-2429,3880-3887`), because after the merge the merge base is the branch head; with the fork point `unknown` no spec is deleted (E564 S4, E565 S5). R14's Stage 1 deletion rides in the commit that adds the new manifest. R8 also covers the comment scan's own wording (`tools/comment-scan.ts:58`).

## Ticket review

2026-12-11, ticket-reviewer subagent, two rounds. Round 1: 2 blocking challenges (B1 merged-in specs → R18; B2 CHANGELOG citations → R19) and 12 advice items, all applied (A2 → R20, A10 → R21). Round 2: B1 fixed, B2 ruled; 1 new blocking challenge (B3, from R20) → ruled by the human, R22; 4 advice items applied.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-11 | human | Rulings R1–R22 as recorded (R1, R2, R5, R6, R7, R20 replaced or withdrawn), tickets E563–E569 and the wave table above | this spec-workshop session |

## Open questions

None.
