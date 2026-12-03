# e486-e492-stage6-any-host

Ticket E492, lane e486 (last of seven tickets in the batch lane: E486 → E494 → E495 → E491 → E496 → E497 → E492), wave 2 of `specs/fanout-conductor-precheck.md`. Scope and acceptance: the ticket file (S1–S7) and the manifest's e486 row (擁有 / 禁止 / 範圍切線). Rulings R12, R14, R24–R31 and R37 of `docs/discussions/2026-11-30-conductor-launcher-precheck.md`, summarized in the ticket's Context, and the manifest's Decisions are not reopened here.

Base: HEAD `0b7febbf` (the E497 tree: E497 PASS, `review_reports/review_T-E497-01.md`). At the base: Stage 6 step 3 is `content/skill-integrator.md:211`, step 4 is `:212`, the launcher paragraph (the `pr-open` watch) is `:107`, the Work overview row for Stage 6 is `:30`, the *Git operations* paragraph is `:231`; the integrator grant is `content/const-15-core-tail.md:15`. Every anchor the Copy names occurs exactly once in its file (checked in the probe).

## Problem Statement

Stage 6 of the integrator SOP opens, merges and waits on the wave's pull request only with `gh`, the `pr-open` watch reads the state with `gh`, and the constitution grants the integrator only `gh pr create` and `gh pr merge --auto --merge`. On any other host the integrator can do none of it (an adopting repository's integrator improvised one pull request per ticket). Stage 6 also arms auto-merge on every wave under `waveDoneAt` `merged`, although some repositories review each pull request and a person merges it. E492 edits the SOP in place so Stage 6 first runs `agc pr-host`, keeps the `github` commands, and adds a host list for `azure-devops` (`az repos pr create` / `update` / `show`); auto-merge is armed only under `merged` with `prAutoMerge` `true` or the human's yes (asked once the pull request is open when the key is absent); and the constitution's integrator grant names the three `az` commands. SOP and constitution text only; no tool or gate changes.

## User Stories

- As an integrator in a repository whose pull-request host is not GitHub, I want Stage 6 to tell me which commands open, arm and read the pull request on that host, so that I open one wave pull request instead of improvising.
- As a human whose colleagues review and merge each pull request, I want the integrator to arm auto-merge only when `prAutoMerge` is `true` or I say yes, so that no wave merges without the review my repository requires.
- As a human with no `prAutoMerge` key, I want to be asked once, after the pull request opens, and told the `agc init --pr-auto-merge=<true|false>` command to keep my answer, so that the integrator never changes my config.
- As the constitution's reader, I want the integrator grant to name each `az` command the SOP tells it to run, so that following the SOP never needs a command outside the grant.

## Acceptance Criteria

Ticket: docs/tickets/E492.md

Scenarios: S1, S2, S3, S4, S5, S6, S7. Nothing appended under `## Added during build` at the cut.

S6 is `Verification: device-or-person` (a real wave on the adopting repository). In this batch lane the chain runs to code-reviewer PASS on S1–S5 and S7; after PASS the ticket stops at `stopped — awaiting manual verification` (handled after PASS by the lane / integrator, not by any task of this cut). No task performs S6.

## Copy / Strings

