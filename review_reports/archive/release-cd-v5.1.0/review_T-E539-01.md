# Review — T-E539-01

covers: T-E539-01, T-E539-02, T-E539-03

## Round 1 — APPROVED — by code-reviewer

## Summary
- Dockerfile builder stage now copies `gates/`, `schema/`, `lib/` and `specs/qa-flow-enforcement-architecture.md` before `RUN npm run build` (4 lines).
- `docs/http-mode.md` loses the "Known problem" note (2 lines removed); the `docker build` / `docker run` example is byte-unchanged.
- New S1 test `test/e539-dockerfile-sources.test.mjs` derives the required set from `tsconfig.json` `include` plus the postbuild spec file.
- Diff `2e0fa883...HEAD` touches only allowed paths: Dockerfile, docs/http-mode.md, the test, specs/e539-dockerfile-sources.md, qa_reports/, .current/e539/**.
- Verdict: APPROVED. S3 (device-or-person) is pending manual verification by a person with Docker; it is not passed by this review.

## AC Completeness
AC S1 — implemented — Dockerfile:10,12,14,16; test/e539-dockerfile-sources.test.mjs:66
AC S2 — implemented — docs/http-mode.md:48-50 (note removed, example at :40-46 unchanged)
AC S3 — pending manual verification — device-or-person; Docker not installed on this machine

## Correctness
No required findings.
- Test strength, checked by mutation on a scratch copy outside the worktree (Dockerfile, tsconfig.json, test, dist/lib copied): baseline GREEN; dropping any one COPY of gates, schema, lib, index.ts, tools, guards, prompts, transport or the spec file → RED (9/9); moving `COPY lib` after `RUN npm run build` → RED; moving it to the runtime stage → RED; adding `newdir/**/*.ts` and `extra.ts` to tsconfig include → RED; `COPY lib/ ./lib/` → GREEN (trailing-slash tolerance as the spec allows).
- Sanity asserts (test:78-81) prevent a vacuous green on an emptied include list or broken helper import.
- optional: copying the whole `specs` directory is rejected by the exact-path match (documented in qa_reports/tests_e539-dockerfile-sources.md); stricter than S1 strictly requires, but matches the cut's wording and is harmless.
- The fix addresses both causes named by the ticket (missing tsc sources and the postbuild spec read at scripts/check-transitions-sync.mjs:17,68). `prebuild` (check-version) needs only files already copied.

## Quality
No findings. COPY ordering mirrors tsconfig include order; test comments explain the non-obvious postbuild dependency and are within length norms.

## Architecture
No architecture spec for this feature. Test reuses `getTsConfigSourceDirs` as test/release-staging.test.mjs does.

## Security
No findings. No new inputs, secrets or runtime-stage changes; the extra sources live only in the builder stage and are not shipped in the runtime image.

## Performance
No findings. Builder stage adds four small COPY layers; runtime image unchanged.

## Verdict
APPROVED — S1 and S2 verified (test green and proven sensitive to every required entry; S2 command exit 0), full suite 5235/5238 pass, 0 fail; S3 awaits a person with Docker.
