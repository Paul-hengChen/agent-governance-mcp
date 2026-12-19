# Tests — e615-remove-releases (E615)

Ticket: `docs/tickets/E615.md`. Spec: `specs/e615-remove-releases.md`. Expected-red manifest:
`qa_reports/expected-red_e615-remove-releases.txt` (111 tests, red against the current source, every one for an
E615 reason).

## Scenario → Test Map

| scenario | test |
|---|---|
| S1 | `test/e615-remove-releases.test.mjs` — S1 — release-engineer is gone from the served surface |
| S2 | `test/e615-remove-releases.test.mjs` — S2 — An old handoff left at release-engineer can still move on, and nothing new reaches it |
| S3 | `test/e615-remove-releases.test.mjs` — S3 — A former release closing state no longer frees the lease |
| S4 | `test/e615-remove-releases.test.mjs` — S4 — The metrics record is written at the judge's PASS |
| S5 | `test/e615-remove-releases.test.mjs` — S5 — Only doc-writer rows are exempt from the open-task check |
| S6 | `test/e615-remove-releases.test.mjs` — S6 — The Constitution and the content no longer mention releasing |
| S7 | command `node scripts/test-lock.mjs -- npm test` (see Red Reasons: blocked on the open question) |
| S8 | `test/e605-qa-engineer-core.test.mjs` E605 S1 — `test/fixtures/e605/expected-core.md` re-baselined |
| S9 | `test/e607-pm-core.test.mjs` E607 S1 — fixture re-baselined, 86 lines (title keeps "89 lines") |
| S10 | `test/e413-pm-question-batch-inline.test.mjs` — rows at indexes 63 and 65 |
| S11 | `test/e426-ticket-scenarios-fixed.test.mjs` AC3 — 86 lines (title keeps "88 lines") |
| S12 | `test/e438-origin-fenced-labels.test.mjs` — site 44 removed with an E615 comment |
| S13 | `test/e499-batch-rebaseline.test.mjs` S4 — `PM_LINES_BEFORE` 87 (split length of 86 lines) |
| S14 | `test/e562-agent-map-index.test.mjs` S6 — pm 86 lines, `pm.map-read` on line 41 |
| S15 | `test/e608-drop-design-link.test.mjs` S1 — `PM_LINES` 86 |
| S16 | command (no test; the judge runs it): `git diff --quiet --exit-code -I '^status: ' d909732e -- docs/tickets/E587.md && grep -qx 'status: stopped — done, then its S2 test removed by E615' docs/tickets/E587.md && node scripts/test-lock.mjs -- node scripts/check-scenario-tests.mjs --run` (T-E615-29, ruling (d)) |

Test impact pins re-pinned to the post-change behaviour: release-staging, verify-release, e548, e567, e164, e130,
e297, e295, e18, e166, e391, e433, e336, skill-evolution-v3.11, feature-lease, stale-dispatch-detection, e517,
success-metrics, e26-gate-stats, e132, e123b9, e591, qa-flow, e431, e128-blocked-self-loop-repro, e446, e139,
reviewer-completed-tasks-gate, e448, e247, e510, e38, e461, e28, dispatch-pins, e453, e408, e462, e481, e178a, e423,
e466, e469, e434, e392, subagent-templates, skill-frontmatter, e478, render-structure, skill-manifest,
`test/eval/lib/bundle.mjs`, e612, e613, e516, e492, e425, e5-intake-tiering, e543, context-budget and the 12 compose
goldens. Deleted: `test/e394-release-sop.test.mjs`, `test/e404-release-engineer-template.test.mjs` (change 1) and
`test/e436-stale-handoff-paths.test.mjs` (it pinned only release-engineer template text). Left unchanged because
they stay green after the change: e226, e355, e284, eval-assertions, e151, e128-orchestrator-blocked-repair,
e177a-manifest, e602, e604, e614, error-code-contract.

Placement: the new tests are in `test/e615-remove-releases.test.mjs` (pre-authorized `test/e615-*.test.mjs`).

## Open Interface Details

Measured on a scratch copy with changes 1-10 applied as the ticket words them. The goldens and pins assume exactly
this text; build it byte for byte.

- `content/const-15-core-tail.md` §6 bullet opens: `- **Sanctioned git operations (ALL roles)**: This list governs
  the git operations an agc role performs. A skill or procedure the human defines, run in a session that is not
  acting as an agc role, follows its own rules for git. The only sanctioned git mutations are `git add`,
  `git commit`, fast-forward `git push`, and `git stash` / `git stash pop` ...` ("The" capitalized, `git tag` gone).
