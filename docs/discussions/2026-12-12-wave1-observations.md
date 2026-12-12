# Wave 1 observations of the delete-specs-at-finish fan-out

Goal: decide, for each of the five observations the wave 1 closing hand-off of `specs/fanout-delete-specs-at-finish.md` left to the human (commit `bb666121`, section 待人類決定 (pending human decisions) item 3), whether it becomes a ticket and what the ticket changes.

## Current state

Checked against the lane and integrator session transcripts of 2026-12-11/12, the lane commits and the CI logs.

1. **`git checkout -- <file>` in lane e566**: four runs, not two. sr-engineer once (E566, discarding goldens a capture had rewritten), pm twice (E567 and E568 cut probes), qa-engineer once (E568 probe). The reviews recorded only two of them (`review_reports/review_T-E566-01.md:21` and `review_reports/review_T-E568-01.md:20`, both deleted at finish, still in the lane's history). Nothing was lost. The ban is prose only (`content/const-15-core-tail.md:12`). No deny rule or hook exists in `templates/` or `bin/agc-init.mjs`, and lanes start with `--permission-mode bypassPermissions` (`tools/lane-launch.ts:529`). `agc trial` (`bin/agc-init.mjs:13`) runs a command in an edited scratch copy, but no SOP names it for probes.
2. **Absolute path in compose goldens**: this happens in the primary checkout as well as in worktrees. `scripts/capture-constitution-golden.mjs:109-112` writes the composed text raw. `fillInstallRoot` (`prompts/install-root.ts:21-26`) puts the checkout root into the chain-mode Manifest-tier line, so the 4 `build-full-*` goldens change on every capture. The tests compare after replacing the root with `<AGC_INSTALL_ROOT>` (`test/compose-equivalence.test.mjs:24-32`). The script was left out on purpose (`specs/e469-install-path.md:82`), and several specs since then have told agents to hand-restore the stand-in.
3. **`check-scenario-tests` and git versions**: two separate causes.
   - e564 (CI run 48832211564): E564 renamed a test that the done ticket E547 names. The check runs only in CI (`.github/workflows/ci.yml:36-38`), and no SOP has a lane run `node scripts/check-scenario-tests.mjs --run` (`docs/ticket-format.md:347-353`). Git versions played no part.
   - e566 (CI run 48844950517): `git add --update -- qa_reports/` (`scripts/release.mjs:658`) returns 0 on local git 2.39.5 when the directory exists but holds no tracked file. The CI runner image (`ubuntu-latest` = ubuntu-26.04, Git 2.56.1) returns 128. Reproduced in a scratch repo and an `alpine/git` container. Fixed for that call by `8a6087a8`. `.github/workflows/release.yml:54` runs `prepare` on the same image.
4. **Launcher single run**: a second invocation is refused at once, not queued (`tools/lane-launch.ts:956-961`, lock `agc-lane-launch.lock` in the git common dir). The rules tell the integrator to wait (`content/skill-integrator.md:165,167`, `docs/lane-protocol.md:68`). In wave 1 the integrator waited about 56 minutes for one `--resume-ruled` and about 44 for one `--relaunch`. Each run itself took one to twenty minutes. Separate gap from wave 2: `--relaunch e569` was refused because the ticket's only stop was `awaiting manual verification` after the human had accepted it (`tools/lane-launch.ts:783`).
5. **Second ticket file of a multi-ticket lane reported out of bounds**: reproduced. At `4a973a36` `docs/tickets/E565.md` failed the ticket format (a section after `## Added during build`). `ownTicketFiles` (`tools/fanout-manifest.ts:2331-2348`) drops an own ticket file that does not parse without saying so, so the check printed only `OUT docs/tickets/E565.md`. At `7479bd10` the file parsed, which explains why the integrator's re-run found nothing. No test covers a multi-ticket lane or an own ticket file that does not parse (`test/e471-ticket-bookkeeping.test.mjs`, `test/e500-check-rebaseline.test.mjs` fixtures are single-ticket).

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-12 | Priority order of the items in this record | The order in `## Priority`, as recommended by spec-workshop and accepted by the human. | — |
| R2 | 2026-12-12 | Q5 — `fanout check` names why an own ticket file is out of bounds | Yes. When a lane's own ticket file does not parse, the `OUT` line for it carries the parse reason `lookupTicketFiles` already builds (`tools/fanout-manifest.ts:1539-1541`); exit codes unchanged. Add a test with a multi-ticket lane whose second ticket file does not parse. | — |
| R3 | 2026-12-12 | Q2 — capture script writes the stand-in | Yes. `scripts/capture-constitution-golden.mjs` replaces the checkout root and its realpath with `<AGC_INSTALL_ROOT>` before writing, as `test/compose-equivalence.test.mjs:24-32` does. Allowed paths include `test/e90-golden-capture-completeness.test.mjs`. | — |
| R4 | 2026-12-12 | Q1 — how to prevent `git checkout --` | Yes. One sentence added to the §6 line that bans `git checkout -- <file>` (`content/const-15-core-tail.md:12`): to try an edit and discard it, use `agc trial` or `git stash`. Prose only, no hook. Cut after R3's ticket, so its golden recapture needs no hand-restore. | — |
| R5 | 2026-12-12 | Q6 — `--relaunch` and an accepted ticket | Yes. `--relaunch` accepts a lane whose every stopped ticket is at `stopped — awaiting manual verification` and has a `人類` Decisions row beginning `驗收 <id>：`; the new session only sets those tickets' status to `done` and commits. Today it refuses any stopped ticket (`tools/lane-launch.ts:783`), and `--resume-ruled` would rebuild the ticket (`docs/lane-protocol.md:68`). | — |
| R6 | 2026-12-12 | Q7 — read own ticket files from the lane branch | Yes. `ownTicketFiles` identifies and parses the lane's own ticket files from the lane branch's copy (`git show <branch>:<file>`, as `fileAt` at `tools/fanout-manifest.ts:2351` does), not from the working tree, so the ticket check uses the same branch as the diff. Same ticket as R2. | — |
| R7 | 2026-12-12 | Q3 — lanes run the scenario check before PASS | Yes, narrowed from the earlier `--run` recommendation: `docs/lane-protocol-addendum.md` §3 requires code-reviewer's full-suite run before PASS to add the reporter `--test-reporter=./scripts/scenario-results-node.mjs` as CI does (`.github/workflows/ci.yml:34`), then `node scripts/check-scenario-tests.mjs --results <file>` with exit 0. No extra suite run. | — |
| R8 | 2026-12-12 | Q8 — queue launcher requests | Yes. `--relaunch` and `--resume-ruled` write a request file the running launcher picks up on its next pass, instead of being refused (`tools/lane-launch.ts:957-961`). Rewrites `content/skill-integrator.md:165,167` and `docs/lane-protocol.md:68`, re-baselines `test/e550-rules-text.test.mjs` and `test/e552-rules-text.test.mjs`, changes E552 S3a. Cut in the last wave, after R5's ticket. | — |
| R9 | 2026-12-12 | Q9 — report named with a lane's second ticket id | No ticket. Every wave 1/2 lane owns `qa_reports/` and `review_reports/` (`specs/fanout-delete-specs-at-finish.md:31-33`), so the owned-set match (`tools/fanout-manifest.ts:2253`) catches such a report before `isImplicitBookkeeping`. | — |
| R10 | 2026-12-12 | Q4 — git version difference | No ticket. The one failing call is fixed (`8a6087a8`, now `scripts/release.mjs:652-659`); local git (2.39.5) and the runner's (2.56.1) cannot easily be pinned to one version, and lane CI catches the next difference. | — |
| R11 | 2026-12-12 | Q10 — agent map citations into the changed files | Yes. One closing ticket in the last wave re-points every `docs/agent-map.md` `file:line` citation into a file the other tickets of this record changed, as E569 did; no other ticket changes the map, so no two lanes own it. `check:agent-map` checks only that a cited line exists (`docs/tickets/E569.md`, Context). | — |
| R12 | 2026-12-12 | Q11 — prefix of the acceptance row | Yes. The `人類` Decisions row that accepts a ticket begins `驗收 <id>` followed by `：` or a space, so `驗收 E569 S1：通過…` (`specs/fanout-delete-specs-at-finish.md:133`) counts for E569. | R5 (the `驗收 <id>：` prefix only) |
| R13 | 2026-12-12 | Q12 — an acceptance relaunch needs no mailbox reply | Yes. When every stopped ticket of the lane is an accepted `awaiting manual verification` ticket (R5, R12), `--relaunch` does not require a report answered by a `reply` (`tools/lane-launch.ts:785-788`); the acceptance row is the basis, and the new session's prompt carries each acceptance row's full text. E569's report was answered `close` (`specs/fanout-delete-specs-at-finish.md:136`). | R5 (adds to it) |
| R14 | 2026-12-12 | Q13 — the acceptance session reports when done | Yes. After setting the accepted tickets to `done` and committing, the acceptance-relaunched session sends one lane report, so the launcher records the lane finished as it does any relaunched lane (`tools/lane-launch.ts:426-452`). Raised by ticket-reviewer round 1 (C1). | R5 (adds to it) |
| R15 | 2026-12-12 | Q14 — the §6 sentence names `agc trial` only | Yes. The sentence says to try an edit and discard it, use `agc trial`; it does not name `git stash`, which `content/skill-code-reviewer.md:82` forbids for this because it sweeps up uncommitted state writes. Raised by ticket-reviewer round 1 (C2). | R4 (its sentence) |
| R16 | 2026-12-12 | Q15 — a request for another manifest is refused at once | Yes. The request file records its manifest; when the running launcher's manifest differs, the second invocation is refused at once with today's busy refusal and queues nothing. Raised by ticket-reviewer round 1 (C3). | R8 (adds to it) |

## Priority

Ruled 2026-12-12 (R1). Basis: impact, how often it happens and cost, as described in `## Current state`.

### Observations in this record's scope

| order | item | reason |
|---|---|---|
| 1 | Observation 5: `fanout check` drops an own ticket file that does not parse | The tool gives a misleading result (`OUT` with no reason) the integrator acts on. Small: one function and one multi-ticket test. |
| 2 | Q2: the capture script writes `<AGC_INSTALL_ROOT>` itself | Happens on every capture; every spec that touches `content/` has agents hand-restore the stand-in. One script. Before Q1, because Q1 recaptures the goldens. |
| 3 | Q1: one §6 sentence naming `agc trial` / `git stash` | Four runs, nothing lost. Prose only, low cost; moves the goldens and the context budget. |
| 4 | Wave 2 gap: `--relaunch` refuses an accepted ticket (`tools/lane-launch.ts:783`) | Blocked a real relaunch; likely a small change. Whether a workaround exists is unverified. |
| 5 | Q3: lanes run the scenario check locally | CI already catches it, only later. As ruled (R7) it reuses code-reviewer's suite run; no extra run. |
| 6 | Observation 4: queue launcher requests instead of refusing them | Waits of 44–56 minutes, but the largest change: two rule texts, two whole-text pin sets, E552 S3a. |
| 7 | Report named with a lane's second ticket id | Read from the code only; never observed. |
| — | Q4: git version difference | Recommended: no ticket. |

### Topics for later sessions

| order | item | reason |
|---|---|---|
| A | Whether to release E563–E569 | A decision, no work. Until released, adopters do not get the changes. Independent of the items above. |
| B | E570, E571 and the release step 7a map line | Change only `docs/agent-map.md`, which roles read before architecture decisions; a wrong line misleads. Low cost. |
| C | Existing specs cleanup, with moving rationale files and rewriting comments that point at specs | Large, not urgent; leaving them breaks nothing. |
| D | `design/` and `research/` | Follows the approach C settles on. |
| E | Discussion topics: are code comments useful to agents, remove doc-writer | Each needs its own session; no urgency. |
| — | `prd_path`, `archive/` / `abandoned/` folders, task-list drift | Small impact: `prd_path` readers check existence, the folders do not exist in the primary checkout, drift is report-only. Fold into C or leave. |
| — | Spec rule for series tickets | Already decided (R16 of `docs/discussions/2026-12-11-delete-specs-at-finish.md`); nothing to do. |

## Tickets and waves

| ticket | rulings | title |
|---|---|---|
| E572 | R2, R6 | `fanout check` reads a lane's own ticket files from the lane branch and says why one does not parse |
| E573 | R3 | The compose golden capture script writes the install-root stand-in itself |
| E574 | R4, R15 | The constitution's git rule says to try and discard an edit with `agc trial` |
| E575 | R5, R12, R13, R14 | The lane launcher relaunches a lane whose stopped tickets the human accepted |
| E576 | R7 | The repo's lane addendum has code-reviewer check named scenario tests before PASS |
| E577 | R8, R16 | A relaunch or resume while another launcher run is active is queued, not refused |
| E578 | R11 | The agent map's citations into files E572–E577 changed point at the merged lines |
| E579 | R2, R5 of `docs/discussions/2026-12-12-release-and-map-leftovers.md` | The agent map's `--abandoned`, manifest Instance and release 7a lines match the code |

| wave | ticket | depends on |
|---|---|---|
| 1 | E572 | — |
| 1 | E573 | — |
| 1 | E575 | — |
| 1 | E576 | — |
| 2 | E574 | E573 |
| 2 | E577 | E575 |
| 3 | E578 | E572, E573, E574, E575, E576, E577 |
| 3 | E579 | — |

Ticket review: 2026-12-12, `ticket-reviewer` subagent, 2 rounds, 3 challenges. C1 (E575: the acceptance session sent no report, so the launcher never finished) closed by ruling R14; C2 (E574: `git stash` contradicts `content/skill-code-reviewer.md:82`) closed by ruling R15; C3 (E577: request for another manifest unspecified) closed by ruling R16. Round 2 replied `close`. Factual fixes made by spec-workshop: E572, E573 and R9 line citations; E573 test placement; E575 row source, refusal text and launcher header; E576 full command. Round-2 advice applied: E577 says where the running run's manifest is recorded (in the lock) and that a lock without one counts as a different manifest; this record names the older R16 by its record.

Grouping note: `content/**` is a shared generated artifact, one lane per wave (`docs/lane-protocol-addendum.md:14`). E574 and E577 both change `content/**` in wave 2, so they go in one lane, or E577 moves to a later wave. Checked with `node scripts/fanout.mjs waves` against a trial manifest grouping them (exit 0, 2026-12-12; scratch, not committed). E577 is the last wave of code tickets (R8); E578 follows it (R11). E579 (added 2026-12-12 by `docs/discussions/2026-12-12-release-and-map-leftovers.md` R2; its approval row covers this wave-table edit) also changes only `docs/agent-map.md`, so it goes in E578's lane in wave 3.

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-12 | human | Approved rulings R1–R16, tickets E572–E578 and the wave table above, including E577's lock-records-manifest detail (a lock with no manifest counts as a different manifest). The human accepted every recommendation unchanged and was asked to confirm the rulings are theirs. | spec-workshop session, 2026-12-12 |

## Open questions

Status 2026-12-12: every question is ruled (R2–R16); tickets E572–E578 cut and approved (`## Approval`); E579 added to wave 3 by `docs/discussions/2026-12-12-release-and-map-leftovers.md`, approved there.

### Batch 1 (asked 2026-12-12; ruled by R4, R3, R7, R10)

- **Q1 — how to prevent `git checkout --`**: add one sentence to the §6 line that bans `git checkout -- <file>` (`content/const-15-core-tail.md:12`): "to try an edit and discard it, use `agc trial` or `git stash`". Prose only, no hook. Recommendation: yes. Three of the four runs were pm or qa probing an edit, and no SOP but `content/skill-code-reviewer.md:82` says how to probe. A hook would first need a check of whether a deny rule still applies under `bypassPermissions` (unverified), and agc ships no hook to lanes today. Cost: recapture the compose goldens and check `test/context-budget.test.mjs`.
- **Q2 — the capture script writes the stand-in itself**: `scripts/capture-constitution-golden.mjs` replaces the checkout root, and its realpath, with `<AGC_INSTALL_ROOT>` before writing, as `test/compose-equivalence.test.mjs:24-32` does. Recommendation: yes. A capture then shows only real differences. Allowed paths include `test/e90-golden-capture-completeness.test.mjs`, which reads the script's source.
- **Q3 — lanes run the scenario check locally**: `docs/lane-protocol-addendum.md` (this repository only) requires code-reviewer to run `node scripts/check-scenario-tests.mjs --run` with exit 0 before PASS. Recommendation: yes. It costs one more full-suite run, because `--run` runs the suite itself. It goes in the addendum because the checker exists only in this repository.
- **Q4 — no ticket for the git version difference**: the one failing call is fixed (`8a6087a8`), and lane CI catches the next one. Recommendation: yes. Local git (2.39.5, Apple) and the runner's git (2.56.1) cannot easily be pinned to one version, and a test would need Docker or a downloaded git.

### Batch 2 (asked 2026-12-12 as Q5–Q9; ruled by R2, R5, R6, R8, R9; follow-ups Q10–Q12 ruled by R11–R13)

- Observation 4: let `--relaunch` and `--resume-ruled` hand their request to the running launcher run through a request file it polls on each 15-second pass, instead of being refused. This means rewriting `content/skill-integrator.md:165,167` and `docs/lane-protocol.md:68`, re-baselining the whole-text pins in `test/e550-rules-text.test.mjs` and `test/e552-rules-text.test.mjs`, and changing E552 S3a (`test/e552-resume-ruled-ticket.test.mjs:428-437`).
- Wave 2 gap, separate from observation 4: once the human accepts an `awaiting manual verification` ticket, `--relaunch` refuses it (`tools/lane-launch.ts:783`). Decide whether this gets its own ticket: either `--relaunch` accepts it once a 驗收 (acceptance) Decisions row exists, or the rules route it through `--resume-ruled`.
- Observation 5: `fanout check` names the reason when a lane's own ticket file does not parse, instead of dropping it silently (`tools/fanout-manifest.ts:2326-2348`). It also adds a test with a multi-ticket lane. Open sub-question: the lookup reads the working tree, not the branch's copy.
- Possible related gap (read from the code, not observed): a report named with the lane's second ticket id, e.g. `review_reports/review_T-E565-01.md` on lane e564, is not implicit bookkeeping (`tools/fanout-manifest.ts:2012-2019`).

## Topics for later sessions (not in this record's scope)

Raised by the human during the delete-specs-at-finish session (2026-12-11, not written into that record) or left open by it. Each needs its own spec-workshop session.

- **Are code comments useful to AI agents?** Raised 2026-12-11 and deferred to a session of its own. Unverified view given then: a warning comment next to the code is read with the file and prevents "fixes" of intended behaviour; a comment that only points to another file (`Why: specs/...`) is rarely followed. Done so far: R8 / E566 moved long rationale out of feature specs into `docs/` or the commit message.
- **Remove the doc-writer role?** Raised 2026-12-11 in answer to that record's Q19, because the role seems unused. The CHANGELOG is written in the release gate's `docs/*` pull request, not by doc-writer (`docs/release-cd.md:63`). Removing the role touches the prompt registry, the constitution's routing text, the templates and their tests.
- **Existing specs and other leftovers** (`docs/discussions/2026-12-11-delete-specs-at-finish.md:21`, R4): this change touched only what `finish` does. Left for a separate cleanup: the specs already on disk (`ls specs | wc -l` = 535), the closed manifests on `main` (`docs/tickets/E568.md:41`), earlier release specs (`docs/tickets/E567.md:49`), specs no lane added such as `specs/ticket-cut-e443.md` (`docs/tickets/E564.md:68-69`), and moving existing rationale files (`docs/tickets/E566.md:41-42`).
- **Rewriting existing comments that point at specs**: E566 changed only the rule sentence; old comments are unchanged (`docs/tickets/E566.md:41`).
- **`design/` and `research/`**: to be treated like `specs/` in a change of their own (`docs/discussions/2026-12-11-delete-specs-at-finish.md:29`, R12; `docs/tickets/E564.md:69`).
- **Folders an earlier finish already made** (`specs/archive/`, `abandoned/` folders): neither E564 nor E565 handles them (`docs/tickets/E564.md:69`, `docs/tickets/E565.md:57-58`). In the primary checkout none of `specs/archive`, `specs/abandoned`, `design/archive`, `design/abandoned`, `research/archive`, `research/abandoned` exists today (`ls -d`, 2026-12-12).
- **The handoff's `prd_path`**: it keeps naming a deleted release spec until the next handoff write; its readers check that the file exists (`docs/tickets/E567.md:50-51`, `prompts/build.ts:333`, `tools/rag.ts:211`).
- **Spec rule for series tickets**: R5 of `docs/discussions/2026-12-11-delete-specs-at-finish.md` (delete a series' specs when the whole series has finished) was withdrawn by its R16; each lane deletes only the specs it added, at its own finish, and a later sibling reads an earlier sibling's spec with `git show <commit>:<path>` (`docs/discussions/2026-12-11-delete-specs-at-finish.md:22,33`). Recorded here as a decided item, not an open one.
- **E570, E571 and the map line about release step 7a** (left by the wave 2 closing hand-off, `specs/fanout-delete-specs-at-finish.md:102-104`): filed in `docs/backlog.md:700-701` but not scheduled. E570: the map's Lane lifecycle line still says `--abandoned` moves evidence to `abandoned/<ticket-id>/`. E571: the Instance of the map's fan-out manifest entry points at a closed manifest the next fan-out will delete. The third is the optional from the E569 review: map :139 says step 7a deletes the release's spec, but it deletes only the tracked copy (`scripts/release.mjs:449`); not yet decided whether it is fixed together with E570 / E571. All three change only `docs/agent-map.md`.
- **Task-list drift from earlier releases**: the task list holds 6 old release tasks the handoff does not (`T-REL4-02`, `T-E421-01`, `T-E421-02`, `T-RELCD8-01`..`03`), carried over from earlier manifests; by the rules it is reported, not synced (`specs/fanout-delete-specs-at-finish.md:105`).
- **Whether to release**: E563–E569 are not yet released.
