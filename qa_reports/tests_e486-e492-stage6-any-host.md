# Tests — e486-e492-stage6-any-host (T-E492-01)

Ticket `docs/tickets/E492.md` (S1–S7), spec `specs/e486-e492-stage6-any-host.md`. Lane base for frozen literals: `0b7febbf` (the E497 tree; `content/**` is unchanged between it and the cut commit `7bccaf69`).

Test-file placement: the dispatch brief's `Test-file placement` line pre-authorized one new file `test/e492-*.test.mjs` for S1–S4 and S7, with re-pins in the listed existing files. I followed that line: new file `test/e492-stage6-any-host.test.mjs`.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e492-stage6-any-host.test.mjs | S1: Stage 6 step 3 of the served integrator SOP starts with sop.host-first, holds sop.merged-armed, ends with sop.auto-merge then sop.hosts, the rest is byte-identical to before, and the SOP keeps 269 lines |
| S2 | test/e492-stage6-any-host.test.mjs | S2: no gh pr merge --auto and no --auto-complete is named as a command to run under pr-open or prAutoMerge false, and sop.hosts adds --auto-complete true only by reference to the rules that arm auto-merge |
| S3 | test/e492-stage6-any-host.test.mjs | S3: the pr-open watch holds sop.watch-host, the Git operations grant holds sop.grant, step 4 holds sop.armed-trigger and the Work overview row holds sop.overview, each line otherwise byte-identical to before |
| S4 | test/e492-stage6-any-host.test.mjs | S4: const-15 line 15 holds const.grant as its integrator clause and the two-namespace sentence is byte-identical to before |
| S5 | (command) | `npm test` (run as `node scripts/test-lock.mjs -- npm test`) exits 0 with the re-pins below. The judge runs it after T-E492-02 |
| S6 | (device-or-person) | No test. A real wave on the adopting repository. After PASS the ticket stops at `stopped — awaiting manual verification` |
| S7 | test/e492-stage6-any-host.test.mjs | S7: the command each host uses to arm auto-merge on an open pull request is gh pr merge --auto --merge for github and az repos pr update --auto-complete true for azure-devops, and the integrator grant names each |

No test title contains `"` or `&`. The ticket's S1–S4 and S7 `Verification:` lines now name these tests. S5 keeps `command npm test` and S6 keeps `device-or-person`.

## Open Interface Details

- **File name**: `test/e492-stage6-any-host.test.mjs`, named after the spec slug.
- **Copy source**: each Copy string is a frozen literal, checked byte for byte against `docs/tickets/E492.md` before I embedded it (each one occurs there exactly once). `sop.overview` wraps across a line break in the ticket, so I took its text from the spec table instead.
- **Before literals**: S1 and S3 freeze the pre-E492 lines from `0b7febbf` byte for byte: SOP lines 30, 107, 211, 212 and 231, and const-15 line 15. Each check asserts current = before with only E492's Copy applied (`String.replace` with a function replacer, so `$` sequences are literal). Each test also asserts the anchor occurs once in the frozen line.
- **Step 3 locator**: the one `## Stage 6` line that starts with `3. `. The locator does not depend on the Copy, so a missing string fails an assertion, not the locator.
- **Served vs file**: S1, S2 and S7 read step 3 from the composed `integrator` prompt (`buildPromptForRole` through `PROMPT_REGISTRY`, as e472 and e496 do). S1 also checks that the content file's step 3 is the same line and that the file has 269 lines. S3 and S4 compare whole lines in the content files: the launcher line carries an origin fence that the served text strips, and "unchanged" is a property of the file. S3 and S4 also assert that each new string occurs exactly once in the composed prompt.
- **S2 isolation**: the pr-open sentence runs from `Under \`waveDoneAt\` \`pr-open\`` up to the start of `sop.auto-merge`. Its one mention of `gh pr merge --auto` is the prohibition `do not run \`gh pr merge --auto\``. With that phrase removed, the sentence must name no `gh pr merge`, and the whole sentence must name no `--auto-complete`. The `prAutoMerge` `false` sentence is `sop.auto-merge` up to `as in step 4.`. It must name neither command, and neither may appear anywhere in `sop.auto-merge`. For `sop.hosts`, split on `;`: exactly two clauses name `--auto-complete`. One is tied to `only where the rules above arm auto-merge`, the other to `where those rules arm it after the question`, and `--auto-complete` appears nowhere else.
- **S4 two-namespace sentence**: everything on line 15 from `Two namespaces sit beside it:` to the end of the line must equal the same slice of the frozen line.
- **S7**: the github arming command is `sop.merged-armed` + `, on that pull request, \`gh pr merge --auto --merge\``. The azure-devops command is the host-list clause `on a pull request already open, where those rules arm it after the question, use \`az repos pr update --id <n> --auto-complete true\``. Both must appear in const-15 line 15's integrator clause (the text before the two-namespace sentence).
- **Security smoke cases**: not applicable. The interface is served SOP text, with no input.

