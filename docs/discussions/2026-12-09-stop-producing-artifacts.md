# Stop producing QA reports, review reports, feature specs and the task ledger

Goal: agc no longer produces four kinds of documents: `qa_reports/*`, `review_reports/*`, `specs/<feature>.md` and `tasks.md`. Follows `docs/discussions/2026-12-08-delete-evidence-reports.md`, which deletes the reports when work ends but still writes them while it runs.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-09 | Q1 — what "remove" means for `qa_reports/*`, `review_reports/*`, `specs/<feature>.md`, `tasks.md` | These documents are no longer produced at all. The recommendation (keep the data, moved under `.current/<lane>/`) was not accepted. | — |
| R2 | 2026-12-09 | Q3 — boundary: may `handoff.md` and the existing `.current/<lane>/*.jsonl` sidecars carry the data the removed documents carried? | Yes. They are not among the removed documents; data the gates need arrives through `tw_update_state` (or other `tw_*`) fields and is stored there. | — |
| R3 | 2026-12-09 | Q6 — where the task ledger's rows live once `tasks.md` is gone | In a `tasks` field of `.current/<lane>/handoff.md`. `tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_get_next_task` keep their names and parameters; only the file-mode `HandoffStorage` implementation (`tools/storage.ts:68-77`) changes. | — |
| R4 | 2026-12-09 | Q2 — should this repository switch to `"artifacts": "local"`? | Yes: this repository stops tracking `.current/`, like every other project. | — |
| R5 | 2026-12-09 | Q4 — work with no ticket file, once specs are gone | It gets a ticket file through spec-workshop's short form before it enters the chain; the backlog-row-as-spec mini-chain (`content/coord-07-core-sop.md:9`) no longer runs without a ticket. | — |
| R6 | 2026-12-09 | Q5 — scope | Only the four kinds in R1. `specs/fanout-*.md`, `specs/<feature>-architecture.md`, `research/`, `design/`, `docs/discussions/`, `docs/tickets/` stay as they are. | — |
| R7 | 2026-12-09 | Q7 — how the ticket-acceptance check finds the ticket once the spec's `Ticket:` line is gone | pm's opening `tw_update_state` write carries a new handoff field `ticket_paths` (list of ticket file paths). The ticket-acceptance check and the AC Execution Log check read the tickets it names (today they arm from the spec, `gates/ac-execution.ts:63-76,287-296`). Each scenario's `Verification:` line (`docs/ticket-format.md:115-118`) replaces the spec's `proof:` lines. | — |
| R8 | 2026-12-09 | Q8 — where QA and review evidence is stored | An append-only sidecar `.current/<lane>/evidence.jsonl`, one entry `{role, kind, task_ids, body}` per record; kinds: expected-red list, no-new-test record, qa test map and red reasons, review report, AC Execution Log, Expected-Red Diff, visual report. Content arrives in `tw_update_state` fields and the server writes the entry; the gates read the sidecar. | — |
| R9 | 2026-12-09 | Q9 — existing `tasks.md` files in projects already using agc | Lazy migration per `docs/schema-versions.md`: on first read the server moves the rows of `.current/<lane>/tasks.md` into the handoff's `tasks` field and deletes the file; handoff `schema_version` is bumped. | — |
| R10 | 2026-12-09 | Q10 — SQLite (HTTP) mode | Tasks and evidence in SQLite mode stay in the database as today (`tools/storage-sqlite.ts:83,111`). Only file mode's ledger and evidence change; the spec change (R7) applies to both modes. | — |
| R11 | 2026-12-09 | Q11 — spec sections a ticket has no field for | Cut table: `check --cut` reads the `allowed paths` (`docs/ticket-format.md:47`) of the tickets in `ticket_paths`, not the spec's `## Cut` (`tools/fanout-manifest.ts:53`). Gate Summary result (manifest tier condition 4, `content/const-08-chain-31-mid.md:4`): a handoff field on pm's opening write. User Stories, Out of Scope, `authored-here` strings: no longer kept; the ticket's `## Context` and scenarios carry them. | — |
| R12 | 2026-12-09 | Q12 — release step AC4 (`scripts/release.mjs:740`) | Passes when the handoff has `ticket_paths` and those ticket files are in the release range, or `scope_decision_why` records the dispatch shape; the `specs/<active_feature>.md` condition goes. | — |
| R13 | 2026-12-09 | Q13 — what the ledger move leaves behind | (a) `tw_sync` is removed (13 tools -> 12); (b) `tw_detect_drift` drops the ledger-vs-handoff comparison; (c) managed-workspace detection looks only at `.current/`, not a root `tasks.md` (`index.ts:81`, `bin/agent-governance-context.mjs:25`); (d) `agc feature finish` stops writing the `## Closed Lanes` pointer into a root `tasks.md`. | — |
| R14 | 2026-12-09 | Q14 — files this repository already tracks | One commit deletes the 398 tracked feature specs (`specs/*.md` except `fanout-*` and `*-architecture`) and untracks the 815 tracked `.current/` files with `git rm --cached` (local copies stay; live lane state needs them). Older content stays reachable by `git show v5.1.0:<path>`. | — |
| R15 | 2026-12-09 | Q15 — ticket split and waves | Five tickets, one per wave, in order: E553 spec no longer produced (R5 R7 R11 R12); E554 ledger into handoff (R3 R9 R13), after E553; E555 evidence sidecar, QA side (R8 R10), after E554; E556 evidence sidecar, review side (R8 R10), after E555; E557 this repository's cleanup (R4 R14), after E556. One per wave because each changes `content/**` (`docs/lane-protocol-addendum.md:14`). | — |
| R16 | 2026-12-09 | Q16 — the ledger in the injected handoff block | The handoff block injected into prompts (`prompts/build.ts:162`) and `tw_get_state`'s return carry a task summary only (open task ids with a one-line description), not the full ledger; `tw_get_next_task` serves the full rows. Same pattern as the `dispatch_mechanism_tier` omission. Part of E554. | — |
| R17 | 2026-12-09 | Q17 — a durable record of the review | code-reviewer's PASS/FAIL write carries a review summary (verdict, tests run, Expected-Red Diff result) into the handoff/evidence; at merge, integrator or release-engineer writes it into the pull request description or a comment. `tw_*` tools still never write to git or pull requests. Widens scope: the integrator SOP changes; part of E556. | R15 (E556 scope only) |
| R18 | 2026-12-09 | Q18 — shape of the evidence | Evidence is short structured fields with length limits, not prose. Example, review evidence: `{verdict, command, exit code, passed/failed counts, expected-red diff list, FAIL reasons}`. The server checks every required field is present and that the exit code agrees with the verdict (today the gates check only that a file or heading exists, `gates/code-review.ts:51`, `gates/expected-red.ts:95-102`). Purpose: fewer output tokens (the E540–E546 reports averaged about 22 KB per ticket) and a stricter check. R17's pull-request summary is rendered from these fields. | R8 (entry body shape), R17 (summary source) |
| R19 | 2026-12-09 | Q19 — the root `tasks.md` in projects using agc | Part of R9's migration. A root `tasks.md` that is the ledger (`.current/_primary/` git-ignored): its rows move into the `_primary` lane's handoff, then the file is deleted. A root `tasks.md` that is the index (`bin/agc-init.mjs:960-1002`): deleted with `.current/tasks-index-receipt.json`. `agc init` creates no `tasks.md` (`bin/agc-init.mjs:879-881`). | R9 (scope) |
| R20 | 2026-12-09 | Q20 — when the pull-request review summary is written (R17 reopened by the human) | Only when `knowledge` is `repo` or absent (the default, `docs/config.md:255`); with `knowledge: local` no summary is written. Conditioning on `artifacts` was rejected: after R4 no project would be `repo`. | R17 (condition) |
| R21 | 2026-12-09 | Q21 — may this repository stay `"artifacts": "repo"`? (R4 reopened by the human) | Yes. This repository keeps tracking `.current/`: the GitHub Actions release starts from the code-reviewer PASS write committed to main and reads and writes `.current/_primary/` in a fresh checkout (`.github/workflows/release.yml:1-10`, `scripts/release.mjs:56,247`), and this is the only project exercising `repo` mode. R14 shrinks to deleting the 398 tracked feature specs; the 815 `.current/` files stay tracked. E557's scope shrinks to match. | R4; R14 (the `.current/` part); R15 (E557 scope) |
| R22 | 2026-12-09 | Q22 — `evidence.jsonl` when work ends | `agc feature finish --shipped` deletes `.current/<lane>/evidence.jsonl` in every mode; it is not moved to history. The lane's other files move to history as today. Keeps evidence out of this repository's git (the 2026-12-08 record's R3). Part of the ticket that introduces the sidecar (E555). | — |
| R23 | 2026-12-09 | Q23 — fold E557 into E553 | Yes. Deleting the 398 tracked feature specs becomes E553's last step; four tickets, four waves: E553 -> E554 -> E555 -> E556. | R15 (E557 removed); R21 (E557 scope) |
| R24 | 2026-12-09 | Q24 — phase the work | This run cuts only the spec removal (E553) and the ledger move (E554, possibly split). The evidence work — R8, R17, R18, R20, R22 — stays ruled but uncut; a later run takes it up with the gaps the surveys found. `qa_reports/` and `review_reports/` keep today's behaviour until then. | R15, R23 (ticket set) |
| R25 | 2026-12-09 | Q25 — E553's deletion set | Feature specs only. The 21 tracked rationale and cut files (`specs/e260*`, `specs/release-sop-history.md`, `specs/schema-versioning.md`, `specs/ticket-cut-*`), cited by 51 source files under `content/const-15-core-tail.md:33`, stay, with `specs/fanout-*` and `specs/*-architecture.md`. | R14, R23 (deletion set) |
| R26 | 2026-12-09 | Q26 — tickets per feature | One ticket per feature: the handoff field is `ticket_path` (one path), not `ticket_paths`. Matches today's check, which reads one ticket (`gates/ac-execution.ts:307`); scenario ids are unique only within one ticket. | R7, R11, R12 (field name and arity) |
| R27 | 2026-12-09 | Q27 — `TODO.md` and custom `taskPaths` | Rows from any configured task file (`tools/config.ts:244-247`) move into the handoff; only agc-created `tasks.md` files are deleted. `TODO.md` and custom `taskPaths` files are left in place and no longer read. | R19 (scope) |
| R28 | 2026-12-09 | Q28 — split E554 | Two tickets: E554 ledger move (file-mode task storage in the handoff, migration R9/R19/R27, `PASS_TASKS_INCOMPLETE`, freshness guard, injected summary R16; content: skill-pm, skill-code-reviewer, skill-coordinator-lite, skill-release-engineer) and E555 cleanup (`tw_sync` removal, drift, managed-workspace detection, the `## Closed Lanes` replacement, metrics / merge-invariants / release readers, docs; the const-* and coord-* text). Waves E553 -> E554 -> E555; every wave leaves a working system (between E554 and E555 `tw_sync` still answers). | R24 (ticket set) |
| R29 | 2026-12-09 | Q29 — the spec's Dependencies / Prerequisites content | pm's Question Batch answers (`content/skill-pm.md:109`) go to the ticket's `## Decisions made during the work` (`docs/ticket-format.md:271`). Layout/Canvas and deferred surfaces stay in `design/<feature>.md`; reviewer-visual reads that file. | R11 (Dependencies) |
| R30 | 2026-12-09 | Q30 — features in flight when E553 lands | A file-mode PASS with no `ticket_path` is refused with a hint to write `ticket_path`; no fallback reads an old spec. | — |
| R31 | 2026-12-09 | Q31 — the post-merge ledger check | `tools/merge-invariants.ts` checks the handoff's `tasks` rows (ids and done marks survive the merge) instead of `tasks.md`; the protection stays. Part of E555. | — |
| R32 | 2026-12-09 | Correction to R14 / R25 counts (found by the ticket review) | Tracked feature-spec candidates are 399, not 398 (`specs/e552-resume-ruled-ticket.md` landed after the survey); after R25 keeps 21 rationale and cut files, E553 deletes 378. The rulings stand; only the counts change. | R14, R25 (counts only) |
| R33 | 2026-12-09 | Q32 — merge-invariants during wave 2 (ticket review B3) | R31's change moves from E555 into E554: E554 deletes the tracked ledger files, and the old check would report every row missing (`tools/merge-invariants.ts:94-98,781-795`), stopping the integrator (`content/skill-integrator.md:187`). | R28, R31 (ticket placement) |
| R34 | 2026-12-09 | Q33 — the `## Closed Lanes` re-run marker during wave 2 (ticket review B4) | R13(d) moves from E555 into E554: `agc feature finish` writes no pointer and recognises a closed lane by its history directory existing while `.current/<lane>/` does not. Otherwise the e554 lane's own finish recreates and commits the root `tasks.md` (`bin/agc-init.mjs:3860-3866,4113-4114`). | R13(d), R28 (ticket placement) |
| R35 | 2026-12-09 | Q34 — the cut pre-review check once specs are gone (ticket review B5) | `tools/lane-status.ts` arms the cut pre-review on the handoff's `ticket_path` instead of `specs/<feature>.md` existing (`tools/lane-status.ts:455-483`); `docs/lane-protocol.md:118` changes to match. Part of E553. | — |
| R36 | 2026-12-09 | Q35 — PASS writes of chains with no ticket (ticket review A3) | A file-mode PASS with no `ticket_path` is accepted when `scope_decision_why` records the chain's dispatch shape (the release gate, `docs/release-cd.md:63,95`; coord-07's evidence-only judging); the ticket-acceptance check does not arm, as today with no spec. Refused only when both are absent. | R30 |
| R37 | 2026-12-09 | Q36 — how a no-ticket chain is recognised (ticket review round 2, B6) | A new handoff field with fixed values, `no_ticket: release-gate \| evidence-only`, validated by the server. A file-mode PASS with no `ticket_path` is accepted only when `no_ticket` is set; free text in `scope_decision_why` no longer counts. Release AC4 reads the same field in place of `recordsMiniChain`'s text match (`scripts/release.mjs:729-731`), which retires (R5 leaves no ticketless mini-chain). The pm, coordinator and release SOPs say when to set which value. Part of E553. | R36; R12 (the `scope_decision_why` branch) |
| R38 | 2026-12-10 | Q37 — how small multi-file mini-chain work gets its ticket | The coordinator writes a short-form ticket during intake (scenarios with `Verification:` lines, one human confirmation), then makes the pm opening write with `ticket_path`; no separate spec-workshop run. Applies to work of one or two files that takes the mini-chain (e.g. text, colour, i18n strings across locale files). Needs an exception to "ticket files are written only by spec-workshop". Single-file edits with no test still bypass the chain (`content/coord-01-core-head.md:28-36`). Resolves the loop between R5 and spec-workshop's entry check, which sends one-or-two-file non-tracker work back to the coordinator. | R5 (who writes the ticket) |
| R39 | 2026-12-10 | Q38 — does a coordinator-written ticket go through ticket-reviewer? | No. `check-tickets.mjs` must pass; no ticket-reviewer dispatch. code-reviewer still runs every scenario at PASS. | — |
| R40 | 2026-12-10 | Q39 — size limit for a coordinator-written ticket | The coordinator writes the ticket only when the work adds no public interface, needs no design decision and fits the `task_size` budget; otherwise it goes to spec-workshop. Replaces R38's "one or two files", which a three-locale i18n change already exceeds. | R38 (size limit) |
| R41 | 2026-12-10 | Q40 — record of a coordinator-written ticket | No discussion record and no separate docs pull request: the ticket file is committed with the work's code, in the same branch and pull request. The human's confirmation is the chat turn. | — |
| R42 | 2026-12-10 | Q41 — which ticket lands R38–R41 | E553 (not started): S9 changes, and its allowed paths gain `content/skill-spec-workshop.md` and `docs/ticket-format.md`. | R15/R28 (E553 scope) |
| — | 2026-12-10 | Confirmation | The human accepted every recommendation in Q37–Q41 unchanged and confirmed, when asked, that R38–R42 are their own rulings. | — |
| R43 | 2026-12-10 | Q42 — spec-workshop's entry check (ticket review B1) | spec-workshop never sends work back to the coordinator: its Step 1 rule "one or two files and not a tracker item goes to coordinator intake" (`content/skill-spec-workshop.md:17`) is deleted. Work brought to spec-workshop gets its ticket there, by the short form when it is small. The only hand-over left is one-way: the coordinator sends work past R40's limits to spec-workshop. Asked first as "use R40's limits in the entry check"; the human pointed out that work found small after discussion would bounce, and ruled this instead. Part of E553 (S17). | — |
| R44 | 2026-12-10 | Q43 — where a coordinator-written ticket is written and committed (ticket review B2, B3, A3) | The coordinator drafts the scenarios in chat at intake for the human's confirmation; after `agc feature start` it writes the ticket file inside the lane worktree and commits it on the lane branch with the code, in the same pull request. These tickets are exempt from coord-03's "ticket filing goes to the `integ/<feature>` or `docs/*` branch" rule (`content/coord-03-core-fallback.md:59`). With `"knowledge": "local"` the file is written in the lane and not committed. Reason: `agc feature start` cuts the worktree from `main` (`bin/agc-init.mjs:1480`), so an uncommitted ticket in the primary checkout never reaches the lane. | R41 (where it is committed) |
| R45 | 2026-12-10 | Q44 — batch lanes (ticket review A4) | In a batch lane the coordinator writes no ticket: work with no ticket file stops there, and the rest of the batch runs on. A batch lane waits for no human (`content/coord-07-core-sop.md:15`), and R38 needs one confirmation. | — |
| R46 | 2026-12-10 | Q45 — id of a coordinator-written ticket (ticket review B4) | Work from an existing backlog row: the ticket takes that row's id; the lane does not edit the backlog. Ad-hoc work with no backlog row: the id is the lane slug given to `agc feature start`; before starting, the coordinator checks no ticket file of that name exists on `main`; no backlog row is added. Neither case mints a backlog id in a lane (`content/coord-03-core-fallback.md:57`); `check-tickets.mjs` does not catch cross-file id clashes (`tools/ticket-file.ts:267`). | — |
| R47 | 2026-12-10 | Q46 — open findings on each FAIL | Every code-reviewer `CHANGES_REQUESTED` lists every required finding still unresolved, earlier rounds' included, not only the new ones; the latest review entry alone then carries every open finding. Today rounds are appended (`content/skill-code-reviewer.md:18`) and no rule makes a later round repeat open findings. | — |
| R48 | 2026-12-10 | Q47 — reviewer-visual's carry-forward source | reviewer-visual reads its own latest `visual_report` entry in `.current/<lane>/evidence.jsonl` directly (today the prior `## Region Diff` table, `content/skill-reviewer-visual.md:6,38`); it is not injected through the state. code-reviewer's clean-context rule already allows its own earlier reports (`content/skill-code-reviewer.md:14`). | — |
| R49 | 2026-12-10 | Q48 — the integrator's review summary versus `finish` deleting the sidecar | `agc feature finish --shipped` renders the lane's review summary from the R18 fields into `<git-common-dir>/agc-review-summary/<feature>/<lane>.md` before it deletes `evidence.jsonl`; the integrator builds the pull request body from that feature's files with `gh pr create --body-file`. Under `knowledge: local` finish writes no file (R20). Resolves finish running before `gh pr create` (`content/skill-integrator.md:210,215`). | R17 (when and by whom the integrator's summary is rendered) |
| R50 | 2026-12-10 | Q49 — keeping `evidence.jsonl` out of git | agc's exclude rules always include `.current/*/evidence.jsonl`, in every `artifacts` mode (today `bin/agc-init.mjs:1542`), and this repository's `.gitignore` gets the same line. Release close-out then never stages it: it stages only `*.jsonl` that `git status` reports (`scripts/release.mjs:1087-1090`), run without `--ignored` (`scripts/release.mjs:358`). | R22 (how the goal is reached) |
| R51 | 2026-12-10 | Q50 — serving the FAIL reasons | `tw_get_state`'s return and the injected state block carry the latest `CHANGES_REQUESTED` entry's summary and all its `fail_reasons`, for every role (no filter), cleared only by an APPROVED or an `active_feature` change — not by `(pm, In_Progress)`, which resets `review_round` (`tools/transitions.ts:648`) but must still see a scenario defect. Replaces sr-engineer's and qa-engineer's report reads (`content/skill-sr-engineer.md:58`, `content/skill-qa-engineer.md:63`); same pattern as R16. | — |
| R52 | 2026-12-10 | Q51 — sr-engineer's per-finding reply | Removed (`content/skill-sr-engineer.md:59`): sr-engineer writes one `pending_notes` line that it addressed round N; code-reviewer re-judges from the diff, and still never reads sr-engineer's notes (`content/skill-code-reviewer.md:14`). | — |
| R53 | 2026-12-10 | Q52 — review summary on the release path | None: the release pull request body stays the CHANGELOG entry (`scripts/release.mjs:831`). The automated release runs in a fresh checkout (`.github/workflows/release.yml:1-10,81`), where the ignored sidecar (R50) does not exist; feature code reaches `main` through the integrator's pull request, which carries R49's summary. | R17 (the release-engineer part) |
| R54 | 2026-12-10 | Q53 — pruning `_primary`'s sidecar | On the write that changes `active_feature`, the server deletes the `evidence.jsonl` entries of every other feature (each entry carries a server-stamped `feature`, survey point 3). Applies in every lane; `_primary` never runs `finish`. | — |
| R55 | 2026-12-10 | Q54 — `evidence.jsonl` under `finish --abandoned` | Deleted, not copied to history, as under `--shipped`. Today `--abandoned` copies the lane's git-ignored state files (`bin/agc-init.mjs:3044-3048`) into `.current/history/<bucket>/<lane>/` (`:3146`), which this repository tracks. | R22 (adds `--abandoned`) |
| R56 | 2026-12-10 | Q55 — exclude rule pattern | `.current/**/evidence.jsonl`, not `.current/*/evidence.jsonl`: `*` does not cross `/`, so the narrower rule misses a copy left under `.current/history/` by an interrupted `--shipped` move into history (`bin/agc-init.mjs:3817`). | R50 (pattern) |
| R57 | 2026-12-10 | Q56 — the merge-resolution review's record | The integrator writes no `review_reports/review_merge-<sha>.md` (`content/skill-integrator.md:192`); it puts the merge-resolution code-reviewer's result, in R18's short fields (verdict, merge sha, test command and exit code, findings), into a section of the pull request body. "Never open the pull request before APPROVED" (`:193`) stays, judged from the subagent's reply. Under `knowledge: local` nothing is written (R20). | — |
| R58 | 2026-12-10 | Q57 — a merge-resolution review after the pull request is open | The integrator grant (`content/const-15-core-tail.md:15`) gains `gh pr comment --body-file`; in the `BEHIND` case (`content/skill-integrator.md:216`) the integrator posts R57's result as a comment before the push. Other hosts: the integrator hands the text to the human to post. `gh pr edit` is not granted (it would overwrite R49's summary). Changes Constitution §6, so the compose goldens move. | — |
| — | 2026-12-10 | Confirmation | The human accepted every recommendation in Q46–Q57 unchanged and confirmed, when asked, that R47–R58 are their own rulings. | — |
| R59 | 2026-12-10 | Q58 — which exclude list carries R50/R56's rule (ticket review B1) | `/.current/**/evidence.jsonl` joins `LANE_EXCLUDE_RULES` (`bin/agc-init.mjs:1534`, mode-independent, precedent `/.current/**/base-sha`), and `agc init` upserts it in every `artifacts` mode (today only `agc feature start` writes that list, `:2026-2027`); a missing rule is an `agc check` advisory, not drift. Not `ARTIFACT_EXCLUDE_RULES` (`:1542`), which is written only in local mode and which `agc check` reads as the mode marker (`:1538-1540,1298-1299`). | R50, R56 (which list) |
| R60 | 2026-12-10 | Q59 — R54's reach (ticket review B2) | R54 applies only in the `_primary` lane; every other lane keeps all its features' entries until `finish` deletes the sidecar (R22, R55). A batch lane switches `active_feature` per ticket (`content/coord-03-core-fallback.md:11`) and resumes a stopped ticket in the same worktree (`docs/lane-protocol.md:68`), so R54 there would lose R49's summaries and R51's FAIL reasons. | R54 (scope) |
| R61 | 2026-12-10 | Q60 — R49's summary key and read set (ticket review B3) | `<feature>` is the fan-out feature id of `--base integ/<feature>`; the integrator builds the body only from `<lane>.md` of the lanes in this wave's Lanes table; a lane's second finish overwrites its file; nothing else is cleaned. Waves of one manifest share the feature id and branch name (`content/skill-integrator.md:186,212,218`). | R49 (key and read set) |
| R62 | 2026-12-10 | Q61 — the batch summary's source (ticket review A2) | R49's per-lane summary file also carries qa's open interface details and visual allowed differences, and `scripts/batch-summary.mjs` reads those files instead of `qa_reports/tests_*` / `visual_*` (`scripts/batch-summary.mjs:16,24-27`); it runs after finish (`content/skill-integrator.md:220`). | R49 (content) |
| R63 | 2026-12-10 | Q62 — FAIL reasons for a contract defect (ticket review A3) | No change: the contract-defect `Blocked → pm` row's pending note (assertion, superseding divergence; `content/skill-code-reviewer.md:102`) is pm's source; R51 serves no entry for it (`CHANGES_REQUESTED` needs `status=FAIL`). | — |
| R64 | 2026-12-10 | Q63 — a resumable record of the merge-resolution APPROVED (ticket review A4) | On APPROVED the integrator makes an empty commit (`git commit --allow-empty`) on `integ/<feature>` whose message carries R57's fields (merge sha, verdict, test command and exit code), in every `knowledge` mode; a resuming session (`content/skill-integrator.md:31`) checks it with `git log` instead of re-dispatching code-reviewer. | R57 (adds the commit) |
| R65 | 2026-12-10 | Q64 — hosts other than GitHub (ticket review A1, A5) | The integrator hands the R49, R57 and R58 text to the human to post (`az repos pr create --description` takes a string, `content/skill-integrator.md:215`; no Azure comment command is granted, `content/const-15-core-tail.md:15`). In the `BEHIND` case with auto-complete armed, it pushes only after the human replies that the text is posted, since the push triggers the merge (`content/skill-integrator.md:216`). | R49, R58 (other hosts) |
| R66 | 2026-12-10 | Q65 — R58 under `knowledge: local` (ticket review A5) | No comment is posted (R20), as for R57; R64's empty commit still records the result. | R58 (condition) |
| R67 | 2026-12-10 | Q66 — re-picking up an abandoned ticket (ticket review A6) | Accepted loss: with R55 deleting the sidecar and R1 ending the report folders, `--abandoned` no longer moves `qa_reports/` / `review_reports/` files into `abandoned/<ticket>/` on the kept branch (`bin/agc-init.mjs:1613-1618,2855-2861`); on re-pickup qa-engineer re-records the expected-red list from the tests committed on the kept branch. | R55 (states the consequence) |
| — | 2026-12-10 | Confirmation | The human accepted every recommendation in Q58–Q66 unchanged and confirmed, when asked, that R59–R67 are their own rulings. | — |
| R68 | 2026-12-10 | Q67 — R49's file under `knowledge: local` (ticket review B4) | finish writes the per-lane summary file in every `knowledge` mode; under `local` the integrator only leaves it out of the pull request body (R20). The file is untracked (git-common-dir), and R62's batch summary needs it (`docs/lane-protocol.md:70`). | R49 (local-mode condition) |
| R69 | 2026-12-10 | Q68 — the resumable merge-resolution record (ticket review A10) | In every mode the integrator writes R57's fields to `<git-common-dir>/agc-review-summary/<feature>/merge-<short-sha>.md`, and a resuming session reads it; no empty commit. Resumption is same-machine only (the server is not cross-machine), and R57/R58 keep the durable pull-request record in `repo` mode. | R64 |
| R70 | 2026-12-10 | Q69 — a lane finished straight onto `main` (ticket review A11) | Exception to R49: no summary file. `--base` defaults to `main` and `--shipped` requires the branch already merged (`bin/agc-init.mjs:1491-1493`), so its pull request has merged before finish runs. | R49 (scope) |
| R71 | 2026-12-10 | Q70 — per-ticket sections (ticket review A12) | R49's per-lane file has one section per ticket, which `scripts/batch-summary.mjs` matches to its ticket-file inputs (`content/skill-integrator.md:220`). A stopped batch lane is not merged and runs no finish (`content/skill-integrator.md:188`), so it has no file, as today. | R49, R62 (layout) |
| — | 2026-12-10 | Confirmation | The human accepted every recommendation in Q67–Q70 unchanged and confirmed, when asked, that R68–R71 are their own rulings. | — |

