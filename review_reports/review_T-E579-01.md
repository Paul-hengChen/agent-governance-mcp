# Review — T-E579-01

covers: T-E579-01, T-E579-02

## Summary
Rewrites three sentences in `docs/agent-map.md`: the Lane lifecycle `--abandoned` clause (line 216), the fan-out manifest Instance (line 130) and the feature spec entry's release 7a sentence (line 139). The change is doc-only, 3 lines changed in that one file (`git diff 67528cb5..HEAD`). qa-engineer added no test: S1 needs a person, and S3 and S2 are commands.

## AC Completeness
S1 — implemented — the judge read each line against the code it cites. Line 216 cites `bin/agc-init.mjs:2924-2945`, which is exactly `applyAbandonEvidence`, from its signature to its closing brace. That function runs `git rm` on the tracked reports plus the specs the lane added, then makes one commit on the branch, and it does nothing when no file is staged. Line 216 also cites `bin/agc-init.mjs:1503-1508`, the help text: "--abandoned deletes the lane's tracked qa_reports/ + review_reports/ files named with the ticket id and the specs the lane added ... with git rm in one commit on the branch, removes the worktree, and keeps the branch". Line 130's Instance is `git show beb8be3a:specs/fanout-agent-architecture-map.md`, and the object exists. Line 139 cites `scripts/release.mjs:443-452`, which runs from `const specTracked` to `if (specTracked && existsSync(...)) r.remove(spec, ...)`, inside `step7a` (`scripts/release.mjs:410,431`). The final sign-off for S1 stays with the human (device-or-person).
S3 — implemented — the command run verbatim exits 0. It exited 1 at base, as qa-engineer recorded.
S2 — implemented — the command run verbatim exits 0. The map is 48,758 bytes against a cap of 102,400.

## Correctness
ok — all three sentences match the code. A word diff shows that only the three intended phrases changed. The Rulings index lines still say `abandoned/` in a historical-ruling context. They do not contain `abandoned/<ticket-id>/`, and they are correctly left alone.
optional — docs/agent-map.md:139 — the range 443-452 covers the `specTracked` test and the removal, but not the `git add --update` staging at lines 453 and after. This is enough to support "only when git tracks it".

## Quality
ok

## Architecture
ok — scope is `docs/agent-map.md` plus lane bookkeeping and the qa artifacts (`git diff --stat 67528cb5..HEAD`), all within the allowed paths. No other text in the map changed.

## Security
ok — the change uses repo-relative citations only. It adds no personal details and no secrets.

## Performance
ok — documentation only.

## Verdict
APPROVED — all three lines match the cited code, S3 and S2 pass verbatim, and the full suite and the scenario checker are clean.
