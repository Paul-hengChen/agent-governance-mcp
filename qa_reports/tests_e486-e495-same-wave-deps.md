# Tests — e486-e495-same-wave-deps (T-E495-01)

Resumed round after the human's ruling (option a, ticket commit 616f88e5): S1 expects `validate`'s existing exit 2.
Test-file placement: the dispatch brief's `Test-file placement` line pre-authorized a new `test/e495-*.test.mjs`
plus the S6 fixture changes and re-pins the cut names; acted on that branch (no existing file covers the
same-wave check; S4 lives in the new file and A2-22 only gets its validation assertion flipped).
Not touched: `test/e292-integrator-sop.test.mjs`, `test/e443a-wave-compare.test.mjs` (cut: no change needed; both
green with the fixture moves), anything under `content/`, `tools/`, `dist/`, `scripts/`.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e495-same-wave-deps.test.mjs | S1: validate exits 2 and reports DEPS_SAME_WAVE with the message for lane b when b lists a lane of its own wave |
| S2 | test/e495-same-wave-deps.test.mjs | S2: the same manifest with lane b moved to wave 2 validates with exit 0 |
| S3 | test/e495-same-wave-deps.test.mjs | S3: a manifest without the 波次 column reports no DEPS_SAME_WAVE and validates as before |
| S4 | test/e495-same-wave-deps.test.mjs | S4: the launcher refuses the same-wave manifest, names the DEPS_SAME_WAVE validation error before each same-wave pair, and starts nothing |
| S5 | test/e495-same-wave-deps.test.mjs | S5: Stage 1 step 6 of the integrator SOP holds sop.deps in place of the same-or-earlier phrase, and the file keeps 269 lines |
| S6 | — (command `npm test`; the judge runs it) | fixture moves and re-pins listed below |

S6 changes (cut items 1–6), each re-pinned literal with a one-line history comment naming E495:

