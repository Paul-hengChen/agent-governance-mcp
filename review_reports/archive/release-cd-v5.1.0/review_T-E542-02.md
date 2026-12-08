# Review — T-E542-02

## Round 1 — APPROVED — by code-reviewer

covers: T-E542-01, T-E542-02

## Summary
- Four one-line doc edits in commit 7445d4cc (base 8936553e): `docs/lane-protocol-addendum.md:20` and `:31`, `docs/lane-protocol.md:25` and `:61`. The diff touches 4 lines, 2 in each file.
- Scope matches the ticket's allowed paths (`docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`) and the manifest row's cut. Only `.current/.config.json` is added (R5), and the refused-wave clause is now a pointer (R3). No other sentence of either document changed.
- All four ticket verification commands exit 0 at HEAD. The full suite passes: 5235 of 5238, 0 fail, 3 skipped.
- Verdict: APPROVED.

## AC Completeness
AC S1 — implemented — docs/lane-protocol-addendum.md:20 names `.current/tasks-index-receipt.json` and `.current/.config.json`, and neither feature-split nor multi-agent-pipeline. S1 command exit 0.
AC S2 — implemented — docs/lane-protocol-addendum.md:31 adds `node scripts/conductor.mjs` and keeps `node scripts/lane-launch.mjs`. S2 command exit 0.
AC S3 — implemented — docs/lane-protocol.md:61 now ends `啟動器拒絕的波次怎麼處理見整合者 SOP。`. `照舊由人類開` is gone. S3 command exit 0.
AC S4 — implemented — docs/lane-protocol.md:25 says `→ <ticket-id> 的小寫`. S4 command exit 0.

## Correctness
Every edit checks out against the code:
- S1: `git ls-files .current` shows `.current/.config.json` is tracked at the top level. The new wording `只有兩個` ("only two") leaves out `.current/feature-split.md` and `.current/multi-agent-pipeline.md`, which are also tracked today. The integrator settled this in R5: E545 in the same wave removes those two files, so they are deliberately not listed. Once that wave lands, "only two" is accurate. It also fits the generic rule at `docs/lane-protocol.md:42`, which defers to the addendum's list of exceptions. `recommended`, does not block: while E542 is merged and E545 is not, the sentence is briefly too strict. Accepted under the R5 scope decision.
- S2: `scripts/conductor.mjs` exists. `content/skill-conductor.md:10` lets the addendum give the repo-relative call form.
- S3: `content/skill-integrator.md:107` covers both refused-wave cases: without a conductor the wave is still started by hand, and under a conductor the integrator sends a `type: question` to the conductor's mailbox. The pointer is accurate. The term `整合者 SOP` matches existing use in the same document (`docs/lane-protocol.md:170`).
- S4: `resolveCurrentLane` in `tools/lane-paths.ts:276` returns `id[1].toLowerCase()`. The edit agrees with the code and with the same document's `:50` note that lane names are lower case.

Tests (T-E542-01): all four scenarios are `Verification: command`, and `qa_reports/expected-red_e542-lane-protocol-four-points.txt` records each command verbatim from the ticket. The commands are tight enough: each finds its line by a fixed anchor and fails on an empty match. S1 also rejects the two excluded files. No test file is the right call: no test reads either document as text (`node scripts/check-doc-reads.mjs` on every test file that mentions `lane-protocol` exits 0), and the lane owns no `test/` path. No findings.

## Quality
No findings. Each edit is the smallest change its scenario needs, and the wording matches the surrounding Traditional-Chinese register. `git diff --check` is clean.

## Architecture
There is no architecture spec, and the change is docs only. The generic rulebook still names no conductor. Instead of restating the integrator SOP's two cases, it points to them (R3), which keeps the layering the ticket asks for.

## Security
No findings. Docs only: no code, secrets or trust boundaries are involved.

## Performance
No findings. No code changed.

## Verdict
APPROVED — all four edits are accurate against the code, stay within the cut, and every ticket command exits 0.

### Pre-existing check note
`npm run check:md-tables` exits 1 on `docs/ticket-format.md:342` and `specs/e532-docs-install-arming-http.md:35`. Neither file differs between 8936553e and HEAD (`git diff --quiet` exit 0). The last commits touching them (73141f08, a1a36137) are ancestors of the base, so both sites already fail on the base and this lane did not cause them.
