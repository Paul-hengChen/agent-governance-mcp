# Test report: e526-doc-reads-lane-a (T-E526-01)

Ticket: `docs/tickets/E526.md` (S1–S4). Spec: `specs/e526-doc-reads-lane-a.md`. Test-only change in the nine owned
test files; no source change, so no test is expected red (see `qa_reports/expected-red_e526-doc-reads-lane-a.txt`).

Test-file placement: dispatch brief branch "the nine owned test files only, no new test file" — acted on; no file
created or deleted under `test/`.

## Scenario → Test Map

| scenario | verification | test(s) |
|---|---|---|
| S1 | command (ticket line, run verbatim) | `scripts/check-doc-reads.mjs` over the nine files — exit 0 |
| S2 | command (ticket line, run verbatim) | `node --test` over the nine files — 94 tests, 94 pass, exit 0 |
| S3 | automated test | `test/e177a-manifest.test.mjs` — `AC7 no lane-protocol text in prompt` (key unset) |
| S3 | automated test | `test/e289-render-addendum.test.mjs` — `AC-E289-6 the rendered prompt (key unset and key set) leaks no lane-protocol.md line` |
| S3 | automated test | `test/e290-lane-protocol-generic.test.mjs` — `AC-E290-8: no long line of the generic or addendum file the test writes is copied into the prompt` (key unset and set) |
| S3 | automated test | `test/e290-lane-protocol-generic.test.mjs` — `AC-E290-9: no non-blank trimmed line of the generic or addendum file the test writes equals a trimmed prompt line` (key unset and set) |
| S3 | automated test | `test/e294-lane-enterworktree.test.mjs` — `AC-E294-5: no line (trimmed, over 20 chars) of the docs/lane-protocol.md the test writes appears in the rendered prompt` (key unset) |
| S3 | automated test | `test/e294-lane-enterworktree.test.mjs` — `AC-E294-5: the template-clause fragments, written as whole lines of the test's section 1, never form a whole prompt line` (key unset) |
| S4 | test (existing, unchanged) | `test/e289-render-addendum.test.mjs` — `AC-E289-9 LANE_PROTOCOL_ABSENT only while the key is set; never when unset` |

Each S3 test writes its own `docs/lane-protocol.md` (non-blank lines over 20 chars, plus short lines where the
test checks whole lines) under a temporary install root passed as `installRoot`, asserts the prompt contains
`<install root>/docs/lane-protocol.md`, and asserts none of the written lines appears in the prompt. Key set: the
test writes a temporary primary whose `.current/.config.json` sets `laneProtocolAddendum` to an addendum file it
also writes. Temporary directories are removed (`after` hook or `finally`, `fs.rmSync`).

Per-file counts after the change (S2 run): e177a 10, e246 14, e262 2, e286 8, e289 12, e290 4, e294 2, e295 11,
e296 31 = 94 (base 110 − 16 deleted).

## Changes per file

- e177a: AC7 rewritten (temp install root, key unset). No helper removed.
- e246: `lane-protocol names mailbox lifecycle` deleted.
- e262: AC-E262-2 and `LP` deleted; header comment now says it reads only `content/skill-integrator.md`.
- e286: AC5, AC6, `LANE`, `ADD` deleted; header comment drops the lane-protocol section 7 clause.
- e289: AC-E289-6 rewritten; new `FAKE_PROTOCOL` constant and `fakeProtocolInstallRoot()` helper; the shared
  `installRoot()` helper is untouched (default output `# generic rules\n` byte-identical). AC-E289-9 unchanged.
- e290: AC-E290-2, AC-E290-3, `GENERIC`, `ADDENDUM`, the unused `PROMPT_TEMPLATE_3B` import deleted; AC-E290-8 and
  -9 rewritten on `FAKE_GENERIC` / `FAKE_ADDENDUM` via `renderFake()`; `renderHere()` changed (see Open Interface
  Details); AC-E290-5 and AC-E290-7 test blocks byte-unchanged.
- e294: AC-E294-1, -2, -3 and the 60-character test deleted with `PROTOCOL`, `sec1`, `S1`, `E289_CANDIDATE` and
  `PROMPT_TEMPLATE_3B`; the two AC-E294-5 tests rewritten (render against a written `## 1.` section).
- e295: AC3 and AC5 deleted; LANE half of AC4, addendum half of AC9, addendum assertion of AC10 and the
  check-bookkeeping run of AC12 deleted, titles trimmed per the spec; `LANE` and the `execFileSync` import deleted.
- e296: AC4, AC8, AC9 (validate sweep) and `AC15 own spec` deleted with `OWN_SPEC` and the header line about AC9's
  sweep. `outLines` stays (AC11 uses it).

## Open Interface Details

- **e290 `renderHere()` renders against a temporary primary (not in the spec's Change List).** At base the checker
  also reports `docs/tickets/*.md` for e290; bisecting shows it comes from `renderHere()` passing `primary: ROOT`:
  the scan follows `renderPrompt` into the batch-only ticket lookup (`lookupTicketFiles` under `if (opts.batch)`),
  which AC-E290-7 never takes at runtime. Without a change S1 exits 1. Chosen fix inside the owned file:
  `renderHere()` copies this repo's `.current/.config.json` and `docs/lane-protocol-addendum.md` (`fs.copyFileSync`;
  a copy is not a read per the checker's rules, and render only checks the addendum exists) into a temp primary and
  renders with `installRoot: ROOT` as before. The AC-E290-7 test block and its assertions are byte-unchanged, and
  it still proves that this repo's config yields the two-layer pointer. Alternative not taken: changing
  `scripts/check-doc-reads.mjs` (outside the owned set). Judge: please confirm this reading of "AC-E290-7 stays
  unchanged".
- Fixture text, helper names (`fakeProtocolInstallRoot`, `renderFake`, `renderWith`) and the key-unset coverage
  added to AC-E290-8/-9 are qa-engineer's choice per the spec.
- Ticket S3 `Verification: automated test` left as written: six tests in four files cover it and the ticket format
  allows one named test per line (`docs/ticket-format.md` *Verification forms*); the map above names all six.
- e295 AC9 comment (`E355: … lives in the addendum`) kept: it still explains the surviving E238/E254/E278 assertion.

## Red Reasons

None. Test-only change: every test in the nine files is green (94/94). The S3 rewrites pass against the existing
`renderPrompt` because it already points at the lane protocol without copying it.

## Other runs

- `npm run build`: exit 0; `dist/` unchanged.
- `npm audit --audit-level=high`: exit 0 (moderate `fast-uri` advisories only).
- CI runnability: headless, no human interaction.