## Tickets

- `docs/tickets/E553.md` — feature specs are no longer produced; the ticket named by `ticket_path` is the contract; the coordinator writes mini-chain tickets and spec-workshop sends no work back (R5, R7, R11, R12, R25, R26, R29, R30, R35, R36, R37, R38–R46).
- `docs/tickets/E554.md` — the task ledger lives in the handoff; `tasks.md` is no longer produced; merge-invariants checks handoff rows; `finish` writes no `## Closed Lanes` pointer (R3, R9, R16, R19, R27, R28, R31, R33, R34).
- `docs/tickets/E555.md` — `tw_sync`, the ledger drift check and the root `tasks.md` workspace marker are removed (R13, R28).

## Wave table

| wave | ticket | depends on |
|---|---|---|
| 1 | E553 | — |
| 2 | E554 | E553 |
| 3 | E555 | E554 |

## Ticket review

| date | mode | challenges | how each was closed |
|---|---|---|---|
| 2026-12-09 | subagent `ticket-reviewer`, round 1 | 5 blocking, 10 advice | B1, B2 → test paths `'test/**'` in all three tickets; B3 → R33; B4 → R34; B5 → R35; A1, A2, A4–A7, A9, A10 → factual fixes in E553/E554/E555; A3 → R36; A8 → R32 |
| 2026-12-09 | subagent `ticket-reviewer`, round 2 | 1 blocking, 4 advice; B1–B5 confirmed fixed | B6 → R37 (human ruling after the second round); advice → merge-invariants paths dropped from E555, `docs/install.md:284-285` and month-bucket re-run named in E554 (S21), R31's text left as replaced by R33 |
| 2026-12-10 | subagent `ticket-reviewer`, round 1 of the R38–R42 amendment | 4 blocking, 6 advice | open: B1–B4 go to questions Q42–Q45; A1, A2 → factual fixes in E553; A3 folded into Q43; A4 → Q44; A5 → record upkeep before approval; A6 needs no action |
| 2026-12-10 | subagent `ticket-reviewer`, round 2 of the amendment | 0 blocking, 3 advice; B1–B4 confirmed closed by R43–R46 | `close`. Advice 1 (slug check also covers backlog ids) and 2 (a refused `agc feature start` stops the work, no ticket in the primary checkout) → clauses added to E553 Context; 3 → review line and approval row |
| 2026-12-10 | subagent `ticket-reviewer`, round 1 of the R47–R58 amendment (record only, no tickets) | 3 blocking, 7 advice | B1 → R59; B2 → R60; B3 → R61; A2 → R62; A3 → R63; A4 → R64; A1, A5 → R65, R66; A6 → citation fixes in R55 (`:3146`) and R56 (`:3817`), and R67; A7 needs no action |
| 2026-12-10 | subagent `ticket-reviewer`, round 2 of the R47–R67 amendment | 1 blocking, 5 advice; round-1 B1–B3, A1–A6 confirmed closed | B4 → Q67; A8 → confirmation question; A9 → this table updated; A10 → Q68; A11 → Q69; A12 → Q70 |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-09 | human | Rulings R1–R37 (R8, R17, R18, R20, R22 ruled but uncut per R24), ticket files E553–E555, the `docs/backlog.md` rows E553–E555 and the wave table (wave 1 E553, wave 2 E554 depending on E553, wave 3 E555 depending on E554) | this record, spec-workshop session 2026-12-09 |
| 2026-12-10 | human | Rulings R38–R46 and the confirmation line, the amended `docs/tickets/E553.md` (Context, allowed paths, S9, S17, the two clauses from review round 2) and the updated Tickets list; wave table unchanged | this record, spec-workshop session 2026-12-10 |
| 2026-12-10 | human | Rulings R47–R71 and their three confirmation lines (the evidence work's three points: FAIL reasons after a rejection, the pull-request summary's order, the merge-resolution record), the two ticket-review lines of the R47–R71 amendment and the open-question bullet; no ticket files and no wave table — the evidence work stays `not ready to cut` | this record, spec-workshop session 2026-12-10 |

