# Judge report — T-E516-01

covers: T-E516-01, T-E516-02a, T-E516-02b, T-E516-03, T-E516-04

## Round 1 — PASS — by code-reviewer

## Expected-Red Diff

Manifest: qa_reports/expected-red_e516-spec-workshop-git-grant.txt (22 entries). Suite: `node scripts/test-lock.mjs -- npm test` at e5f10fd1, 5233 tests, 5230 pass, 0 fail, 3 skipped.

- test/e516-spec-workshop-git-grant.test.mjs S1–S5 (5) — scenario tests, now green, built.
- test/compose-equivalence.test.mjs (11 goldens) — regenerated goldens, now green with the const-15 clause built.
- test/e178a-integrator-role.test.mjs AC6 — reader re-pin, now green.
- test/e492-stage6-any-host.test.mjs S4 — reader re-pin, now green.
- test/e428-tracker-mirror.test.mjs AC1, AC12 — reader and hash re-pin, now green.
- test/e445-spec-workshop-questioning.test.mjs AC10 — reader re-pin, now green.
- test/e462-stale-comments-wording.test.mjs AC6 — reader re-pin, now green.
- Actual reds off the manifest: none (0 fail).
- Skips (3): two history-dependent e130 checks (commit not in this history) and one git-version check for partial clones; all predate this branch and are unrelated.

## AC Execution Log

- S1 — test test/e516-spec-workshop-git-grant.test.mjs — S1: Section 6 grants spec-workshop the docs namespace — the namespace line holds const.sw-namespace once, after the shared commands, and is otherwise unchanged — ok — pass
- S2 — test test/e516-spec-workshop-git-grant.test.mjs — S2: Every composed constitution carries the new clause — each golden holding the namespace sentence carries const.sw-namespace once and the old ending nowhere; each composed mode does too — ok (plus the 11 compose-equivalence golden tests ok) — pass
- S3 — test test/e516-spec-workshop-git-grant.test.mjs — S3: The spec-workshop SOP names the commit, branch and pull-request steps — the last Outputs bullet is sop.sw-outputs-last and the rest of the section is unchanged — ok — pass
- S4 — test test/e516-spec-workshop-git-grant.test.mjs — S4: The served SOP stays safe for other workspaces — the spec-workshop prompt carries the new bullet and its SOP cites no bare ticket id, gate code or repository-only path — ok — pass
- S5 — test test/e516-spec-workshop-git-grant.test.mjs — S5: The context caps move by the measured amount only — the five caps this ticket moves equal their re-measured size (zero headroom) and the context-budget suite passes — ok — pass
## 2026-12-05T21:05:06.645Z — PASS — by code-reviewer

suite-result: 5230/5233 passed (server-recorded from qa_suite_result; command: node scripts/test-lock.mjs -- npm test)

E516 PASS. Both content edits are byte-exact to the ticket Copy / Strings (scripted compare). The 11 goldens differ from base only by the clause, and the AGC_INSTALL_ROOT stand-in is kept. Exactly the five named caps moved, with zero headroom enforced by S5. The e428 hash is re-pinned over the new base. The new test pins no line number, hash or cap. The ticket edit touches only Verification lines. All 22 expected-red entries are green, with no red off the manifest. S1-S5 each pass. Findings: one recommended (S2 checks the clause, not only-difference; I verified that by diff) and one optional (a 10-line test header comment, kept). No required findings.

