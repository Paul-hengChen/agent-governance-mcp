// Coded by @qa-engineer
// Tests (T-E342-01) for specs/e292-sister-repos.md AC-E342-1: `render` applies the ADDENDUM_INVALID rule to the
// FIRST path segment being `..`, so a name such as `..foo` is accepted. WHY: a rule that refused every path starting
// with `..` would make adopters avoid a valid name. Fixtures: temp primaries / install roots under os.tmpdir().

import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { parseManifest, renderPrompt } from "../dist/tools/fanout-manifest.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "e342-doc-")));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

test("AC-E342-1 the documented rule matches the code: `..foo` accepted, `../x` and `..` refused", () => {
  const MANIFEST = fs.readFileSync(path.join(ROOT, "test", "fixtures", "e177a", "fanout-wave7.md"), "utf8");
  const install = path.join(TMP, "install");
  fs.mkdirSync(path.join(install, "docs"), { recursive: true });
  fs.writeFileSync(path.join(install, "docs", "lane-protocol.md"), "# generic\n");
  let n = 0;
  const codesFor = (value) => {
    const primary = path.join(TMP, `p${n++}`);
    fs.mkdirSync(path.join(primary, ".current"), { recursive: true });
    fs.mkdirSync(path.join(primary, "..foo-dir"), { recursive: true });
    fs.writeFileSync(path.join(primary, "..foo"), "# addendum\n");
    fs.writeFileSync(path.join(primary, ".current", ".config.json"), JSON.stringify({ schema_version: 2, laneProtocolAddendum: value }));
    const r = renderPrompt(parseManifest(MANIFEST), "e177a", { summary: "S", reading: ["R"], mailboxRoot: "/m", primary, installRoot: install });
    return r.ok ? [] : r.errors.map((e) => e.code);
  };
  assert.deepEqual(codesFor("..foo"), [], "a first segment that merely starts with .. is accepted");
  for (const refused of ["..", "../x.md", "a/../../x.md", "/abs/x.md", "~/x.md", ".", "a/.."]) {
    assert.deepEqual(codesFor(refused), ["ADDENDUM_INVALID"], refused);
  }
});
