import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { loadConfig, getConfigError } from "../dist/tools/config.js";

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e289-cfg-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

let n = 0;
function ws(body) {
  const dir = path.join(TMP, `w${n++}`);
  fs.mkdirSync(path.join(dir, ".current"), { recursive: true });
  fs.writeFileSync(path.join(dir, ".current", ".config.json"), typeof body === "string" ? body : JSON.stringify(body));
  return dir;
}

test("AC-E289-1 a non-empty string is surfaced byte-verbatim", () => {
  for (const v of ["docs/lane-protocol-addendum.md", "a b/ç 檔.md", "./x/../y.md", "docs//x.md "]) {
    const dir = ws({ schema_version: 2, laneProtocolAddendum: v });
    assert.equal(loadConfig(dir).laneProtocolAddendum, v);
    assert.equal(getConfigError(dir), null);
  }
});

test("AC-E289-1 absent, empty and non-string values are treated as unset, never as an error", () => {
  const cases = [
    { schema_version: 2 },
    { schema_version: 2, laneProtocolAddendum: "" },
    { schema_version: 2, laneProtocolAddendum: 5 },
    { schema_version: 2, laneProtocolAddendum: ["docs/x.md"] },
    { schema_version: 2, laneProtocolAddendum: { path: "docs/x.md" } },
    { schema_version: 2, laneProtocolAddendum: null },
    { schema_version: 2, laneProtocolAddendum: true },
  ];
  for (const body of cases) {
    const dir = ws(body);
    const cfg = loadConfig(dir);
    assert.equal("laneProtocolAddendum" in cfg, false, JSON.stringify(body));
    assert.equal(getConfigError(dir), null, JSON.stringify(body));
  }
});