Fixed verbatim by the ticket's `## Copy / Strings`; copied here byte for byte (backticks inside the text are literal; the cells' outer code spans are not part of the text).

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.host-first | ``3. Run `agc pr-host` first: the commands in steps 3–4 are its `github` ones, and the host list at the end of this step gives the others. `` (ends with one space), followed by the step's existing text from `` `gh pr create` with base `` on | docs/tickets/E492.md Copy / Strings, `sop.host-first` |
| sop.merged-armed | ``Under `waveDoneAt` `merged` (`.current/.config.json`; the default) with `prAutoMerge` `true` (same file) or the human's yes below, then`` — replaces ``Under `waveDoneAt` `merged` (`.current/.config.json`; the default), then`` in step 3 | docs/tickets/E492.md Copy / Strings, `sop.merged-armed` |
| sop.auto-merge | `` `prAutoMerge` `false`: arm nothing — tell the human the pull request is theirs to merge, then wait for the merge as in step 4. Under `merged` with no `prAutoMerge` key: once the pull request is open and before arming anything, ask the human whether to merge it automatically and whether to keep that for later runs (**Under a conductor**, as a `type: question`), and record the answer in a Decisions row decided by `human`; to keep it, print `agc init --pr-auto-merge=<true\|false>` for the human to run — never change the config yourself; an answer for this run only is asked again at the next fan-out.`` — appended, after one space, to the end of step 3 | docs/tickets/E492.md Copy / Strings, `sop.auto-merge` |
| sop.hosts | ``Host list — `azure-devops`: open with `az repos pr create --source-branch integ/<feature> --target-branch <target> --title … --description …` (never `--squash`), adding `--auto-complete true` only where the rules above arm auto-merge; on a pull request already open, where those rules arm it after the question, use `az repos pr update --id <n> --auto-complete true`; either way it is set without waiting for checks, so the clean-status wait above is `github`-only; read the state with `az repos pr show --id <n> --query status --output tsv` (`completed` = merged; `abandoned` → stop and report) and the merge state with `--query mergeStatus` (`conflicts` takes step 4's `BEHIND` remedy). `unknown` or `none`, or the host's tool missing or not signed in → stop and ask the human to open and merge the pull request.`` — appended, after one space, after `sop.auto-merge` | docs/tickets/E492.md Copy / Strings, `sop.hosts` |
| sop.watch-host | `` — on another host, the state command in Stage 6 step 3's host list`` (starts with one space) — inserted right after ``watch that pull request (`gh pr view <number> --json state`)`` in the launcher paragraph, same line | docs/tickets/E492.md Copy / Strings, `sop.watch-host` |
| sop.armed-trigger | `when auto-merge is armed, the push IS the merge trigger` — replaces `because auto-merge is already armed, the push IS the merge trigger` in step 4 | docs/tickets/E492.md Copy / Strings, `sop.armed-trigger` |
| sop.overview | `auto-merge when the repository allows it` — replaces `auto-merge` in the Work overview row for Stage 6 (`open the pull request, auto-merge, wait for the merge`); the rest of the row as E491 left it | docs/tickets/E492.md Copy / Strings, `sop.overview` |
| sop.grant | ``, `az repos pr create` (6-3; never `--squash`), `az repos pr update --id <n> --auto-complete true` (6-3) and `az repos pr show` (6-3, 6-4)`` — follows `` `gh pr merge --auto --merge` (6-3; never `--squash` / `--rebase` / `--admin`)`` in the *Git operations* paragraph | docs/tickets/E492.md Copy / Strings, `sop.grant` |
| const.grant | `` `gh pr create` and `gh pr merge --auto --merge` (never `--squash` / `--rebase` / `--admin`), `az repos pr create` (never `--squash`), `az repos pr update --id <n> --auto-complete true` and `az repos pr show`, when `skill-integrator` says.`` — replaces the clause ending `(never `--squash` / `--rebase` / `--admin`), when `skill-integrator` says.` in `content/const-15-core-tail.md` line 15; the two-namespace sentence after it is unchanged | docs/tickets/E492.md Copy / Strings, `const.grant` |

(The ticket file is the byte source: a cell whose text starts with a backtick opens its double-backtick code span with one padding space, which is not part of the text — qa copies each string from the ticket file, not from this table.)

Placement: every edit stays on its line; `content/skill-integrator.md` keeps 269 lines (probe: 269 after the edit, `git diff --numstat` = `5 5`: lines 30, 107, 211, 212, 231); `content/const-15-core-tail.md` keeps 56 lines, only line 15 changes (`1 1`).

Dependency names checked in this tree (the Copy cites them as written): `agc pr-host` is a command of `bin/agc-init.mjs` (usage line `pr-host  print the pull-request host this workspace resolves to`); it prints `github`, `azure-devops`, `unknown` or `none` (`tools/pr-host.ts`: `PrHost = PrHostSetting | "unknown"`, no origin → `"none"`), so `sop.hosts`' `` `unknown` or `none` `` names real outputs; `agc init --pr-auto-merge=true|false` is parsed by `bin/agc-init.mjs` (`--pr-auto-merge=`) and `prAutoMerge?: boolean` is a `.current/.config.json` key (`tools/config.ts`).

Adopter portability (content/** ships to every adopter): the inserted text cites no repo-only path and no bare ticket id; the only path is `.current/.config.json` (the adopter's own config file, already cited on the same line), and `integ/<feature>` is a branch placeholder. No `main` appears in any inserted string (E491's S2 checks Stage 6 step 3 names no `main`). Probe: a bare-ticket-id regex over the nine strings prints nothing; over the added lines it prints only `E177a`, which is the pre-existing origin-fenced tag on the launcher line (unchanged; `stripOriginTags` removes it from served text).

## Visual Tokens

| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets

| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope

- The conductor's reading of the state (E490); one pull request per ticket (ruled not supported, R17); repositories with no remote (R8); the `prAutoMerge` key itself and `agc init --pr-auto-merge` (E498, done) — per the ticket.
- Any tool, gate, server, `dist/`, schema, `bin/**` or `docs/**` change; any other `content/**` file (`content/skill-conductor.md` is e490's).
- S6's manual run: no task of this cut performs it; the ticket stops at `stopped — awaiting manual verification` after PASS.
- Assertion changes in re-pinned tests: only the pinned literal, sha, fixture line, golden or cap moves, each with a one-line history comment.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): the integrator / release-engineer after PASS.

## Dependencies / Prerequisites

- Ticket dependencies E489 (`agc pr-host`, `tools/pr-host.ts`), E491, E496, E498 (`prAutoMerge`, `agc init --pr-auto-merge`): all status `done` and present in this tree. In-lane base: E497 (PASS); base = HEAD `0b7febbf`.
- Chain: qa-engineer writes the S1–S4 and S7 tests, every S5 re-pin, the regenerated goldens and caps, and `qa_reports/expected-red_e486-e492-stage6-any-host.txt` first; sr-engineer applies the nine in-line edits without editing qa's tests; code-reviewer judges. **No architect hop**: in-line text edits in one SOP and one constitution fragment; no module, data model or API.
- **Line counts**: `content/skill-integrator.md` stays 269 lines (`split("\n").length` = 270; e410, e473, e474, e430 pin it and are forbidden); `content/const-15-core-tail.md` line 15 edited in place.
- **Test-impact search (both kinds)**, done before this cut: (a) whole-output comparisons — the constitution fragment is composed into every role prompt and the SessionStart hook, so `test/compose-equivalence.test.mjs` compares the 11 goldens that carry const-15 (`skill-coordinator-monolith.txt` does not), `test/context-budget.test.mjs` caps the composed constitution and bundles, `test/e428-tracker-mirror.test.mjs` hashes the whole integrator SOP; `test/e469-install-path.test.mjs` checks goldens hold no absolute path; (b) raw-text partial matches — every test reading `content/skill-integrator.md` or `content/const-15-core-tail.md` (or the composed integrator prompt) was grepped for the changed anchors (`3. \`gh pr create\``, `Under \`waveDoneAt\` \`merged\``, `already armed`, `gh pr view <number> --json state`, `open the pull request, auto-merge`, `(6-3; never`, `when \`skill-integrator\` says`), then the probe ran the full suite. Every red is listed below; all are in E492's allowed paths. `test/compose-equivalence.test.mjs` is not in the allowed paths but only compares the allowed goldens: regenerating them turns it green (as in the manifest's 2026-12-02 re-run note).
- **S5 re-pins, qa-engineer, one-line history comment each, no assertion change** (each differs from the old value only by E492's Copy):
  1. `test/fixtures/compose-golden/*` — the 11 goldens holding the const-15 integrator grant (`build-{full,lite}-{design,nondesign}{,-fd}.txt`, `hook-lite.txt`, `hook-full.txt`, `constitution-monolith.txt`): the clause becomes `const.grant`, nothing else moves; `skill-coordinator-monolith.txt` unchanged. qa regenerates them in this worktree (`npm run build && node scripts/capture-constitution-golden.mjs`, every spelling of the checkout root replaced by `<AGC_INSTALL_ROOT>`, as E491's qa did) and confirms each golden's diff is exactly the one clause; `test/compose-equivalence.test.mjs` and `test/e469-install-path.test.mjs` must pass; no absolute path in any golden.
  2. `test/context-budget.test.mjs` — four caps, +29 ~tok each (measured in the probe; qa re-measures): AC2 lean always-on `6082` → `6111`; AC8 design-arm stripped constitution `9548` → `9577`; AC8 teamwork stripped bundle `20013` → `20042`; AC8 non-design constitution `7636` → `7665`. Each with an `E492 re-baseline: const.grant … +29 ~tok (measured N); was M, zero headroom.` comment; title and message carry the new cap as earlier re-baselines did. The design-only saving (both arms) does not move.
  3. `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha` → `12e751ce97583d1053528ec18363c44122eff932e5699670e2321baed3dcd067` (was `8b3964eb5b998f5e94c55169017cc92b928616d82541ee2da1c0cf61aefd6af1`, E497's pin). qa recomputes it from the Copy rather than trusting this line.
  4. `test/e178a-integrator-role.test.mjs` AC6: the exact integrator-grant literal — its clause becomes `const.grant`; the two-namespace literal is unchanged.
  5. `test/e443b-served-text.test.mjs` A2-19 `COPY.launcher`: gains `sop.watch-host` right after the `gh pr view <number> --json state` parenthesis.
  6. `test/fixtures/e466/integrator-relaunch.expected.md` (read by `test/e466-integrator-sop.test.mjs`): the same `sop.watch-host` insertion; and in `test/e466-integrator-sop.test.mjs` S8, the `RELAUNCH.includes("Under \`pr-open\`, … watch that pull request (…); when it merges, …")` literal gains the same insertion (history comment beside `RELAUNCH`).
  7. `test/e472-integrator-merge.test.mjs`: `NEW_STEP3` (`sop.s6-step3.new`) gains `sop.host-first` at its start (after `3. `), `sop.merged-armed` in place, and ` sop.auto-merge sop.hosts` at its end; the step-3 locator literal in `step3Line` (`"3. \`gh pr create\`"`) and the S1 `startsWith` literal each gain `sop.host-first` after `3. `; the S1 `includes` literal `Under \`waveDoneAt\` \`merged\` (…; the default), then, on that pull request, …` becomes the `sop.merged-armed` form. `OLD_STEP3` unchanged. The S1 `prOpen` no-`gh pr merge --auto --merge` check and the S2 rule slice stay green unchanged (neither appended string names `gh pr merge`).
- **R37 re-pins in this cut** (this lane's other tickets' tests; each a frozen literal changed by exactly E492's Copy, one-line history comment, no assertion change, no new test):
  8. `test/e491-target-branch.test.mjs` S2: the Stage 6 step 3 `startsWith` literal ``3. `gh pr create` with base `<target>`, head `integ/<feature>` `` gains `sop.host-first` after `3. `.
  9. `test/e491-target-branch.test.mjs` `BEFORE_OVERVIEW6`: `auto-merge` → `sop.overview` (`auto-merge when the repository allows it`).
  10. `test/e494-launcher-refusal.test.mjs` `BEFORE_PREFIX`: gains `sop.watch-host` right after the `gh pr view <number> --json state` parenthesis.
  11. `test/e496-checks-wait.test.mjs` `BEFORE_STEP3`: the same three step-3 changes as re-pin 7 (`sop.host-first`, `sop.merged-armed`, ` sop.auto-merge sop.hosts` appended); and the S1 step-3 locator literal `"3. \`gh pr create\`"` gains `sop.host-first` after `3. `.
  `test/e486-*`, `test/e495-*`, `test/e497-*`: none — no frozen literal there holds a changed line, and none went red in the probe. code-reviewer confirms no file under those three globs is changed.
- **Test titles**: when qa replaces S1–S4 and S7's `Verification: automated test` with `Verification: test <file> — <title>`, the title must not contain `"` or `&`. S5 keeps `Verification: command npm test`; S6 keeps its `device-or-person` line.
- **Expected-red manifest**: S1–S4 and S7's new tests are red until T-E492-02; re-pins 1 and 3–11 then describe the post-edit files and are red until T-E492-02 (compose-equivalence ×11, e178a AC6, e428 AC6 and AC12, e443b A2-19, e466 S8, e472 S1, S2 and `S1, S2 in-place`, e491 S2 and S3, e494 S1, e496 S1); re-pin 2 (caps only rise) passes early. qa lists only what actually runs red.
- **Interface details left to qa-engineer**: the new test file name under `test/e492-*.test.mjs`; how S1 freezes "the rest of step 3 is byte-identical to before" (a frozen literal of the pre-E492 step 3 at base `0b7febbf`, asserting the current line equals it with only the four step-3 Copy edits applied) and S4 "the two-namespace sentence is byte-identical"; how S2 isolates the `pr-open` and `prAutoMerge` `false` sentences.
- Resource Audit: the ticket names `docs/discussions/2026-11-30-conductor-launcher-precheck.md` (in-repo, context only; the rulings are summarized in the ticket) — nothing to fetch, no external reference.

### PM probe (2026-12-03, E497 tree)

Scratch clone of the lane branch at HEAD `0b7febbf` in the system temp directory (outside the repo, node_modules linked). Applied the nine Copy edits exactly as placed above (each anchor asserted to occur once), committed in the scratch clone (clean tree), then `node scripts/test-lock.mjs -- npm test` and read the log after the process exited.

- `content/skill-integrator.md`: 269 lines, 5 lines changed in place; `content/const-15-core-tail.md`: 56 lines, line 15 changed.
- **Run 1, Copy edits only**: 5163 tests, 5134 pass, **27 fail**, 2 skipped, exit 1. Every red is in E492's allowed paths (or, for compose-equivalence, compares only allowed goldens); none in a forbidden file:
  1. `test/compose-equivalence.test.mjs` — 11 tests (8 `buildPromptForRole` modes, 2 hook modes, the 15-fragment monolith): the goldens lack `const.grant`. Re-pin 1 (goldens are allowed).
  2. `test/context-budget.test.mjs` — AC2 lean (measured 6111 > 6082), AC8 design-arm (9577 > 9548), AC8 teamwork bundle (20042 > 20013), AC8 non-design (7665 > 7636). Re-pin 2.
  3. `test/e178a-integrator-role.test.mjs` — `AC6: const-15 §6 — integrator-only git grant …`. Re-pin 4.
  4. `test/e428-tracker-mirror.test.mjs` — `AC6: integrator ## Tracker items …` and `AC12: every added or changed line …` (IN_FILE sha: expected `8b3964eb…6af1`, actual `12e751ce…d067`). Re-pin 3.
  5. `test/e443b-served-text.test.mjs` — `A2-19: …` (launcher Copy). Re-pin 5.
  6. `test/e466-integrator-sop.test.mjs` — `S8: …` (fixture and the watch literal). Re-pin 6.
  7. `test/e472-integrator-merge.test.mjs` — `S1: under waveDoneAt pr-open …`, `S2: a 'Pull request is in clean status' refusal …`, `S1, S2 in-place: …`. Re-pin 7.
  8. `test/e491-target-branch.test.mjs` — `S2: Stage 5b step 1 and Stage 6 steps 3, 4 and 5 …` (step 3 `startsWith`) and `S3: … Stage 6 names are unchanged` (`BEFORE_OVERVIEW6`). R37 re-pins 8, 9.
  9. `test/e494-launcher-refusal.test.mjs` — `S1: the integrator prompt serves sop.refusal …` (`BEFORE_PREFIX`). R37 re-pin 10.
  10. `test/e496-checks-wait.test.mjs` — `S1: Stage 6 step 3 holds sop.wait-limit …` (locator + `BEFORE_STEP3`). R37 re-pin 11.
  Nothing red in `test/e469-install-path.test.mjs`, the line-count pins (e410, e473, e474, e430), e297, e226, e286, e336, `test/e486-*`, `test/e495-*`, `test/e497-*`, e489, e498, or any other file.
- **Run 2, with re-pins 1–11 applied** (goldens by replacing the one clause, which compose-equivalence then confirms byte for byte; one history comment per re-pinned site; committed in the scratch clone, clean tree): 5163 tests, 5161 pass, **0 fail**, 2 skipped, exit 0. No golden holds an absolute path (grep prints nothing); `test/compose-equivalence.test.mjs` and `test/e469-install-path.test.mjs` pass.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E492 | Integrator Stage 6 on any pull-request host: step 3 starts with `agc pr-host` (`sop.host-first`), arms auto-merge only under `merged` with `prAutoMerge` `true` or the human's yes (`sop.merged-armed`, `sop.auto-merge`), host list for `azure-devops` (`sop.hosts`); `pr-open` watch names the other host (`sop.watch-host`); step 4 `sop.armed-trigger`; Work overview `sop.overview`; git grant `sop.grant`; constitution line 15 `const.grant`; all in place, 269 lines kept; new S1–S4, S7 tests; S5 re-pins (11 goldens, 4 caps, e428 sha, e178a, e443b, e466 + fixture, e472) and R37 re-pins (e491 ×2, e494, e496) with history comments; S6 device-or-person, stops after PASS (S1–S7) | E497 | 24 | `content/skill-integrator.md`, `content/const-15-core-tail.md`, `test/e492-*.test.mjs`, `test/fixtures/compose-golden/*`, `test/context-budget.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e466-integrator-sop.test.mjs`, `test/fixtures/e466/integrator-relaunch.expected.md`, `test/e472-integrator-merge.test.mjs`, `test/e491-target-branch.test.mjs`, `test/e494-launcher-refusal.test.mjs`, `test/e496-checks-wait.test.mjs` | — |

## Tasks

| id | role | scenarios | files |
|---|---|---|---|
| T-E492-01 | qa-engineer | S1–S4, S7 tests; S5 re-pins | `test/e492-*.test.mjs` (new), re-pins 1–11 above (`test/fixtures/compose-golden/*` regenerated, `test/context-budget.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/e178a-integrator-role.test.mjs`, `test/e443b-served-text.test.mjs`, `test/e466-integrator-sop.test.mjs`, `test/fixtures/e466/integrator-relaunch.expected.md`, `test/e472-integrator-merge.test.mjs`, `test/e491-target-branch.test.mjs`, `test/e494-launcher-refusal.test.mjs`, `test/e496-checks-wait.test.mjs`), `qa_reports/expected-red_e486-e492-stage6-any-host.txt`, ticket `Verification:` lines S1–S4, S7 |
| T-E492-02 | sr-engineer | S1–S5, S7 | `content/skill-integrator.md` (the eight in-line SOP edits, 269 lines), `content/const-15-core-tail.md` (line 15, `const.grant`); full suite exits 0 |

Scenario coverage: S1–S4, S7 → T-E492-01 (tests) and T-E492-02 (implementation); S5 → T-E492-01 (re-pins) and T-E492-02 (suite exits 0); S6 → no task (device-or-person; the ticket stops at `stopped — awaiting manual verification` after PASS).

## Gate Summary (this cut)

- Visual State-Count / Geometric-Density Split: not triggered (no design file, no visual surface).
- Parallel-Lane Cut: not triggered — one ticket, serial last in the lane.
- Scope Decision: `single-feature` (in-line SOP and constitution text and their pins).
- Resource Audit: zero external references to fetch.
- Question Batch / Ambiguity: none open; the Copy, placement and re-pins are fixed by the ticket; every Copy anchor occurs once and every Copy places as written; every probe red is in the allowed paths; no scenario contradicts another.
- Cut-Approval: batch lane; manifest tier via the integrator's cut pre-review. Not set by PM (Task-dispatched); the coordinator attests approval.
manifest-tier: no option choice, no needs-human-ruling item
