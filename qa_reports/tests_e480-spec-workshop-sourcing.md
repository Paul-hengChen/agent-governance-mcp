# Tests — e480-spec-workshop-sourcing (qa-engineer, 2026-11-30)

Ticket `docs/tickets/E480.md` S1–S5; spec `specs/e480-spec-workshop-sourcing.md`. Test-file placement: brief's
`Test-file placement` line (new file `test/e480-spec-workshop-sourcing.test.mjs`, pre-authorized; S4 re-pins in
the four existing reader tests). Scenario tests read the composed `spec-workshop` prompt (`buildPromptForRole`,
as e445 `SW_BUNDLE`) with the install root stood in (E469 convention, as e428 `served()`).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e480-spec-workshop-sourcing.test.mjs | S1: served step 4 requires a `file:line` or a run command for every current-state fact, looks up unsourced facts, and rechecks a widened scope |
| S2 | test/e480-spec-workshop-sourcing.test.mjs | S2: served step 2 requires finding the tests that compare a changed output whole, listing them in allowed paths, and a real test run on a ready diff |
| S3 | test/e480-spec-workshop-sourcing.test.mjs | S3: served short form also requires finding the tests that compare a changed output, as step 2 does |
| S4 | command | `node scripts/test-lock.mjs -- npm test` exits 0 (judge runs it); re-pins below |
| S5 | test/e480-spec-workshop-sourcing.test.mjs | S5: served step 5 runs the ticket checker and the fan-out wave checker (trial manifest, never committed) before asking for approval |
| guard | test/e480-spec-workshop-sourcing.test.mjs | E480 structure: the SOP keeps exactly six numbered steps, served in order, and the raw file carries every new sentence once |
| guard | test/e480-spec-workshop-sourcing.test.mjs | E480 served-text scan: the new sentences, as served, name no repository-only path, no bare ticket id and no URL |

S4 re-pins (T-E480-02), each with one history comment naming E480:

| file | change | value |
|---|---|---|
| test/context-budget.test.mjs | AC21 cap + title + message (`E480 re-baseline`) | 1663 → 1946 |
| test/e428-tracker-mirror.test.mjs | `BASE[SW_FILE].sha` | e8f7ee8c…08b9 → 918c33cb3d72ae3f6823b357c7678fa9714dcb5ec8995f95b04166296282f600 |
| test/e445-spec-workshop-questioning.test.mjs | `BASE_SOP` short-form line | → `sw.short` |
| test/e462-stale-comments-wording.test.mjs | `FROZEN_SW_SOP` step 2, 4, 5, short-form lines | Copy inserts applied |

Both pinned numbers were re-measured, not copied: the Copy was applied to `content/skill-spec-workshop.md` by a
scratch script (exact anchors, one space joins, short-form sentence swap), and the suite reported 1946 ~tok and
sha 918c33cb…f600 — identical to the spec's probe values. The file was then restored byte for byte (git shows no
change to `content/**`). With the Copy applied, all six e480 tests and all four re-pinned files were green.

In `FROZEN_SW_SOP` step 4 the scope sentence follows the pre-E462 reopen sentence (`…next batch; its new ruling
names the one it replaces.`), since that array holds pre-E462 text and AC6 maps it to `sw.reopen` itself; the
mapped result equals the Copy-applied line.

## Open Interface Details

- Test file name `test/e480-spec-workshop-sourcing.test.mjs` (feature id; within `test/e480-*`).
- Structural guards are two extra tests titled `E480 structure` / `E480 served-text scan` rather than folded into
  a scenario test, so a placement break and a missing rule fail separately.
- S3 asserts the whole served `## Short form` section equals `sw.short` + the unchanged remaining sentences —
  this also pins that the S5 checker run is NOT added to the short form (spec Out of Scope).
- context-budget AC21 test title also moved to `≤ 1946` (the E428 precedent kept title and cap in step).

## Red Reasons

- e480 S1: `sw.s1.source` / `sw.s1.scope` not in step 4 yet.
- e480 S2: `sw.s2.callers` / `sw.s2.run` not after step 2's lookup sentence yet.
- e480 S3: short form still has the old first sentence (`sw.short.was`).
- e480 S5: `sw.s5.checkers` not in step 5 yet.
- e480 structure: new sentences not in the raw SOP yet (six-steps part already holds).
- e480 served-text scan: new sentences not in the served text yet (the pattern checks on the Copy already hold).
- e428 AC1, AC12: `baseOf(SW_FILE)` sha re-pinned to the post-E480 base; current file lacks the Copy.
- e445 AC1, AC10 (unchanged sections): `BASE_SOP` short form re-pinned to `sw.short`.
- e462 AC6 (`no other line…`): `FROZEN_SW_SOP` re-pinned to the Copy-applied lines.
- context-budget AC21: GREEN now (current 1663 ≤ new cap 1946); not on the manifest. It becomes a zero-headroom
  pin only once the Copy lands (measured 1946).

Full suite at hand-off: `node scripts/test-lock.mjs -- npm test` → tests 5086, pass 5072, fail 11 (exactly the 11
manifest entries), skipped 3. Pre-change baseline was 5080 tests; +6 new. Suite is headless (CI-runnable).

Security smoke cases: not applicable — the change is SOP text with no input-taking interface; the served-text scan
covers the content-hygiene boundary (repo-only paths, bare ticket ids, URLs).
