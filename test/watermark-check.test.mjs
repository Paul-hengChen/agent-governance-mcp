import { test } from "node:test";
import assert from "node:assert/strict";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const { validateWatermark, buildWatermark, WATERMARK_REGEX } = await import(
  path.join(ROOT, "dist", "lib", "watermark-check.js")
);

test("t-present-correct: correct watermark → present:true, corrected unchanged", () => {
  const reply = "Here is the answer.\n\n— @lite (haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, true, "present must be true");
  assert.equal(result.corrected, reply, "corrected must equal original reply");
});

test("t-absent-appends: missing watermark → present:false, corrected ends with suffix", () => {
  const reply = "Sure, I can help with that.";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false, "present must be false");
  assert.equal(
    result.corrected,
    reply + "\n— @lite (haiku)",
    "corrected must be reply + newline + watermark",
  );
  assert.ok(
    result.corrected.endsWith("\n— @lite (haiku)"),
    "corrected must end with the canonical watermark suffix",
  );
});

test("t-hyphen-treated-absent: hyphen-minus instead of em-dash → present:false", () => {
  const reply = "My reply.\n- @lite (haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false, "hyphen-minus watermark must be treated as absent");
  assert.ok(
    result.corrected.endsWith("\n— @lite (haiku)"),
    "corrected must append the correct em-dash watermark",
  );
});

test("t-wrong-name-treated-absent: wrong name in watermark → present:false", () => {
  const reply = "Done.\n— @sr-engineer (haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false, "mismatched name must be treated as absent");
  assert.ok(
    result.corrected.endsWith("\n— @lite (haiku)"),
    "corrected must append the watermark with the dispatched name",
  );
});

test("t-wrong-tier-treated-absent: wrong tier in watermark → present:false", () => {
  const reply = "Done.\n— @lite (sonnet)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false, "mismatched tier must be treated as absent");
  assert.ok(
    result.corrected.endsWith("\n— @lite (haiku)"),
    "corrected must append the watermark with the dispatched tier",
  );
});

test("t-whitespace-tolerant: trailing/leading whitespace on last line → present:true", () => {
  const reply = "Done.\n  — @lite (haiku)  ";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, true, "whitespace around watermark line must be tolerated");
  assert.equal(result.corrected, reply, "corrected must equal original reply");
});

test("t-whitespace-trailing-newline: trailing blank lines after watermark → present:true", () => {
  const reply = "Done.\n— @lite (haiku)\n\n";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, true, "trailing blank lines must not break detection");
  assert.equal(result.corrected, reply, "corrected must equal original reply");
});

test("t-empty-reply: empty string reply → present:false, corrected is just the watermark", () => {
  const result = validateWatermark("", "lite", "haiku");
  assert.equal(result.present, false, "empty reply must have present:false");
  assert.equal(
    result.corrected,
    "— @lite (haiku)",
    "corrected must be the watermark with no leading newline",
  );
});

test("t-whitespace-only-reply: whitespace-only reply → present:false, corrected is just the watermark", () => {
  const result = validateWatermark("   \n  \n  ", "lite", "haiku");
  assert.equal(result.present, false, "whitespace-only reply must have present:false");
  assert.equal(
    result.corrected,
    "— @lite (haiku)",
    "corrected must be the watermark with no leading newline",
  );
});

test("t-mismatch-no-double-stamp: wrong-name watermark is replaced, not appended alongside", () => {
  const reply = "Body text.\n— @wrong-name (haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false, "mismatched watermark must be reported as absent");
  assert.equal(
    result.corrected,
    "Body text.\n— @lite (haiku)",
    "the wrong trailing watermark line must be replaced by the canonical one, not left in place",
  );
  const occurrences = (result.corrected.match(/—\s@[\w-]+\s\([\w-]+\)/g) || []).length;
  assert.equal(occurrences, 1, "corrected must contain exactly one watermark line, never two");
});

test("t-mismatch-wrong-tier-no-double-stamp: wrong-tier watermark is replaced, not appended alongside", () => {
  const reply = "Body text.\n— @lite (sonnet)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false);
  assert.equal(result.corrected, "Body text.\n— @lite (haiku)");
  const occurrences = (result.corrected.match(/—\s@[\w-]+\s\([\w-]+\)/g) || []).length;
  assert.equal(occurrences, 1, "corrected must contain exactly one watermark line, never two");
});

test("t-mismatch-watermark-only-body: reply that IS only a wrong watermark line replaces cleanly", () => {
  const reply = "— @wrong-name (haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false);
  assert.equal(
    result.corrected,
    "— @lite (haiku)",
    "corrected must be just the canonical watermark — no leading newline, no leftover body",
  );
});

