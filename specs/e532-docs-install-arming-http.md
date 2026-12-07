# e532-docs-install-arming-http

## Problem Statement
Three adopter guides (`docs/install.md`, `docs/arming.md`, `docs/http-mode.md`) describe the tool partly as it was, not as it is: missing `agc init --pr-auto-merge` and `agc feature finish --pr`, an incomplete `agc feature start` / `finish` description, a wrong statement about pending-ticket handling, a wrong SessionStart-hook payload, a dead README pointer and a stale `#v3.94.0` pin, plus "since …" and ticket-id history. The human ruled (R1, R6, R24–R27 of `docs/discussions/2026-12-07-install-pins-e521.md`) that these living guides are rewritten to describe only the current tool.

## User Stories
- As an adopter, I want the install guide to describe every current `agc init` / `agc feature` option and behaviour, so that I can install and run lanes without reading `bin/agc-init.mjs`.
- As an adopter arming an opt-in, I want `docs/arming.md` to point at sections that exist, so that I can wire the usage hook.
- As an adopter running HTTP mode, I want the HTTP guide to use the same pin as the install guide, so that I never start a stale server version.

## Acceptance Criteria
Ticket: docs/tickets/E532.md

Scenarios: S1, S2, S3, S4.

- S1, S2, S3 — one-off command checks: their ticket Verification commands, run verbatim from the worktree root, are the proof. No committed test file (R11: no test reads a tracked `.md`; R23).
- S4 — `device-or-person`: after code-reviewer PASS the ticket status becomes `stopped — awaiting manual verification`; the human reads the three guides on the pull request / pushed lane branch (R18).

Baseline on this worktree at `d79f7275` (pm ran the commands): S1 exit 0 (already green after E521), S2 exit 1, S3 exit 1 (`pr-auto-merge`, `--pr`, `arming README`, `http version label`).

### Known errors the builder must fix (each verified against code, not against this list)
Line numbers are on `d79f7275`; re-locate by content if they moved.

