# Review — T-E512-01

covers: T-E512-01, T-E512-02, T-E512-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- `.current/.config.json`: `driftBaselineIds` filtered from 950 to 159 ids, the ids that match a task row id in `.current/_primary/tasks.md` (T-E512-02).
- `docs/config.md`: new `### \`host\`` section after the Conductor section's closing `---` and before `## \`.current/const-*.md\`` (T-E512-03); text is byte-identical to the spec's Copy / Strings block.
- `test/e512-config-key-cleanup.test.mjs`: two S4 tests, placement/uniqueness and the stated facts (T-E512-01).
- Only owned paths touched: `.current/.config.json`, `.current/e512/**`, `docs/config.md`, `qa_reports/`, `specs/e512-config-key-cleanup.md`, `test/e512-config-key-cleanup.test.mjs`. No server code, no `scripts/release.mjs`, no SOP change.
- Verdict: APPROVED.

## AC Completeness
- S1 — implemented — ticket command exits 0; all 159 ids match a task row.
- S2 — implemented — ticket command exits 0; the new list equals the base list filtered by the row regex, same order (checked as exact array equality, not only the ticket's subset check).
- S3 — implemented — ticket command exits 0; key order `prAutoMerge, prHost, artifacts, host, schema_version, cutApprovalAutoTier, laneProtocolAddendum, driftBaselineIds` unchanged; the file equals `JSON.stringify(obj, null, 2) + "\n"` byte for byte.
- S4 — implemented — docs/config.md:359-382; both S4 tests green.
- S5 — implemented — `node scripts/test-lock.mjs -- npm test`: 5179 tests, 5176 pass, 0 fail, 3 skipped, exit 0.

## Correctness
No findings.
- Config: the base config (501035a5) equals the one at `789c2d8f` (no diff), so the S2/S3 references are the lane base. No id added; old order kept.
- Host facts checked against the code:
  - `claude-code` whatever adapter: `configTemplate` always writes `"host": "claude-code"`, no adapter branch (bin/agc-init.mjs:654-663); existing files go through `upsertHostKey` (bin/agc-init.mjs:701).
  - Non-empty string never overwritten: `upsertHostKey` returns `"has-host"` without writing (bin/agc-init.mjs:247-252).
  - Only `claude-code` loads the marked segments: `hostCapabilitiesFor` is exact equality (prompts/skill-manifest.ts:46-48), `includeSkillSegment` (:51-61). The table's three segment names match coord-02 dispatch, coord-04 watermark, coord-06 token (:26-33).
  - Readers: prompts/build.ts:478 and tools/role.ts:95, both via `loadConfig`.
  - Override unfiltered: `composeSkill` precedence 1 (prompts/skill-manifest.ts:68-80).
  - `schema_version` stays 2: the template writes 2.
- Tests: assertions are on the public artifact (docs/config.md). Negative controls on a scratch copy outside the worktree: removing "never overwrites", replacing "whatever `--adapter`", removing both "absent" statements, removing both "not filtered" statements, demoting the heading, and moving the section before the Conductor section each turn a test red. The unmutated copy is 2/2 green. No historic SHA pinned; paths are resolved from `import.meta.url`.

## Quality
- optional — test/e512-config-key-cleanup.test.mjs: a fact passes when any one statement in a list item or row states it. For example, the bold label "Whole-file overrides are not filtered." satisfies the override fact even when the sentence after it is changed to say the opposite. Both statements are in the doc today, so nothing passes that should fail. This is the free-prose design the spec chose.
- Header comment ("Coded by @qa-engineer" plus a WHY block) is within comment discipline; no `agc check — comments` concern.

## Architecture
No architecture spec exists (no-design, no architect). The change is data plus docs only; the out-of-scope items (release script, SOP, loader) are untouched.

## Security
No findings. Information hygiene: docs/config.md has no `/tracker|write-?back/i` match, no absolute paths and no URLs. Exactly one line starts with "The conductor (the `conductor` MCP prompt" (the existing one). The Conductor section still comes right after `prAutoMerge` (headings at docs/config.md:326, :353, :359, :384).

## Performance
No findings. The baseline set the drift check reads is 791 entries smaller; no code path changed.

## Verdict
APPROVED. All five scenarios verified first-hand (S1-S3 commands exit 0, S4 tests green, full suite 0 failures). The host section's facts match the code, and only owned files changed.
