# Review — T-E491-03

covers: T-E491-03, T-E491-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- `content/skill-integrator.md` changes 15 lines in place (`git diff --numstat` 15/15) and stays 269 lines. Line 94 (Stage 1 step 6) gains `sop.target-line` after one space, right after the branch-naming sentence. The 14 `sop.target-rule` lines (30, 64, 107, 155, 156, 168, 181, 182, 204, 211, 212, 213, 231, 262) now say `<target>` / `origin/<target>`, or "the target branch" in the two table rows. `git -c pull.rebase=false pull --ff-only` still occurs 4 times. The `## Stage 6 — `main` and teardown` heading and the `6. Bookkeeping, main, teardown` label are unchanged.
- `content/const-15-core-tail.md` line 14 now holds `const.pull`; nothing else in the file changed (numstat 1/1).
- New `test/e491-target-branch.test.mjs` covers S1–S6. Re-pins 1–10 each carry a one-line history comment naming E491. The 11 compose goldens are regenerated, and the four budget caps are raised by the measured amounts (+8, +7, +8, +7), each with a history line.
- Scope: E491's own commits since the E495 PASS at 81de75cd: bookkeeping 0b1e1dcd, 3fa7776a, 55e726a2; spec-workshop ticket edit 05a00acf (human-ruled R36/R37); qa b4e94b60 + 4669625c; sr ed8f3ab5 + e2deb493. Every changed path is in the ticket's allowed paths or is lane bookkeeping (`.current/e486/`, `specs/`, `qa_reports/`, `docs/tickets/`). No `tools/`, `gates/`, `prompts/` or `dist/` change.
- Verdict: APPROVED.

