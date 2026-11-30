# e472-question-relay

## Problem Statement
In the conductor's real run, the first integrator's two questions came back as *Declined to answer Claude's questions* (possibly a notification banner taking a keystroke; ruling Q10 keeps that as a possible cause only), and the integrator stopped with nothing dispatched. The human then copied each question between sessions, the relaying the conductor exists to remove. Nothing tells the conductor that its integrator is waiting on the human: the integrator SOP sends the conductor only its wave-done report, `conductor.mjs check` reports only `integrator alive` / `integrator gone`, and the conductor SOP has no rule for a question. Ruling Q6: an integrator under a conductor that needs the human's answer also writes `type: question` to the conductor's mailbox, and the conductor tells the human that window `<id>` is waiting for an answer.

## User Stories
- As a human running a conductor, I want the conductor to tell me which integrator window is waiting for my answer and what the question is, so that a declined or missed question prompt does not stall a wave unnoticed.
- As an integrator under a conductor, I want every question I put to the human also sent to the conductor's mailbox, and an unanswered question restated in plain text in my window, so that the question survives a dismissed question prompt.
- As a conductor session, I want `conductor.mjs check` to print one machine-readable line per question the current integrator sent, so that I relay the window id and the question without reading the mailbox by hand and never answer it myself.

## Acceptance Criteria
Ticket: docs/tickets/E474.md

- **S1** — The integrator also sends its question to the conductor.
  proof: `node --test test/e474-*.test.mjs` (the S1 test, qa-engineer names it)
- **S2** — The conductor script names the waiting window.
  proof: `node --test test/e474-*.test.mjs` (the S2 test, qa-engineer names it)
- **S3** — The conductor SOP notifies the human.
  proof: `node --test test/e474-*.test.mjs` (the S3 test, qa-engineer names it)

S1 is read from the composed `integrator` prompt and S3 from the composed `conductor` prompt (`buildPromptForRole("skill-integrator.md" | "skill-conductor.md", …)`), not only the raw content files. Composed prompts replace the placeholder `<agc install>` with the real install root (the parent of the compiled `dist/`); a test comparing composed text against the Copy below fills the placeholder the same way first (as `test/e466-prompt.test.mjs` `served()` does). S2 runs `runConductorCli(["check"], deps, cwd)` (the core behind `scripts/conductor.mjs check`) with fake deps whose driver reports window `42` as existing, against a temporary repository whose git common dir holds `agc-conductor.json` and `agc-conductor/to-lane.md`.

