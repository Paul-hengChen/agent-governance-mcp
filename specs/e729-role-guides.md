# e729-role-guides

## Problem Statement
The five role guides of this repository hold general text that the 6.0.0 split moved out of agc's SOPs, and none
of this repository's own rules and checks. The human approved new guide texts, two addendum sentences and the
removal of the test assertions on the old text (record
`docs/discussions/2026-12-27-role-guides-of-this-repository.md`). Line numbers in the ticket are of `cfb5cf68`;
the lane starts at `151be3d4`, where the test files, the guides and the addendum are unchanged.

## User Stories
- As a role subagent working in this repository, I want the standing rules and hand-off checks of my role in the
  guide I load, so that they do not depend on a manifest or a brief repeating them.

## Acceptance Criteria
Ticket: docs/tickets/E729.md

S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15. The ticket has no scenario under
`## Added during build`.

| scenario | tested by | built by |
|---|---|---|
| S1, S2, S3 | `command` | T-E729-04 |
| S4, S5, S6, S7 | `command` | T-E729-05 |
| S8, S9, S10, S11, S12 | `command` | T-E729-01 |
| S13, S15 | `command` | T-E729-02 |
| S14 | `command` | T-E729-03 |

S8 to S15 change test files only, so qa-engineer builds them. No new test is written and none turns red.

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| guides.text | the five files of `docs/discussions/2026-12-27-role-guides-of-this-repository/`, each whole, front matter included | docs/tickets/E729.md, *The guides* |
| addendum.suite-pointer | ``- code-reviewer 寫 PASS 前要跑的全套順序寫在 code-reviewer 的 role guide：`.claude/skills/agc-code-reviewer/SKILL.md`。`` | docs/tickets/E729.md, *The lane addendum* |
| addendum.standing-rules | ``- 各角色在本 repo 要守的常設規則與交接前的檢查，寫在它的 role guide：`.claude/skills/agc-<role>/SKILL.md`（`.current/.config.json` 的 `roleGuides`）。fan-out 清單給 lane 的說明與派工 brief 只寫這批票特有的事，不重抄 role guide 已有的規則。`` | docs/tickets/E729.md, *The lane addendum* |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- The skills `agc-design-extract`, `agc-research` and `agc-release-engineer`.
- Any change to the wording of the approved guide texts.
- The other frozen copies under `test/fixtures/`, any file under `content/`, `CLAUDE.md`, `docs/lane-protocol.md`,
  and the notes of an existing fan-out manifest.
- E727 and E728.

## Dependencies / Prerequisites
No design file (mode = no-design), no architect hop, no external reference, no open question. No `.ts` file
changes, so there is no `dist/` output.

From the lane row and its notes in `specs/fanout-e729.md`:

- Order: qa-engineer (T-E729-01 to T-E729-03), sr-engineer (T-E729-04, T-E729-05), code-reviewer (runs the 15
  commands of the ticket).
- qa-engineer writes the no-new-test record and says so in the test report. No test is written for the text of a
  guide or of the addendum, because a test reads no document.
- In one file, edit the later lines first, so that the ticket's line numbers stay usable.
- sr-engineer copies each guide with one `cp` from the folder beside the record, without retyping and without an
  edit. A suspected error in a guide text is reported, not fixed.
- In the addendum only the two places change; every other line stays.
- Test files take no comment. No amended commit, only follow-up commits. No `npm ci` and no `npm install` in the
  lane. A trial edit goes through `node bin/agc-init.mjs trial`, not `git checkout --`.
- Each commit title carries E729. Before the closing report, no evidence file holds an absolute path,
  `node scripts/lane-status.mjs --lanes e729` is run, and the `covers:` line of the last PASS evidence lists the
  completed task ids with no other text.
- A role dispatched after the sr-engineer commit loads the new guide; code-reviewer reviewing with it is expected.
- The shared generated files (`content/**`, the compose goldens, `test/context-budget.test.mjs`,
  `docs/agent-map.md`, `dist/**`) get no change.

## Cut

| id | desc | depends_on | est. files | touches |
|---|---|---|---|---|
| T-E729-01 | qa-engineer: remove the assertions on the frozen guide copies from five test files (S8 to S12) | none | 5 | `test/e329-integrator-sop-followups.test.mjs`, `test/e393-builder-judge-core.test.mjs`, `test/e434-reviewer-visual.test.mjs`, `test/e438-origin-fenced-labels.test.mjs`, `test/e439-rationale-fenced-stories.test.mjs` |
| T-E729-02 | qa-engineer: remove the `SR_GUIDE` reads from the pre-flight test and delete the frozen copy that has no reader left (S13, S15) | T-E729-01 | 2 | `test/phase-0-5-sop.test.mjs`, `test/fixtures/e603/role-guide-body.txt` |
| T-E729-03 | qa-engineer: remove the loop over old guide passages from the five composing tests (S14) | none | 5 | `test/e603-sr-engineer-core.test.mjs`, `test/e605-qa-engineer-core.test.mjs`, `test/e606-code-reviewer-core.test.mjs`, `test/e607-pm-core.test.mjs`, `test/e609-architect-core.test.mjs` |
| T-E729-04 | sr-engineer: copy the approved sr-engineer, qa-engineer and code-reviewer guides into place (S1 to S3) | none | 3 | `.claude/skills/agc-sr-engineer/SKILL.md`, `.claude/skills/agc-qa-engineer/SKILL.md`, `.claude/skills/agc-code-reviewer/SKILL.md` |
| T-E729-05 | sr-engineer: copy the approved pm and architect guides into place and change the two places of the lane addendum (S4 to S7) | none | 3 | `.claude/skills/agc-pm/SKILL.md`, `.claude/skills/agc-architect/SKILL.md`, `docs/lane-protocol-addendum.md` |
