---
name: agc-release-engineer
description: How this repository (agent-governance-mcp) releases a version, in three stages - the preparation of a release, the release gate and the `Release` workflow on GitHub Actions - with the procedure by hand, the release scripts under scripts/ and the guides under references/. Use when asked whether or how to release this repository, to prepare a release or the entry of its change log, to write the brief or the spec of a release gate, to run or read the release workflow, or to finish a release by hand. Not an agc role guide.
---
# Releasing this repository

A release takes three stages, in this order. Each has its own file; read the file of the stage you are in.

| stage | who | what happens | read |
|---|---|---|---|
| 1. Preparation | a session with the human | the human rules the kind of bump and the list of tickets; the entry of the change log is written, checked and read against the code; the brief for the gate is written | `references/preparing-a-release.md` |
| 2. Gate | a `teamwork` session that the human starts with the brief | a spec made from the template; the judge runs every proof and writes PASS; one `docs/*` pull request brings the PASS state, the entry and the spec to `main` | `references/release-gate-spec.md` |
| 3. Workflow | GitHub Actions, dispatched on `main` | a dry run, which rehearses the release on the runner and pushes nothing; then, on the human's word, the real run | `references/release-cd.md` |

When the workflow cannot be used, or stopped after its push: `references/manual-fallback.md`.

## What holds in every stage

- The human decides whether to release, the kind of bump, the list of tickets and the moment of the real run. Recommend with a reason, and never take your own recommendation for the decision.
- A real run starts only on the human's explicit word, given in the session that starts it. The workflow's default is a dry run; a real run is `-f dry_run=false`.
- A dry run comes before every real run, with the same `bump` and `tickets`.
- A branch `release/vX.Y.Z` is never used again and never deleted; a tag is never moved, deleted or made again. A wrong release is followed by a new version.
- When a run stops, report its `RELEASE_STOP` line as it is, or the name of the failed step when it printed none. Do not run it again and do not take it over by hand unless the human says so.
- The entry of the change log describes the diff, not the plan: every sentence is written from the code, and every path it cites is a file of the release (`references/preparing-a-release.md`, *Write the entry*).

## The scripts

All under `scripts/`; run them from the repository root.

| script | use |
|---|---|
| `release.mjs` | the three phases `start`, `prepare` and `publish`. `--dry-run` prints what a phase would do and carries nothing out; `prepare --no-push` stops after the release commit; `--help` prints the usage |
| `check-entry.mjs` | checks an entry of the change log, as a draft file or in `CHANGELOG.md`: the tickets it names, the texts it has to hold and the paths it cites |
| `verify-release.mjs` | the state of CI before and during a release (`--ci-check`), and the check of a finished release (`vX.Y.Z`) |
| `gh-compat.mjs` | the version of `gh` that the scripts need; `release.mjs` imports it |