## Red Reasons

- `test/e492-stage6-any-host.test.mjs` S1, S2, S3, S4, S7: neither content file carries E492's Copy yet. They fail on, in order: the step-3 `sop.host-first` start; `sop.auto-merge` missing after the pr-open sentence; the launcher line lacking `sop.watch-host`; line 15 lacking `const.grant`; and the `sop.merged-armed` github arming clause.
- `test/compose-equivalence.test.mjs` (11 tests): the regenerated goldens carry `const.grant` and const-15 does not yet.
- `test/e178a-integrator-role.test.mjs` AC6: the grant literal is `const.grant`.
- `test/e428-tracker-mirror.test.mjs` AC6, AC12: `BASE[IN_FILE].sha` is the post-E492 value.
- `test/e443b-served-text.test.mjs` A2-19: `COPY.launcher` carries `sop.watch-host`.
- `test/e466-integrator-sop.test.mjs` S8: the fixture and the watch literal carry `sop.watch-host`.
- `test/e472-integrator-merge.test.mjs` S1, S2, `S1, S2 in-place`: `NEW_STEP3`, the locator and the S1 literals carry the step-3 Copy.
- `test/e491-target-branch.test.mjs` S2, S3: the step-3 `startsWith` prefix and `BEFORE_OVERVIEW6` carry the Copy.
- `test/e494-launcher-refusal.test.mjs` S1: `BEFORE_PREFIX` carries `sop.watch-host`.
- `test/e496-checks-wait.test.mjs` S1: `BEFORE_STEP3` and the locator carry the step-3 Copy.
- `test/context-budget.test.mjs`: not red, because the caps only rise.

- `test/check-md-tables.test.mjs` AC7, CQ-9: not E492's. These have been red since the cut commit; see *Pre-existing red found*.

Manifest: `qa_reports/expected-red_e486-e492-stage6-any-host.txt` has 30 entries: 28 E492 reds, plus the 2 pre-existing `check-md-tables` reds.

## Re-pinned literals (old → new)

Each re-pinned site has a one-line `Re-pinned by E492 (...)` history comment. No assertion call, assertion message or other literal changed, except for the budget-cap titles and messages, which carry the new cap and the `E492 re-baseline` label as earlier re-baselines did. I recomputed every value myself; I did not copy any from the spec. I checked each diff mechanically by trimming the common prefix and suffix of each old/new line pair.

S5 re-pins:
1. `test/fixtures/compose-golden/*` — 11 goldens regenerated (`build-{full,lite}-{design,nondesign}{,-fd}.txt`, `hook-lite.txt`, `hook-full.txt`, `constitution-monolith.txt`). I ran `npm run build && node scripts/capture-constitution-golden.mjs` in a scratch clone with E492's Copy applied (the clone lives outside the repo and is not committed). Then I replaced the clone's checkout root with `<AGC_INSTALL_ROOT>`; it appeared once in each of the four `build-full-*` goldens. Each golden equals its old version with the clause `` `gh pr create` and `gh pr merge --auto --merge` (never `--squash` / `--rebase` / `--admin`), when `skill-integrator` says. `` → `const.grant`, byte for byte. `skill-coordinator-monolith.txt` is unchanged. No golden holds an absolute path. The goldens have no comment syntax, so the history is recorded here.
2. `test/context-budget.test.mjs` — four caps, re-measured in the scratch clone, +29 ~tok each:
   - AC2 lean always-on: 6082 → 6111.
   - AC8 design-arm stripped constitution: 9548 → 9577.
   - AC8 teamwork stripped bundle: 20013 → 20042.
   - AC8 non-design constitution: 7636 → 7665.
   - The two inline `path:` comments in the non-design test now read 9577 and 7665. The design-only saving stays 1912 (9577 − 7665).
