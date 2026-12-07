# Review — T-E521-01 (e521-install-pins)

covers: T-E521-01, T-E521-02, T-E521-03, T-E521-04, T-E521-05, T-E521-06

## Round 1 — APPROVED — by code-reviewer

## Summary
- `docs/install.md`: the ten `#v4.0.0` pins (two prose lines included) become `#v5.0.0`; no other wording changed (each removed line equals its added line once the pin is normalised).
- `scripts/release.mjs`: `bumpVersionFiles` takes and returns `installText`, throwing `VERSION_INCOHERENT` "docs/install.md has no #v<old> install pin" before any write; `stepBumps` reads and writes `docs/install.md`; `prePrepare` requires `#vX.Y.Z` in the guide and refuses a previous-tag pin.
- `content/skill-release-engineer.md`: Artifact list (line 27) and step 7 (line 43) name `docs/install.md` next to `README.md`; 14720 bytes (cap 15000), no version literal.
- Tests: four release test files (fixtures carry `docs/install.md`; new E521-S2/S3/S4/S5 tests; L:E67a re-pinned for S6). Scope matches the ticket's allowed paths plus lane bookkeeping (specs/, qa_reports/, .current/e521/).
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `docs/install.md` lines 25,34,56,88,101,114,130,339,362,405; ticket command exits 0.
- S2 — implemented — `scripts/release.mjs` `bumpVersionFiles` install pin rewrite (same whole-token `pin` regex as README) and `stepBumps` write list.
- S3 — implemented — `scripts/release.mjs` `bumpVersionFiles` throws before return; `stepBumps` computes all bumps before the first `writeFile`.
- S4 — implemented — `scripts/release.mjs` `prePrepare` `pinsTag(install, v<X.Y.Z>)` check.
- S5 — implemented — `scripts/release.mjs` `prePrepare` previous-tag check on the guide, detail names `#<prevTag>`.
- S6 — implemented — `content/skill-release-engineer.md:27` and `:43`.

## Correctness
No findings.
- Tests: every automatable scenario (S2–S6) has a test on the public interface (`start` / `prepare` runs via the CLI fixtures, the exported `bumpVersionFiles`, the shipped SOP text). Assertions are tight: S2 byte-compares the rewritten guide including untouched `#v1.2.30` / `#v1.2.3.1`; S3 byte-compares all six bumped files and asserts no lockfile refresh; S4 uses near-miss pins (`#v1.2.40`, `#v1.2.4.1`) so a loose substring check would fail it; S5 asserts both `docs/install.md` and `#v1.2.3` in the stop line. S1 has no test by ruling (R10/R11: tests do not read repo documents); proven by the ticket command, run here.
- Named tests: the ticket's verification lines say "automated test" (no named test); the qa test map in `qa_reports/tests_e521-install-pins.md` matches existing test titles.
- Implementation: the bump and pre-check reuse the README regex / `pinsTag` helper, so the whole-token semantics are identical by construction. `installText` undefined is handled (`?? ""`) before the throw; the return path is reached only when it is a string with a pin. A missing `docs/install.md` reads as `""` via `readRepo` and stops cleanly.
- Release-commit staging lists and the release-notes install-line source (`README.md`) are unchanged in the diff.

## Quality
No findings. Naming and the error-detail wording mirror the README counterparts (spec Copy table: stop.bump-install, stop.prepare-install-missing, stop.prepare-install-stale — all three present verbatim in shape). Comment check: the added test comments are one- to three-line WHY notes tied to rulings; the updated `bumpVersionFiles` header comment stays accurate. Kept.

## Architecture
No architecture spec (spec: no architect hop). The change sits in the existing bump helper and pre-5 check; no new module or layering change.

## Security
No findings. No new input crosses a trust boundary; the version string is regex-escaped (`reEscape`) as before; no secrets.

## Performance
No findings. One extra file read in `start` and one in `prepare`; one extra regex pass. No hot path.

## Verdict
APPROVED — all six scenarios are implemented and proven (S1 by the ticket command, S2–S6 by tight public-interface tests), scope stays inside the owned files, and the full suite is green.
