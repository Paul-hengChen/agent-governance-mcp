# Review — T-E492-01

covers: T-E492-01, T-E492-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- E492 makes nine in-place Copy edits: eight in `content/skill-integrator.md` (lines 30, 107, 211, 212, 231; `git diff --numstat 0b7febbf HEAD` = `5 5`; still 269 lines) and one in `content/const-15-core-tail.md` line 15 (`1 1`; still 56 lines). Stage 6 now starts from `agc pr-host`, arms auto-merge only under `merged` with `prAutoMerge` `true` or the human's yes, and lists the `azure-devops` commands. The watch, step 4, the Work overview row and both grants follow.
- qa-engineer (T-E492-01, a9469152 / 4a43bcd7) wrote `test/e492-stage6-any-host.test.mjs` (S1–S4, S7) and the S5 / R37 re-pins. sr-engineer (T-E492-02, 4cbf6cfd) touched only the two content files. The coordinator (2dc5bc90) touched only the spec, escaping one table pipe.
- Scope: every changed file since the cut 7bccaf69 is in the ticket's allowed paths or is lane bookkeeping (`.current/e486/**`, `qa_reports/*`, the ticket's `Verification:` lines, the spec). No file under `test/e486-*`, `test/e495-*` or `test/e497-*` changed (`git diff --stat 7bccaf69 HEAD`).
- Builder != judge: the tests, the content edit and this verdict each came from a separate Task dispatch (qa-engineer, sr-engineer, code-reviewer). All three run on opus per the dispatch pins, so a same-model bias is possible. I offset it by checking everything with my own scripts, not the builders' claims.
- I did not use sr-engineer's suite claim. My own run on the clean committed tree 66760d93: 5168 tests, 5166 pass, 0 fail, 2 skipped, exit 0.
- Verdict: APPROVED. S6 is device-or-person, so the ticket stops at `stopped — awaiting manual verification`.

