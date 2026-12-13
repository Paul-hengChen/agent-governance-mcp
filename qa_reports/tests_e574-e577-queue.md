# Tests: e574-e577-queue (ticket docs/tickets/E577.md, spec specs/e574-e577-queue.md)

Test-file placement: the dispatch brief's `Test-file placement` line (new `test/e577-launcher-request-queue.test.mjs`
pre-authorized; `test/e552-resume-ruled-ticket.test.mjs` S3a; `test/e550-rules-text.test.mjs`,
`test/e552-rules-text.test.mjs`). No other test file touched. The harness `test/fixtures/e443b/harness.mjs` is
imported, not edited.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e577-launcher-request-queue.test.mjs | S1: a --relaunch made while a run of the same manifest holds the lock exits 0 queued; the running run closes the old window and starts the relaunched session on its next poll, as a direct relaunch does |
| S1b | test/e577-launcher-request-queue.test.mjs | S1b: a queued --relaunch of a lane in an earlier wave than the run's current wave is polled until it reports, and the run does not exit before it settles |
| S2 | test/e577-launcher-request-queue.test.mjs | S2: a --resume-ruled made while a run of the same manifest holds the lock exits 0 queued; the running run starts the ruled session on its next poll |
| S3 | test/e577-launcher-request-queue.test.mjs | S3: a queued --relaunch that a direct invocation refuses is refused by the running run with the same reason line; no window opened, and the run keeps running |
| S4 | test/e577-launcher-request-queue.test.mjs | S4: a request queued before the run exits is handled before it exits and no request file is left — also when it is queued inside any seam call of the run's exit path, the final drain and lock release included |
| S5 | test/e577-launcher-request-queue.test.mjs | S5: with no run holding the lock (none, or a stale lock of this manifest whose pid is dead) --relaunch and --resume-ruled run directly as before — no queued line, no request file, the lock released at exit |
| S5b | test/e577-launcher-request-queue.test.mjs | S5b: a run holding the lock for another manifest, or an old-shape lock { pid, startedAt } with no manifest, refuses --relaunch and --resume-ruled with today's busy reason (exit 1) and writes no request |
| S6 | test/e552-rules-text.test.mjs | E577 S6: the integrator SOP's send-back and resume paragraphs each say a relaunch or resume made while another launcher run is active is queued for that run, and neither says to run it again once that run exits |
| S6 (pins moved) | test/e550-rules-text.test.mjs | S3: … (SOP literal → e577.sop-relaunch; statement + negative assertion added) |
| S6 (pins moved) | test/e552-rules-text.test.mjs | S4: … (SOP literal → e577.sop-resume; statement :62 → the new resume sentence) |
| S7 | command (code-reviewer runs it) | `! grep -q '等它結束再重跑' docs/lane-protocol.md`. Tests never read documents: the frozen lane-protocol literal in test/e552-rules-text.test.mjs S4 and its statement moved to e577.lp, plus a negative assertion on the frozen copy |
| E552 S3a (changes) | test/e552-resume-ruled-ticket.test.mjs | S3a: another launcher run holding the launch lock refuses the resume with the existing busy reason — no window opened or closed, nothing typed (title kept, see Findings) |

Extra (ticket context, no scenario): `E577 context: a plain run and a --close-finished run while a run of the same
manifest holds the lock stay refused busy and queue nothing` (test/e577-launcher-request-queue.test.mjs).

The ticket's `Verification: automated test` lines for S1, S1b, S2, S3, S4, S5, S5b, S6 now name these tests
(`node scripts/check-tickets.mjs docs/tickets/E577.md` → 0 problems).

## Open Interface Details

- **Lock field**: the lock JSON gains `manifest` = the absolute realpath of the run's manifest (what
  `resolveLaunchContext` gives as `manifestPath`), beside `pid` and `startedAt`. "Same manifest" = equal to the
  invocation's realpath. A lock without `manifest` = another manifest (R16). Reason: the spec leaves the field name to
  qa-engineer; `manifest` matches the manifest's own term in the launch state keys.
