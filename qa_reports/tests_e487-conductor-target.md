# Tests — e487-conductor-target (T-E488-01..04)

Ticket: `docs/tickets/E488.md` (scenarios S1–S12, no `## Added during build`). Spec: `specs/e487-conductor-target.md`.
Placement: dispatch brief `Test-file placement` line — new files `test/e488-conductor-target.test.mjs` (S1, S2, S3,
S11 + argv boundary), `test/e488-wave-done-target.test.mjs` (S4, S6, S7, S8), `test/e488-read-location.test.mjs`
(S5, S12), `test/e488-sop-reads.test.mjs` (S9), creation pre-authorized. Owned re-pins only: `test/fixtures/e466/harness.mjs`
(`USAGE` = the ticket usage), `test/e476-origin-main-reads.test.mjs` (S3 `SOP_READS` = `sop.where-it-reads`; its title,
S1, S2, S4 unchanged), `test/fixtures/e466/skill-conductor.expected.md` (line 10 from `**Where it reads**:`). No forbidden
file touched; `test/fixtures/e443b/harness.mjs` imported read-only. Ticket edits: only the 11 `Verification:` lines
(`node scripts/check-tickets.mjs docs/tickets/E488.md` → 0 problems).

## Scenario → Test Map

| scenario | verification | test file | exact test name |
|---|---|---|---|
| S1 | automated test | `test/e488-conductor-target.test.mjs` | `E488 S1: open --record <record> --target dev on a remote with dev and no main prints target dev (given) before the window opens, fetches origin/dev, opens the integrator and records target dev` |
| S2 | automated test | `test/e488-conductor-target.test.mjs` | `E488 S2: without --target, open --record takes the branch the origin server names as HEAD (dev), not the checked-out branch or the local origin/HEAD cache, and records it; without a usable server HEAD it prints the main fallback with its reason` |
| S3 | automated test | `test/e488-conductor-target.test.mjs` | `E488 S3: open --record <record> --target nope on a remote without nope is refused with git fetch origin nope failed, opens no window, writes no state and exits 1; bad --target argv is a usage error` |
| S4 | automated test | `test/e488-wave-done-target.test.mjs` | `E488 S4: in a run with target dev, wave-done accepts a reported manifest and applies waveDoneAt pr-open that exist only on origin/dev, then opens the next wave without printing a target` |
| S5 | automated test | `test/e488-read-location.test.mjs` | `E488 S5: with artifacts and knowledge local, a manifest present only (untracked) in the primary checkout is accepted by open --manifest and by a wave-done report in a run with target dev; once removed, open --manifest refuses with is not in the primary checkout` |
| S6 | automated test | `test/e488-wave-done-target.test.mjs` | `E488 S6: with artifacts local and waveDoneAt pr-open only in the primary checkout's .current/.config.json and no config on origin/<target>, a wave-done report that passes its other checks is judged by pr-open` |
| S7 | automated test | `test/e488-wave-done-target.test.mjs` | `E488 S7: in a run with target dev, a reported manifest whose target: line reads release/2.3 is the unmet fact fact.target — the integrator stays open, the reply names it with every other unmet fact, and wave-done exits 1` |
| S8 | automated test | `test/e488-wave-done-target.test.mjs` | `E488 S8: a state file without a target field at step integrator-open runs state and wave-done as before this change, on main` |
| S9 | automated test | `test/e488-sop-reads.test.mjs` | `E488 S9: content/skill-conductor.md line 10 reads sop.where-it-reads from **Where it reads**: to its end, the text before it is unchanged, and the file still has 41 lines` |
| S10 | command | — (judge runs it) | `node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs` |
| S11 | automated test | `test/e488-conductor-target.test.mjs` | `E488 S11: with no state, open --manifest <manifest> --wave 2 of a manifest whose target: line reads dev prints target dev (manifest), fetches origin/dev and records dev; without the line it prints target main (manifest); with a run recorded it prints nothing` |
| S12 | automated test | `test/e488-read-location.test.mjs` | `E488 S12: listConductorDir lists .current/history/2026-11 from origin/dev under artifacts repo ([a, b]) and from the primary checkout under artifacts local ([c]), [] for a directory absent on that side; readConductorFile follows the same rule` |

What each test drives (public interface only: `runConductorCli` over the e466 stand-in deps, the exported
`readConductorFile` / `listConductorDir`, the SOP file). Real git throughout: a temp primary under the system temp
dir with a bare `origin`; a "dev-only" remote = primary `main` renamed `dev`, pushed, origin HEAD pointed at it
(`git symbolic-ref`, so git-version defaults do not matter), origin `main` deleted. Remote changes are pushed from a
second clone after the primary last fetched, so a missing fetch is caught. Usage is compared only through the
harness `USAGE`; `target` is never asserted on the `state` line; no assertion depends on line numbers.

- S1: origin HEAD = `other`, no `main`; `open --record <r> --target dev` → exit 0, `target dev (given)` once in out,
  before the driver `open` event; window writes = slash line + `fan-out <record>`; local origin/dev = server tip;
  state `target` dev, version 1.