## AC Completeness
Ticket: docs/tickets/E492.md (the spec's Acceptance Criteria point to it).
S1 — implemented — content/skill-integrator.md:211 (host-first, merged-armed, auto-merge, then hosts; 269 lines)
S2 — implemented — content/skill-integrator.md:211 (pr-open: only the existing `do not run`; `prAutoMerge` `false`: "arm nothing"; the host list adds `--auto-complete true` "only where the rules above arm auto-merge")
S3 — implemented — content/skill-integrator.md:107 (watch-host), :231 (grant), :212 (armed-trigger), :30 (overview)
S4 — implemented — content/const-15-core-tail.md:15 (const.grant; the two-namespace sentence is unchanged)
S5 — implemented — full suite exits 0 (see Correctness)
S6 — device-or-person — not run here; listed for manual verification (a real `azure-devops` wave on the adopting repository)
S7 — implemented — content/skill-integrator.md:211 names `gh pr merge --auto --merge` (github) and `az repos pr update --id <n> --auto-complete true` (azure-devops); const-15:15 grants both

## Correctness
No findings.
- **Copy audit (5a), checked by an independent script.** The script reads `sop.auto-merge` and `sop.hosts` straight from the ticket's blockquotes and the other seven strings from the ticket's inline Copy. It applies all nine to the 0b7febbf files (byte-identical to the cut 7bccaf69 for both content files), each anchor asserted to occur once. The result is byte-identical to HEAD's `content/skill-integrator.md` and `content/const-15-core-tail.md`. So every string is at its exact anchor, each occurs once, and every other byte of both files is unchanged.
  - The const-15 two-namespace sentence is unchanged.
  - The added text has no bare ticket id and no repo-only path. The only paths on the edited lines (`<agc install>/scripts/…`, `docs/lane-protocol.md`) were already there at base.
- **S2 / S7 semantics** (read by hand):
  - Under `pr-open`, the only auto-merge command named is the existing prohibition.
  - `prAutoMerge` `false` arms nothing.
  - `--auto-complete true` appears only in two clauses, each conditioned on "the rules above arm auto-merge" or "where those rules arm it after the question".
  - The arming commands, `gh pr merge --auto --merge` and `az repos pr update --id <n> --auto-complete true`, are both named in the const-15 integrator grant and in the SOP's Git operations grant.
- **Re-pins (the integrator's standing instruction), checked by script on `git diff -U0 7bccaf69 HEAD`.** For every removed/added literal pair, the old value with E492's Copy transforms applied equals the new value exactly. Every other added line is a one-line `Re-pinned by E492 (...)` history comment. No assertion call or message changed.
  - R37: e491 `BEFORE_OVERVIEW6` (sop.overview only); e491 S2 step-3 `startsWith` prefix (sop.host-first after `3. ` only); e494 `BEFORE_PREFIX` (sop.watch-host only); e496 `BEFORE_STEP3` (the four step-3 strings only); e496 S1 locator (sop.host-first after `3. ` only, same `.filter`/`startsWith` call and message).
  - S5: e472 `NEW_STEP3`, the step3Line locator and the S1 `startsWith` / `includes` literals; e178a AC6 grant literal (const.grant only); e443b `COPY.launcher` (sop.watch-host only); the e466 fixture line and the S8 watch literal (sop.watch-host only).
  - e428 sha: recomputed. The 0b7febbf integrator file with C-IN1 removed hashes to `8b3964eb…aefd6af1` (the old pin), and HEAD's to `12e751ce…3dcd067` (the new pin). Since HEAD = base + E492's Copy only, the sha delta is exactly E492's.
  - Budget caps: measured on scratch copies whose content files are the base and HEAD versions.

    | measure | base | HEAD | change |
    |---|---|---|---|
    | lean | 6082 | 6111 | +29 |
    | stripped | 9548 | 9577 | +29 |
    | bundle | 20013 | 20042 | +29 |
    | nonDesign | 7636 | 7665 | +29 |

    Each base value is the old cap and each HEAD value is the new cap.
  - Goldens: I regenerated all 12 with `scripts/capture-constitution-golden.mjs` in a `git archive HEAD` copy outside the worktree and replaced the install root with `<AGC_INSTALL_ROOT>`. `diff -r` against `test/fixtures/compose-golden/` is empty. The 11 changed goldens each differ from the cut only by the const.grant insertion. No absolute path in any golden or in the e466 fixture.
- **Tests (step 4 / 4a).**
  - Each of S1–S4 and S7 has a test in `test/e492-stage6-any-host.test.mjs` whose title equals the ticket's `Verification:` title exactly (no `"`, no `&`).
  - S1, S2 and S7 read the composed `integrator` prompt; S3 and S4 compare whole lines with the frozen 0b7febbf lines (my check confirms they match the base file).
- **Negative control.** In a `git archive HEAD` copy outside the worktree I applied 14 mutations; every one turned the e492 file red (exit 1), and restoring turned it green.

  | mutation | red tests |
  |---|---|
  | host-first removed | S1 |
  | merged-armed reverted | S1, S7 |
  | sop.hosts removed | S1, S2, S7 |
  | sop.auto-merge removed | S1, S2 |
  | hosts before auto-merge | S1, S2 |
  | watch-host removed | S3 |
  | armed-trigger reverted | S3 |
  | overview reverted | S3 |
  | sop.grant removed | S3 |
  | const.grant reverted | S4, S7 |
  | `prAutoMerge` `false` given an arm command | S1, S2 |
  | pr-open given an `az` arm command | S1, S2 |
  | watch-host misplaced | S3 |
  | extra line (count 270) | S1 |

- **Full suite.** I ran `node scripts/test-lock.mjs -- npm test` on the clean committed tree 66760d93. I read the result from the log after the process exited, not from a notice: 5168 tests, 5166 pass, 0 fail, 2 skipped (e130 history-dependent ACs), EXIT=0.
  - `test/compose-equivalence.test.mjs` and `test/e469-install-path.test.mjs`: 19/19 pass.
  - `test/e234-hygiene-scan.test.mjs` on HEAD: 20/20 pass.
- **Manifest accounting.** All 30 entries are green; see the judge report.
  - The two `test/check-md-tables.test.mjs` entries (AC7, CQ-9) turned green at 2dc5bc90, the coordinator's spec table-pipe fix, not through T-E492-02. I confirmed this in tracked `git archive` copies: 2 fails at f2601be8, 0 at 2dc5bc90.
  - The other 28 turned green through T-E492-02 (4cbf6cfd).
- Coverage: the change is markdown content; no line-coverage tooling applies.

## Quality
No findings.
- The test file follows the lane's conventions: an `e<id>-<slug>` name, a FROZEN-literal header with a WHY, titles that start with the scenario id, and the `only`/`section` helpers used by e472/e496.
- The history comments are one line each and cite the spec and the Copy id.
- Comment check (5d): the comments the diff adds are the test header and the one-line re-pin history comments, each carrying a reason. No comment in content.

## Architecture
No architecture spec (the cut's decision: no architect hop). Layering is unchanged: in-place lines in two content files plus tests and fixtures; no tool, gate, schema or `dist/` change.

## Security
No findings.
- No new input crosses a trust boundary.
- The new granted commands are bounded: `az repos pr create` never with `--squash`, and `az repos pr update` only with `--auto-complete true`.
- The ruling that the integrator never changes the config is stated ("never change the config yourself").
- No secrets, URLs or absolute paths in the content, tests or evidence (grep: none).

## Performance
No findings. Text-only change; the budget increase is +29 ~tok per measured bundle, re-baselined at zero headroom.

## Verdict
APPROVED — all nine Copy strings are byte-exact at their anchors with nothing else changed, every re-pin differs only by E492's Copy, and the full suite is green with every manifest entry accounted for.
