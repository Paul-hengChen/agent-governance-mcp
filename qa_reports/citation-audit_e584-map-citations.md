# Citation audit — e584-map-citations (T-E584-01)

Independent audit by qa-engineer, written before sr-engineer edits `docs/agent-map.md`.
Code read at HEAD `801490dc`, which holds the merge `2b589f1d` (E581, E583, E585). The base content
of each citation was read at `2b589f1d^1`. Each merged location below was found by reading the code at
HEAD and matching it to the sentence, not by applying the hunk offsets.

Scope: every backticked citation in `docs/agent-map.md` into `tools/fanout-manifest.ts`,
`tools/lane-launch.ts` and `bin/agc-init.mjs`: 45 citations on 20 map lines (129–232), all outside the
generated blocks.

Columns: `map line | citation now | what the sentence says it points at | merged location (qa's own finding) | sentence wrong after merge? (yes/no + why)`.
"Unchanged" means the cited lines hold the same content at HEAD as at base.

## tools/fanout-manifest.ts (5 citations)

| # | map line | citation now | what the sentence says it points at | merged location (qa's own finding) | sentence wrong after merge? |
|---|---|---|---|---|---|
| 1 | 130 | `tools/fanout-manifest.ts:943-945` | readers of the manifest: `fanout.mjs validate` / `render` | `tools/fanout-manifest.ts:943-945`, unchanged (same-wave 相依 check inside `waveRowErrors`, which validation runs) | no: the merge did not touch this code (the first hunk is at 2269) |
| 2 | 130 | `tools/fanout-manifest.ts:2940` | a lane's `check --cut` reads the manifest | `tools/fanout-manifest.ts:2993` (doc comment "Pre-commit containment check of a lane spec's `## Cut` against its manifest"; `export function checkCut` at 2999) | no |
| 3 | 130 | `tools/fanout-manifest.ts:1204-1210` | the closed test `isManifestClosed` | `tools/fanout-manifest.ts:1204-1210`, unchanged (`export function isManifestClosed` … `return false;`) | no |
| 4 | 137 | `tools/fanout-manifest.ts:2736` | Cut: the lane's `check --cut` reads the spec's `## Cut` | `tools/fanout-manifest.ts:2789` (`const cut = splitSections(lines).filter((s) => s.name === "Cut");` in `parseCutSection`, starting at 2772; not the second `"Cut"` filter at 2899) | no |
| 5 | 228 | `tools/fanout-manifest.ts:943-945` | a lane never depends on a lane of its own wave (validation side) | `tools/fanout-manifest.ts:943-945`, unchanged (pushes `FANOUT_CODES.depsSameWave`) | no |


## tools/lane-launch.ts (19 citations)

