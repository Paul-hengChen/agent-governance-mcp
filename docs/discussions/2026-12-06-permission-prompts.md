# Permission prompts that stop a lane for a human

Status: approved (2026-12-06). Commit on branch `docs/2026-12-06-permission-prompts` after all five merged waves of `specs/fanout-merged-waves.md` are on `main` and the conductor has finished.

## Rulings

| # | date | question | ruling | replaces |
|---|---|---|---|---|
| R1 | 2026-12-06 | Scope of this discussion | Every case where a lane session (launched in bypass permission mode) stops to ask the human whether a command may run; questions Q1–Q4 of the first batch (rm-only scope) are withdrawn and re-asked under this scope | first batch Q1–Q4 (unanswered) |
| R2 | 2026-12-06 | Q1 — avoid triggering the rm safety check, or switch it off | Avoid it: cleanup moves into Node (`fs.rmSync`); no launch environment variable that skips the check, no hook that auto-approves | — |
| R3 | 2026-12-06 | Q2 — where the scratch-copy trial runner lives | A new `agc` subcommand (copy the committed tree to a temp dir, apply edits, run tests, remove the temp dir), so adopter-facing SOP text can name it; name and options asked separately | — |
| R4 | 2026-12-06 | Q3 — ticket checker and rm | `check-tickets.mjs` rejects a verification command containing `rm` or `rmdir`, wrapped in `bash -c` / `sh -c` or not; the error names the R3 subcommand | — |
| R5 | 2026-12-06 | Q4 — wave 1 E511a–f commands in flight | Left unchanged; the human answers those prompts by hand | — |
| R6 | 2026-12-06 | SOP rule on shell rm | Every SOP forbids shell `rm` on a computed path (command substitution or variable target) | — |
| R7 | 2026-12-06 | Q5 — subcommand name and edits | `agc trial --file <f>… [--insert-after-h1 <text>] [--append <text>] [--delete-line <substring>] --test <t>…`: copy, edit, `node --test` in the copy, `fs.rmSync` the copy, exit with the test exit code; no arbitrary-script entry | — |
| R8 | 2026-12-06 | Q6 — what is copied | The committed tree, `HEAD` by default, `--ref` to name another; never the working tree | — |
| R9 | 2026-12-06 | Q7 — full-suite verification temp file | `scripts/check-scenario-tests.mjs` gains `--run`: runs the whole suite itself and creates and removes its results file in Node | — |
| R10 | 2026-12-06 | Q8 — where R6 is written | Once, in Constitution §6 (`content/const-15-core-tail.md`); no role SOP restates it | — |
| R11 | 2026-12-06 | Q9 — test runner of `agc trial` | `-- <command…>`: everything after `--` runs in the copy through `spawn` with an argument array, no shell; works for any test runner | R7 (`--test <files>` part only) |
| R12 | 2026-12-06 | Q10 — split | Two tickets: E513 tooling (`agc trial`, `check-scenario-tests --run`, `check-tickets` rejects `rm`/`rmdir`); E514 Constitution §6 rule | — |
| R13 | 2026-12-06 | Q11 — wave placement | Both after all five merged waves, in a new fan-out; E514 depends on E513 (the rule names `agc trial`) | — |
| R14 | 2026-12-06 | Q12 — docs for `agc trial` | `docs/install.md` beside `agc pr-host`, and the usage header of `bin/agc-init.mjs` | — |
| R15 | 2026-12-06 | Q13 — the twelve E511a–f verification lines that hold `rm` | E513 rewrites them to `agc trial` / `check-scenario-tests --run` in the same change as the checker rule (by then they are done, and a done ticket with a format problem fails CI at `scripts/check-scenario-tests.mjs:108-113`); R5 still holds for the in-flight wave | — |
| R16 | 2026-12-06 | Q14 — where the `agc trial` code lives | `tools/trial.ts`, loaded lazily from `dist/` by `bin/agc-init.mjs` like `agc pr-host`; a CLAUDE.md Layout row; the tests that pin CLAUDE.md's line count or line positions are in E513's allowed paths | — |
| R17 | 2026-12-06 | Three choices made while drafting: priority, ticket-format sentence, node_modules link | Both tickets P3; `docs/ticket-format.md` states that a command verification never holds `rm`/`rmdir` and names `agc trial` (E513 S11); `agc trial` links the copy's `node_modules` to the root's when the root has one (E513 S7) | — |
| R18 | 2026-12-06 | Q15 — exact text of the E514 bullet | The bullet quoted verbatim in `docs/tickets/E514.md` S1, starting `**Computed-path rm**` | — |
| R19 | 2026-12-06 | Q16 — scope of R7's "no arbitrary-script entry" | It limits the edit options only (three fixed edits, no script); the command after `--` is any command, run without a shell (R11) | — |

## Ticket review

2026-12-06 — full steps, ticket-reviewer subagent, two rounds: 14 challenges. Factual and gap items 1, 2, 4–6, 8–14 fixed in the drafts; item 3 closed by ruling R18, item 7 by ruling R19. Round 2 ended `open` on items 13 and 14 only, both gaps, fixed after it.

## Open questions

None.

## Wave table

Both tickets start only after all five merged waves of `specs/fanout-merged-waves.md` are on `main` (R13); that
covers the ticket-field dependencies on E483, E499, E502 and E511a–f: E483 owns `test/e427-check-scenario-tests.test.mjs`,
E499 owns `docs/ticket-format.md`, the compose goldens and `test/context-budget.test.mjs`, E502 owns
`bin/agc-init.mjs`, and E511a–f are the tickets whose verification lines E513 rewrites (R15). Inside this table E514 waits for E513, whose `agc trial` its rule names.

| wave | ticket | depends on |
|---|---|---|
| 1 | E513 | — |
| 2 | E514 | E513 |

## Approval

| date | decided by | content | source |
|---|---|---|---|
| 2026-12-06 | human | Rulings R1–R19 confirmed as the human's own (every recommendation was accepted unchanged); tickets E513 and E514 and the wave table (wave 1 E513, wave 2 E514), run in a new fan-out after the five merged waves; commit after those waves and the conductor finish | this session |