3. `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha`: `8b3964eb5b998f5e94c55169017cc92b928616d82541ee2da1c0cf61aefd6af1` → `12e751ce97583d1053528ec18363c44122eff932e5699670e2321baed3dcd067`. I computed it by running the test's own revert (C-IN1 taken out) on the Copy-applied SOP in the scratch clone.
4. `test/e178a-integrator-role.test.mjs` AC6 grant literal: `…(never \`--squash\` / \`--rebase\` / \`--admin\`), when \`skill-integrator\` says.` → `…(never …), \`az repos pr create\` (never \`--squash\`), \`az repos pr update --id <n> --auto-complete true\` and \`az repos pr show\`, when \`skill-integrator\` says.` (the clause becomes `const.grant`). The two-namespace literal is unchanged.
5. `test/e443b-served-text.test.mjs` A2-19 `COPY.launcher`: `+ " — on another host, the state command in Stage 6 step 3's host list"`, inserted right after `` watch that pull request (`gh pr view <number> --json state`) ``.
6. `test/fixtures/e466/integrator-relaunch.expected.md`: the same `sop.watch-host` insertion. The fixture is one raw line read whole, so it gets no comment; the history comment sits beside `RELAUNCH` in `test/e466-integrator-sop.test.mjs`. The S8 watch literal in that file gets the same insertion.
7. `test/e472-integrator-merge.test.mjs`:
   - `NEW_STEP3` becomes `"3. " + sop.host-first + <old text after "3. ">`, with `sop.merged-armed` replacing `` Under `waveDoneAt` `merged` (`.current/.config.json`; the default), then `` and `" " + sop.auto-merge + " " + sop.hosts` appended.
   - The `step3Line` locator `"3. \`gh pr create\`"` and the S1 `startsWith` literal each gain `sop.host-first` after `3. `.
   - The S1 `includes` literal gains ` with \`prAutoMerge\` \`true\` (same file) or the human's yes below` before `, then, on that pull request, …`.
   - `OLD_STEP3` is unchanged.

R37 re-pins (other lane tickets' frozen literals; each differs by exactly E492's Copy):

8. `test/e491-target-branch.test.mjs` S2 step-3 `startsWith` prefix: gains `sop.host-first` after `3. `.
9. `test/e491-target-branch.test.mjs` `BEFORE_OVERVIEW6`: `auto-merge,` → `auto-merge when the repository allows it,`.
10. `test/e494-launcher-refusal.test.mjs` `BEFORE_PREFIX`: gains `sop.watch-host` right after the `gh pr view <number> --json state` parenthesis. The sanity `endsWith("those waiting lanes finish. ")` still holds.
11. `test/e496-checks-wait.test.mjs`:
    - `BEFORE_STEP3`: the same three step-3 changes as re-pin 7.
    - The S1 step-3 locator `"3. \`gh pr create\`"`: gains `sop.host-first` after `3. `.

No `test/e486-*`, `test/e495-*` or `test/e497-*` file changed.

## Pre-hand-off probe (scratch clone, Copy applied)

I applied E492's nine Copy edits in the scratch clone (`git diff --numstat`: `5 5` for `content/skill-integrator.md`, which stays 269 lines; `1 1` for `content/const-15-core-tail.md`, 56 lines) and committed them together with these tests, leaving a clean tree. Then I ran `node scripts/test-lock.mjs -- npm test` there: 5168 tests, 5164 pass, 2 fail, 2 skipped. Both reds are the pre-existing `check-md-tables` ones below. Every E492 test and every re-pin passes with the Copy applied. `test/compose-equivalence.test.mjs` and `test/e469-install-path.test.mjs` pass.

## Pre-existing red found (not this task's)

`test/check-md-tables.test.mjs` AC7 and CQ-9 have been red since the cut commit `7bccaf69`. Line 34 of `specs/e486-e492-stage6-any-host.md` (the `sop.auto-merge` row of the Copy table) holds `<true|false>` with an unescaped pipe, so the scanner counts 4 cells against a 3-column header. The fix is outside qa's artifacts: the spec author escapes the pipe as `<true\|false>` (the spec is not a byte source; the ticket is). These two tests are listed in the manifest's last group. T-E492-02 does not turn them green.

## CI Runnability

Headless: `node --test`, with no interaction or network. The tests build the composed prompt in a temp workspace, which they remove afterwards.