| # | map line | citation now | what the sentence says it points at | merged location (qa's own finding) | sentence wrong after merge? |
|---|---|---|---|---|---|
| 6 | 129 | `tools/lane-launch.ts:446-449` | the ticket `status` values the launcher reads (`docs/ticket-format.md:266-268` → launcher) | `tools/lane-launch.ts:472-475` (`isStopped`, `AWAITING_VERIFICATION`, doc comment, `isQuestionStop`) | no |
| 7 | 130 | `tools/lane-launch.ts:397-406` | the launcher reads 波次 + 相依 + a `人類` Decisions row | `tools/lane-launch.ts:423-432` (`export function manifestRefusals` … closing `}`) | no |
| 8 | 153 | `tools/lane-launch.ts:403` | `cutApprovalAutoTier` → launcher | `tools/lane-launch.ts:429` (`if (config.cutApprovalAutoTier?.manifest !== true) out.push(OUT.refusedTier);`) | no |
| 9 | 170 | `tools/lane-launch.ts:397-406` | integrator gates: launcher refusals | `tools/lane-launch.ts:423-432` (`manifestRefusals`) | no |
| 10 | 186 | `tools/lane-launch.ts:19` | the launcher uses the join precondition | `tools/lane-launch.ts:19`, unchanged (`import { checkLaneAncestry, … } from "./join-precondition.js";`) | no |
| 11 | 214 | `tools/lane-launch.ts:397-406` | the launcher refuses a manifest with no 波次, no `人類` row, the tier off, or a same-wave dependency | `tools/lane-launch.ts:423-432` (`manifestRefusals`: no-wave, validation errors, no-human, tier, same-wave pairs) | no |
| 12 | 216 | `tools/lane-launch.ts:735-760` | the launcher starts lanes of the current wave whose dependencies are met | `tools/lane-launch.ts:762-787` (`private plan(wave)` … `return queue;`; the closing `}` is 788) | no |
| 13 | 216 | `tools/lane-launch.ts:92,749` | the launcher prints `waiting <lane> — depends on <dep>` and does not start it | `tools/lane-launch.ts:93,776` (`OUT.waiting` text; `if (!c.met) { this.deps.out(OUT.waiting(…)); met = false; }` in `plan`). Trap: line 749 at HEAD is now `private async wake(`, so keeping `749` is wrong | no |
| 14 | 216 | `tools/lane-launch.ts:143` | resume: a question stop with a `人類` ruling row | `tools/lane-launch.ts:144` (the `rulingParagraph` line "這個 session 第一步：…改回 `not started`…") | no |
| 15 | 216 | `tools/lane-launch.ts:902-910` | `--relaunch` of a lane whose every stopped ticket awaits manual verification and has a `驗收 <id>` row | `tools/lane-launch.ts:929-937` (`const acceptedRows = …` … `return undefined;`) | no |
| 16 | 216 | `tools/lane-launch.ts:1116-1131` | either request made while another run of the same manifest holds the lock is queued for that run | `tools/lane-launch.ts:1144-1159` (`function enqueueOrRefuse(` … `try { fs.unlinkSync(file); } catch { return queued(); }`) | no. E583 added a no-pid lock grace, removal of dead request temp files and the `queuedBeforeRun` line, but a request is still queued for the live run of the same manifest |
| 17 | 216 | `tools/lane-launch.ts:102` | usage-limit pauses wake by the launcher | content-equivalent: `tools/lane-launch.ts:103` (`pausedStopped`). Note: the line was imprecise before the merge too. It is the "automatic continue stopped" message, not a wake. The wake itself is `private async wake(` at 749, with `OUT.woken` at 754 (text at 100) | no (the merge did not change the behaviour). The base citation was already loosely aimed; sr-engineer may aim it at 749 / 754 instead of 103 |
| 18 | 224 | `tools/lane-launch.ts:535-541` | B's lane counts as finished by a batch stop | `tools/lane-launch.ts:561-567` (both `finished = … "batch stop"` branches of the finish check) | no |
| 19 | 224 | `tools/lane-launch.ts:1090-1096` | so wave 2 opens | `tools/lane-launch.ts:1118-1124` (`const waves = …` … `for (const w of waves) if (w > wave) … OUT.laterWave`) | no |
| 20 | 224 | `tools/lane-launch.ts:586-604` | C's dependency is unmet because B's branch is not an ancestor of the start ref | `tools/lane-launch.ts:612-630` (`export function dependencyMet(` … closing `}`) | no |
| 21 | 228 | `tools/lane-launch.ts:81` | a lane never depends on a lane of its own wave (launcher side) | `tools/lane-launch.ts:81`, unchanged (`refusedSameWave`) | no |
| 22 | 231 | `tools/lane-launch.ts:95` | a later wave starts only when every lane of the current wave is finished | `tools/lane-launch.ts:96` (`laterWave: … waits until every lane of wave ${m} is finished`) | no |
| 23 | 231 | `tools/lane-launch.ts:1090-1096` | same | `tools/lane-launch.ts:1118-1124` | no |
| 24 | 232 | `tools/lane-launch.ts:586-604` | a dependency counts as met only once its work is in the start ref, or a finish record exists | `tools/lane-launch.ts:612-630` (`dependencyMet`; not changed by the merge) | no |

## bin/agc-init.mjs (21 citations)

