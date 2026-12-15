# Tests — e594-stack-pack-slots

Ticket `docs/tickets/E594.md` (S1–S10), spec `specs/e594-stack-pack-slots.md` (*Interface Contracts*, *Copy / Strings*).
Tasks T-E594-01..04. Test-file placement: dispatch brief line (new `test/e594-*.test.mjs` and `test/fixtures/e594/*`
pre-authorized; the six named existing files edited as the spec says).

## Scenario → Test Map

| scenario | test file | exact test name |
|---|---|---|
| S1 | `test/e594-stack-pack.test.mjs` | S1: with no defaultStack and no .current/stack-*.md, the sr-engineer, qa-engineer and code-reviewer SOPs equal the pre-change baselines byte for byte on both paths |
| S2 | `test/e594-stack-pack.test.mjs` | S2: a workspace pack filling all ten slots (defaultStack fixture) puts every marker in its role's SOP on both paths and removes the default toolchain text |
| S3 | `test/e594-stack-pack.test.mjs` | S3: a pack that fills every slot except coverage gives the code-reviewer SOP the neutral coverage sentence on both paths, never the default pack's text |
| S4 | `test/e594-stack-pack.test.mjs` | S4: defaultStack appel with no appel pack anywhere gives every non-references slot its neutral sentence, empty references, and one leading warning line naming appel, on both paths |
| S5 | `test/e594-stack-pack.test.mjs` | S5: a workspace .current/stack-default.md filling sr-engineer build-check puts its marker where npx tsc --noEmit stood, with no defaultStack key, on both paths |
| S6 | `test/e594-stack-pack.test.mjs` | S6: every built-in content/stack-*.md has sr-engineer, qa-engineer and code-reviewer sections filling every slot of the role |
| S7 | `test/e594-stack-pack.test.mjs` | S7: defaultStack a/../../x is treated as a stack with no pack (warning naming the value) and the pack-shaped x.md at the workspace root never reaches the SOP, on both paths |
| S8 | `test/e594-stack-pack.test.mjs` | S8: in the S1, S2 and S4 workspaces, no prompt and no tw_switch_role SOP contains {{STACK: |
| S9 | — (command scenario) | judge runs `npm run check:md-tables && npm run check:agent-map`; both must exit 0 |
| S10 | `test/e594-stack-pack.test.mjs` | S10: a pack filling every slot except the three references slots leaves each role's reading step as the default pack serves it, with no neutral sentence, on both paths |

Re-baselines (S1 support, T-E594-03 / T-E594-04):

| file | test | change |
|---|---|---|
| `test/skill-manifest.test.mjs` | t-e51-switchRole-uses-the-shared-pass: … | recomputed SOP adds the stack step (default pack) after `expandPartials`, before `parseSkillFile` |
| `test/e469-install-path.test.mjs` | S1: every registered role prompt … | `rawComposed` adds the same step |
| `test/e478-switch-role-install.test.mjs` | S1: every role tw_switch_role serves … | `rawSop` adds the same step |
| `test/e499-batch-rebaseline.test.mjs` | S5 — The code reviewer checks the three conditions: … | `CR_STEP4_BEFORE` holds `{{STACK:coverage}}` in place of `when tooling measures it` |
| `test/e118-reviewer-ac-completeness.test.mjs` | AC7 - token discipline: file grows by at most 5138 bytes over BASE (9525 bytes) | cap 14640 → 14663 (renamed from "5115"; the name tracks the cap as in earlier re-baselines) |
| `test/e557-short-review-report.test.mjs` | S6: content/skill-code-reviewer.md is smaller than before this ticket, at or under its lowered byte cap | `SIZE_AFTER` 14640 → 14663 (still below `SIZE_BEFORE` 14679) |

Raw code-reviewer size after the change, computed from *Interface Contracts 1*: 14640 + 20 (`{{STACK:references}}`)
− 6 (`when tooling measures it` → `{{STACK:coverage}}`) + 9 (`headlessly` → `{{STACK:suite-run}}`) = 14663, the
probe's measured size.

## Open Interface Details

- **Fixtures** (`test/fixtures/e594/`): `baseline-<role>.txt` (3 files) hold the switchRole SOP captured from the
  pre-change code (`8ea7111c`/`730e32a4` dist), install root replaced by `<agc install>`. The buildPromptForRole role
  part (between the constitution's `\n\n---\n\n` and the state block) was verified identical to it plus the trailing
  `\n\nRecommended model for this role: <tier>.` line at capture time, so one baseline per role serves both paths; the
  test strips that model-hint line before comparing. Pack fixtures: `stack-all-slots.md`, `stack-no-coverage.md`,
  `stack-no-references.md`, `stack-default-override.md` (sr-engineer `build-check` only), `root-x.md` (planted as
  `<ws>/x.md`). Each fixture pack opens with free prose before the first `## <role>` line (contract 2).
- **Pack reader** `test/fixtures/e594/stack-pack.mjs`: a test-local reading of *Interface Contracts 2–3* (slot
  registry, `parsePack`, `expandDefaultStack`). The tests never import `prompts/stack-manifest.ts` (internal); the
  three recompute suites use `expandDefaultStack` with the shipped `content/stack-default.md`, so served text is
  checked against the documented format, not against the module's own copy.
- **Workspace pack names**: S2 uses `defaultStack: "fixture"` (`.current/stack-fixture.md`, as the ticket says), S3
  `nocov`, S10 `noref`; config written as `{ schema_version: 2, defaultStack }`.
- **S1 / S8 non-vacuity**: both first assert each of the ten `{{STACK:<slot>}}` tokens stands exactly once in its
  role's `content/skill-<role>.md`. Without it S1 (equality with today) and S8 (no token served) pass on unslotted
  sources and prove nothing.
- **S2 placement**: besides "marker appears", the `references` marker is checked at the end of the reading step
  after exactly one space (contract 3: the composer adds it). Marker values for line slots (`geometry-read`,
  `security-checks`) are two indented lines each; S2 checks each multi-line value appears verbatim.
- **S4 placement**: each neutral sentence is matched in its surrounding sentence per contract 1 (e.g.
  `5. Run type/lint: the project's type checker and linter. ZERO errors required.`); empty `references` = the reading
  step line equals the baseline line. The `geometry-read` neutral text reads the Copy table's ``` `` `## Layout / Canvas` `` ```
  as the code span `` `## Layout / Canvas` ``.
- **S4 warning**: line 0 of the role SOP part (build path: first line after the constitution separator; switchRole:
  first line of `sop`) equals `stack.warning` with `JSON.stringify(name)`; exactly one `Warning: stack` in the SOP.
- **S7**: `.current/stack-a/` is created so `.current/stack-a/../../x.md` really resolves to `<ws>/x.md` (an
  implementation without the name check would read it); "not read" is observed as none of the file's markers in the
  SOP plus the not-found composition (warning naming `"a/../../x"`, neutral sentences).
- **S8 scope**: every `PROMPT_REGISTRY` entry with `fullDetail` false and true, and all 11 tw_switch_role roles, in
  each of the S1, S2 and S4 workspaces.

## Red Reasons

- S1: `content/skill-*.md` hold no `{{STACK:` token yet (non-vacuity check fails first).
- S2: no stack expansion; served sr-engineer SOP still holds the default toolchain text, no pack marker.
- S3: no stack expansion; code-reviewer holds `when tooling measures it`, not the neutral sentence.
- S4: no warning line, no neutral sentences.
- S5: workspace `.current/stack-default.md` ignored; line 5 still names `npx tsc --noEmit`.
- S6: `content/stack-default.md` does not exist.
- S7: no warning line naming `"a/../../x"` (no stack resolution yet).
- S8: source token non-vacuity check fails (no tokens yet).
- S10: the pack's other slots are not applied (no expansion).
- e499 S5: re-pinned to `{{STACK:coverage}}`; raw `content/skill-code-reviewer.md` still says `when tooling measures it`.

Green at this commit and after the build (not in the manifest): the three recompute suites (skill-manifest
t-e51, e469 S1, e478 S1) — the stack step returns text without tokens unchanged, so they hold before and after; e118
AC7 and e557 S6 — the raised cap (14663) holds the current 14640 and the post-change 14663.

Full run at this commit (`npm test`): 5423 tests, 5410 pass, 10 fail — exactly the 10 manifest entries; baseline
before this hop 5414 / 0 fail (+9 new tests). Validated against a throwaway prototype of the *Interface Contracts*
outside the repo (scratch copy, not committed): the 7 affected files ran 67/67 green, raw code-reviewer 14663 bytes.

## CI Runnability

`npm test` runs headlessly with zero human interaction; temp workspaces under `os.tmpdir()`, removed in `after`.
