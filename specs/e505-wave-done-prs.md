# e505-wave-done-prs

## Problem Statement
A human may land one wave in two or more pull requests (for example when a ticket waits on a person's manual
check). The integrator's wave-done report must then name every one of them, but the conductor reads exactly one
number: `FIRST_ITEM_RE` in `tools/conductor.ts` accepts only `pull request #<n>`, and `conductorWaveDone` judges that
one pull request. A report naming two was refused on 2026-12-04. Rulings R4 and R11
(`docs/discussions/2026-12-05-e505-e510.md`) decide the new form: a `, #`-separated list in the first item, each
listed pull request judged on its own, `--pr-confirmed` confirming all of them at once.

## User Stories
- As a human landing one wave in several pull requests, I want the integrator's wave-done report to name all of
  them, so that the conductor closes the wave only once every one has merged (or is open under `pr-open`).
- As a conductor session, I want one fact line per unmet pull request and one unverifiable line per unreadable one,
  so that I can tell the integrator and the human exactly which pull request holds the wave.
- As an integrator writing a single-pull-request report, I want it read exactly as today, so that nothing changes
  for the common case.

## Acceptance Criteria
Ticket: docs/tickets/E505.md

Scenarios: S1, S2, S3, S4, S5, S6, S7, S8, S9 (the ticket's `## Added during build` is empty at the cut).

## Design decisions (no architect hop; binding on qa-engineer and sr-engineer)
1. **Parser** — `tools/conductor.ts` `FIRST_ITEM_RE` becomes
   `/^- 做了什麼：wave (\d+) of (\S+), pull request #(\d+(?:, #\d+)*)\s*$/`. `FIRST_ITEM_PREFIX` is unchanged.
   `parseWaveDoneFirstItem` returns `{ wave, manifest, prs: number[] }` (replacing `pr`): the numbers in report
   order, a repeated number kept once at its first position (S9), every number `Number.isSafeInteger` or the whole
   item is `undefined`. The `WaveDoneReport` interface's `pr` field becomes `prs: number[]` the same way (no other
   caller in the repo; dist is regenerated). A separator other than `, #` (S6: `#256 #257`) does not match → the
   existing `factReport` unmet path, unchanged.
2. **Judging** — `conductorWaveDone` loops over `parsed.prs` in order, calling the existing `judgePr` once per number
   (so the host is queried once per distinct number — S1, S9). Per number: unverifiable → `deps.err(prUnverifiable(pr, why))`
   and mark the run unverifiable; unmet → push its `factPr` line onto `facts`; met → nothing. Fact order in the reply
   stays `factTarget`, then the `factPr` lines in report order, then `factHandoff`. The existing control flow after
   the loop is unchanged: any fact → `unmet(facts)` (reply + `unmet` err lines, window kept — S2, S8); else
   unverifiable → return 1 with no reply; else close and open the next wave (S1, S3).
3. **`--pr-confirmed`** — prints `prConfirmed(pr)` once per distinct listed number, in report order, and calls no
   `judgePr` / `deps.prState` (S5, R11). The flag still takes no argument; `parseConductorArgv` is unchanged.
4. **Strings** — `CONDUCTOR_OUT.factPr`, `prUnverifiable`, `prConfirmed`, `factReport`, `replyUnmet` keep their exact
   wording and signatures (`factReport` still renders `pull request #<number>` — S6). No new CONDUCTOR_OUT entry.
5. **State file** — the conductor state file shape (`agc-conductor.json`) is not touched; it stores no pull-request
   number.
6. **SOP text** — exactly three in-place substring edits (Copy / Strings below); every other sentence of both SOPs
   is byte-unchanged.

### Constraints carried from the integrator's pre-dispatch notes (mailbox to-lane#1)
- C1: keep the titles of the `e466-integrator-sop` S8 test and the `E490 S8` test byte-identical; only their literals move.
- C2: keep the opening of the fact-unmet bullet in `content/skill-conductor.md` verbatim (`FACT_UNMET_HEAD`,
  asserted at `test/e490-wave-done-host.test.mjs:58`); the new unverifiable sentence (`sop.unverifiable`, plural)
  appears exactly once, directly after that opening plus one space (e490 :553-556).
- C3: leave the launcher re-run sentence ("Re-run it after each `波次`'s pull request has merged …") unchanged
  (pinned by `test/e491-target-branch.test.mjs:191`, `test/e443b-served-text.test.mjs:68`).
- C4: `test/fixtures/e466/harness.mjs` is NOT owned: new tests pass `firstItem` to `sendWaveDone` (as
  `test/e466-wave-done.test.mjs:149` does) and replace `h.deps.prState` locally with a per-number answer map,
  recording calls themselves.
