# Tests — e516-spec-workshop-git-grant

Ticket: `docs/tickets/E516.md` (S1–S5). Spec: `specs/e516-spec-workshop-git-grant.md`. Tasks T-E516-01, T-E516-02a,
T-E516-02b. Test-file placement: the dispatch brief's `Test-file placement` line (new tests in `test/e516-*.test.mjs`,
creation pre-authorized); the five reader re-pins, goldens and caps in the files the ticket's allowed paths list.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e516-spec-workshop-git-grant.test.mjs` | S1: Section 6 grants spec-workshop the docs namespace — the namespace line holds const.sw-namespace once, after the shared commands, and is otherwise unchanged |
| S2 | `test/e516-spec-workshop-git-grant.test.mjs` | S2: Every composed constitution carries the new clause — each golden holding the namespace sentence carries const.sw-namespace once and the old ending nowhere; each composed mode does too |
| S3 | `test/e516-spec-workshop-git-grant.test.mjs` | S3: The spec-workshop SOP names the commit, branch and pull-request steps — the last Outputs bullet is sop.sw-outputs-last and the rest of the section is unchanged |
| S4 | `test/e516-spec-workshop-git-grant.test.mjs` | S4: The served SOP stays safe for other workspaces — the spec-workshop prompt carries the new bullet and its SOP cites no bare ticket id, gate code or repository-only path |
| S5 | `test/e516-spec-workshop-git-grant.test.mjs` | S5: The context caps move by the measured amount only — the five caps this ticket moves equal their re-measured size (zero headroom) and the context-budget suite passes |

S2's byte equality (composed output === golden) is carried by the 11 regenerated goldens in
`test/compose-equivalence.test.mjs`; the new S2 test checks that the clause is the change each golden carries.

Re-pinned readers (T-E516-02a): `test/e178a-integrator-role.test.mjs` AC6 (sentence literal), `test/e492-stage6-any-host.test.mjs`
S4 (clause swapped back before the frozen comparison), `test/e428-tracker-mirror.test.mjs` (`BASE_SW_OUTPUTS_LAST` and the
`SW_FILE` sha, now `24dc0953…58fc`, matching the spec probe), `test/e445-spec-workshop-questioning.test.mjs` and
`test/e462-stale-comments-wording.test.mjs` (frozen SOP line). `test/e297-main-protected-sop.test.mjs` not edited (green with
the change applied, as the spec's probe said).

Goldens and caps (T-E516-02b): the 11 goldens regenerated with `npm run build && node scripts/capture-constitution-golden.mjs`
over a tree carrying both Copy strings, install root replaced by `<AGC_INSTALL_ROOT>`; each differs from HEAD only by the
clause (checked: `base.split(old).join(new) === regenerated` for all 11; `skill-coordinator-monolith.txt` unchanged). The
five caps set to the measured values, equal to the spec probe: AC2 lean 6127, AC21 spec-workshop 2352, AC8 design-arm
9594, AC8 teamwork 20058, AC8 non-design 7682; no other cap changed.

## Open Interface Details

- One test file, `test/e516-spec-workshop-git-grant.test.mjs`, named after the feature.
- S1 finds the const-15 line by its `Two namespaces sit beside it:` anchor and compares it, clause swapped back, with a
  frozen pre-ticket copy of that one line; S3 compares the `## Outputs` section, last bullet swapped back, with a frozen
  pre-ticket copy of that section. No line-number pin.
- S2 counts the new and old sentence endings (`when the owning SOP says` + clause) in every golden that holds the namespace
  sentence (at least 11) and in `composeConstitution` for chain/lite × design/non-design, raw and stripped.
- S4 serves the prompt through `buildPromptForRole` with the registry entry's `skillFile` (the same path `prompts/get`
  takes), maps the install root back to `<agc install>`, then scans every served SOP line with the `REPO_ONLY` patterns of
  `test/e423-spec-workshop.test.mjs` AC11, a bare-ticket-id pattern `\bE\d{2,}[a-z]?\b` and every code in `ALL_GATE_CODES`.
- S5 reads each cap from its `context-budget` assertion (`<var> <= N`, title and assertion must agree), measures the same
  composition independently and requires equality (zero headroom), then runs `test/context-budget.test.mjs` in a child
  process (`NODE_TEST_CONTEXT` removed) and requires `# fail 0`. No cap value is frozen in the new file.
- Ticket `Verification:` lines of S1–S5 now name the test (`check-tickets` ok, 5 scenarios).

## Red Reasons

- S1, S2: `content/const-15-core-tail.md` line 15 still ends `; every other role stays on the base list.` (T-E516-03 not built).
- S3, S4: `content/skill-spec-workshop.md` line 34 is still the old Outputs bullet (T-E516-04 not built).
- S5: the five caps are the post-change measure; the base content measures lower, so cap ≠ measure.
- compose-equivalence (11): goldens carry const.sw-namespace; base content composes the old ending.
- e178a AC6, e492 S4: re-pinned to the post-change line 15.
- e428 AC1, AC12: `BASE_SW_OUTPUTS_LAST` and the `SW_FILE` hash are the post-change base.
- e445 AC10, e462 AC6: the frozen SOP line 34 is the new bullet.
- The five `context-budget` cap tests are green on base (`<=` with a raised cap); their zero-headroom equality is S5's.

All 22 are listed in `qa_reports/expected-red_e516-spec-workshop-git-grant.txt`. With both Copy strings applied (scratch
apply, then content restored), all 22 were green, as were `compose-equivalence`, `e469-install-path`, `e297`, `e423` and
`context-budget` in full.

CI runnability: `npm test` runs headless; S5 spawns one `node --test` child, no interaction.
