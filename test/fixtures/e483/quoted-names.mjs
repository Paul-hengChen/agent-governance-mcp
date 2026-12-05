// Fixture test file for test/e483-quoted-test-names.test.mjs (S1-S3). Never run by the suite glob
// test/*.test.mjs (it is not in test/ and does not end in .test.mjs). Every test passes; only the names matter.

import { describe, test } from "node:test";

test('calls tw_switch_role("ticket-reviewer")', () => {});

describe('suite "q"', () => {
  test('inner "y"', () => {});
});

test("a 'single' <lt> >gt & amp", () => {});

test("plain &amp; literal", () => {});
