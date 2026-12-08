# Review — T-E523-01

covers: T-E523-01, T-E523-02

## Round 1 — APPROVED — by code-reviewer

## Summary
- Deletes every test assertion in the 11 owned test files that read a document (a tracked `.md` outside `content/` and `templates/`), plus the constants, helpers and the one import (`fs` in e457) that only those assertions used.
- Six tests are retitled to the exact titles in `specs/e523-doc-reads-guides.md` (title.e393, e395, e432, e457, e481, e443b).
- T-E523-02 repoints `docs/tickets/E481.md:133` (new S7 title) and `docs/tickets/E489.md:130` (R14 removed-test shape).
- Diff touches only owned paths: the 11 test files, the two tickets, `specs/e523-doc-reads-guides.md`, `qa_reports/*e523*`, `.current/e523/**`.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs` on the 11 files exits 0.
- S2 — implemented — `node --test` on the 11 files: 105/105 pass, 0 fail. Diff review: every deleted assertion read `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `docs/schema-versions.md`, `docs/lane-protocol.md`, `docs/lane-protocol-addendum.md`, `docs/architecture.md`, `docs/config.md` or `docs/install.md`. Every kept assertion is byte-unchanged (e.g. e395 AC-E395-5 `assert.ok(files.length > 0)`, e443b A2-21 `BARE_TICKET_RE` loop, e481 S7 registry/disk counts, e457 AC15 mutated-text checks, e432 AC14 gate/pipeline/schema numbers, e178a AC15 `FANOUT_MANIFEST_TS` assertions, e393 AC-B11 template assertions).
- S3 — implemented — `check-tickets` 2 files, 18 scenarios, 0 problems; `check-scenario-tests --run` 230 named tests in 60 done tickets passed.

## Correctness
No findings.
- Removed helpers and constants are no longer referenced: e391 `has`/`claude`/`section`; e395 `CLAUDE`/`count`/`NEW_ROWS`/`layoutLines`/`E435_EXEC_PROFILE`/`execProfileBullet`; e436 `CLAUDE`/`cl`; e457 `read`/`has`/`COPY`/`DOCS`/`fs`; e481 `WORDS`/`allCaptures`; e443b COPY `addTools`/`claudeRow`/`claudePromptsRow`; e178a `LANE_PROTOCOL`/`CLAUDE_MD`/`AGENTS_MD`. Retained helpers are still used: e443b `read`/`section`/`count`, e481 `read`/`between`, e457 `norm`, e391 `count`/`read`.
- No test is left without an assertion and no file is left without a test, so no file was deleted.
- R11: no document-as-input behavioural test needed fake-file replacement. The only real-tree checker run (e457 AC15 over five docs) was deleted per R20, and its mutated-text checker assertions stay.
- R14: E481.md:133 names the new title, which matches the e481 test exactly (check-scenario-tests passes). E489.md:130 becomes `- Verification: automated test`, followed by a blank line and the prescribed sentence. No other line in either ticket changed.

## Quality
- optional: two kept tests are now near-vacuous: e395 `AC-E395-5: tools/ holds at least one .ts module` and e443b `A2-21`, which checks constants for bare ticket ids. The ticket requires this, because a kept non-document assertion stays unchanged. A later round might drop or fold them.
- optional: the e443b header still says the file pins "served and repo text … at the place the cut names", but after A2-21/A2-25 the repo-text part is gone. The comment is slightly stale; this does not block.
- 5d comment check: the edited comments only shorten headers to match the deleted reads, and add no new prose.

## Architecture
No architecture spec for this feature, and no runtime code changed. Layering is unchanged.

## Security
No findings. Test-only deletions plus two ticket prose lines. Tracked prose in the diff has no absolute local paths. The handoff `prd_path` is a tool-schema field.

## Performance
No findings. The suite gets smaller: fewer file reads.

## Verdict
APPROVED. Every document read is gone, every non-document assertion is intact, the retitles match the spec, and the R14 ticket lines take the prescribed shape. S1–S3 and the full suite are green.