## Open questions

- Evidence work (R24), status after the 2026-12-10 run: `not ready to cut`. The three points the human set (FAIL reasons after a rejection, the pull-request summary's order, the merge-resolution report) are ruled (R47–R71). Still open before a cut:
  - Survey point 9: R18's review fields overlap `qa_suite_result` (`tools/registry.ts:320-343`); which field owns the test command and counts.
  - Survey point 11: the field shapes and length limits are drafts, not rulings.
  - Survey point 3: the sidecar writer's lock and atomic publish, and registration in `LANE_FILES` (`tools/lane-paths.ts:34`); R54 assumes the server-stamped `feature` key.
  - SQLite mode (R10, survey point 10): where R51's served FAIL reasons come from when no sidecar exists.
  - The ticket split and waves for R8, R17–R22, R47–R71 (survey points 2 and 12).
- Out of scope, a separate discussion: prompt size per dispatch (46–55 KB per role prompt, measured with `buildPromptForRole` on 2026-12-09), the largest token cost.

## Survey (2026-12-09)

What still depends on the four kinds, from the code (file:line in the session survey):

- `specs/<feature>.md`: gate `AC_EXECUTION_LOG_MISSING` (`proof:` lines, `gates/ac-execution.ts:63-76`); the ticket-acceptance check arms only through the spec's `Ticket:` line (`gates/ac-execution.ts:287-296`) — removing the spec without re-wiring silently disarms it; release AC4 refusal (`scripts/release.mjs:740`); `check --cut` parses the spec's `## Cut` table (`tools/fanout-manifest.ts:53`).
- `tasks.md`: gate `PASS_TASKS_INCOMPLETE` (`tools/handoff-orchestrator.ts:786-820`); `tw_add_task`, `tw_complete_task`, `tw_rollback_task`, `tw_void_task`, `tw_get_next_task`, `tw_sync`, `tw_detect_drift`; the freshness snapshot (`guards/session.ts:49-56`); managed-workspace detection (`index.ts:81`, `bin/agent-governance-context.mjs:25`).
- `qa_reports/*`: gates `REPRO_MANIFEST_MISSING` (`gates/expected-red.ts:63,74`), QA PASS evidence (`gates/qa-review.ts`), AC Execution Log (`gates/ac-execution.ts:113-121`), visual evidence (`gates/visual.ts:34,197`).
- `review_reports/*`: code-review evidence (`gates/code-review.ts:13,51`).
- References: 15 `content/` files cite the two report folders; 113 test files cite them; 71 test files build a `specs/` path; 95 cite `tasks.md`.
- R4 dependents (this repository stops tracking `.current/`): `.github/workflows/release.yml:9` (release bookkeeping touches `.current/_primary/`); `tools/merge-invariants.ts:96,110` (post-merge `.current/**/tasks.md` preservation check). `agc init --knowledge=local` already keeps `specs/` out of git (`bin/agc-init.mjs:55`).
- Ticket scoping surveys (2026-12-09, four subagents, spot-checked): E553 about 35 source/content files and about 60 tests; E554 about 35 source files, 15 content files, all 12 compose goldens and about 70 tests (survey proposes a split); E555 about 45 paths; E556 about 60 tests (survey proposes a three-way split). Gaps found: R17's "at merge" runs after `agc feature finish --shipped` deletes the sidecar (`content/skill-integrator.md:210` before `:215`); release bookkeeping stages every lane `*.jsonl` (`scripts/release.mjs:1086-1090`); the ticket-acceptance check reads one ticket only (`gates/ac-execution.ts:307`); 21 tracked rationale / cut specs (`specs/e260*`, `specs/release-sop-history.md`, `specs/schema-versioning.md`, `specs/ticket-cut-*`) are cited by 51 source files; `agc feature finish` uses the root `tasks.md` `## Closed Lanes` pointer as its re-run marker (`bin/agc-init.mjs:3951-3958`); `qa_review` is the judge's field (`tools/registry.ts:311-314`).

## Survey for the uncut evidence work (2026-12-09, recorded after approval)

Facts from the E555 / E556 scoping surveys (subagents, read-only), kept for the later run R24 calls for. They
are findings, not rulings; file:line refers to `de9ca192`. Items marked *checked* were confirmed in this session;
the rest come from the survey reports only.

1. **Two judge files exist today, with different writers.** `review_reports/review_<id>.md` is the code-review
   report code-reviewer writes by hand; `MISSING_REVIEW_EVIDENCE` checks only that it exists or a `covers:` line
   names the id (`gates/code-review.ts:13,51`). `qa_reports/review_<id>.md` is the judge report: the server
   appends `qa_review` to it (`tools/handoff-orchestrator.ts:684-735`), and code-reviewer writes the
   `## Expected-Red Diff` and `## AC Execution Log` sections into it. `qa_review` is the judge's field, not
   qa-engineer's (`tools/registry.ts:311-314`, *checked*; qa is told never to write it,
   `content/skill-qa-engineer.md:25`).
