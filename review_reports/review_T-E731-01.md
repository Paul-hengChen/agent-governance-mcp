# Review — e731-tool-error-text

covers: T-E731-01, T-E731-02, T-E731-03

## Summary
A tool call that ends in a thrown error is answered with the message alone, and the tool name and the stack go to standard error (`index.ts` with its built files, one sentence in `docs/architecture.md`, one new test file).

## AC Completeness
S1 — implemented — index.ts:136, test/e731-tool-error-text.test.mjs:97
S2 — implemented — index.ts:136, test/e731-tool-error-text.test.mjs:113
S3 — implemented — index.ts:135, test/e731-tool-error-text.test.mjs:124
S4 — implemented — docs/architecture.md:58, the last sentence of the paragraph, word for word that of the ticket
S5 (added during build) — implemented — index.ts:121-134 unchanged, test/e731-tool-error-text.test.mjs:141

## Correctness
ok

## Quality
ok

## Architecture
ok

## Security
ok

## Performance
ok

## Verdict
APPROVED — each scenario is implemented, and in a scratch copy each of eleven wrong changes to the built handler turned at least one scenario test red.