- C5: new tests must not freeze the `## Limits` section of `content/skill-conductor.md` (later lanes edit it).
- C6: `test/fixtures/e466/skill-conductor.expected.md` was deleted by E511a — do not recreate it (it stays in the
  ticket's allowed paths only).
- C7: no absolute paths and no full host URLs in any new text (spec, tests, SOP).

### Test impact (measured)
A trial with the three SOP edits applied to a scratch copy of HEAD, full `node --test test/*.test.mjs`: exactly three
tests turn red beyond the copy's baseline, all in owned files, re-pinned by T-E505-01:
- `test/e466-integrator-sop.test.mjs` "S8: …" (literal at :62) and its fixture
  `test/fixtures/e466/integrator-relaunch.expected.md` (the first-item substring);
- `test/e490-wave-done-host.test.mjs` "E490 S8: …" (`SOP_UNVERIFIABLE` at :54-55);
- `test/e443b-served-text.test.mjs` "A2-19: …" (`COPY.launcher` at :33, the first-item substring only).

Compose goldens and `test/context-budget.test.mjs`: **not moved**. Neither `content/skill-integrator.md` nor
`content/skill-conductor.md` is composed into any `test/fixtures/compose-golden/*` file (they mention the integrator
SOP by path only) or measured by `test/context-budget.test.mjs`; the trial confirms both stay green. No non-owned
re-baseline is needed, so no batch-lane stop condition applies. If the build hits a non-owned red that this trial
missed, that is a batch-lane stop condition (report it, do not edit the file).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| integrator.first-item | `` its first item reading `- 做了什麼：wave <n> of <manifest>, pull request #<number>[, #<number>…]` `` (replaces `` its first item reading `- 做了什麼：wave <n> of <manifest>, pull request #<number>` `` in `content/skill-integrator.md` Stage 3) | docs/tickets/E505.md Copy / Strings, S7 |
| conductor.step3-fact | ``every pull request of the wave has merged (`merged`, the default) or is open (`pr-open`)`` (replaces ``the wave's pull request has merged (`merged`, the default) or is open (`pr-open`)`` in `content/skill-conductor.md` Loop step 3) | docs/tickets/E505.md S7; authored-here wording — the ticket gives the meaning ("every pull request of the wave must have merged (or be open under `pr-open`)"), this is the minimal in-place edit |
| conductor.unverifiable | `When the script prints that a pull request's state cannot be verified, it sends no reply: tell the human which pull requests to check, and run `conductor.mjs wave-done --pr-confirmed` only after the human confirms it in this session.` (only change: `which pull request to check` → `which pull requests to check`) | docs/tickets/E505.md Context (R4 bullet: "Conductor SOP line 17's 'which pull request to check' becomes plural"), S7 |
| factPr / prUnverifiable / prConfirmed / factReport | unchanged wording, printed once per distinct pull request where they name one | docs/tickets/E505.md Copy / Strings |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The conductor state file shape (no pull-request number is stored).
- Any other report item; any other conductor command (`open`, `close`, `wake`, `check`, `state`).
- `docs/config.md`'s conductor paragraph ("the wave's pull request must have merged") — not in this lane's owned
  files and not named by the ticket; pinned verbatim by `test/e490-wave-done-host.test.mjs` `DOCS_CONDUCTOR`.
- The integrator SOP's `waveDoneAt` moment clause ("the wave's pull request merged … or opened") and the launcher
  re-run sentence (C3).
- iTerm timeout (E507), integrator rotation (E506); no reopening of rulings R4 / R11.
- Release bookkeeping (version bump, CHANGELOG, backlog marking) — release-engineer, post-PASS.

## Dependencies / Prerequisites
- Base: `main` at the wave-4 merge base (`.current/e505/base-sha`). No upstream lane (manifest row e505, `相依` 無).
- `npm run build` regenerates `dist/tools/conductor.*` (committed; owned).
- Visual Structural Assertions omitted: no `design/e505-wave-done-prs.md`, mode = no-design.
- No external references (Resource Audit: the ticket and the discussion record cite only in-repo paths).

## Cut
| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| T-E505-01 | qa-engineer: write `test/e505-wave-done-prs.test.mjs` (S1–S6, S8, S9 through `runConductorCli` with the e466 harness, `firstItem` + local `deps.prState`; S7 on the served SOP text) and re-pin e466-integrator-sop S8 (+ fixture), E490 S8, e443b A2-19 to the new SOP text, titles unchanged | none | 5 | `test/e505-wave-done-prs.test.mjs`, `test/e466-integrator-sop.test.mjs`, `test/fixtures/e466/integrator-relaunch.expected.md`, `test/e490-wave-done-host.test.mjs`, `test/e443b-served-text.test.mjs` | — |
| T-E505-02 | sr-engineer: `tools/conductor.ts` — multi-number `FIRST_ITEM_RE`, `parseWaveDoneFirstItem` / `WaveDoneReport` → `prs`, per-number judging and `--pr-confirmed` loop in `conductorWaveDone`; `npm run build` | T-E505-01 | 4 | `tools/conductor.ts`, `dist/tools/conductor.*` | — |
| T-E505-03 | sr-engineer: the three in-place SOP edits (integrator.first-item, conductor.step3-fact, conductor.unverifiable) | T-E505-01 | 2 | `content/skill-integrator.md`, `content/skill-conductor.md` | — |
