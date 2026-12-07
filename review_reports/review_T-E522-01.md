# Review — T-E522-01

## Round 1 — APPROVED — by code-reviewer

## Summary
- Diff `3b36863d...HEAD`: new `scripts/check-doc-reads.mjs` (787 lines) and `test/e522-check-doc-reads.test.mjs` (183 lines), plus the PM spec, the qa report, the expected-red manifest and lane bookkeeping under `.current/e522/`. No other tracked file is touched. This matches the ticket's allowed paths.
- The script is a static tokenizer plus a symbolic path evaluator. Repository root, temp dir, absolute and unknown paths are each held as a sentinel value. It reports `readFileSync`/`readFile` targets that resolve to a tracked `.md` document, helpers expanded at the call site, `git show`/`git archive` run in the repository, and `readdirSync` of a document folder filtered on `.md`.
- I ran every scenario myself. S1–S4 and S6 have real tests that pass (7/7). The S5 command, run verbatim, exits 0 (exact set, no missing or extra file). The S6 command exits 0.
- Verdict: APPROVED. No required findings; three recommended.

## AC Completeness
- S1 — implemented — `scripts/check-doc-reads.mjs:696-701` (read target resolved via `repoRelative`), test `S1 — a direct read under the repository root is reported`
- S2 — implemented — helper expansion `scripts/check-doc-reads.mjs:687-695`, git `:729-755`, test `S2 — a read through a root-joining helper or through git is reported`
- S3 — implemented — exclusions `:42` (content/, templates/, test/fixtures/), `TMP` sentinel `:573`, test `S3 — a temporary copy, a fixture and served text are not reported` (all six named paths confirmed git-tracked, so the negatives mean something)
- S4 — implemented — `:760-772` (usage line on stderr, exit 2), test `S4 — usage errors exit 2 (no argument; nonexistent path)` with two subtests
- S5 — implemented — the ticket command, run verbatim, exits 0 (not covered by a test by design: the command reads ticket docs)
- S6 — implemented — `node scripts/check-doc-reads.mjs test/e522-check-doc-reads.test.mjs` exits 0, and the test file checks the same thing

## Correctness
- Test review (SOP 4): each automatable scenario has one test on the CLI's public interface. The assertions are tight: an exact exit code, and one line containing both the file and the document. Negative control: I copied the tree outside the worktree and disabled the `found.add` in the read branch. S1 and S2 then went red (5 pass, 2 fail), so the tests catch a broken detector. No ticket scenario is missing. Step 4a does not apply: the ticket's verification lines still say `automated test`, and updating them is the coordinator's bookkeeping.
- Over-fitting check (point 3): `grep -nE "e[0-9]{3}|\.test\.mjs"` on the script finds nothing, so no test filename is hardcoded. I also wrote eight probe files using forms that no test and no S5 file was tuned for, and all were reported:
  - `fs.promises.readFile`, and `readFile` from `node:fs/promises` with `path.resolve`
  - `new URL("../docs/install.md", import.meta.url)`
  - a bare `"README.md"` relative to the working directory
  - a hoisted `const DOC = join(...)`
  - a path built from `__dirname`, and a template literal `${REPO}/docs/install.md`
  - `readdirSync(specs).filter(.md)`, reported as `specs/*.md`

  A negative probe also came back clean (exit 0): `existsSync` only, a `cpSync` into a mkdtemp dir followed by reading the copy, a read of `package.json`, and a read of a `.md` file that is not tracked. The rules follow R11's definitions; there are no per-file special cases.
- recommended — `scripts/check-doc-reads.mjs:779`: a syntax error in the scanned file (for example an invalid `\u{zz}` escape) throws out of `cookEscape` at `:69`. Node then exits 1 with a stack trace and prints no offender line, so the run looks like "found an offender". Real test files are valid JS, so no scenario is affected. Wrapping `analyzeFile` so a failure exits 2 would keep E538's guard honest.
- No required findings.

## Quality
- recommended — `task_size` (point 2): the script has 787 lines, above the 300-line budget per sr-engineer task. I accept it. The budget is a ceiling the PM uses when cutting tickets. Here the PM cut, approved by the human, makes this one indivisible script, and splitting it into modules would move the lines without removing any. I list it so the next similar cut can budget for it.
- Comment check (5d): `agc check` raises two long-block warnings, and these are the only two in the repository.
  - `scripts/check-doc-reads.mjs:2` (14 lines) is kept. Lines 3–8 are the CLI contract a caller needs: usage, the exit codes, and the definition of a document. recommended: lines 9–15 describe how the scan works and could shrink to a one-line pointer to `specs/e522-check-doc-reads.md`.
  - `test/e522-check-doc-reads.test.mjs:1` (12 lines) is kept. It explains the S6 constraint, without which the char-code extension and the interpolated exec name would be baffling: a non-obvious warning, which comment discipline allows. Lines 3–6 restate the ticket and could be trimmed (optional).
  - The comments inside function bodies (`:228`, `:274`, `:314`, `:585`) are short warnings about non-obvious points.
- Naming and structure are consistent. The `Env` / `Analyzer` split is readable.

## Architecture
No architecture spec (the spec explains why no architect hop was needed). The script is self-contained, follows the `scripts/check-tickets.mjs` exit-code convention (0/1/2, usage on stderr), and has no dependency on `dist/`. Fits the layout.

## Security
No findings. The only subprocess is `execFileSync("git", ["ls-files", ...])` with a fixed argument array, so there is no shell interpolation. Scanned files are read, never executed or imported. `bindImport` reads relative modules for static analysis only. No secrets. Information hygiene: no absolute local paths or personal data in tracked files.

## Performance
No findings. `git ls-files` runs once per invocation. Each file is tokenized once, and imported modules are cached per absolute path. Helper expansion is capped at depth 4 with a recursion guard. Over all of `test/*.test.mjs` (378 files) the S5 run finishes in seconds.

## Verdict
APPROVED — every scenario S1–S6 passes when I run it myself, the detector generalizes beyond the calibration set, scope is limited to the allowed paths, and every finding is report-only.