2. **Split by writer.** Proposed boundary: one ticket for what qa-engineer and sr-engineer write (expected-red
   list, no-new-test record, test map and red reasons); one for everything the judge writes (`qa_review`, AC
   Execution Log, Expected-Red Diff, review report, visual report) and its readers: `MISSING_EVIDENCE`,
   `QA_COMPLETION_EVIDENCE_MISSING` (`tools/handoff-orchestrator.ts:760,834`), `judgeReportStanding` /
   `REPORT_SIGNERS` (`tools/evidence-file.ts`), `tools/lane-status.ts:257-383`, `tools/drift.ts:392`,
   `tools/evidence-lookup.ts`. The judge side was further proposed as three tickets: review entry plus
   Expected-Red Diff plus serving findings; visual (9 error codes, about 15 test files, the design goldens and
   design-arm caps); the pull-request summary. Each changes `content/**`, so one wave each.
3. **R8's entry lacks a feature key.** Every QA gate keys on `active_feature` (`gates/expected-red.ts:57-75`;
   `tools/handoff-orchestrator.ts:562,568,1065`) and qa writes carry no task ids, so the server would stamp
   `feature` and a timestamp on each entry (precedent: `tools/dispatch-log.ts:2-3`). The writer needs the lock
   and atomic publish; today's sidecars append without a lock (`tools/dispatch-log.ts:53`,
   `tools/telemetry.ts:60`). The file must be registered in `LANE_FILES` (`tools/lane-paths.ts:34`, *checked*) or
   the lane-to-flat runner refuses the lane.
