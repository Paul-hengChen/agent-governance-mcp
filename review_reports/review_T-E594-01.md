# Review — T-E594-01

covers: T-E594-01, T-E594-02, T-E594-03, T-E594-04, T-E594-05, T-E594-06, T-E594-07, T-E594-08

## Summary
Stack packs (E594): ten `{{STACK:<slot>}}` tokens in the sr-engineer, qa-engineer and code-reviewer SOPs, `content/stack-default.md` with today's text, `prompts/stack-manifest.ts` (registry, neutral sentences, parser, name check, expander, warning), `defaultStack` in `tools/config.ts`, expansion on both render paths, docs/CLAUDE.md/measure script updates, plus the scenario tests and re-baselines; diff base `8ea7111c`.

## AC Completeness
S1 — implemented — content/stack-default.md; prompts/build.ts:556-572; tools/role.ts:111-126; judge re-composed the three SOPs from a scratch worktree of `8ea7111c` on both paths and both equal the fixtures and HEAD byte for byte
S2 — implemented — prompts/stack-manifest.ts expandStack; test/e594-stack-pack.test.mjs S2
S3 — implemented — prompts/stack-manifest.ts STACK_NEUTRAL.coverage; test S3
S4 — implemented — prompts/stack-manifest.ts stackWarning + withStackWarning, applied after the transforms on both paths; test S4
S5 — implemented — prompts/build.ts loadStackPack (`.current/` before `content/`); test S5
S6 — implemented — content/stack-default.md fills every slot (references empty); test S6
S7 — implemented — prompts/stack-manifest.ts isStackName gates loadPack, so no file is read for `a/../../x`; test plants `.current/stack-a/` so the traversal path really resolves
S8 — implemented — test S8 covers every PROMPT_REGISTRY entry (fullDetail both ways) and every switch-role role in three workspaces
S9 — implemented — `npm run check:md-tables && npm run check:agent-map` exit 0; `npm run agent-map` leaves docs/agent-map.md unchanged
S10 — implemented — references unfilled maps to `STACK_NEUTRAL.references` = ""; test S10

## Correctness
ok

## Quality
optional — scripts/measure-context-cost.mjs:57,64 — the `loadPack` lambda is written twice (readStacked and readSkill); one shared helper would do.
recommended — docs/config.md:180 — the pack-format bullet does not tell a pack author that `render-self-check` ends inside a parenthesis the guide closes (`— reuse it, don't add infra you won't keep)`); the spec decides this split, but an adopter writing a pack from the docs alone will produce an unbalanced sentence.

## Architecture
ok — matches specs/e594-stack-pack-slots.md Interface Contracts 1-6: module is fs-free with injected loaders, one non-recursive pass after partials and before the frontmatter parse on both paths, warning only when the text holds a token, `references` space added by the composer.

## Security
ok — the stack name is checked against `^[a-z0-9][a-z0-9-]*$` before any path is built; pack text is inserted once without re-expansion (a token inside a pack value stays verbatim); the warning JSON-quotes the configured value so it stays on one line.

## Performance
ok — config and pack are read only when the skill text holds a token (three roles); no regression for the other roles.

## Verdict
APPROVED — all ten scenarios are met on both render paths, S1 is verified against a real pre-change composition, and no required finding remains.

Notes: comments added in the diff are short WHY comments tied to the spec; no `agc check — comments` concern. Tests use the public render paths and a test-local parser of the documented pack format, not the module's exports. Re-baselined e118/e557/e499 caps match the measured 14663 bytes and the token in step 4; all edits stay inside the e594 owned set of specs/fanout-e594-e596.md. No absolute local path in tracked files. Coverage not measured by tooling in this repo (node --test without c8).
