# Review — T-E516-01

covers: T-E516-01, T-E516-02a, T-E516-02b, T-E516-03, T-E516-04

## Round 1 — APPROVED — by code-reviewer

## Summary
- Two content edits: const-15 section 6 namespace sentence gains the `spec-workshop` docs/* clause (T-E516-03); the spec-workshop SOP's last Outputs bullet names the commit, docs/* branch, pull-request and auto-merge steps (T-E516-04). Both are byte-identical to the ticket's *Copy / Strings* (checked programmatically: line 15 ends with the clause, exactly once; line 34 === the ticket string).
- Tests: one new file with one test per scenario S1–S5 (T-E516-01); five reader re-pins (T-E516-02a); 11 regenerated goldens and five cap re-baselines (T-E516-02b). T-E516-02 is voided (split into 02a/02b).
- Full suite independently re-run on the clean tree at e5f10fd1: 5233 tests, 5230 pass, 0 fail, 3 skipped (history- and git-version-dependent skips, unrelated).
- Verdict: APPROVED.

## AC Completeness
Spec AC section is `Ticket: docs/tickets/E516.md`, scenarios S1–S5:
S1 — implemented — content/const-15-core-tail.md:15; test/e516-spec-workshop-git-grant.test.mjs (S1)
S2 — implemented — test/fixtures/compose-golden/* (11 files); test/e516-spec-workshop-git-grant.test.mjs (S2) + test/compose-equivalence.test.mjs
S3 — implemented — content/skill-spec-workshop.md:34; test/e516-spec-workshop-git-grant.test.mjs (S3)
S4 — implemented — served via buildPromptForRole; test/e516-spec-workshop-git-grant.test.mjs (S4)
S5 — implemented — test/context-budget.test.mjs (five caps); test/e516-spec-workshop-git-grant.test.mjs (S5)

## Correctness
No required findings.
- Copy audit: both strings byte-exact against docs/tickets/E516.md (scripted compare, not eyeballed). Word-diff of the content files shows only the clause insertion and the bullet rewrite.
- Goldens: `git diff --word-diff` over all 11 goldens shows the clause as the only change (11 identical insertions, 1/1 numstat each); `skill-coordinator-monolith.txt` untouched. The `<AGC_INSTALL_ROOT>` stand-in is preserved where base had it; no added line anywhere in the diff contains an absolute local path.
- Caps: exactly the five named caps changed (AC2 lean 6127, AC21 spec-workshop 2352, AC8 design-arm 9594, AC8 teamwork 20058, AC8 non-design 7682); every other hunk in context-budget is a title or comment line of those same five tests. Zero headroom is enforced by S5's equality check, which passes.
- e428 hash re-pin: the SW_FILE sha is taken over the new-line-34 base, and AC1 / AC12 of e428 are green; the AC12 added-text scan accepts it.
- e492 S4 re-pin swaps the E516 clause back before comparing with its frozen line, so it still checks only what E492 changed; the swap asserts the clause occurs once.
- Named tests (step 4a): all five `Verification:` titles match a test of exactly that title in test/e516-spec-workshop-git-grant.test.mjs, and each asserts its scenario. `check-tickets` reports ok, 5 scenarios.
- Test hygiene: the new file pins no line number, whole-file or golden hash, or cap value (S5 reads each cap from its assertion and requires cap === re-measure, so later re-baselines by e514/e499 keep it green). S1 freezes only the namespace line found by anchor; e514's ticket adds a new top-level bullet before *Information hygiene*, not on that line. S3 freezes only the Outputs section; no later lane in specs/fanout-merged-waves.md owns content/skill-spec-workshop.md.
- recommended: S2 asserts that the clause is present and the old ending absent in each golden, but not that the clause is the *only* change from base; byte equality to composition is carried by compose-equivalence, and I verified the "only by the clause" part by diff. This is acceptable because pinning pre-ticket goldens would freeze full goldens, which the lane brief forbids.
- Negative control: the expected-red manifest (22 entries) records all five S-tests red on base; all 22 are green now, with no red off the manifest.

## Quality
- optional: `agc check — comments` flags test/e516-spec-workshop-git-grant.test.mjs:1 (10-line header block, limit 7). Kept: it states WHY the file avoids line, hash and cap pins (later lanes edit these files). That is a resident-test contract a future editor needs.
- The context-budget.test.mjs high-ratio warning and its :656 long-block were already there before this branch. This diff adds one cap-history line per moved cap, which is the file's established convention. Kept.
- Naming and structure match the neighbouring re-pins (E492, E497 comment form).

## Architecture
No architecture spec for this feature. The edits stay in content/** and tests, so layering is unchanged. Every touched file is in the e516 owned set of specs/fanout-merged-waves.md, except docs/tickets/E516.md. That file's edit is limited to the five `Verification:` lines (lane bookkeeping the brief allows). test/e297-main-protected-sop.test.mjs was not edited and stays green.

## Security
No findings. Every added content line follows Constitution section 6 information hygiene: no URL, absolute path, bare ticket id, gate code or vendor name; e428 AC12 and the S4 served-text scan both pass. The grant stays bounded: `docs/*` only, same commands as the coordinator, `gh` only, and a human ask on any other branch or host or when auto-merge is unavailable.

## Performance
No findings. Prompt-size growth is measured and capped (+16/+17 ~tok constitution, +180 ~tok spec-workshop SOP). S5 spawns one child `node --test` run of context-budget, a bounded one-off.

## Verdict
APPROVED. Both content edits are byte-exact to the ticket and all five scenarios are tested and green. The suite is clean (5230/5233, 0 fail).
