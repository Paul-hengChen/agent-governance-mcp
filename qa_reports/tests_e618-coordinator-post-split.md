# Tests — e618-coordinator-post-split (docs/tickets/E618.md)

Test-file placement: the dispatch brief pre-authorized the new `test/e618-coordinator-post-split.test.mjs` (branch: brief line, creation pre-authorized); every other change edits an existing test the cut names, plus `test/feature-lease.test.mjs` (re-baseline, ticket S9 under `## Added during build`).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e618-coordinator-post-split.test.mjs | S1 — Design and research requests route as ruled |
| S2 | test/e618-coordinator-post-split.test.mjs | S2 — The lease paragraph has its own label and no roll-up duty |
| S3 | test/e618-coordinator-post-split.test.mjs | S3 — The split table names a ticket file |
| S4 | test/e618-coordinator-post-split.test.mjs | S4 — SOP steps for stop replies and direct work |
| S5 | test/e618-coordinator-post-split.test.mjs | S5 — The `docs/*` pull request follows the host and auto-merge setting |
| S6 | test/e618-coordinator-post-split.test.mjs | S6 — Smaller wording fixes |
| S7 | — (command scenario; the judge runs the ticket's grep command verbatim) | — |
| S8 | — (command scenario; `node scripts/test-lock.mjs -- npm test`) | — |
| S9 (added during build) | test/feature-lease.test.mjs | S5: content/coord-03-core-fallback.md carries the Feature-Scope Gate note (T-E1-03) |

The ticket's `Verification:` lines of S1–S6 now name these tests.

## Open Interface Details

- "A host without subagents" (S1) is `.current/.config.json` `{"host":"cursor"}`; `hostCapabilitiesFor("cursor").taskTool` is false (lean profile), asserted in the test as a fixture check.
- "The composed coordinator guide" is the role-SOP part of the served `teamwork` prompt (text after the first `\n\n---\n\n`), as served by `buildPromptForRole` for the host; S6's `<agc install>` check also reads `composeSkill("skill-coordinator.md", claude-code)` for the unfilled placeholder and compares the served brake against `INSTALL_ROOT` from `dist/prompts/install-root.js`.
- S2 "the paragraph holding `FEATURE_LEASE_HELD` in its lease sentence" is found by the lease sentence "the server holds a derived per-workspace feature lease" (one line).
- S5 "one `docs/<date>-<slug>` line" is asserted across the whole served guide (the Bookkeeping line is the only line holding it).
- Kept test titles: re-pinned E517/E543/feature-scope-gate AC4/feature-lease S5 titles keep their old wording, since other tickets' `Verification:` lines name them.

## Re-pins and re-baselines (T-E618-02, T-E618-05, T-E618-07)

- feature-scope-gate AC4: `| ticket file |` column, no `figma link`.
- e604 S1: `ROLE_GUIDE_LINE` = change 7 line (S2's monolith-golden check uses the same constant; green against the regenerated golden).
- e438 site 6 anchor `**Feature lease**`; e517 S1 and e543 lease-paragraph finders use `**Feature lease**`.
- e425 `ESC_ROWS` Feature-lease gate row: "(see *Feature lease* above)".
- e350: the coord03.rollup count is removed (change 4); the writer-action assertion stays.
- e447 `C_CO3K`: "(agc's `docs/config.md`)".
- e549 S3: section body = kept cite-pr sentence, one space, change 16 sentence.
- feature-lease S5 (ticket S9): label regex `**Feature lease**<!-- origin:start --> (E1)<!-- origin:end -->:`.
- e428: coord-01 base sha re-frozen `c7768277…` → `659203a487512805752c8934febd3bc270b5f376accecb138df22d6fc4e156c3`, one E618 re-pin comment.
- `test/fixtures/compose-golden/skill-coordinator-monolith.txt` regenerated with `node scripts/capture-constitution-golden.mjs` on the scratch copy; all 11 other goldens came out byte-identical (`diff -rq` reported only the monolith).
- context-budget AC8 teamwork bundle cap 20001 → 20052 (measured on the scratch copy, +51 ~tok), one E618 history line, title updated to match (e269/e516/e517 read it).

## Scratch-applied content (for sr-engineer, byte-for-byte)

The re-baselines were produced on a `git archive HEAD` copy with the ticket's changes 1–13 and 16 applied by exact string replacement. The resulting content diff is `qa_reports/e618-scratch-content.diff` (paths `a/content/…` / `b/content/…`; `git apply --check -p1 qa_reports/e618-scratch-content.diff` passes at the qa commit). sr-engineer's edit of the five coord files must yield exactly these bytes: after it, `git diff --quiet` against `git apply` of that diff, the monolith golden compare, the e428 sha and the AC8 measure all agree. Notes on the applied bytes: change 4 deletes from the space before `**Feature-close roll-up obligation**` through "…span workspaces." (the paragraph ends "…`.current/<lane>/handoff.md` files."); change 6 inserts the 4b line between the step 4 and step 4a lines; change 10 inserts item 0 directly before item 1; change 16 appends one space and the new sentence on the same line.

On the scratch copy every test the cut touches passed and the full `node --test test/*.test.mjs` run had no failure other than git-dependent tests that cannot run outside a git checkout (e178a AC16, e522 S1–S3/S6, e538 S1–S2, release-staging Partition: all `fatal: not a git repository`).

## Red Reasons

- e618 S1–S6: the served coordinator guide still holds the pre-E618 text (routing rows, lease label, Figma split table, no 4b, step 5 state write, gh-only pull request, old brief line / attestation / Opt-out / loop / citation / README hook).
- feature-scope-gate AC4: the Split Table still has `figma link`, not `ticket file`.
- e604 S1: the brief's Role guide line lacks the reviewer-visual parenthesis.
- e438 site 6, e517 S1, e543 S1/S2, feature-lease S5: coord-03's lease paragraph is still labelled `**Feature-Scope Gate**`.
- e425 AC3: the Feature-lease gate row still says "(see Feature-Scope Gate above)".
- e447 AC11: coord-03 still cites bare "(`docs/config.md`)".
- e549 S3: the Evidence-Citation body has no integrator done-mark sentence.
- e428 AC9/AC12: coord-01 minus C-CO1 does not hash to the re-frozen post-change base.
- skill-manifest t-golden-byte-identity, e573 S1: the monolith golden is the post-change composition.
- e516 S5, e517 S3: the AC8 cap (20052) is above the current measured bundle (20001); they require equality.
