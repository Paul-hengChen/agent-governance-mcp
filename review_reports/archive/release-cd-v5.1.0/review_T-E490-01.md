# Review — T-E490-01

covers: T-E490-01, T-E490-02, T-E490-03

## Round 1 — CHANGES_REQUESTED — by code-reviewer

## Summary
- Wave-done now reads the pull request on its host through a new `deps.prHost` seam (`resolvePrHost` over the run's config, E488 location rule): `gh` for `github`, `az repos pr show … --output tsv` (completed/active/abandoned → MERGED/OPEN/CLOSED) for `azure-devops`, with no fallback. An unreadable state goes to the human (`out.pr-unverifiable`, no reply, exit 1), `wave-done --pr-confirmed` takes only the PR fact, `open` refuses host `none` before the launcher pre-check and any fetch, and `hint.not-set` prints at most once per command.
- Scope: `tools/conductor.ts`, rebuilt `dist/tools/conductor.*`, the `scripts/conductor.mjs` usage header, SOP lines 14/17 of `content/skill-conductor.md` (41 lines), two in-line `docs/config.md` edits; tests: the new `test/e490-wave-done-host.test.mjs` plus the owned re-pins (harness, SOP fixture, e465 `WAVEDONE_SECTION`).
- File boundary clean: every touched path is in the ticket's `allowed paths` or the lane bookkeeping set; the ticket file changes only on its `Verification:` lines; sr-engineer's commits (bbd78a5c, 7d3f3514) touch no test.
- Scenarios S1–S9 pass; every expected-red manifest entry is green with no red off it.
- Verdict: CHANGES_REQUESTED — one required finding: with no `prHost` key and an origin the host table reads as `unknown`, the conductor tells the user to run `agc init --pr-host=unknown`, a value `agc init` rejects.

## AC Completeness
- S1 — implemented — tools/conductor.ts `judgePr` + real `ghPrState`; test E490 S1 (real `prHost` + stub `gh`)
- S2 — implemented — `conductorWaveDone` unverifiable branch (no reply, `if (unverifiable) return 1`); `toolWhy` takes the first error line
- S3 — implemented — `parseConductorArgv` `--pr-confirmed`; `options.prConfirmed` skips `judgePr`, still runs `handoffCheck`
- S4 — implemented — `azPrState` + `AZ_STATE`; argv exactly per ticket
- S5 — implemented — `judgePr` returns unverifiable for `unknown` / `none` before `prState`
- S6 — implemented — `openWith` host-`none` refusal after the already-open refusal, before `launcherChecks` and the target fetch (`preFetchTarget` reads without a fetch)
- S7 — implemented — `hostLookup` (one per command, shared with the chained `openWith`)
- S8 — implemented — content/skill-conductor.md lines 14/17, docs/config.md conductor paragraph and pr-open bullet
- S9 — implemented — command exits 0 (23/23)
- S10 — device-or-person — not automatable; left for the human (ticket stops at `stopped — awaiting manual verification` after PASS)

## Correctness

**[required] hint.not-set names an invalid command for an unknown host** — tools/conductor.ts `hostLookup` (around line 453): the hint prints for any origin resolution that carries an `originHost`, including `host: "unknown"`. A no-key workspace whose origin is `gitlab.example.com` (or a local path) gets, on `open` and again on `wave-done`:

```
prHost not set — detected unknown from origin (gitlab.example.com); run agc init --pr-host=unknown to record it
```

(reproduced with the e466 harness and a scripted `{ host: "unknown", source: "origin", originHost: "gitlab.example.com" }`). `agc init --pr-host=unknown` fails with `init.bad-value` (E489: the flag accepts only `github`, `azure-devops`, `none`), so the line sends the user into a usage error.

Disposition and reasoning (judged against the ticket, E489 and the batch-lane rules):
- No scenario covers this case. S5 drives exactly this resolution but asserts only the unverifiable line; S7 covers a detected host (`dev.azure.com`).
- Existing code already decides it, so it is not new behaviour and needs no human ruling. E489's strings split the origin result in two: a detected host gets `init.detected` / `pr-host.origin` ("detected `<host>` … run agc init --pr-host=`<host>`"), and an unknown one gets its own lines (`init.unknown`, which offers `github|azure-devops|none`; `pr-host.unknown`). `hint.not-set` is word for word the `init.detected` form ("detected `<host>`"), and `agc init` rejects `unknown`. So the one reading that keeps the hint true is: print it only for a detected host (`github` / `azure-devops`). E490's Context line ("once per command that resolved from the origin") says when the hint is printed, not that it is printed for a host it cannot name; R11 lists "其他 host → 交給人類確認" separately from the hint, and the conductor already does that hand-off: `out.pr-unverifiable` names `pull-request host unknown (origin <originHost>)`. Limiting the hint adds no string, changes no scenario outcome (S5's unverifiable line and S7's single hint are unchanged), and needs no path outside `allowed paths`.
- Per agc `docs/lane-protocol.md` §3 *批次 lane*, the ticket stops only when a scenario has a gap that changes behaviour or when the work needs something only a human can decide. This is neither, so the role doing the work decides it and records the decision. Per §4, a defect this ticket introduces (the conductor's use of the hint is new in E490) is fixed in this lane before merge. No new ticket.
- Fix route (code-reviewer SOP step 4: a case no scenario covers that extends behaviour existing code decides is a test defect, and it also needs an implementation change):
  1. qa-engineer: append a scenario under the ticket's `## Added during build` with its `Added:` line and a `Verification: test test/e490-wave-done-host.test.mjs — <title>` line. Suggested case: with no key and an origin the host table reads as `unknown` (for example `gitlab.example.com`), neither `open` nor `wave-done` prints `hint.not-set` (no line containing `prHost not set`, none containing `--pr-host=unknown`), and wave-done still prints `out.pr-unverifiable` with `pull-request host unknown (origin gitlab.example.com)`. Add the test, plus an expected-red manifest entry for it. S7 stays as it is.
  2. sr-engineer: limit the hint in `hostLookup` to `r.host === "github" || r.host === "azure-devops"` (still requiring `source: "origin"` and an `originHost`), then rebuild `dist/`. Optional bookkeeping: pm may note the rule in spec Design constraint 7.

No other correctness findings. Checked:
- Ordering in `open` matches the ticket and constraint 6: state read and already-open refusal, then host `none`, then the launcher pre-check, then the target resolution and fetch. S6 asserts no `fetch` / `ls-remote` and no `launcherChecks` call.
- With facts unmet plus an unverifiable state, `unmet(facts)` replies with only the other facts and `out.pr-unverifiable` is still printed (S3 (a)).
- `--pr-confirmed` never calls `judgePr`, so neither tool runs and no hint prints from the PR check; the chained open still resolves once.
- No fallback: `prState` dispatches on the host, and a failure returns unverifiable without trying the other tool (S2 and S5 check the spawned argv log).
- An `az` exit 0 with an unmapped or empty status is unverifiable with that line or `exit 0` (constraint 3).
- `parseConductorArgv(["wave-done"])` is still exactly `{ cmd: "wave-done" }`; a repeated flag, `--pr-confirmed=yes` or any other extra argument is a usage error (S3).

Tests: each S1–S8 test drives `runConductorCli`, the public interface. Where the scenario names a stubbed `gh` / `az`, the real `prState` and `prHost` seams run with PATH stubs that log their argv. Every assertion would fail on a wrong outcome: exact argv lists, mailbox counts, window writes, state step, exit codes, and the verbatim strings. All named test titles exist in `test/e490-wave-done-host.test.mjs` and match their verification lines (step 4a). Coverage tooling is not run in this repo's suite, so line coverage was not measured; by reading, every new branch in `tools/conductor.ts` is exercised (gh ok/fail, az mapped/failed, unknown, `none` at open, `none` at wave-done via constraint 6 is unscenarioed by design, confirm flag, hint once).

## Quality
- [optional] tools/conductor.ts `preFetchTarget`: `open --manifest` now reads and parses the manifest one extra time before `openTargetBranch` reads it again. This is harmless (`readText` returns "" for a missing file, so the target falls back to `main` and the later code reports the missing manifest as before), but the two reads could share one.
- Copy audit (step 5a): `out.pr-unverifiable`, the unknown-host `<why>`, `out.pr-confirmed`, `out.refused-no-remote`, the usage line (CONDUCTOR_USAGE and the scripts/conductor.mjs header), the az argv, the az state map, `sop.no-remote`, `sop.unverifiable`, `docs.later-wave` and `docs.conductor` all match the ticket byte for byte. `prHost none` is the spec's authored-here `<why>`. `hint.not-set` comes from E489's `prHostNotSetHint`, unchanged.
- Comment check (5d): the added comments are short and generic, with no ticket chatter in `tools/conductor.ts`. `agc check` reports no comment warning on the touched files.

## Architecture
No architecture spec (the spec rules out an architect hop). The seam shape matches Design constraints 1–3: `prHost(primary, run)`, `prState(pr, cwd, host)`, a shared `withRunConfig` helper reused by `resolveConductorWaveDoneAt`, and `createConductorHostDeps()` doing no I/O when built. `tools/pr-host.ts` and `tools/config.ts` are imported, not edited.

## Security
No findings. `gh` / `az` are spawned with argv arrays (no shell) and the PR number is a parsed integer. Every printed host comes through `prHostFromOriginUrl`'s `printable`. No secrets. No full Azure DevOps `https://` URL, absolute local path or username in any added line (grepped the diff); `test/e234-hygiene-scan.test.mjs` passes on HEAD.

## Performance
No findings. Each command spawns at most one host resolution and one tool for the PR check (two resolutions when wave-done chains `open`; that is by design and covered by S7). The temp-dir config read matches the existing `waveDoneAt` read. No hot path.

## Verdict
CHANGES_REQUESTED — the unknown-host hint tells the user to run a command `agc init` rejects. This is a defect this ticket introduces, fixable in this lane with no new string or ruling: a test from qa-engineer, then a one-condition fix from sr-engineer.

Recommended / optional notes (report-only):
- optional — share the manifest read between `preFetchTarget` and `openTargetBranch`.
- optional — pm may record the "detected host only" rule in spec Design constraint 7 once the fix lands.

## Round 2 — APPROVED — by code-reviewer

## Summary
- Round-1 delta (`git diff 5ae313a6..HEAD`): qa-engineer b08ee6c8 adds S11 under the ticket's `## Added during build`, the test `E490 S11: …` and an expected-red entry; sr-engineer d0661932 limits `hostLookup` in tools/conductor.ts to a detected host (`github` / `azure-devops`), rebuilds `dist/tools/conductor.*`, and adds one sentence to spec Design constraint 7.
- The round-1 required finding is resolved: for an origin read as `unknown`, neither `open` nor `wave-done` (nor the open chained by `wave-done --pr-confirmed`) prints `hint.not-set`; `out.pr-unverifiable` still names the host.
- File boundary clean: code changes stay in `tools/conductor.ts`, `dist/tools/conductor.*` and `test/e490-wave-done-host.test.mjs` (all in `allowed paths`); the ticket changes only below `## Added during build`, and the ticket `status:` line is untouched.
- S1–S9 and S11 pass; S10 stays device-or-person for the human.
- Verdict: APPROVED.

## AC Completeness
- S1–S9 — implemented — unchanged from round 1 and still green (tests re-run on HEAD; S9 command 23/23)
- S11 — implemented — tools/conductor.ts `hostLookup` (`const detected = r.host === "github" || r.host === "azure-devops"`, line ~458); test E490 S11
- S10 — device-or-person — not automatable; left for the human

## Correctness
No findings. The round-1 required finding is fixed:
- The fix is one condition in `hostLookup`, and it keeps the existing requirements (`source: "origin"`, an `originHost`, once per command). It touches no other branch. S7 (detected `azure-devops`, hint once even when wave-done chains `open`) is still green.
- `none` cannot reach the hint either way: an origin resolution to `none` carries no `originHost`. The new condition also excludes it explicitly, which matches the added spec sentence ("never for unknown or none").
- S11 test (step 4): drives `runConductorCli` through the public `open`, `wave-done` and `wave-done --pr-confirmed` commands, with the resolution scripted through the harness `prHost` stand-in, as S5 does. It asserts no line holds `prHost not set` or `--pr-host=unknown` on all three commands, the exact `out.pr-unverifiable` line with `pull-request host unknown (origin gitlab.example.com)`, the kept-open integrator and exit 1, the close and next-wave open with exit 0 after `--pr-confirmed`, and that neither `gh` nor `az` ran. Every assertion would fail on a wrong outcome.
- Negative control: in a detached worktree outside this one at b08ee6c8 (S11 test, pre-fix build), `E490 S11` fails and prints `prHost not set — detected unknown from origin (gitlab.example.com); run agc init --pr-host=unknown to record it`, while S7 passes. On HEAD it passes. The worktree was removed afterwards.
- Step 4a: the S11 `Verification:` line names `test/e490-wave-done-host.test.mjs — E490 S11: …`; a test with that exact title exists and checks that scenario. The title has no double quote.
- Ticket shape: S11 carries Given/When/Then/And, a `Verification: test …` line and an `Added:` line; `node scripts/check-tickets.mjs docs/tickets/E490.md` reports 11 scenarios, 0 problems.

## Quality
No findings. The JSDoc on `hostLookup` gives the reason in one generic sentence (5d: no ticket chatter, no sensitive detail). `qa_reports/tests_e490-wave-done-host.md` records the S11 interface choice and its round-1 red reason. The round-1 optional note (sharing the manifest read between `preFetchTarget` and `openTargetBranch`) still stands as optional.

## Architecture
No architecture spec. The spec's Design constraint 7 now records the detected-host rule, which matches the code. `tools/pr-host.ts` is still imported unchanged.

## Security
No findings. No new input or spawn. The diff adds no full Azure DevOps `https://` URL and no absolute local path (grepped). `node --test test/e234-hygiene-scan.test.mjs` passes 20/20.

## Performance
No findings. One extra string comparison per host resolution.

## Verdict
APPROVED — the one round-1 required finding is fixed with a minimal condition, proven by S11 (red before the fix, green after), and every scenario S1–S9 and S11 holds.

Recommended / optional notes (report-only):
- optional — share the manifest read between `preFetchTarget` and `openTargetBranch` (carried from round 1).