test("t-mismatch-crlf: CRLF body before a wrong watermark is preserved and normalized, no stray \\r", () => {
  const reply = "Body text.\r\n— @wrong-name (haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, false);
  assert.equal(
    result.corrected,
    "Body text.\n— @lite (haiku)",
    "CRLF body must be preserved (normalized to a trailing \\n) and the wrong watermark replaced",
  );
  assert.ok(!result.corrected.includes("\r"), "corrected must not retain a stray carriage return");
});

test("t-mismatch-idempotent: correcting a mismatched watermark twice converges, no double-append", () => {
  const original = "Body text.\n— @wrong-name (opus)";
  const pass1 = validateWatermark(original, "lite", "haiku");
  assert.equal(pass1.present, false, "first call: mismatched watermark reported as absent");
  assert.equal(pass1.corrected, "Body text.\n— @lite (haiku)");

  const pass2 = validateWatermark(pass1.corrected, "lite", "haiku");
  assert.equal(
    pass2.present,
    true,
    "second call on the corrected reply must see the canonical watermark as present",
  );
  assert.equal(
    pass2.corrected,
    pass1.corrected,
    "second pass must not further mutate the already-corrected reply",
  );
  const occurrences = (pass2.corrected.match(/—\s@[\w-]+\s\([\w-]+\)/g) || []).length;
  assert.equal(
    occurrences,
    1,
    "watermark must appear exactly once — never accumulate across repeated corrections",
  );
});

test("t-idempotent: correct once then validate again → present:true, no double-append", () => {
  const original = "My answer.";
  const pass1 = validateWatermark(original, "lite", "haiku");
  assert.equal(pass1.present, false, "first call: present must be false (no watermark)");

  const pass2 = validateWatermark(pass1.corrected, "lite", "haiku");
  assert.equal(pass2.present, true, "second call: present must be true (watermark now present)");
  assert.equal(
    pass2.corrected,
    pass1.corrected,
    "second corrected must equal first corrected (no double-append)",
  );
  const occurrences = (pass2.corrected.match(/— @lite \(haiku\)/g) || []).length;
  assert.equal(occurrences, 1, "watermark must appear exactly once after idempotent correction");
});

test("t-case-insensitive: uppercase tier in reply → present:true", () => {
  const reply = "Done.\n— @lite (Haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, true, "case-insensitive match must accept capitalised tier");
});

test("t-case-insensitive-name: uppercase name in reply → present:true", () => {
  const reply = "Done.\n— @LITE (haiku)";
  const result = validateWatermark(reply, "lite", "haiku");
  assert.equal(result.present, true, "case-insensitive match must accept capitalised name");
});

test("t-buildWatermark-format: buildWatermark uses em-dash and correct format", () => {
  const w = buildWatermark("lite", "haiku");
  assert.equal(w, "— @lite (haiku)", "buildWatermark must use U+2014 em-dash");
  assert.ok(w.startsWith("—"), "first character must be U+2014 (EM DASH)");
  assert.ok(w.includes("@lite"), "must include @<name>");
  assert.ok(w.includes("(haiku)"), "must include (<tier>)");
});

test("t-regex-spec: WATERMARK_REGEX matches spec-documented detection regex", () => {
  assert.ok(WATERMARK_REGEX.test("— @lite (haiku)"), "must match standard watermark");
  assert.ok(WATERMARK_REGEX.test("— @qa-engineer (sonnet)"), "must match hyphenated name");
  assert.ok(WATERMARK_REGEX.test("— @sr-engineer (opus)"), "must match opus tier");
  assert.ok(!WATERMARK_REGEX.test("- @lite (haiku)"), "hyphen-minus must not match");
  assert.ok(!WATERMARK_REGEX.test("– @lite (haiku)"), "en-dash must not match");
  assert.ok(!WATERMARK_REGEX.test("— @lite haiku"), "missing parens must not match");
  assert.ok(!WATERMARK_REGEX.test("— lite (haiku)"), "missing @ must not match");
  assert.ok(!WATERMARK_REGEX.test(""), "empty string must not match");
});

test("t-no-io-imports: dist/lib/watermark-check.js has no I/O module imports", async () => {
  const fs = await import("node:fs");
  const src = fs.readFileSync(path.join(ROOT, "dist", "lib", "watermark-check.js"), "utf-8");
  assert.ok(!src.includes('require("fs")'), 'must not require("fs")');
  assert.ok(!src.includes("require('fs')"), "must not require('fs')");
  assert.ok(!src.includes('require("node:fs")'), 'must not require("node:fs")');
  assert.ok(!src.includes("import("), "compiled output must not use dynamic import()");
});
