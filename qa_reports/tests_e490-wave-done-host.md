# Tests — e490-wave-done-host (T-E490-01)

Ticket: `docs/tickets/E490.md`. Spec: `specs/e490-wave-done-host.md` (Design constraints 1–9, binding).

## Placement

Brief's `Test-file placement` line acted on: one new file, `test/e490-wave-done-host.test.mjs` (creation pre-authorized),
plus the named re-pins. No existing test file covers the host-aware wave-done, so the new file holds S1–S8.
Re-pinned (owned set): `test/fixtures/e466/harness.mjs` (`USAGE` + the `prHost` stand-in),
`test/fixtures/e466/skill-conductor.expected.md` (lines 14 and 17), `test/e465-config.test.mjs` (`WAVEDONE_SECTION`
pr-open bullet). `test/e466-wave-done.test.mjs` and `test/e466-prompt.test.mjs` were not edited (the first stays
green; the second goes red only through the SOP fixture it reads, which is the intended re-pin).

## Scenario → Test Map

All in `test/e490-wave-done-host.test.mjs`:

| scenario | test name |
|---|---|
| S1 | E490 S1: host github from the config key and a gh reporting MERGED close the integrator and open the next wave as before, and az never runs |
| S2 | E490 S2: a gh that exits 1 with gh: not logged in prints the unverifiable line with that reason, replies nothing, keeps the integrator open and exits 1 |
| S3 | E490 S3: wave-done --pr-confirmed takes the pull-request fact as met and still checks the handoff fact; without it an unverifiable state and a failing handoff reply naming only the handoff fact |
| S4 | E490 S4: host azure-devops reads the state with az; completed closes the integrator, active and abandoned keep it open naming OPEN and CLOSED, and gh never runs |
| S5 | E490 S5: a failing az, and then host unknown with origin gitlab.example.com, each print the unverifiable line, send no reply, and the unknown host runs neither gh nor az |
| S6 | E490 S6: with host none, open --record and open --manifest --wave 2 each exit 1 with the no-remote refusal, open no window, fetch nothing and write no state |
| S7 | E490 S7: with no prHost key and an origin on dev.azure.com, wave-done prints hint.not-set once, even when it opens the next wave |
| S8 | E490 S8: the conductor SOP ends line 14 with sop.no-remote and line 17 with sop.unverifiable in 41 lines, and docs/config.md holds docs.conductor and docs.later-wave |
| S11 (Added during build, review round 1) | E490 S11: with no prHost key and an origin host gitlab.example.com read as unknown, open and wave-done never print hint.not-set, and wave-done still prints the unverifiable line naming that host |
| S9 | command scenario, no test: `node --test test/e466-wave-done.test.mjs test/e466-rotation.test.mjs test/e466-window-state.test.mjs test/e466-prompt.test.mjs test/e474-question-relay.test.mjs test/e476-origin-main-reads.test.mjs test/e465-config.test.mjs` (the judge runs it) |
| S10 | device-or-person, no test: one wave-done against a merged pull request on the adopting Azure DevOps repository |

How the tests drive the code: `runConductorCli` over the shared e466 stand-ins. Where a scenario names a stubbed
`gh` / `az`, the REAL `prState` of `createConductorHostDeps()` runs, with stub executables named `gh` and `az`
first on `PATH` (each logs its argv), so "never run" and the exact `az` argv are checked against what was spawned.
Where a scenario names a host from the config key (S1–S4, S5a) or no remote (S6), the REAL `prHost` seam runs over
the temp primary. S5's unknown host (`gitlab.example.com`) and S7's origin host (`dev.azure.com`) are scripted
through the harness `prHost` stand-in (a harness origin is a local bare repository; constraint 7 says a stubbed
resolution with `source: "origin"` exercises the hint). Azure DevOps appears by host name only.

## Open Interface Details

