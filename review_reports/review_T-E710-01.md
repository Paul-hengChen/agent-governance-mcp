# Review — e710-sharp-upgrade

covers: T-E710-01, T-E710-02, T-E710-03

## Summary
Raises the `sharp` override and lock file to 0.35.6, lets npm 12 run the install script of `better-sqlite3`, and corrects `docs/dependency-advisories.md`; three product files, identical to the human-approved patch (every added and removed line compared).

## AC Completeness
S1 — implemented — package.json `overrides`, package-lock.json; `npm ci` with npm 12.0.1 in a fresh copy of the commit installs sharp 0.35.6 with libheif 1.23.7; npm 10.9.11 writes the lock file again byte-identical
S2 — implemented — docs/dependency-advisories.md, *sharp* and *cross-spawn* tables; the 17 ids are exactly the published high advisories of libheif that cover 1.23.5 and that this record did not hold; the `cross-spawn` range and fix match the published advisory
S3 — implemented — docs/dependency-advisories.md, *What a person gets who installs agc through `npx`*; both table rows reproduced with a package made from tag v6.0.1, the audit results included; the statement that only HTTP mode uses the two packages checked in `tools/rag.ts`, `prompts/build.ts`, `tools/storage-sqlite.ts` and `index.ts`
S4 — implemented — docs/dependency-advisories.md, *ip-address* and *zod*; no rate limiter in `transport/http.ts`; the text names all seven arrays, `ac_execution_log` included, and `tools/registry.ts` caps exactly these seven
S5 — implemented — package.json `allowScripts`; after `npm ci` with npm 12.0.1 in a fresh copy `better-sqlite3` opens an in-memory database

## Correctness
ok

## Quality
recommended — docs/dependency-advisories.md, *What a person gets who installs agc through `npx`* — "The install commands for stdio mode leave the optional packages out" is not yet true of the commands in README.md and docs/install.md. The approved decision (R11) assigns those commands to tickets E716 and E717 of the same run, and their ready patches change them, so the sentence states a decision and is not a defect of this diff; both tickets must be merged before the next release.

## Architecture
ok

## Security
optional — package.json `allowScripts` — `true` allows the script of every later version of `better-sqlite3`; the lock file with its integrity hashes limits this to the locked version for `npm ci`.

## Performance
ok

## Verdict
APPROVED — all five scenarios hold in their effect, not only in the ticket's commands, and no finding blocks. No line coverage applies: no source file changed.
