# Tests — e602-role-guides (T-E602-01, qa-engineer)

Placement: brief's `Test-file placement` line — new file `test/e602-role-guides.test.mjs`, fixtures under
`test/fixtures/e602/**` (pre-authorized branch); re-baselines only in the four Test-impact files.

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e602-role-guides.test.mjs | E602 S1: with no roleGuides key, sr-engineer is served as the core heading, the core sentence and the core text, identical on both render paths |
| S2 | test/e602-role-guides.test.mjs | E602 S2: a pasted role guide follows the core — heading, compatibility, folder line, body without front matter; no other front matter value; identical on both paths |
| S3 | test/e602-role-guides.test.mjs | E602 S3: with host claude-code and a .claude/skills/<dir>/SKILL.md path, the host loads it — folder line + host-load line naming step 4 and the skill name (else <dir>), no body; with host absent it is pasted |
| S4 | test/e602-role-guides.test.mjs | E602 S4: an unreadable role guide (missing, absolute, .. outside, symlink outside) warns on the first line and serves the core; no file outside the workspace is read |
| S5 | test/e602-role-guides.test.mjs | E602 S5: a role guide containing tw_update_state( gets the old-format warning before the core heading and is still served |
| S6 | test/e602-role-guides.test.mjs | E602 S6: the model hint is the role guide's metadata.recommended_model when a tier, else the core file's; a top-level one in the guide is not read; an invalid metadata tier gets the stderr line |
| S7 | test/e602-role-guides.test.mjs | E602 S7: roles outside the registry are unchanged — sr-engineer ignores .current/skill-sr-engineer.md; qa-engineer is served from its .current/ file exactly, with no core heading and its roleGuides entry ignored |
| S8 | — (command) | judge runs `node scripts/test-lock.mjs -- npm test` |

Every S1–S7 test composes through both `switchRole` and `buildPromptForRole` and asserts the two role SOP parts
are byte-identical (change 6). The prompt's role SOP part is the text after the first `\n\n---\n\n` (the
constitution never contains it, per test/compose-equivalence.test.mjs) up to `\n\nRecommended model for this role:`
or, with no hint, the state-block separator.

Re-baselined (ticket Test impact), each now prepends the core heading block for registered roles (hardcoded set
`sr-engineer`, to be extended by E605–E609):
- test/skill-manifest.test.mjs — t-e51-switchRole-uses-the-shared-pass
- test/e469-install-path.test.mjs — `rawComposed` (S1)
- test/e478-switch-role-install.test.mjs — `rawSop` (S1)
- test/skill-frontmatter.test.mjs — "switchRole surfaces recommended_model and strips frontmatter from sop"

## Open Interface Details

- **Join between core text and role guide block**: the core text (which ends in `\n`) has its trailing newlines
  trimmed, then `\n\n`, then the role guide block, so exactly one blank line separates them (change 9). With no
  role guide block the core text is served unchanged (trailing newline kept): part = `CORE_BLOCK + core`.
- **Trailing whitespace of a part that carries a role guide block** is not pinned (tests compare after trimming
  trailing whitespace of the whole part); the two paths must still match byte-for-byte.
- **Warnings**: each on its own line, then one blank line, then the core heading (change 9).
- **Folder line `<dir of the path>`**: the configured path's dirname as written, `/`-separated
  (`guides/go-craft`, `.claude/skills/go-backend`).
- **Pasted body**: the file text after the front matter block (`---\n…\n---\n`), verbatim (no partial expansion
  or transforms), matching the spec's planner note.
- **S4 `..` case** uses the workspace-relative path to the outside file (`../outside-N/SKILL.md`); the absolute
  case points at the same existing outside file, so a read of it would be visible.
- **S4 "no outside read"**: a spy on `fs.readFileSync`, `openSync`, `readlinkSync`, `createReadStream` (patched on
  the CJS `fs` and propagated with `syncBuiltinESMExports`) records every path; none may resolve into the outside
  directory. `realpathSync` / `existsSync` / `statSync` are not reads and stay allowed (the spec's planner note
  resolves with `fs.realpathSync`).
- **S2 workspace root via symlink**: S2 also composes through a symlink to the workspace root and expects the
  same output (change 2: symlinks followed on the root too).
- **S6 stderr line**: exactly today's top-level line,
  `[skill-frontmatter] invalid recommended_model value "gpt" — expected one of opus/sonnet/haiku/fable`, on each
  render path; in `switchRole` both `instruction` and the `recommended_model` field carry the tier.
- Config fixture: `.current/.config.json` with `schema_version: 2` (current config schema).

## Red Reasons

- E602 S1–S7: the served sr-engineer SOP has no core heading block, `roleGuides` is not read, no warnings, no
  metadata hint — `prompts/role-guide.ts` and its wiring into `prompts/build.ts` / `tools/role.ts` are not built.
  (S7's qa-engineer half already holds; the test is red on its sr-engineer half.)
- skill-manifest t-e51-switchRole-uses-the-shared-pass, e469 S1, e478 S1, skill-frontmatter "switchRole surfaces
  recommended_model…": they now expect the core heading block before the sr-engineer core text, which is not
  served yet.

Full suite at the qa commit (`node scripts/test-lock.mjs -- npm test`): 5421 tests, 5408 pass, 11 fail, 2 skipped —
the 11 fails are exactly the manifest entries; no other test moved.

## CI Runnability

Headless; temp workspaces under os.tmpdir(); symlinks via `fs.symlinkSync` (POSIX hosts). No human interaction.

## Notes

- `docs/tickets/E602.md` Verification lines for S1–S7 filled in per docs/ticket-format.md *Filling in the test
  name later* (verification lines only); `qa_reports/` files are protocol artifacts. Neither is in the ticket's
  `allowed paths`; both are edits the ticket format / qa SOP require of the test author.

## sr_return 1 — e478 S3 re-baseline

Return reason (sr-engineer): `test/e478-switch-role-install.test.mjs` "S3: prompts/install-root exports INSTALL_ROOT and
fillInstallRoot, and buildPromptForRole's module uses it instead of a private copy" pinned a direct
`install-root.js` import in `dist/tools/role.js`; under the spec's one-shared-composer design the role SOP of both
render paths is composed by `prompts/role-guide.ts`, which does the install-root fill.

Judgement: a real defect in the test (it pinned the import graph, not the property), not a scenario defect. The
E478 intent (ruling Q2: one install-root definition, both render paths use it, no private copy) still holds and is
kept. Re-baselined assertions:
- `dist/prompts/role-guide.js` is built and imports `install-root.js`;
- `dist/prompts/build.js` imports `install-root.js` (constitution) and `role-guide.js` (role SOP);
- `dist/tools/role.js` imports `role-guide.js`;
- no private copy in any of the three: no `function fillInstallRoot(`, no `const|let|var fillInstallRoot =`, no
  `const|let|var INSTALL_ROOT =`, no `.replace(All)("<agc install>"…)` / `.replace(/<agc install>/…)` (strengthened,
  not weakened: the old check covered only the function declaration in two files).
- The `install-root.js` export checks above them are unchanged. Test name unchanged (E478 ticket verification line).

Status at the qa commit: green (the structure is already built), so no manifest entry; noted in the manifest as a
comment. Run: `node --test test/e478-switch-role-install.test.mjs test/e602-role-guides.test.mjs` — 10/10 pass.