4. **R22 does not reach its goal as written.** Release bookkeeping stages every lane `*.jsonl`
   (`scripts/release.mjs:1086-1090`, *checked*) and release-engineer step 16 commits `.current/<lane>/*.jsonl`
   (`content/skill-release-engineer.md:54`); the `_primary` lane never runs `finish`, and this repository tracks
   `.current/` (R21). So `evidence.jsonl` would be committed unless it is git-ignored and filtered from release
   staging, and `_primary` needs its own pruning rule. R22 also does not cover `finish --abandoned`, which keeps
   evidence today (`bin/agc-init.mjs:1612-1618`).
5. **Builders lose the FAIL findings.** sr-engineer and qa-engineer read the report today
   (`content/skill-sr-engineer.md:58`, `content/skill-qa-engineer.md:63`), and reviewer-visual's carry-forward
   reads the previous round (`content/skill-reviewer-visual.md:38`). With no report file, `tw_get_state` and the
   injected state block must serve the latest review entry's FAIL reasons (same pattern as R16).
6. **R17 "at merge" does not fit the integrator's order.** The integrator runs `agc feature finish --shipped`
   (`content/skill-integrator.md:210`, *checked*) before `gh pr create` (`:215`); under R22 finish deletes the
   sidecar first. The summary must be rendered before finish, kept outside the repository and passed with
   `--body-file`. A proposed renderer: `scripts/lane-status.mjs --review-summary`, printing nothing under
   `knowledge: local` (R20).
