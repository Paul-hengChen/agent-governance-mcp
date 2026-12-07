# Tests — e541-extensionless-root-path (T-E541-01)

Placement: dispatch brief's `Test-file placement` line — created `test/e541-extensionless-root-path.test.mjs`
(pre-authorized); no other test file edited. Fixtures are throwaway git repos / plain dirs under os.tmpdir(),
removed with fs.rmSync in an `after` hook. Public interface only: `node scripts/fanout.mjs waves | check | check --cut | validate`.
CI runnability: headless, `node --test`, needs only `git` on PATH.

## Scenario → Test Map

| scenario | test (file: test/e541-extensionless-root-path.test.mjs) |
|---|---|
| S1 | `S1 — waves reports OWNED_OUTSIDE_ALLOWED for an owned tracked root Dockerfile outside the allowed paths` |
| S2 | `S2 — check --cut accepts a cut touching an owned tracked root Dockerfile and counts it in bounds` |
| S3 | `S3 — check does not report an owned tracked root Dockerfile changed on the lane branch as out of bounds` |
| S4 | `S4 — PROMPT_REGISTRY, an untracked LICENSE and a tracked directory scripts stay prose in owned cells and cuts` (subtests: fixture sanity, validate, check owned line, cut refusal) |
| S6 | `S6 — a forbidden cell listing a tracked root Dockerfile puts it in the lane's forbidden set` |
| S5 | `` S5 — `.`, `..` and a non-ASCII span stay CUT_TOUCHES_MALFORMED_PATH in and outside a git working tree `` (subtests: Copy text, not a git repository, git working tree) |

## Open Interface Details

- S6 observable: chosen the CLI `check` OUT line, `OUT  Dockerfile  (禁止: Dockerfile)` (the existing 禁止
  annotation format, `tools/fanout-manifest.ts` OUT renderer), not the parser's new optional input — keeps the
  test on the public CLI and leaves the `parseManifest` option name/shape to sr-engineer.
- `parseManifest` new input (name, shape) and the exact `git ls-files` arguments: not pinned by any test; any
  optional trailing argument satisfying the spec's build constraints is acceptable.
- S1 primary: `--primary` points at a git repo whose top level tracks `Dockerfile` and holds `docs/tickets/td.md`.
- S3 / S6 / S4 `check`: `--repo <tmp repo> --base main`, lane branch `feat/la-fixture` (manifest branch column);
  the manifest sits outside the repo, so the root-file set must come from `--repo`, not the manifest's directory.
- S2 / S4 / S5 `check --cut`: run from the working tree with repo-relative operands (lane-protocol call form, as in
  test/e500-cut-rebaseline.test.mjs); manifest and spec both inside the tree.
- S5 git-tree variant also pins the spec build constraint "no git command when no candidate bare span exists"
  (git shim on PATH; manifest and cut hold no bare candidate: `.`, `..`, non-ASCII are never candidates).
- S5 Copy pin: the refusal for `..` ends with `touches span ".." ` + the verbatim spec string
  cut.malformed.notPathToken.
- Non-ASCII spans used: `Dockérfile` (would otherwise look like a root-file name) and `tools／registry` (fullwidth slash).

## Red Reasons

- S1: waves exits 0 with the ok/reason lines — `Dockerfile` is dropped from lane ld's owned set, so no OWNED_OUTSIDE_ALLOWED.
- S2: exit 2 `CUT_TOUCHES_MALFORMED_PATH` on span "Dockerfile" — no root-file rule in `check --cut`.
- S3: `owned (from 擁有): src/a.ts`, `OUT  Dockerfile`, exit 1 — owned cell drops `Dockerfile`.
- S6: `OUT  Dockerfile` without `(禁止: Dockerfile)` — forbidden cell drops `Dockerfile`.
- S5 (subtest "the refusal carries the Copy / Strings cut.malformed.notPathToken text", and so its parent): the
  refusal text lacks "or the name of a file tracked at the repository root". The other S5 subtests are green (behaviour unchanged by design).
- S4: green already — it pins "as before this change" behaviour (no regression guard is red by design); in the
  git-tree variants it also exercises the new `git ls-files` path once the build lands.

## Not automatable

None (all scenarios `Verification: automated test`).

## Ticket verification field

Not edited: `docs/tickets/E541.md` is outside lane e541's 擁有 cell (`specs/fanout-doc-audit.md`; 禁止 covers every
file outside it), so the SOP step-6 `Verification: test …` rewrite would be an out-of-bounds change at lane close.
The Scenario → Test Map above is the mapping; the integrator may apply it to the ticket on the primary.