| # | doc | error | builder verifies by reading |
|---|---|---|---|
| K1 | `docs/install.md` | no section for `agc init --pr-auto-merge=true\|false` | `bin/agc-init.mjs` usage line `:42`, parser `:481-484`, and the code that writes the `prAutoMerge` key (what values are accepted, what is written, what an invalid value does) |
| K2 | `docs/install.md` §`agc feature start` | omits the `nodeModulesLinks` symlinks and the copy of the primary's `.current/.config.json` (only when the checkout has none and git ignores it; a snapshot), and the ignored `CLAUDE.local.md` byte-copy | help text `bin/agc-init.mjs:1478-1490` and the `feature start` implementation |
| K3 | `docs/install.md` §`agc feature finish` | heading/signature lacks `[--pr <n>]` | help text `:1491` and the finish parser |
| K4 | `docs/install.md` §`--shipped` | omits: move of `.current/<lane>/` to `.current/history/<YYYY-MM>/<lane>/`; `lane_closed` pointer (`pr=<n>` or none) under `## Closed Lanes` in `tasks.md`; the commit on `--base`; deletion of the origin branch (hint, not failure, when no origin / no remote branch) | help text `:1492-1498` and the shipped path |
| K5 | `docs/install.md:260` (`--abandoned` step 2) | says "No pending-ticket file is touched", while the help text (`:1502-1511`) says committed `.current/<lane>/pending-tickets.md` findings get real ids, are appended to `docs/backlog.md` and committed on `--base` in the primary checkout, for both `--shipped` and `--abandoned`; worktree-only file → warning + copy under `.current/history/<YYYY-MM>/<lane>/`; `target_repo:` findings get no id and are listed on stderr. Also reconcile with `:269` (local-artifacts mode numbers from the worktree without a commit, help `:1520`) | the findings code path (`bin/agc-init.mjs` around `:3260`, `:3465`, `:3510-3545`, `:3717`, `:4374`): write what the code does, in both artifact modes, and the `_mailbox/<lane>/` cleanup (`:1512-1515`) |
| K6 | `docs/install.md:328,330` | `:328` says the hook injects the lite SOP, `:330` says the Coordinator SOP; also "Default since 2026-07-15" history | `bin/agent-governance-context.mjs:122-124`: lite unless `AGC_DEFAULT_SKILL=full` (then the full coordinator); size via `node bin/agent-governance-context.mjs \| wc -c` rather than a hard-coded figure if one is kept |
| K7 | `docs/arming.md:20-21` | points at `README §PostToolUse usage hook`, which no longer exists | link to the `## PostToolUse usage hook` section at the end of `docs/install.md` |
| K8 | `docs/arming.md:6-8` | history told by ticket id ("backlog E27") and an anecdote; R27 | — (wording only) |
| K9 | `docs/http-mode.md:8,25` | pin `#v3.94.0` | R24: no fixed version; same pin as `docs/install.md`, and say where to read the current tag (e.g. the repository's releases / latest tag) |
| K10 | all three | any "since vX", dated "since …", or ticket-id history (R27) | `grep -nE "since\|v[34]\.\|\bE[0-9]{2,3}\b"` over the three files; keep a match only when it describes current behaviour (e.g. `agc feature reseed` "changed since it was seeded" stays) |

### Rulings that constrain the rewrite
- Every install command in `docs/install.md` pins `#v5.0.0`; no other `#v<x.y.z>` anywhere in the file, including prose (R2, R4; the release script rewrites it). `#main` in prose is allowed by S1.
- Pointers that must keep a target section in `docs/install.md`: local artifacts and `--adapter=local` (`bin/agc-init.mjs:54`, `:910`), the `agc eject` disposition table (`:4753`), the opt-in SessionStart hook (`templates/agent-adapters/claude.md:14`). Keep those section headings' anchors stable, or at least present under recognisable headings.
- The usage-hook section stays at the end of `docs/install.md` as `## PostToolUse usage hook …`, after `## Upgrade / pin a version` (`docs/discussions/2026-12-07-readme-v5.1.0.md` R14, R22).
- `docs/arming.md` links into `docs/config.md` sections by key name.
- Structure and wording are otherwise free (R11: no test reads these files); deletion and rewrite from scratch are allowed (R1, R6).

## Copy / Strings
| string id | exact text (quote verbatim) | source |
|---|---|---|
| install.pin | `#v5.0.0` | docs/discussions/2026-12-07-install-pins-e521.md R4 |
| other prose | — | authored-here — free-form adopter-guide prose, accepted by the human under S4 |

## Visual Tokens
| token id | property | value (quote verbatim) | source |
|---|---|---|---|
| N/A | — | — | feature has no visual literals |

## Visual Widgets
| widget id | description | source-node |
|---|---|---|
| N/A | — | feature has no non-primitive widgets |

## Out of Scope
- `README.md` (R21), `content/**`, `templates/**` (R8), any other document, history records (R6, R7).
- Any committed test (R11, R23); `package.json`, `CHANGELOG.md`, other tickets, `specs/fanout-*.md`, `NEW-TICKETS.md`.
- Changing any code behaviour: a doc/code disagreement found while tracing is documented as the code behaves; a suspected code bug becomes a finding in `.current/e532/pending-tickets.md`, not a code change.
- Release bookkeeping (version, CHANGELOG, backlog done-mark): release-engineer / integrator.

## Dependencies / Prerequisites
- Fan-out manifest `specs/fanout-install-pins-e521.md`, lane row `e532`, wave 3; depends on e521, e523–e531 (merged into `main` before this lane was cut at `d79f7275`).
- No `design/` file; mode = no-design. No external references (Resource Audit: zero hits besides repo-internal paths).
- qa-engineer decision: **no test file**. qa-engineer records in `qa_reports/` that S1–S3 are one-off command checks per R11/R23, runs them on the baseline (S2, S3 red; S1 green) and writes `qa_reports/expected-red_e532-docs-install-arming-http.txt` naming the S2 and S3 Verification commands as the expected-red set.

## Cut

| id | desc | depends_on | est. files | touches | design-link |
|---|---|---|---|---|---|
| E532 | Rewrite the install, arming and HTTP-mode guides to describe only the current tool (K1–K10); S1–S3 one-off command checks green; S4 stops at `stopped — awaiting manual verification` after PASS | E521, E523, E524, E525, E526, E527, E528, E529, E530, E531 | 3 | `docs/install.md`, `docs/arming.md`, `docs/http-mode.md` | — |