### S2 — what `check` reads and prints (the build contract)
- **Where it reads**: `<git common dir>/agc-conductor/to-lane.md` (`conductorPaths(...).toLane`, the file the integrator's wave-done report already goes to), parsed with `parseMailboxMessages`.
- **Which messages**: every message whose `type` header, trimmed, is `question`, at index `>= state.reportFloor` (questions from an earlier integrator window never count), in file order.
- **When**: only on the existing alive branch of `conductorCheck` — the state exists, its step is `opening` or `integrator-open`, `windowId` is not null and the driver says the window exists. After the existing `integrator alive — wave <n>, window <id>` line, `check` prints one `e474.check-waiting` line per such message to stdout (`deps.out`), exit 0. Every other branch (no state, other step, window gone, gone-with-report) is unchanged and prints no waiting line.
- **Line fields**: `${id}` the state's `windowId`; `${seq}` the message's `seq` header trimmed, or its 1-based index in the file when the header is missing (the same fallback `conductorWaveDone` uses for `re:`); `${question}` the message body with every whitespace run (newlines included) collapsed to one space and trimmed, or `—` when that leaves it empty.
- **Read-only**: the alive branch writes nothing (no state write, no mailbox write). A question is printed again on every `check` while that integrator's window stays open; the conductor SOP (S3) notifies once per message.
- Output with no question message is byte-identical to today (`test/e466-wave-done.test.mjs` S6 pins `[OUT.ok(1, id)]`).

## Copy / Strings

### `tools/conductor.ts` — the waiting line (stdout of `conductor.mjs check`)

| string id | exact text (quote verbatim) | source |
|---|---|---|
| e474.check-waiting | ``integrator waiting for an answer — window ${id}, to-lane#${seq}: ${question}`` | ticket E474 S2 ("a line saying window `42` is waiting for an answer, with the question text"); authored-here — form follows the existing `CONDUCTOR_OUT` lines (`integrator alive — wave ${n}, window ${id}`); added as `CONDUCTOR_OUT.waiting(id, seq, question)` |

Example (S2 fixture): `integrator waiting for an answer — window 42, to-lane#1: Approve the manifest as shown?`

### `content/skill-integrator.md` — Output section

One sentence is appended **in place, on the same single line** (line 267, `- Everything else follows Constitution §1 brevity.`), after one space. The file keeps its 269 lines; every other byte is unchanged.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.output.anchor | ``- Everything else follows Constitution §1 brevity.`` | current base text (kept; the insert follows it after one space) |
| sop.output.question | ``**A question for the human under a conductor** (*Under a conductor*, Stage 3): send every question you put to the human in this session to the conductor's mailbox as well, as one `type: question` holding the question text — `node <agc install>/scripts/mailbox-watch.mjs <mailbox>/to-lane.md --send --from integrator --type question --re "question" --body "<the question>"` — so the conductor can tell the human that this window is waiting for an answer; when a question gets no answer (its question prompt declined or dismissed), restate it in plain text in this window before you stop.`` | ticket E474 S1; ruling Q6 |

The resulting line is `- Everything else follows Constitution §1 brevity. ` + `sop.output.question`.

Why this line and not the *Under a conductor* text on the Stage 3 **Render** line: that line is pinned to end with an exact copy (`test/e443b-served-text.test.mjs` A2-19, `endsWith(" " + COPY.launcher)`) and to hold `BEFORE + RELAUNCH + AFTER` (`test/e466-integrator-sop.test.mjs` S8); any insert there turns both red. A question to the human can arise at any stage (the real run's came at Stage 2), so the rule sits in *Output*, which governs how the integrator talks to the human, and points back to *Under a conductor* for `<mailbox>`.

Mapping to S1: "under a conductor" → `under a conductor` + the `(*Under a conductor*, Stage 3)` pointer (which defines the conductor detection and `<mailbox>`); "every question for the human is also written as a `type: question` message to the conductor's mailbox, holding the question text" → ``send every question you put to the human in this session to the conductor's mailbox as well, as one `type: question` holding the question text``; "an unanswered question is restated in plain text in the integrator's own window before it stops" → `when a question gets no answer (…), restate it in plain text in this window before you stop`.

### `content/skill-conductor.md` — Loop step 2 (*Watch*)

One sentence is appended **in place, on the same single line** (line 15, Loop step 2), after `… then re-arm from the printed baseline.` and one space. The file keeps its 41 lines; every other byte is unchanged.

| string id | exact text (quote verbatim) | source |
|---|---|---|
| sop.watch.anchor | ``then re-arm from the printed baseline.`` | current base text, end of Loop step 2 (kept) |
| sop.watch.question | ``A `type: question` message (the integrator asking the human): run `conductor.mjs check`; for each `integrator waiting for an answer — window <id>, to-lane#<n>: <question>` line it prints, notify the human that window `<id>` is waiting for an answer, with the question — once per message, though `check` prints it again while that integrator stays open — and never answer the question yourself: the human answers it in that window.`` | ticket E474 S3; ruling Q6; the quoted line is `e474.check-waiting` with its fields as placeholders |

Mapping to S3: "on a waiting-for-answer line" → ``for each `integrator waiting for an answer — …` line it prints``; "notifies the human with the window id and the question" → ``notify the human that window `<id>` is waiting for an answer, with the question``; "does not answer the question itself" → `never answer the question yourself`.

Served-text rules (both SOP files ship to every adopter): the inserted text carries no bare ticket id (`/\bE\d{2,4}[a-z]?\b/` finds nothing), no path that exists only in this repository (`<agc install>/scripts/mailbox-watch.mjs` is the install form each SOP's *Tool calls* defines; `conductor.mjs` is the short form the conductor SOP already uses), no `scripts/conductor.mjs` in the integrator SOP (`test/e466-integrator-sop.test.mjs` S8 counts it 0), and no `Task…` word (`test/e410*` alias scan).

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The cause of *Declined* (ruling Q10): no change to the launcher, the iTerm2 driver or notification handling; a new ticket only if a repeat run still shows *Declined*.
- The conductor answering, forwarding an answer, or writing to `to-integrator.md` for a question; the human answers in the integrator's window.
- Recording which questions were already notified (no new state field, no state-format change); `check` stays read-only on the alive branch.
- Lanes' questions to the integrator (lane mailboxes) — unchanged.
- `prompts/conductor.ts`, `scripts/mailbox-watch.mjs`, `docs/lane-protocol.md`.
- E476 (the next ticket of this lane, separate cut).

## Dependencies / Prerequisites
- E466 merged into `main` (it is; this lane branches from it). E472 and E473 are PASS on this lane.
- No `design/e472-question-relay.md` (mode = no-design; Visual Structural Assertions omitted).
- Resource Audit: the ticket's only external reference is the conductor's real run it describes and the discussion record's rulings Q6, Q10 (in-repo) — no URL, no Figma, no tracker link. `external_refs` omitted (zero external hits).
- Question Batch: zero clarifications on behaviour. One allowed-path ruling is needed (below).

### STOP — needs human ruling (allowed paths)
S3 must change `content/skill-conductor.md`, and `test/e466-prompt.test.mjs` S2 asserts `assert.equal(sop, SOP_EXPECTED)` — the whole file byte-equal to `test/fixtures/e466/skill-conductor.expected.md`. Any S3 text in the conductor SOP turns that test red; no phrasing avoids it (the composed `conductor` prompt is constitution + this SOP + state, and `prompts/**`, `content/const-*.md` and the partials are forbidden). The fixture is in neither E474's allowed paths nor the e472 Lanes row's 擁有 cell; `test/e466-prompt.test.mjs` is in the 擁有 cell but not in E474's allowed paths.

**Recommendation (needs human ruling)**: add `test/fixtures/e466/skill-conductor.expected.md` to E474's allowed paths and to the e472 擁有 cell, permitted only to be re-pinned to `content/skill-conductor.md` with `sop.watch.question` applied (by qa-engineer in T-E474-01, the same shape as the `test/e428-tracker-mirror.test.mjs` ruling of 2026-11-30); `test/e466-prompt.test.mjs` itself unchanged.

### Test pins, goldens and budget caps this cut moves
- **`test/e428-tracker-mirror.test.mjs`**: `BASE[IN_FILE].sha` hashes `content/skill-integrator.md` with C-IN1 removed — goes red on the insert. Re-pinned by qa-engineer in T-E474-01 (human ruling 2026-11-30, base hash only), with a comment line `Re-pinned by E474 (specs/e472-question-relay.md): the base now includes that ticket's Output line; was 9cb24fd611878c4f65b4c9ab95e4352c12e46409b53b3d83498b437efe07982c.`, the new value computed from this spec's Copy applied to the current file.
- **`test/fixtures/e466/skill-conductor.expected.md`**: re-pinned only if the ruling above grants it (see STOP).
- **Line counts**: `test/e466-integrator-sop.test.mjs`, `test/e472-integrator-merge.test.mjs` pin `SOP_LINES = 269` — held (in-place append on one line). The conductor SOP keeps 41 lines.
- **Pins that must stay green and are not edited**: `test/e443b-served-text.test.mjs` A2-19 (Render line unchanged), `test/e466-integrator-sop.test.mjs` S8 (Render line, 269 lines, no `scripts/conductor.mjs`, no conductor heading), `test/e285-integrator-session-handoff.test.mjs` AC-E285-5 (Output: `differences` bullet above the watermark bullet; file still ends with the watermark bullet), `test/e466-wave-done.test.mjs` S6 (`check` alive output `[OUT.ok(1, id)]` with no question), `test/e466-prompt.test.mjs` S7 (Usage limits section unchanged), `test/e469-install-path.test.mjs` (composed conductor names this install's scripts), `test/e410*` (no alias word), every other test reading either SOP.
- **Compose goldens** (`test/fixtures/compose-golden/**`): none contains the integrator or conductor SOP — no regeneration.
- **`test/context-budget.test.mjs`**: caps no integrator or conductor prompt — no cap moves.
- **New**: `test/e474-*.test.mjs` (qa-engineer names it); `test/fixtures/e474/**` only if qa-engineer needs a frozen fixture.

### PM probe
Lane HEAD `269f4b03`, before any change: `node scripts/test-lock.mjs -- npm test` → exit 0; `# tests 5063`, `# pass 5060`, `# fail 0`, `# skipped 3`. Red test files: none. Expected red after the build: `test/e428-tracker-mirror.test.mjs` AC6/AC12 between the qa re-pin and the integrator SOP insert (a reader-table file, cleared by T-E474-02); `test/e466-prompt.test.mjs` S2 between the conductor SOP insert and the fixture re-pin (newly found reader, not in the reader table; cleared only by the ruling); plus the new `test/e474-*` tests until their task lands; nothing else.

## Allowed files
`content/skill-integrator.md`, `content/skill-conductor.md`, `tools/conductor.ts`, `dist/tools/conductor.*` (rebuilt by `npm run build`), `test/e474-*.test.mjs` (new), `test/fixtures/e474/**` (new, optional), `test/e428-tracker-mirror.test.mjs` (only `BASE[IN_FILE].sha` and its re-pin comment), and — only after the ruling above — `test/fixtures/e466/skill-conductor.expected.md`. `scripts/conductor.mjs` needs no change (its usage line is unchanged). Bookkeeping: `specs/e472-*.md`, `.current/e472/**`, `qa_reports/`, `review_reports/`, and `docs/tickets/E474.md` implicit lane bookkeeping (`status:`, `Verification:`, `## Open question`, `## Added during build`, `## Decisions made during the work`).

## Gate Summary

Visual State-Count Split, Geometric-Density Split — not triggered (no design). Parallel-Lane Cut — not applicable (one ticket of a batch lane). Scope Decision — single-feature. Resource Audit — zero external refs. Question Batch — zero behaviour questions. Ambiguity — none. Cut-Approval — not manifest tier: one needs-human-ruling item (allowed path `test/fixtures/e466/skill-conductor.expected.md`, see STOP); the coordinator stops the ticket per the batch-lane rule.

manifest-tier: not eligible — needs human ruling: test/fixtures/e466/skill-conductor.expected.md is outside E474's allowed paths and the lane's 擁有 cell, and S3 cannot keep test/e466-prompt.test.mjs S2 green without it

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E474 | Integrator *Output*: under a conductor every question for the human also goes to the conductor's mailbox as `type: question`, and an unanswered one is restated in plain text before stopping (S1); `conductor.mjs check` prints `integrator waiting for an answer — window <id>, to-lane#<n>: <question>` for each question the open integrator sent (S2); conductor Loop step 2 notifies the human with the window id and question and never answers it (S3) | E466 | 7 | `content/skill-integrator.md`, `content/skill-conductor.md`, `tools/conductor.ts`, `dist/tools/conductor.*`, `test/e474-*.test.mjs`, `test/e428-tracker-mirror.test.mjs`, `test/fixtures/e466/skill-conductor.expected.md` | — |

## Tasks

- `T-E474-01` qa-engineer — S1–S3 tests in `test/e474-*.test.mjs` (+ `test/fixtures/e474/**` if needed) + `qa_reports/expected-red_e472-question-relay.txt`; re-pin `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha` only; re-pin `test/fixtures/e466/skill-conductor.expected.md` only after the ruling.
- `T-E474-02` sr-engineer — S1: append `sop.output.question` to the integrator SOP's Output line in place.
- `T-E474-03` sr-engineer — S2: `CONDUCTOR_OUT.waiting` and the question lines on `conductorCheck`'s alive branch; `npm run build` (`dist/tools/conductor.*`).
- `T-E474-04` sr-engineer — S3: append `sop.watch.question` to the conductor SOP's Loop step 2 in place; full suite; nothing outside the allowed files.
