# QA test report — e566-e568-integrator-manifests (T-E568-01)

Ticket: docs/tickets/E568.md. Spec: specs/e566-e568-integrator-manifests.md.
Test-file placement: dispatch brief's `Test-file placement` line (create one new `test/e568-<slug>.test.mjs`,
pre-authorized) — acted on that branch; no existing test file touched.

## Scenario → Test Map
| scenario | test file | exact test name |
|---|---|---|
| S1 | test/e568-close-old-manifests.test.mjs | S1: Stage 1 step 6 tells the integrator to delete the other closed manifests in the new manifest's commit and keep those naming a next wave |
| S2 | test/e568-close-old-manifests.test.mjs | S2: with "knowledge": "local" Stage 1 step 6 deletes the closed manifests from the primary checkout's specs/ |
| S3 | — (command scenario, judge runs it) | `node --test test/e329-integrator-sop-followups.test.mjs test/e486-insertion-lane.test.mjs test/e285-integrator-session-handoff.test.mjs` |

## Open Interface Details
- Test file slug: `close-old-manifests` (names the behaviour; follows `e<NNN>-<slug>` convention).
- Both scenarios are checked on the served prompt (built via `PROMPT_REGISTRY` + `buildPromptForRole`, as
  `test/e491-target-branch.test.mjs` does) AND on `content/skill-integrator.md`, each by `## Stage 1` heading
  and step number `6. `, never a line index.
- The Copy sentence is frozen verbatim (byte-equal, exactly once in step 6); placement is pinned as
  `<copy anchor> + " " + <sentence> + " " + "Branch naming `feat/<ticket-id>-<slug>`;"` per the spec's slot.
- S1 also checks, through the exported `isManifestClosed` (dist/tools/fanout-manifest.js), that the quoted
  `狀態：已結案` line is what the parser treats as closed and that a status line naming a next wave is not, so the
  sentence's literal cannot drift from the parser. Those two asserts are green today.
- No tracked `.md` outside content/ is read: `node scripts/check-doc-reads.mjs test/e568-close-old-manifests.test.mjs` exit 0.

## Red Reasons
- S1: red — Stage 1 step 6 (served and content) does not yet hold integrator.stage1.step6.close-old (T-E568-02 not built).
- S2: red — same missing sentence; its knowledge-local clause is absent.

## Runs
- `node --test test/e568-close-old-manifests.test.mjs`: 0/2 pass, 2 fail (expected reds above).
- Green-path probe: Copy sentence applied to a scratch edit of content/skill-integrator.md at the spec's slot,
  then `git checkout -- content/skill-integrator.md`: 2/2 pass. Content file left unchanged.
- CI runnability: headless `node --test`, no interaction.
