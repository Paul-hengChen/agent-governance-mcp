# Review — T-E480-01

covers: T-E480-01, T-E480-02, T-E480-03, T-E480-04, T-E480-05, T-E480-06

## Round 1 — APPROVED — by code-reviewer

## Summary
- Adds three sourcing rules to `content/skill-spec-workshop.md`: sourced facts (step 4, S1), whole-output test impact (step 2 and short form, S2/S3), downstream checkers before approval (step 5, S5). Four lines changed in place; no line added or removed; six steps kept.
- Re-pins the four manifest-listed reader tests (context-budget AC21, e428 base sha, e445 BASE_SOP short form, e462 FROZEN_SW_SOP), each with a history comment; adds `test/e480-spec-workshop-sourcing.test.mjs`.
- Scope: diff `origin/main...HEAD` touches only E480 allowed paths plus lane bookkeeping (`.current/e480/**`, `qa_reports/`, `specs/e480-*`, `docs/tickets/E480.md` Verification lines).
- Full suite: 5083/5086 pass, 0 fail, 3 skipped (exit 0). Negative control: all 6 E480 tests fail against the base SOP.
- Verdict: APPROVED.

## AC Completeness
S1 — implemented — content/skill-spec-workshop.md step 4 (sw.s1.source after "The human may answer by number."; sw.s1.scope after the reopen sentence)
S2 — implemented — content/skill-spec-workshop.md step 2 (sw.s2.callers + sw.s2.run after the lookup sentence)
S3 — implemented — content/skill-spec-workshop.md `## Short form` first sentence = sw.short
S4 — implemented — full suite green; only the four Context-listed readers re-pinned (test/context-budget.test.mjs, test/e428-tracker-mirror.test.mjs, test/e445-spec-workshop-questioning.test.mjs, test/e462-stale-comments-wording.test.mjs)
S5 — implemented — content/skill-spec-workshop.md step 5, sw.s5.checkers directly before the closing accept-all sentence

## Correctness
Tests (step 4 / 4a):
- Every automatable scenario (S1, S2, S3, S5) has one test in test/e480-spec-workshop-sourcing.test.mjs whose full title matches the ticket's `Verification:` line byte for byte; S4 is the `npm test` command. Assertions read the composed `spec-workshop` prompt (public interface), check exact adjacency with the anchor sentences, single occurrence, and that step 4 / step 5 closing sentences are preserved. Not loose: negative control (base SOP, built test copy outside the worktree) fails all six E480 tests.
- Structural guard (six steps, heading order) and served-text scan (REPO_ONLY patterns from the e423 AC11 scan, bare ticket id, URL) cover the ticket Context constraints.
- Re-pins: each of the four files carries one history comment and changes only the pinned value (cap 1663→1946 + message; `BASE[SW_FILE].sha` e8f7…→918c…; BASE_SOP short-form line; FROZEN_SW_SOP step 2/4/5 + short-form lines). No other pre-existing test edited.
- Ticket `docs/tickets/E480.md`: only the four `Verification:` lines changed (`automated test` → named tests); `## Added during build` empty, none needed.

Implementation (step 5 / 5a copy audit): every Copy row (sw.s2.callers, sw.s2.run, sw.s1.source, sw.s1.scope, sw.s5.checkers, sw.short) is present verbatim at the spec's anchor, one space after it; anchors and the remaining short-form sentences unchanged. No unlisted user-facing string added.

Served-text rule: the new sentences name no repository-only path and no bare ticket id; the two checkers are named only as `<agc install>/scripts/…`, which compose resolves to the install root (S5 test asserts the placeholder is resolved).

No findings.

## Quality
- optional: test/e480-spec-workshop-sourcing.test.mjs:1 header comment is 10 lines (`agc check — comments` long-block, limit 7). Kept: it states the composed-prompt reading convention and the `<agc install>` stand-in rule a future maintainer needs; trimming is optional.
- `agc check — comments` high-ratio on test/context-budget.test.mjs is pre-existing; the one added line is the history comment the spec and E445/E428 precedent require. Kept.
- Re-pin comments in test files cite a spec path and ticket id; those are test files, not served text — fine.

## Architecture
No architecture spec for this feature (content-only change). Content is read at run time; `dist/` unchanged. Fits the additive SOP edit pattern of E445/E428.

## Security
No findings. Content and test text only; no input handling, no secrets, no new commands executed by the server.

## Performance
No findings. Served SOP grows +283 ~tok (1663→1946), re-baselined with a history comment as the budget test convention requires; no runtime code changed.

## Verdict
APPROVED — all five scenarios implemented verbatim per the spec's Copy, tests are sound and proven red without the build, the suite is green, and every changed file is in E480's allowed paths.