7. **The release-engineer path must go through `scripts/release.mjs`.** Every mutation from step 12 on runs
   inside the script (`content/skill-release-engineer.md:15`), which builds the pull request body from the
   CHANGELOG (`scripts/release.mjs:831`); a hand-run `gh pr comment` breaks that rule.
8. **The merge-resolution review has no `tw_update_state` call.** The integrator writes
   `review_reports/review_merge-<sha>.md` on the integration branch without a state write
   (`content/skill-integrator.md:192`), so its content cannot arrive through a field. Also out of scope in the
   2026-12-08 record (R11).
9. **R18's review shape overlaps `qa_suite_result`** (`tools/registry.ts:320-343`: command and counts); one
   ticket should own command and counts.
10. **SQLite (R10) is mostly unaffected.** The QA kinds never had SQLite storage and their gates run in file mode
    only (`tools/handoff-orchestrator.ts:564,1064,1098`); only `reports` and `code_review_reports` exist there
    (`tools/storage-sqlite.ts:98-122`). `recordCodeReview` is not called by production code in either mode
    (`tools/storage.ts:223`, `tools/storage-sqlite.ts:897`).
11. **Draft field shapes (survey proposals, not rulings).**
    - `qa_expected_red`: `entries[{test_file ≤300, test_name ≤500, reason ≤200}]`, 1–200 entries; the effective
      manifest is the union of the feature's entries keyed by (file, name), latest wins, keeping "append, never
      overwrite" (`content/skill-sr-engineer.md:40`). Red reasons fold in here (recorded twice today,
      `content/skill-qa-engineer.md:54-55`).
    - `qa_no_new_test`: `scenarios[{scenario_id ≤64, covered_by? | reason? ≤300}]`, 1–100.
    - `qa_test_map`: `map[{scenario_id, test_file, test_name}]` ≤200, `open_interface_details` ≤50×300,
      optional `placement_decision`, `visual_checks`.
    - AC log: `entries[{scenario_id, ran, outcome, result: pass|fail|manual}]` ≤200 (today's line format,
      `gates/ac-execution.ts:148,236-247`).
    - `review_evidence`: `command` 1–200 one line, `exit_code` 0–255, `passed`, `failed`, `expected_red_diff`
      (`"skipped-no-manifest"` or ≤200 rows `{test, outcome: green|red, disposition ≤200}`), `fail_reasons`
      ≤20 rows `{defect: test|implementation|scenario|contract, where ≤200, finding ≤300}`; `APPROVED` requires
      exit 0, failed 0 and no reasons; `CHANGES_REQUESTED` at least one reason; the exit-code check can reuse
      `REVIEW_VERDICT_STATUS_MISMATCH` so `test/e35-pipeline-order.test.mjs` keeps its steps.
    - `visual_report`: `widgets`, `canonical_states`, `structural_assertions`, `region_diff` (with provenance and
      pixel-gate attestation per surface), `allowed_differences`, `verdict` — one-to-one with today's visual
      checks (`gates/visual.ts`).
12. **Scale.** QA side: about 45 paths, including 13 must-change test files and all 11 constitution goldens
    (const-05). Judge side: about 27 code-reviewer PASS test files that write `review_reports/`, 6 that write the
    Expected-Red Diff section, 15 visual test files; `test/context-budget.test.mjs` caps touched have zero
    headroom.
