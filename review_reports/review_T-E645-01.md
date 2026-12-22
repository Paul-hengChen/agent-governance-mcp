# Review — T-E645-01

covers: T-E645-01, T-E645-02

## Summary
The install guide's comment scan paragraph is rewritten for the added-comment scan, and the config guide and contributor file map take the scan's new name: three one-line document edits, scope S1–S5 of `docs/tickets/E645.md`.

## AC Completeness
S1 — implemented — docs/install.md:161; the numstat against the merge-base is 1 added, 1 removed
S2 — implemented — docs/config.md:242, CONTRIBUTING.md:48
S3 — implemented — docs/install.md:161
S4 — implemented — docs/install.md:161; the directive and language pairs, which the command does not check, were compared with `directives` in tools/comment-scan.ts and run through `analyzeText` in all 11 languages: each is exempt only in the language the paragraph names
S5 — implemented — docs/install.md:161

## Correctness
optional — docs/install.md:161 — the text says a directive counts "when it opens the comment", but the scan matches each comment line, so a line that starts with `# noqa` inside a docstring, or with `// eslint-` inside a `/* */` span, is not flagged either. This comes from E644's scanner and is rare.
optional — docs/install.md:161 — holes in C# raw `$"""…"""` strings are not tracked either (tools/comment-lang-c.ts has no hole for any C# string), and the entry names only `$"…"` and `$@"…"`. The previous text did not name the raw form.

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — every statement of the paragraph checked against the scanner holds, the removed misread entries are either about rules E644 deleted or no longer misread (Kotlin, Swift and Ruby interpolation is read correctly to depth four), and no finding blocks it.