- **Streams.** `out.pr-unverifiable` → standard error (an exit-1 line; `runConductorCli`'s rule "exit-1 lines go to
  deps.err", like `out.unmet`). `out.pr-confirmed` → standard output (a progress line, like `closed integrator`).
  `hint.not-set` → standard error (an advisory, like the launcher's `waveDoneAt` advisory `waveDoneInvalid`).
  `out.refused-no-remote` → standard error wrapped as `conductor: refused — <text>`, like every other `open` refusal.
- **`<record>` in `out.refused-no-remote`.** `open --record`: the record's primary-relative key (the same form the
  `fan-out <record>` line sends). `open --manifest` with no run recorded: the literal placeholder `<record>`, for the
  human to fill in. (S6 pins both; a recorded run's record would be the natural value when one exists, not pinned.)
- **`parseConductorArgv` shape.** `["wave-done", "--pr-confirmed"]` → `{ cmd: "wave-done", prConfirmed: true }`;
  `["wave-done"]` stays exactly `{ cmd: "wave-done" }`; the flag twice, `--pr-confirmed=yes`, or any other extra
  argument → `undefined` (usage, exit 2).
- **`prState` host argument.** Position not pinned: the tests forward every argument the conductor passes to the real
  seam unchanged, so the conductor and the real seam only need to agree with each other. The harness stand-in
  accepts a third `host` argument and records it.
- **Harness `prHost` stand-in.** Default `{ host: "github", source: "config" }`, scriptable as `answers.prHost`;
  records in `calls.prHost` only (no timeline entry, no output), per constraint 2.
- **Hint only for a detected host** (review round 1, S11). `hint.not-set` prints only when the origin resolution names
  `github` or `azure-devops`; for `unknown` no line holds `prHost not set` or `--pr-host=unknown`, on `open`, on
  `wave-done` and on the open chained by `wave-done --pr-confirmed`. The unknown host reaches the human through
  `out.pr-unverifiable` only. S11 scripts the resolution through the harness `prHost` stand-in, as S5 does.
- **Hint count.** S7 asserts exactly one hint line per CLI command: once for `open`, once for a `wave-done` that also
  opens the next wave. No hint when the resolution has no `originHost` (no text `undefined`).

## Red Reasons

- S1 — `deps.prHost` real seam not built (`createConductorHostDeps().prHost` undefined).
- S2 — no `out.pr-unverifiable` line; a failing `gh` still becomes a `pull request #42 is unknown` fact.
- S3 — `parseConductorArgv(["wave-done", "--pr-confirmed"])` returns `undefined`; `CONDUCTOR_USAGE` lacks `[--pr-confirmed]`.
- S4 — real `prHost` not built; `prState` has no `az` path.
- S5 — `prState` runs `gh` regardless of host, so the `az` failure is never seen (exit 0).
- S6 — `open` has no host check (real `prHost` not built).
- S7 — no `hint.not-set` line printed.
- S11 — `open` (and `wave-done`) print `hint.not-set` for host `unknown`, naming `agc init --pr-host=unknown`; the hint is
  not limited to a detected host yet. The test's other assertions pass on the current build.
- S8 — `content/skill-conductor.md` lines 14/17 and `docs/config.md` not edited (T-E490-03).
- `test/e466-prompt.test.mjs` S2 — re-pinned SOP fixture lines 14/17; the SOP file not edited yet.
- `test/e465-config.test.mjs` S7 (docs/config.md waveDoneAt section) — re-pinned `docs.later-wave`; the doc not edited yet.
- `test/e466-window-state.test.mjs` S3 and `test/e488-conductor-target.test.mjs` E488 S3 (not edited; outside the owned
  set) — they check the printed usage with `includes(USAGE)`; the harness `USAGE` now names `wave-done [--pr-confirmed]`
  and `CONDUCTOR_USAGE` does not yet. Verified: with the old `USAGE` string and the new `prHost` stub, both suites are
  fully green, so the stub itself changes nothing.

## Forbidden / outside-owned suites on unchanged source

`node --test` over e466-wave-done, e466-rotation, e466-window-state, e474-question-relay, e476-origin-main-reads,
e485-skip-done-waves, e488-conductor-target, e488-read-location, e488-sop-reads, e488-wave-done-target,
e493-launcher-precheck: with the harness `USAGE` temporarily reverted, 36/36 pass (the `prHost` stub is inert).
With the re-pinned `USAGE`: only the two usage tests above are red (listed in the manifest). e489-pr-host and
e466-integrator-sop pass.

## CI runnability

Headless: temp git repos under `os.tmpdir()`, `/bin/sh` stub executables, no iTerm2, `gh`, `az` or network.
PATH is changed only inside each awaited CLI call and restored in `finally`.