- **Request file**: tests do not fix its name or format. A request file is any file in the git common dir under an
  entry whose name begins `agc-lane-launch` other than `agc-lane-launch.json` (state) and `agc-lane-launch.lock`
  (lock); a directory of that prefix (e.g. a request folder) is searched recursively, so an empty folder left behind
  counts as "no request file". Reason: "beside the lock" (spec Build notes), format is the build's choice.
- **Queued line**: e577.queued on stdout (`deps.out`), the only line the queuing invocation prints; nothing on
  stderr; it opens no window and runs no feature start; it does not write the launch state; the live lock is
  byte-identical afterwards.
- **Refusal of a queued request**: the direct invocation's line `lane-launch: refused — <reason>`, printed once in the
  running run's output; stdout or stderr both accepted (spec says "in its own output").
- **When "next poll" is**: a request queued during poll sleep n is handled before poll sleep n+1 completes its hook
  (the test checks the relaunched window exists at hook n+1).
- **S4 race contract**: B is invoked inside A's k-th seam call (out, err, git, clock.now/sleep, isPidAlive, ancestry,
  featureStart, itermInstalled, every driver method) after A's lanes settled, for k = 1, 2, … until A finishes without
  reaching k. Per k: B exits 0; t1 is relaunched exactly once; if B printed the queued line A relaunched it, else B ran
  directly (A had released the lock); the relaunched lane is polled until it reports; no request file and no lock
  left. A synchronous seam starts B without awaiting — B runs synchronously up to its first await, so its lock check
  and request write land inside A's seam call. The only gap the test cannot reach is code with no seam call between
  A's final queue read and its lock release; the build must close that one by construction (spec Build notes).

## Red Reasons

- e577 S1, S1b, S2, S3, S4: the second invocation is refused with `REFUSED(BUSY(<pid A>))`, exit 1, instead of
  queued exit 0 (first failing assertion: `the second invocation exits 0`, expected 0 actual 1). Not a syntax or
  import error.
- e552 S3a: same — a lock recording this manifest is still refused busy (exit 1).
- e550-rules-text S3 / e552-rules-text S4: the moved SOP literal does not occur in content/skill-integrator.md yet
  (`0 !== 1`); content still says "run it again once that run exits".
- e552-rules-text E577 S6: the send-back paragraph does not contain e577.sop-relaunch yet.
- Checked green against the spec's text: with content/skill-integrator.md temporarily rewritten to e577.sop-relaunch /
  e577.sop-resume (restored after), all three rules-text tests pass.

Already green (behaviour exists, kept as guards): e577 S5 (direct runs, stale lock taken over), e577 S5b (another
manifest / old-shape lock busy — today every lock is busy), the E577 context test. Their red-turning risk is the build:
they pin that the queue is not over-applied.

## Findings for the integrator / judge (no stop; outside E577's allowed paths)

1. **E552 S3a's title**: `docs/tickets/E552.md:94` (done) names the S3a title in its Verification line and CI's
   `scripts/check-scenario-tests.mjs` matches titles exactly, so the title is kept verbatim although the body now pins
   the queued behaviour. Retitling needs an edit to `docs/tickets/E552.md`, which is outside E577's allowed paths.
2. **E552 S5's command conflicts with E577 S7**: `docs/tickets/E552.md:110` (done) is a command verification that
   requires the 裁決後重開 bullet to include `等它結束再重跑`; E577 S7 requires that text gone. After T-E577-03 that
   E552 command exits 1. `check-scenario-tests` checks only test-kind verifications, so CI is not affected, but a
   re-run of E552's commands would fail. Needs a ruling / an E552 ticket edit outside these allowed paths.

## CI Runnability

All tests run headlessly under `npm test` (fake driver, fake clock, temp git repos, temp host paths); no human input.
The S4 loop builds one temp fixture per seam point (a few dozen), ≈ a few seconds.
