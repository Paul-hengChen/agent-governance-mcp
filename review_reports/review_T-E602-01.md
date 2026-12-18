# Review — T-E602-01

covers: T-E602-01, T-E602-02, T-E602-03, T-E602-04

## Summary
E602 role guides: new shared composer `prompts/role-guide.ts` (registry `sr-engineer` -> step 4, core heading block, `roleGuides` role guide block, host-load, warnings, path containment) wired into both render paths (`prompts/build.ts`, `tools/role.ts`); `roleGuides` config key; role-guide front matter parser; docs; S1–S7 tests plus four re-baselines and the e478 S3 re-baseline. Scope (`git diff --stat 13f15244...HEAD`): every source, test, fixture, dist and doc file is in the ticket's allowed paths; `.current/e602/`, `specs/`, `qa_reports/` and the ticket's Verification lines are lane bookkeeping.

## AC Completeness
AC (Ticket: docs/tickets/E602.md, S1–S8):
S1 — implemented — prompts/role-guide.ts composeRoleSop (coreBlock + core); test E602 S1 strict equality on both paths
S2 — implemented — prompts/role-guide.ts guide block (heading, compatibility, folder line, body); test E602 S2, incl. symlinked workspace root
S3 — implemented — prompts/role-guide.ts hostSkillDir / hostLoadLine; test E602 S3 (named, unnamed, host absent)
S4 — implemented — prompts/role-guide.ts readRoleGuide (absolute refused, realpath on root and target, containment before the one read); test E602 S4 with read spy
S5 — implemented — prompts/role-guide.ts oldFormatWarning; test E602 S5
S6 — implemented — tools/skill-frontmatter.ts parseRoleGuideFile metadata.recommended_model + shared readModelTier stderr line; test E602 S6
S7 — implemented — prompts/role-guide.ts coreLoad/coreHasOverride (registered role's own skill file from content/ only), unregistered passthrough; test E602 S7
S8 — implemented — full suite clean, check-scenario-tests exit 0

## Correctness
ok — tests: each S1–S7 test asserts the role SOP part byte-for-byte (S2/S3/S5 after trailing-whitespace trim, documented in qa_reports/tests_e602-role-guides.md) and `prompt === sop` on both paths; S4 read spy on readFileSync/openSync/readlinkSync/createReadStream (synced to ESM). Negative controls in a scratch copy outside the worktree: removing the containment check turns S4 red; reading the outside file but discarding its text also turns S4 red on "no file outside the workspace is read", so the spy is load-bearing. S6 asserts the exact stderr line on each path. Named tests in the ticket's Verification lines match the test titles exactly.
recommended — prompts/role-guide.ts:139 — a pasted body that starts with a blank line (common `---\n\n# Title` SKILL.md shape) yields two blank lines between the folder line and the body; layout rule 9 says one. The ticket is silent on the body's own leading whitespace and qa's open-interface note says "verbatim", so not blocking; consider trimming leading newlines of the body in a later ticket.
optional — prompts/role-guide.ts:128 — the configured path is interpolated into warning lines as written; a path containing a newline would add lines to the prompt. The config is the user's own file, so this is cosmetic.
optional — — — no test pins change 2's "a value that is not an object of strings reads as absent" (tools/config.ts parseRoleGuides); no scenario names it, so not a test defect.

## Quality
ok — composition moved out of both render paths into one function, removing the duplicated pipeline; comments are short and state constraints (5d: no comment trimming needed); no dead code; e478 S3 re-baseline keeps the E478 property (one install-root definition, no private copy) and widens its checks.

## Architecture
ok — no architecture spec; fits the spec's planner notes (one shared composer, verbatim pasted body, old-format check on the body, realpath containment, whole-file override disabled only for the registered role's own skill file). `.current/skill-sr-engineer.md` is never read for a registered role: `coreHasOverride` returns false and `coreLoad` routes the skill file to `loadServed` (content/ only) on both paths; S7 pins it. Unregistered roles take the unchanged `load`/`hasOverride` path. docs/config.md states R23 (no `.current/` file, description guidance, personal-skill precedence), R27 (do not list in `skills:`), R29 (host-load and its three costs) and R30 (host-run fields get no warning).

## Security
ok — path containment: absolute (POSIX and win32) refused before any fs call; `fs.realpathSync` on root and target, `path.relative` containment, `isFile` check, then the single read; missing/error -> unreadable. No secrets, no absolute local paths in source, docs or fixtures.

## Performance
ok — one config load and at most one role guide read per composition; no regression vs base.

## Verdict
APPROVED — S1–S8 implemented and pinned, full suite clean, no required finding.