## AC Completeness
AC (S1) — implemented — content/skill-integrator.md:94 (`sop.target-line` once, directly after `Branch naming …`; the rest of the line is byte-identical, so it still ends with E495's wave and dependency sentences)
AC (S2) — implemented — content/skill-integrator.md:181, 211, 212, 213 (Stage 5b step 1 starts as `sop.target-rule` says; Stage 6 steps 3–5 use `<target>`; the only `main` left is `main` when it has none)
AC (S3) — implemented — content/skill-integrator.md:30, 64, 155, 156, 168, 182, 204, 262 (`fanout.mjs check <manifest> <lane>` has no `--base`; the Stage 6 intro starts `` `<target>` moves only by pull request merge, never by a push from this role. ``)
AC (S4) — implemented — content/skill-integrator.md:107, 231; pull command count 4
AC (S5) — implemented — content/const-15-core-tail.md:14
AC (S6) — implemented — 269 lines; Stage 6 heading unchanged
AC (S7) — implemented — full suite exit 0 on the clean committed tree (see Verdict and the judge report)

## Correctness
No findings.
- **Copy audit.** I extracted each string from `docs/tickets/E491.md` and matched it against the content files with a script.
  - `sop.target-line`: occurs once. `Branch naming … resolves from the branch. ` + `sop.target-line` is a substring of line 94. The word diff of line 94 shows only this insertion.
  - `sop.target-rule`: the three literal sub-rules (Stage 5b step 1 start, Stage 5b step 2, Stage 6 intro) each start their line (181, 182, 204). The word diff of all 15 lines shows only these swaps: `main` → `<target>`, `origin/main` → `origin/<target>`, `` `main` `` → "the target branch" in rows 30 and 64, and ` --base main` removed from 156. Each edit stays on its own line.
  - `const.pull`: matches byte for byte. The word diff of line 14 is only the inserted ` or the fan-out's target branch`.
- **Remaining `main` words** are on lines 30 (row label, kept by the ticket), 38 (*Permissions*), 94 (inside `sop.target-line`), 181 (no-target default), 202 (Stage 6 heading, kept) and 218 (`never local `main``). Lines 38 and 218 are not on the ticket's line list, and the cut lists them under "Not edited", so leaving them is correct for this ticket.
- **R37 re-pins (integrator-required check).** I parsed the old literal at 81de75cd and the new literal at HEAD as JSON strings and compared them with a script:
  - Re-pin 9, `test/e494-launcher-refusal.test.mjs` `BEFORE_PREFIX`: the new value equals the old value with only `` local `main` is pulled `` → `` local `<target>` is pulled `` (the phrase occurs once in the old value) — **true**. That is exactly E491's line-107 `sop.target-rule` edit and nothing else. The new value is a prefix of today's SOP line 107, and the old value was a prefix of line 107 before E491. Diff: one history comment line (naming R35) plus the literal swap; no assertion changed.
  - Re-pin 10, `test/e495-same-wave-deps.test.mjs` `BEFORE_STEP6`: the new value equals the old value with only `" " + sop.target-line` inserted right after the branch-naming sentence (the anchor occurs once in the old value) — **true**. That is exactly E491's `sop.target-line` Copy, with `sop.target-line` taken verbatim from the ticket. Diff: one history comment line (naming R36/R37) plus the literal swap; no assertion changed.
- **Other re-pins (1–8).** In e178a, e226, e295, e296, e297, e428, e443b, e466 (+ fixture) and e472, the only changed tokens are `main` → `<target>` (or the `const.pull` span, or the e428 `IN_FILE` sha), each with a one-line `Re-pinned by E491` comment. Assertion kinds and expected counts are unchanged. The e472 `OLD_STEP3` and e466 `OLD_SENTENCE` before-literals keep `main`, which is correct because they freeze pre-E472 and pre-E466 text.
- **Tests vs scenarios.** Every S1–S6 verification line names a test, and each title matches exactly one `test("…")` in `test/e491-target-branch.test.mjs`. Positive checks read the composed `integrator` prompt. Byte-identity, line-count and no-`main` checks read the content file. This split is justified because `<agc install>` expands to a checkout path that could contain `main`.
  - Negative control: in a `git archive` copy of b4e94b60 (tests in, content not yet edited) outside the worktree, S1–S5 fail and S6 passes.
  - S6 is a shape guard that passes before the change. It is adequate: it is the only S6 assertion the ticket asks for (269 lines, heading unchanged), and the e410 / e473 / e474 / e430 line-count pins back it up across the suite.
  - S2 checks for no `main` in Stage 5b step 1 (outside the no-target default) and in Stage 6 steps 3–5. S3 checks rows 30 and 64 by full-line equality against the frozen old rows. The e428 `IN_FILE` sha pins the whole file, so a stray `main` left on line 231 would still turn that test red.
- **Goldens.** All 11 `test/fixtures/compose-golden/*` files change by exactly one token run, ` or the fan-out's target branch`, and add no absolute path. `test/compose-equivalence.test.mjs` and `test/e469-install-path.test.mjs` pass in the full suite.
- **Budget caps.** AC2 lean 6074 → 6082 (+8); AC8 design-arm 9541 → 9548 (+7); AC8 teamwork bundle 20005 → 20013 (+8); AC8 non-design 7629 → 7636 (+7). The design-only saving stays 1912. Each cap carries a one-line `E491 re-baseline` history comment, and the suite passes at those exact caps (zero headroom).

## Quality
- optional: `test/e491-target-branch.test.mjs` S4 checks two of the four `<target>` spans on line 231 by name (`pull --ff-only` on `<target>`, `switch <target>` … `(6-5)`) plus `` `<target>` itself is never pushed ``. The `merge --no-ff <target>` span is covered only indirectly, by the e428 whole-file sha. This meets the scenario's wording; it is noted for completeness only.
- Comment check (5d): the added comments are one-line `Re-pinned by E491 …` history lines and the `E491 re-baseline` cap lines, which follow the convention of the surrounding entries. The e491 test header keeps a WHY block like the lane's other ticket tests (e494, e495). No comments were added to `content/**`.

## Architecture
No architecture spec (no architect hop, per the cut). Content-only change: no tool, gate, schema or `dist/` change. E487 already parses `target:` and makes `fanout.mjs check` default to it when `--base` is absent, which the `--base`-free out-of-bounds row relies on.

## Security
No findings. Portability of `content/**`: the inserted spans add no repo-only path, no bare ticket id and no absolute path. The only id or path tokens on the changed lines were there before (`(E177a)` origin fence, `docs/lane-protocol.md`, `specs/fanout-*.md`). A scan of the added lines in tests, spec and evidence finds no absolute path. `npx tsc --noEmit` exits 0.

## Performance
No findings. Text-only change. The prompt budget grows by +7 or +8 ~tok per arm, as measured and recorded in the caps.

## Verdict
APPROVED — every Copy string is byte-identical to the ticket and every edit stays on its own line. The two R37 re-pins differ from their old values by exactly E491's Copy change. S1–S5 fail without the change and pass with it, and the full suite passes on the clean committed tree.