- S2: server HEAD dev, local `origin/HEAD` cache → `other`, checkout on `feature-x` → `target dev (origin default branch)`,
  state dev. Dangling server HEAD (exit 0, no `ref:` line) → `target main (default — origin default branch not found:
  origin names no HEAD)`, opens, state main. Unreachable origin URL → the fallback line with git's first ls-remote
  error line, then err exactly `out.refused-fetch` for main, exit 1, no window, no state.
- S3: `--target nope` → err exactly `conductor: refused — git fetch origin nope failed: <git first line>`, exit 1, no
  window, no state, no seam. Shell-metacharacter target refused the same way, nothing executed. Argv boundary
  (exit 2 + USAGE, no window, no state) and the order-free control (see Open Interface Details).
- S11: no state, `target: dev` manifest on origin/dev → `target dev (manifest)` before the window, origin/dev fetched,
  state dev; after `close`, a second `open --manifest` (run recorded) prints no target line and keeps dev; a manifest
  without the line → `target main (manifest)`, state main.
- S4: run `--target dev`; origin/dev then gains `specs/fanout-e488-dev.md` (`target: dev`, 2 waves) + `waveDoneAt: pr-open`;
  report wave 1 of it, PR OPEN → exit 0, no unmet, wave 1 closed, wave 2 opened from that manifest, no target line,
  state `[2, id2, integrator-open, key, dev]`.
- S6: run on main (from `open --manifest`); origin/main drops the config; primary config = `artifacts: local`,
  `waveDoneAt: pr-open`; PR OPEN → exit 0, closes and opens wave 2 (contrast: e476 S4, non-local config → merged).
- S7: run dev; manifest `target: release/2.3` on origin/dev; PR MERGED → exit 1, err `unmet(1, fact.target)`,
  no /exit, window alive, one reply = `replyUnmet(1, [fact.target])`. Second report with PR OPEN → reply
  `[fact.target, factPr]` (fact.target first, every fact at once). Manifest without the line → `manifest target main
  differs from the run's target dev`.
- S8: server HEAD = `dev` (lacks the manifest); open on main, then `target` deleted from the state file; `state` prints
  the unchanged line and does not write; wave-done (origin/main moved) closes and opens wave 2 as before, origin/main
  fetched; the next save holds `target: "main"`, version 1.
- S5: config `artifacts` + `knowledge` local, run `--target dev` then `close`; untracked 3-wave `target: dev` manifest
  (not on origin/dev): `open --manifest … --wave 2` accepted (no target line), wave-done of wave 2 accepted and
  wave 3 opened from the primary copy; after `close` + `rm`, `open --manifest` → exit 1, err exactly
  `conductor: refused — specs/fanout-e488-local.md is not in the primary checkout`, no window, state bytes unchanged.
- S12: origin/dev holds `.current/history/2026-11/{a,b}/report.md`, the primary only `c/report.md`; after `git fetch`:
  `listConductorDir` → `["a","b"]` (artifacts repo, and knowledge-only local), `["c"]` (artifacts local), `[]` for
  `2026-12` and `../outside` on both sides. `readConductorFile`: text on its side, `undefined` on the other, for a
  directory, for a missing file, for `../outside.md` and `""`; the manifest follows `knowledge` (working tree vs origin/dev).
- S9: 41 lines; line 10 before `**Where it reads**:` = the unchanged head (literal); from it to the end =
  `sop.where-it-reads` (verbatim from the ticket blockquote, byte-checked); the marker appears once; no bare ticket id.

## Open Interface Details

- `--target` flag order is free: `open --target <b> --record <r>` is accepted, as `--manifest` / `--wave` already are.
  Reason: existing argv convention (flags paired, each once, any order).
- `--target` value starting with `-` is a usage error (exit 2), per the spec's recommended boundary, so it never
  reaches `git fetch` as an option. Also exit 2: `--target` without `--record` (alone or with `--manifest`), missing or
  empty value, repeated `--target` / `--record`, an extra positional, `--target` on another command, and an unreadable
  `--record` path (existing readability check kept).
- In S3 / S2 the target line on out is not asserted when the fetch fails (only err is pinned exactly: the single
  refusal line). Where the fetch succeeds the target line is asserted once and before the window opens.
- S6 keeps the primary config as a modified tracked file (not untracked): the location rule reads the working-tree
  file either way.

## Red Reasons