| # | map line | citation now | what the sentence says it points at | merged location (qa's own finding) | sentence wrong after merge? |
|---|---|---|---|---|---|
| 25 | 139 | `bin/agc-init.mjs:2566-2568` | a lane-added spec is a file directly under `specs/`, never `specs/fanout-*.md` | `bin/agc-init.mjs:2572-2574` (`function isLaneAddedSpecRel`) | no |
| 26 | 139 | `bin/agc-init.mjs:3352-3376` | added by a non-merge commit on the lane branch after the recorded fork point | `bin/agc-init.mjs:3396-3420` (`function planLaneSpecRemoval` … closing `}`) | no |
| 27 | 139 | `bin/agc-init.mjs:4465-4470` | removed with `git rm` at `finish --shipped`, in the commit on `--base` | `bin/agc-init.mjs:4509-4519` (E547/E585/E564 comment, `baseSha`, `specPlan`, the `removal` object whose `specs: specPlan.rels` is 4518). The content changed: a `planLaneReportRemoval` union was added | no for the spec sentence. Specs are planned exactly as before |
| 28 | 139 | `bin/agc-init.mjs:4537-4540` | and at `--abandoned`, in one commit on the kept branch | `bin/agc-init.mjs:4586-4589` (E565/E585 comment, `baseSha`, `specPlan = planLaneSpecRemoval({ … base: refs/heads/${branch} … })`). The content changed: `laneReports` was added at 4590 | no for the spec sentence |
| 29 | 139 | `bin/agc-init.mjs:2924-2945` | the one abandon commit | `bin/agc-init.mjs:2930-2951` (`function applyAbandonEvidence` … closing `}`) | no |
| 30 | 139 | `bin/agc-init.mjs:2608,2613` | with `"knowledge": "local"` a lane spec is not copied back | `bin/agc-init.mjs:2614,2619` (`// E564 R17` skip on `--shipped`; `// E565 R17` skip on `--abandoned`) | no |
| 31 | 140 | `bin/agc-init.mjs:2566-2568` | an architecture spec is deleted as the feature spec when the lane added it | `bin/agc-init.mjs:2572-2574` (`isLaneAddedSpecRel`) | no |
| 32 | 141 | `bin/agc-init.mjs:1493-1494` | root `## Closed Lanes` written by `agc feature finish` | `bin/agc-init.mjs:1493-1494`, unchanged (`lane_closed pointer …` / `tasks.md's ## Closed Lanes …`; the first usage hunk starts at 1495) | no |
| 33 | 141 | `bin/agc-init.mjs:1491-1492` | ledger moved to `.current/history/<YYYY-MM>/<lane>/` at finish | `bin/agc-init.mjs:1491-1492`, unchanged | no |
| 34 | 142 | `bin/agc-init.mjs:1491-1492` | handoff moved to history at finish | `bin/agc-init.mjs:1491-1492`, unchanged | no |
| 35 | 143 | `bin/agc-init.mjs:3326-3341` | `qa_reports/*` deleted: the tracked files named with the ticket id, `git rm` at `--shipped` on `--base` | name match: `bin/agc-init.mjs:3332-3347` (`function planShippedReportRemoval`). New in E585, the lane-added part: `bin/agc-init.mjs:3356-3380` (`function planLaneReportRemoval`), union `unionRels` at 3383-3385 | **yes**. After E585, `--shipped` also `git rm`s the tracked files directly under `qa_reports/` and `review_reports/` that a non-merge first-parent commit of the lane branch added after the recorded fork point, whatever their name (`planLaneReportRemoval`). With no fork point record, or one git cannot read, only the name match applies. The sentence names only the ticket-id match |
| 36 | 143 | `bin/agc-init.mjs:4470` | the `--shipped` removal on `--base` | `bin/agc-init.mjs:4512-4518` (`const removal = { reports: unionRels(planShippedReportRemoval(…), planLaneReportRemoval(…)), specs: … }`) | **yes**, as row 35: the reports list is now the union |
| 37 | 143 | `bin/agc-init.mjs:4571-4572` | at `--abandoned` in one commit on the kept branch; git-ignored reports go with the worktree | `bin/agc-init.mjs:4621-4623` (`named = plannedReports ?? planAbandonEvidence(…)`; `reports = { ...named, tracked: unionRels(named.tracked, laneReports) }`; `applyAbandonEvidence(…)`). `laneReports` is planned at 4590 | **yes**, as row 35: `--abandoned` also removes the lane-added tracked reports (the union) |
| 38 | 143 | `bin/agc-init.mjs:2924-2945` | the abandon commit | `bin/agc-init.mjs:2930-2951` (`applyAbandonEvidence`) | yes, only through the shared sentence (row 35). The function itself is unchanged and removes whatever `reports.tracked` holds |
| 39 | 145 | `bin/agc-init.mjs:4631-4634` | `agc eject --purge-knowledge` offers to delete `design/` | `bin/agc-init.mjs:4682-4685` (`eject [--yes] [--purge-knowledge]` usage block) | no |
| 40 | 153 | `bin/agc-init.mjs:43,557` | `.config.json` writer: `agc init` | `bin/agc-init.mjs:43,557`, unchanged (usage "Scaffold .current/.config.json …"; `const configRel = ".current/.config.json";` in `runInit`) | no |
| 41 | 216 | `bin/agc-init.mjs:1489-1502` | finish, `agc feature finish --shipped` | `bin/agc-init.mjs:1489-1504` (the usage text from `feature finish <ticket-id>` to "worktree and deletes the branch — on origin too when it was pushed"; E585 added 2 lines inside it) | no (the sentence only names the command) |
| 42 | 216 | `bin/agc-init.mjs:2924-2945` | `--abandoned` deletes the lane's tracked `qa_reports/` and `review_reports/` files named with the ticket id and the specs the lane added, with `git rm` in one commit on the kept branch (`applyAbandonEvidence`) | `bin/agc-init.mjs:2930-2951` (`applyAbandonEvidence`). The lane-added report plan: 4590 + 4622 | **yes**. The same E585 gap as row 35: `--abandoned` also deletes the tracked reports directly under `qa_reports/` / `review_reports/` that the lane's own non-merge commits added after the recorded fork point (name match only with no fork point record). The spec's probe listed only map lines 143/144. This sentence on line 216 is in the same family and is contradicted the same way |
| 43 | 216 | `bin/agc-init.mjs:1503-1508` | `--abandoned` removes the worktree and keeps the branch | `bin/agc-init.mjs:1505-1512` (usage from "(no origin / no remote branch…); --abandoned" to "and specs are not copied anywhere…"; "removes the worktree, and keeps the branch" is line 1511) | no for this clause |
| 44 | 218 | `bin/agc-init.mjs:1519-1522` | the mailbox is deleted at `agc feature finish` | `bin/agc-init.mjs:1523-1526` ("ruling. Also deletes" … "keeps it with a warning.") | no |
| 45 | 220 | `bin/agc-init.mjs:1532-1535` | `agc feature reseed` | `bin/agc-init.mjs:1536-1539` (`feature reseed <path>...` usage, 4 lines) | no |