1. `test/fixtures/e443a/manifest-compare.md`: `lb` wave 1 → 2, `lc` wave 2 → 3 (the cut's assignment). The prose
   line ("TA and TB are parallel in wave 1 there" — i.e. in wave-table.md — "and this manifest serialises them")
   stays true, so it is unchanged.
2. `test/fixtures/e443a/manifest-waves.md`: `ld` wave 2 → 3, `le` wave 3 → 4; prose "names lanes of the same or an
   earlier wave" → "names lanes of an earlier wave".
3. `test/e443a-wave-columns.test.mjs` A1-1: expected `ld: { wave: 3 }`, `le: { wave: 4 }` (+ comment).
4. `test/e443a-integrator-sop.test.mjs` `SOP_STAGE1_WAVES`: sop.deps in place of the old phrase (+ comment).
5. `test/e428-tracker-mirror.test.mjs` `BASE[IN_FILE].sha` → `652d0bb186a05e1db7d7bd12e249c6798c580c46020eb08148c85918e1466bd0`
   (+ comment naming the old `65beb859…0733`).
6. `test/e443b-scheduling.test.mjs` A2-22: `!h.err.some(… "does not validate")` flipped to a positive assertion that
   a line starts `lane-launch: refused — the manifest does not validate: DEPS_SAME_WAVE ` (+ comment); the two pair
   assertions unchanged.

## Open Interface Details

- File name: `test/e495-same-wave-deps.test.mjs`.
- S1–S3 run the real `node scripts/fanout.mjs validate` on a two-lane manifest (`a`, `b`; `b`'s 相依 = `a`) written
  to a temp dir, in the 9-column shape of `test/fixtures/e443a/manifest-waves.md`; S3 drops the 波次 column (8-column
  shape, 相依 free text).
- S1 expected line: the existing row-error path, `fanout: error: DEPS_SAME_WAVE: lane b (section "## Lanes" line N): 相依 cell names "a", which is in the same wave (<n>)`
  (the cut's placement: reported through the row's `rowErr`, attributed to the dependent lane); asserted as the
  ONLY error line, for waves 1 and 2 (so `<n>` is the shared wave, not a constant).
- S2 / S3 also pin the existing ok line `fanout: ok — 2 dispatchable lane(s), 0 provisional, 1 decision(s)`: the
  earlier-wave and no-波次 manifests must behave exactly as before.
- S4 drives `runLaneLaunch` through `test/fixtures/e443b/harness.mjs` (`makeEnv` / `makeDeps` / `runCore`, the
  stand-in seams; nothing launched) on A2-22's manifest (t2→t1 wave 1, t4→t3 wave 2). Per pair it asserts the full
  validation refusal line (`lane-launch: refused — the manifest does not validate: DEPS_SAME_WAVE lane <x> (section "## Lanes" line N): <message>`,
  from the launcher's existing `refusedInvalid(code, message)` format), the unchanged pair line, and that the
  validation line comes first ("now after validation"); then nothing started. This also requires the dependent
  row to stay in `dispatchable` (the cut's sr constraint), since the pair lines read it.
- S5 locates "Stage 1 step 6" as the single line starting `6. ` inside `## Stage 1`, in both the composed
  `integrator` prompt (served: holds sop.deps once, old phrase zero) and the content file (the line equals the
  frozen pre-change line at lane base c100abdd with only sop.deps swapped in; sop.deps once and the old phrase zero
  in the file; `DEPS_SAME_WAVE` zero in the file, per "the code is not quoted in the SOP"; 269 lines).
- e428 sha: computed by applying sop.deps to a scratch copy of the HEAD tree (git archive, outside the repo; the
  content file was not edited) and running that test there; the result equals the PM probe value. In that scratch
  copy the re-pinned e428 and e443a-integrator-sop files ran 14/14 green and S5 ran green.
- Ticket `Verification:` lines S1–S5 set to `test test/e495-same-wave-deps.test.mjs — <title>` (cut's *Test
  titles* note); no title holds `"` or `&`. S6 keeps `Verification: command npm test`.
- Security smoke: the input surface is a manifest cell; the existing A1-2 cases already cover empty / malformed
  相依 cells and still pass with the moved fixture. No new access control.
- CI runnability: headless, temp dirs only, no window, no network.

## Red Reasons

- S1 — `validate` exits 0 on the same-wave manifest (no `DEPS_SAME_WAVE` check yet).
- S4 — validation passes, so the launcher prints only its own pair lines, no `DEPS_SAME_WAVE` validation line.
- S5 — Stage 1 step 6 still reads `each in the same or an earlier wave`.
- e428 AC6, AC12 — re-pinned base sha is the post-E495 base; the unchanged file hashes to the old one.
- e443a A1-8 — re-pinned `SOP_STAGE1_WAVES` carries sop.deps; the unchanged line does not.
- e443b A2-22 — flipped assertion expects a `DEPS_SAME_WAVE` validation refusal line; none is raised yet.

## Suite run (qa hop, committed tree f4dfb1dd)

`node scripts/test-lock.mjs -- npm test`: 5153 tests, 5143 pass, 8 fail, 2 skipped, exit 1. Seven fails are
exactly the seven manifest entries. One fail is off the manifest and not E495's: `test/e234-hygiene-scan.test.mjs`
AC16 (isolated copy of committed HEAD lists zero hits) reports one `home-path` hit in
`specs/e486-e491-target-branch.md` line 89 — a file committed by 5fc2ae7e (the E491 cut stop), before this hop, and
outside E495's allowed paths. Not listed in the manifest (sr-engineer cannot turn it green inside E495's paths);
it needs a fix to that spec file by whoever owns the E491 cut before the lane's full suite can exit 0.

Already green (behaviour exists): S2 (earlier-wave dependency validates) and S3 (no 波次 column, no wave check) —
kept as regression guards for the new check. e443a A1-1 is green: its expected waves moved together with the fixture.