- S1, S2, S3, S11 — `parseConductorArgv` rejects `--target` (usage, exit 2); no target resolution / print / fetch; no
  `target (manifest)` line; no state `target` (S2's first case: no ls-remote resolution).
- S4, S7 — a dev run cannot start (`--target` rejected); wave-done reads origin/main only; no `fact.target`.
- S6 — state has no `target` yet (first assertion); wave-done reads `waveDoneAt` from origin/main only.
- S8 — red only on the last assertion: the save after wave-done writes no `target: "main"` (state / wave-done otherwise
  already behave as before).
- S5 — `--target` rejected; no primary-side read, no `out.refused-not-in-primary`; CLI exits 2 on an unreadable `--manifest`.
- S12 — `listConductorDir` / `readConductorFile` not exported.
- S9, e476 S3, e466-prompt S2 — SOP line 10 still says origin/main (re-pinned to `sop.where-it-reads`).
- e466-window-state S3 (interim, forbidden file, unedited) — harness `USAGE` re-pinned; `CONDUCTOR_USAGE` unchanged.

All 14 are listed in `qa_reports/expected-red_e487-conductor-target.txt`. No compile/type error (plain .mjs).

## S10 result (qa hop, before any sr change)

`node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs`
→ exit 1, 17 tests, 14 pass, 3 fail — exactly the three re-pin reds on the manifest: e466-prompt S2, e466-window-state S3
(interim), e476 S3. Expected green after T-E488-05 (usage) and T-E488-07 (SOP); the judge re-runs it.

## Full suite (qa hop)

`node scripts/test-lock.mjs -- npm test` → exit 1, `# tests 5109` (base 5098 + 11 new), `# pass 5093`, `# fail 14`,
`# skipped 2`, `# cancelled 0`. The 14 failures are exactly the 14 manifest entries (11 new scenario tests + e476 S3,
e466-prompt S2, e466-window-state S3); every other test is as on the base (base: 5096 pass, 0 fail).

## CI Runnability

Headless: every case uses temp dirs under the system temp dir (cleaned in `after`), a local bare origin, fake window
driver and clock; no network, no iTerm2, no prompt.

## Review round 1 (code-reviewer CHANGES_REQUESTED, `review_reports/review_T-E488-07.md`)

Finding: an option-shaped target (manifest `target:` line with no recorded run, then saved in the state and fetched
at wave-done; or the branch the origin server names as HEAD) reached `git fetch` as an option; the reviewer ran a
command through `--upload-pack=...`. The behaviour is already decided (S3's argv boundary: a target never reaches
`git fetch` as an option; refusal copy `out.refused-fetch`), so the case is appended, not escalated (SOP step 4h).

- Ticket: `### S13 — A target branch that looks like an option is never passed to git as one` appended under
  `## Added during build` with its `Verification:` and `Added:` lines. No other ticket line edited.
- Scenario → Test Map row:

| scenario | verification | test file | exact test name |
|---|---|---|---|
| S13 | automated test | `test/e488-conductor-target.test.mjs` | `E488 S13: a target branch that looks like an option is never passed to git as one — a manifest target: line holding --upload-pack=<cmd> with no recorded run is refused with git fetch origin <branch> failed, runs nothing, opens no window, writes no state and exits 1; the same holds for such a target in a recorded run's state at wave-done and for a server-named HEAD` |

- What it drives: payload `--upload-pack=touch${IFS}<marker>;git-upload-pack`, `<marker>` a file inside the test's
  temp dir built at run time (no absolute path in the test text; precondition: the temp path holds no whitespace).
  1. Manifest path (the scenario): no state, the manifest's `target:` line = payload, `open --manifest <m> --wave 2`
     → no marker, exit 1, err exactly one line starting with `conductor: refused — git fetch origin <payload> failed: `
     followed by git's reason, no window, no state.
  2. State path: a run opened by `open --manifest <m> --wave 1`, state `target` rewritten to the payload, wave-done
     report for wave 1 (PR MERGED) → no marker, exit 1, an `out.refused-fetch` line for the payload, no `/exit` sent,
     no next window, state still `integrator-open` wave 1.
  3. Server-HEAD path: origin gets a real ref named `refs/heads/<payload>` and HEAD pointed at it (precondition: the
     `ls-remote --symref` line names it); `open --record <r>` without `--target` → no marker. Only the security
     property is asserted: that ref exists on the server, so after the fix the fetch may succeed; whether the run then
     opens is not decided by this scenario and not pinned.

### Open Interface Details (round 1)

- The refusal reason after `failed: ` is matched by prefix, not pinned exactly: git's message depends on how option
  parsing is ended (`git fetch -q -- origin <b>` and `git fetch -q origin -- <b>` both answer "couldn't find remote
  ref"), and the test must not run the unsafe form itself to learn it.
- Wave-done refusal on a failed fetch exits 1 and leaves the integrator open, like every other conductor refusal.

### Red Reasons (round 1)

- S13 — `fetchOriginTarget` passes the branch after `origin` with no `--`, so git parses `--upload-pack=...` as an
  option and runs the command: the marker file is created (first assertion), and the open is refused later by
  `... is not on origin/--upload-pack=...` instead of `out.refused-fetch`. Cleared by the sr fix (`--` before the
  positionals in the fetch).

Green-ability check: with a one-line local edit of `dist/tools/conductor.js` adding `--` to the fetch argv (reverted
with `git checkout`, never committed), `node --test test/e488-*.test.mjs` → 12/12 pass, so S13 turns green with the
agreed fix and nothing else.

### Runs (round 1)

`node --test test/e488-*.test.mjs` on the committed code → 12 tests, 11 pass, 1 fail (S13, the manifest entry).