## Count check

The citations per line were extracted with
`grep -oE '(tools/fanout-manifest\.ts|tools/lane-launch\.ts|bin/agc-init\.mjs):[0-9]+(-[0-9]+)?(,[0-9]+)?'`
over `docs/agent-map.md`. The extraction finds 45 occurrences.

- Into `tools/fanout-manifest.ts`: 5, rows 1–5 (line 130 ×3, line 137, line 228).
- Into `tools/lane-launch.ts`: 19, rows 6–24.
- Into `bin/agc-init.mjs`: 21, rows 25–45.
- Total: 45, rows 1–45.

## Sentences the merge makes wrong (summary)

1. Map line 143 (`qa_reports/*` *Deleted:*), rows 35–38: incomplete after E585. Both finish verbs
   also remove the tracked first-level reports the lane's own non-merge commits added after the
   recorded fork point, whatever their name. With no readable fork point, only the name match applies.
2. Map line 144 (`review_reports/*` *Deleted: as `qa_reports/*`*): follows from line 143 and needs no
   edit of its own once 143 is corrected. Line 144 holds no citation into the three files.
3. Map line 216 (lane lifecycle, `--abandoned` clause), row 42: the same gap as item 1. The spec's
   probe did not list it.

No other sentence is contradicted by the merged code. Row 17 (`tools/lane-launch.ts:102`, "usage-limit
pauses wake by the launcher") was already aimed loosely before the merge. It is recorded so the judge can
accept either 103 (content-equivalent) or 749/754 (the wake itself).
