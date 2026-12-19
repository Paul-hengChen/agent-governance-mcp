# Review — T-RELCD13-01

covers: T-RELCD13-01, T-RELCD13-02, T-RELCD13-03

## Summary
v6.0.0 release gate (MAJOR, 5.3.0 -> 6.0.0, 25 tickets). There is no code change. The branch adds the spec, the qa test report, the no-new-test record and the coordinator-written CHANGELOG `## [Unreleased]` entry (cbcc3eda on 59e9a8f3). I judged the release-level facts by command (AC1–AC8) and read the CHANGELOG entry myself.

## AC Completeness
AC1 — implemented — the pipeline prints the 25-id Ticket list exactly; `wc -l` 25; 27 rows carry `not yet released`
AC2 — implemented — `checkPreMarks` -> `[]`, `applyDoneMarks` (6.0.0) -> `ok`
AC3 — implemented — under bash, all 25 first merge tokens are ancestors of HEAD (no NOT-ANCESTOR, no NO-MERGE-TOKEN); `v5.3.0` ancestor exit=0
AC4 — implemented — `check:version — OK (5.3.0)`; no `release/v6.0.0` on origin or locally; `schema/versions.ts` diff since v5.3.0 is empty
AC5 — implemented — full `npm test` exit 0, 0 failed; CI on main head 59e9a8f3 = origin/main concluded `success`
AC6 — implemented — `npm audit --audit-level=high` exit=0
AC7 — implemented — pre-PASS half run on a clone of main (59e9a8f3 = origin/main, node_modules linked, deps identical to HEAD): ends `RELEASE_STOP PRECONDITION_NOT_PASS: .current/_primary/handoff.md is (release-engineer, In_Progress), expected (code-reviewer, PASS)`. The post-merge DRY-RUN OK half is `manual` by the spec. Running it in the primary checkout stops `WRONG_BRANCH` instead (the checkout is on the docs branch), so the proof needs a checkout on main.
AC8 — partial — the machine proof prints `present`, `all-ids-cited`, `citations-ok`; it names MAJOR and the 25 tickets, cites the spec, and states E612/E613/E615/E616 and E608 as breaking with an upgrade action. But the BREAKING section leaves out one upgrade break that 6.0.0 ships (see Correctness).

## Correctness
required — CHANGELOG.md `### BREAKING — read before upgrading` — The section leaves out a break that 6.0.0 ships silently. Since E602 (`prompts/role-guide.ts` composeRoleSop: "A registered role never reads its whole-file .current/ override"), a workspace `.current/skill-<role>.md` override for `sr-engineer`, `qa-engineer`, `code-reviewer`, `pm` or `architect` is no longer read. An adopter's customised SOP stops applying, and nothing visible fails. `docs/install.md` *Upgrading to 6.0.0* (E604) opens with exactly this migration. The entry mentions role guides only under `### Added` and never says the old override is ignored. A MAJOR entry whose "read before upgrading" list leaves this out misleads the readers it is written for. Fix (coordinator's text): add this bullet to the BREAKING list, just before the `- Upgrade action:` bullet. I re-ran the AC8 citation check on a copy with it: `citations-ok`.
```
- Whole-file role SOP overrides stop applying for five roles (E602, E604): `sr-engineer`,
  `qa-engineer`, `code-reviewer`, `pm` and `architect` are now served as agc's core SOP plus your
  role guide, and a `.current/skill-<role>.md` (context, not changed) override for one of them is no
  longer read. Upgrade action: cut it down to your own craft, save it as a skill file
  and name its path in the `roleGuides` key (`docs/config.md`).
```
(Do not put `SKILL.md` in a code span: `extractCitations` reads it as a path and fails `CHANGELOG_CITATION`.)
recommended — CHANGELOG.md, E615 section, "and only `doc-writer` rows stay exempt from the open-task check at PASS" — this was true between E615 and E616, but E616 in the same release removes that exemption, so the shipped entry contradicts itself. Suggest dropping that clause. The text predates this diff.
optional — CHANGELOG.md, E615/E613/E612 sections — "(12 / 13 / 14 prompts remain)" are counts from partway through the release; the top BREAKING bullet's "11 prompts remain" is the net figure. Consider dropping the per-section counts.

## Quality
ok

## Architecture
ok — no code; release tooling and paths match the spec's Dependencies (E614 runner location).

## Security
ok

## Performance
ok — no code change.

## Verdict
CHANGES_REQUESTED — every machine proof passes and the suite is clean, but the BREAKING list leaves out the silently ignored `.current/skill-<role>.md` override for the five role-guide roles. Add the one bullet above and re-dispatch the judge.
