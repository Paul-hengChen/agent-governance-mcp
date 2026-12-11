# Review — T-E562-01 (round 1, feature e562-agent-map-index)

covers: T-E562-01, T-E562-03, T-E562-04, T-E562-05, T-E562-06, T-E562-07, T-E562-08, T-E562-09, T-E562-10, T-E562-11

## Summary
Adds the optional `architectureMap` config key (per-key rejection, no property when absent), a `renderDataBlock` map-index block in the spec-workshop, ticket-reviewer and pm prompts plus the `architecture_map_index` field on `tw_switch_role` for pm and ticket-reviewer, four generic SOP sentences (incl. R4), docs, this repo's config, and re-pointed agent-map citations; tests in one new file plus add-text-only re-baselines.

## AC Completeness
S1 — implemented — prompts/build.ts:167-190 (renderArchitectureMapBlock), :593-597 (insertion); test/e562-agent-map-index.test.mjs:138,155
S2 — implemented — prompts/build.ts:593-597 (empty segment when null), tools/role.ts:135-138; test S2 at :173 (byte equality keyed minus block = unkeyed, field absent, no-config case)
S3 — implemented — ARCHITECTURE_MAP_SKILL_FILES (prompts/build.ts:164) gates both paths; test S3 at :205
S4 — implemented — tools/role.ts:135-138, `sop` untouched; test S4 at :224 (field is the only difference)
S5 — implemented — tools/config.ts:231-237 (isValidArchitectureMapPath), :525-529 + :537 (rejection on the cache entry, no config error), :596-622 (resolveArchitectureMap: absent/refused/missing/ok); tests at :270, :292, :317 (18 refused forms, missing file, directory)
S6 — implemented — content/skill-spec-workshop.md:18, content/skill-ticket-reviewer.md:12, content/skill-pm.md:85, verbatim Copy / Strings, append-only (line counts 44/42/119 unchanged), no repository path
S7 — implemented — content/skill-spec-workshop.md:19 (sw.cite-every-reply, R4 wording verbatim)
S8 — implemented (manual verdict reserved for the human) — .current/.config.json sets the key; map citations re-pointed and spot-checked (below); `npm run build && npm run check:agent-map` exit 0
S9 — implemented — full suite green
S10 — manual (device-or-person) — served text and live index present; the human judges a fresh session's answer

## Correctness
ok

Test review: every automatable scenario (S1–S7, S8 config half) has a test on the public interface (PROMPT_REGISTRY + buildPromptForRole, TOOL_REGISTRY tw_switch_role, loadConfig/getConfigError); assertions are exact block-string counts and byte equality, not loose substring checks. Re-baselines (context-budget, e428 sha, e462 FROZEN_SW_SOP, e480, e481, e497, e559) change only by the added sentences and measured caps with `E562 re-baseline` comments and title figures kept equal to assertions; no assertion was weakened. Must-stay-green lines e423:142, e178a:203, e466:143, e428:449 are untouched by the diff and pass. Expected-red manifest: 17 entries, all green, no red off the manifest.

S8 citation spot-check (main → HEAD, same declaration): tools/config.ts:524→548 loadConfig, :556→580 resolveTicketDir, :565→589 resolveWaveDoneAt; tools/role.ts:29-48→30-49 ROLE_SKILL_MAP; prompts/build.ts:416→465 buildPromptForRole; new tools/config.ts:616 resolveArchitectureMap and prompts/build.ts:167 renderArchitectureMapBlock resolve to those declarations.

## Quality
ok

## Architecture
optional — tools/role.ts:17 — a `tools/` module now imports from `prompts/build.js`; no cycle (prompts/build.ts does not import tools/role), and the spec's suggested split asked for it, so kept.

## Security
ok
optional — tools/config.ts:305 — the path test is lexical (same rule as the lane-protocol addendum), so a symlink inside the repo could point the map outside it; the map content is only rendered as fenced data via renderDataBlock, so no instruction channel opens.

## Performance
ok
optional — tools/config.ts:296 — the map file is read on every prompt build / tw_switch_role call for the three roles (documented in docs/config.md as intentional so edits show up); one small file read per call, not a regression.

## Verdict
APPROVED — every automatable scenario is implemented and tested, scope is within the ticket's allowed paths (fan-out check 0 out of bounds), and no finding blocks it.