- const-15 line 15: `One namespace sits beside it: the coordinator, limited to `docs/*`, shares `git switch -c`, ...`
- `content/constitution-rationale.md`: "discarded committed work".
- `content/coord-03-core-fallback.md`: line 11 drops "; a release-engineer closing write also frees the lease (...)"
  so it reads `` `stopped — `)) and fresh ``; line 26 last cell before `| human |` is `terminal success — after
  surfacing, run the *Backlog Intake Loop* below for the NEXT ticket`; line 48 drops ", or a human-decided release
  just completed"; the Bounds line reads `Bounds: PASS stays terminal for the CURRENT feature — the loop governs
  only ...` (one space after the dash).
- `content/skill-pm.md`: delete the **Release-bookkeeping ownership rule** paragraph and the blank line after it
  (88 → 86 lines; equals `test/fixtures/e607/expected-core.md`).
- `content/skill-qa-engineer.md`: delete the **No release bookkeeping** bullet line (equals
  `test/fixtures/e605/expected-core.md`).
- `content/skill-doc-writer.md` line 32: `   - `CHANGELOG.md`: confirm the entry covers every AC. Flag gaps in your
  final reply, above its Output rule line; do NOT silently amend an existing entry.`; line 33:
  `   - `README.md`: correct any prose that drifted from code.`
- `content/skill-integrator.md`: line 30 "final report — releasing is the human's call |" becomes "final report |";
  the `- **release-engineer** —` bullet is deleted; line 66 reads "(a coordinator chain, a lane hop)"; line 222 reads
  "including whether to open another wave". After these edits no content/templates file contains "releas" except
  the lock/lease senses S6 allows.
- `tools/role.ts`: the comment above `"doc-writer"` keeps its first four lines and ends at
  `// (skill-doc-writer.md "Side-channel constraint" clause).`; its release-engineer sentence (two and a half lines)
  goes with the map entry (pinned by e446 AC7 and e408 AC6).
- `gates/registry.ts` PASS_TASKS_INCOMPLETE hint ends "Rows whose description starts with doc-writer (post-PASS
  work) are exempt."; the FEATURE_LEASE_HELD mapping-comment row lists `const-08-chain-31-mid.md,
  coord-03-core-fallback.md`.
- `tools/transitions.ts`: `release-engineer:In_Progress`, `release-engineer:Blocked`, `release-engineer:PASS` each
  allow exactly `[{ agent: "pm", status: "In_Progress" }]`; the accepted edge set over the 8-role universe is 49.
- Metrics record: `version` (no `released_version` key); an old line's `released_version` is read as its version
  by the dedupe and by `tw_gate_stats` (`metrics.per_feature[].version`).

## Red Reasons

All 111 tests in the manifest are red against the current source and green on the scratch copy with the change
applied; each group's reason is the `#` line above it in the manifest.

**Open question (the ticket is stopped on it).** Change 7 adds the §6 scope sentence, which outweighs the removed
`git tag` and the shorter namespace sentence: the composed constitution grows by about 30 ~tok. Measured after the
change: lean always-on 6257 (cap 6227), design-arm constitution 9438 (cap 9407), non-design constitution 7781 (cap
7750). The ticket says the `context-budget` caps move only down, so these three caps are left unchanged. After the
build these become red: `context-budget` "AC2: lean always-on bundle ...", "AC8/AC-P2-7: rationale-stripped
(design-arm) constitution ...", "AC8/AC-P2-7: non-design ... constitution ...", plus e516 S5 (it checks the caps equal
their measured size). With them, S7 cannot pass. The two caps that went down are lowered to their measured size:
skill-pm 5103 → 5010, teamwork 19807 → 19725.

**Resolved by the human ruling (a), 2026-12-19** (ticket `## Decisions made during the work`). The three caps are
raised to their measured size, zero headroom, each with an E615 history line in `test/context-budget.test.mjs`
(titles and assertions updated): lean always-on 6227 → 6257, design-arm constitution 9407 → 9438, non-design
constitution 7750 → 7781 (design-only saving stays 1657). Raising a cap only loosens it, so all three are green now
and none is added to the manifest; the manifest stays at 111 entries. `node --test test/context-budget.test.mjs`:
53 tests, 51 pass, 2 fail — the two already on the manifest (skill-pm ≤ 5010, teamwork ≤ 19725).

**S16 (added by the human ruling (d), 2026-12-19; task T-E615-29).** S16's Verification is a command, so per SOP step
4b it gets no test and no manifest entry; the expected-red manifest is unchanged (still 111 entries, T-E615-01..28
work not redone). No `qa_reports/no-new-test_e615-remove-releases.txt` is written: the manifest already exists, so
the `REPRO_MANIFEST_MISSING` precondition is met, and a feature-wide no-new-test record beside it would contradict
the 111 red tests the manifest lists. The S16 disposition is recorded here and in the hand-off note instead.
Current state of the command, run on `beebbee3` before T-E615-29 is built: part 1 (`git diff ... d909732e`) exit 0;
part 2 (`grep -qx 'status: stopped — ...'`) exit 1, `docs/tickets/E587.md` line 8 still reads `status: done`;
part 3 (`check-scenario-tests --run`) exit 1 with exactly one problem: `E587 S2: test not found:
test/e394-release-sop.test.mjs` (1 problem in 430 named tests from 138 done tickets). All three parts are expected to
exit 0 once sr-engineer changes only E587's status line.

## CI Runnability

Every test runs headlessly under `npm test`; none needs a human or the network.
