# Tests — e610-post-split-wording (qa-engineer)

Ticket `docs/tickets/E610.md`; spec `specs/e610-post-split-wording.md`. Tasks T-E610-01, T-E610-05..11.
Test-file placement: brief's `Test-file placement` line (new `test/e610-post-split-wording.test.mjs`, pre-authorized).

## Scenario → Test Map

| scenario | test file | test name |
|---|---|---|
| S1 | test/e610-post-split-wording.test.mjs | S1 — The core Constitution names the right tools, labels and paths |
| S2 | test/e610-post-split-wording.test.mjs | S2 — The chain-only §3.1 lines name agc's files and no lite writer |
| S3 | test/e610-post-split-wording.test.mjs | S3 — The design-armed Constitution names the judge and the design file |
| S4 | test/e610-post-split-wording.test.mjs | S4 — §7 treats a ticket's design file as fetched |
| S5 | test/e610-post-split-wording.test.mjs | S5 — A design source without a design file skips the Feature-Scope Gate |
| S6 | test/e610-post-split-wording.test.mjs | S6 — coordinator-lite routes visual work by the design file |
| S7 | test/e610-post-split-wording.test.mjs | S7 — The rationale matches the rules |
| S8 | — (command scenario; the judge runs the ticket's Verification command) | — |
| S9 | — (command scenario: `node scripts/test-lock.mjs -- npm test`) | — |

## Open Interface Details

- S1/S4 "each of the four modes, raw and with both strips": read as the 8 `buildPromptForRole` builds
  (lite/chain × design/non-design × fullDetail on/off: both strips / origin strip only), both SessionStart hook
  outputs, and the raw 15-fragment concatenation (no strip) — the same set `test/e449-verify-before-asserting.test.mjs` uses.
- S6 "holds no Figma": asserted on the visual scope-creep example line (the scenario's subject), in both the
  design and non-design teamwork-lite builds.
- S8: no automated test. `scripts/check-doc-reads.mjs` (E522/E538) forbids a test reading a repository document,
  and `specs/fanout-e594-e596.md` is one; S8 stays a `command` scenario for the judge.

## Golden regeneration (T-E610-05..07) and measured caps (T-E610-08)

- ONE run (R5): scratch copy of the worktree (rsync, no `.git`, `node_modules` symlinked) under the session
  scratchpad; the unedited copy first reproduced all 12 committed goldens byte-identically; then the ticket's
  replacement texts (changes 1–10, 12) were applied by an exact-match script (each match count asserted, line counts
  asserted unchanged), `npm run build && node scripts/capture-constitution-golden.mjs` ran once, and the 12 files
  were copied in.
- Every regenerated golden differs only in the lines the ticket's Test impact names (line counts unchanged):
  lite goldens — const-01 Terse, const-05 (Test strategy, Pre-flight, Escalation), const-15 (Dependency audit,
  Integrator grant/namespace, Tool-internal ops, External-reference) plus const-02/const-04 lines on design;
  full goldens — those plus const-08 (Cut-Approval Gate, Auto-Tier, Local knowledge files) and on design const-11
  line 7; hooks/monolith — the full design set; skill-coordinator-monolith — coord-01 FSG paragraph, coord-03
  External-refs row, coord-05 context line, coord-07 step 4.
- Caps measured from the same scratch build (zero headroom): lean 6257→6485, design-arm 9438→9624, teamwork
  19725→20001, non-design 7781→7935. `feature-scope-gate` AC5 section stays ≤ 550 → no change to that file.

## Re-pins (T-E610-08..11)

- `test/context-budget.test.mjs`: four caps + E610 history lines; Design-baseline scope sentinel.
- `test/e178a-integrator-role.test.mjs`: namespace sentence (change 4), Tool-internal ops (change 3).
- `test/e425-stop-ticket-batch.test.mjs`: CUT_LINE (changes 3, 5), External-refs row (change 8b).
- `test/e428-tracker-mirror.test.mjs`: coord-01 base sha (change 9).
- `test/e447-served-text.test.mjs`: C-C08K (change 3).
- `test/e449-verify-before-asserting.test.mjs`: §7 External-reference lines (change 8a).
- `test/e492-stage6-any-host.test.mjs`, `test/e516-spec-workshop-git-grant.test.mjs`: namespace swap-back (change 4).
- No change needed: `test/e297-main-protected-sop.test.mjs` (pins only the sentence opening),
  `test/feature-scope-gate.test.mjs` (cap does not move), `test/e604-*`, `test/e611-*`, `test/e612-*`,
  `test/e613-*`, `test/e615-*` (none fails on the post-change scratch build).
- `test/e517-coord-batch-stop-lease.test.mjs` (outside allowed paths) needs no edit: it reads the teamwork cap
  from context-budget and goes green with the moved cap; listed in the manifest as red-before-build.

## Verification

- Scratch (ticket content applied + all test changes): full suite 5240 tests, 8 failures, all environmental to a
  git-less copy (`git ls-files` / tracked-doc checks: e178a AC16, e522 S1–S3/S6, e538 S1–S2, release-staging
  Partition); each passes in the worktree run.
- Worktree (pre-build): 34 red, exactly the manifest; everything else green.

## Red Reasons

- compose-equivalence ×11, skill-manifest t-golden-byte-identity, e573 S1: goldens hold the post-change text; content/ not yet edited.
- context-budget AC-P2-3: sentinel names "the design file and its exported baseline images"; const-02 still says "the canonical design".
- e178a AC6 / AC8: const-15 still has `git switch main` / `gh pr create` in the namespace and no "agc's" before `docs/lane-protocol.md`.
- e425 AC2 / AC3: const-08 Cut-Approval line still lists lite and cites the bare rationale path; coord-03 row lacks the design-file clause.
- e428 AC9 / AC12: coord-01 lacks change 9's sentence, so its Copy-stripped sha differs.
- e447 AC11: const-08 still reads "(`docs/config.md`)".
- e449 AC5: §7 External-reference line lacks change 8's sentences.
- e492 S4 / S7: swap-back expects change 4's shared commands on const-15 line 15.
- e516 S1: same; e516 S5 / e517 S3: caps now exceed the pre-change measure (zero headroom).
- e610 S1–S7: the content changes are not built yet.
