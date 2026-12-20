// Coded by @qa-engineer
// E539 S1 (docs/tickets/E539.md, specs/e539-dockerfile-sources.md): the
// Dockerfile's builder stage must copy every source `npm run build` reads
// before it runs that build. The required list is derived from tsconfig.json's
// `include` array (directories via getTsConfigSourceDirs, single-file entries
// read directly) plus the one spec file the postbuild transitions-sync check
// reads, so a source root added to tsconfig.json later fails this test instead
// of silently breaking `docker build` again.

import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { getTsConfigSourceDirs } from "../dist/lib/tsconfig-source-dirs.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// The postbuild script (scripts/check-transitions-sync.mjs) exits 1 when this
// file is missing, so the image build needs it even though tsc does not.
// E563 S3: the matrix moved from specs/ to docs/ so deleting finished specs
// never removes a build input. E625 S4: the matrix moved again, into the
// architecture guide, and the retired blueprint is gone.
const POSTBUILD_SPEC = "docs/architecture.md";

/** Normalise a COPY source or include entry for comparison: no leading "./", no trailing "/". */
function normalise(p) {
  return p.replace(/^\.\//, "").replace(/\/+$/, "");
}

/**
 * Return the source paths of every COPY instruction in the builder stage
 * (first FROM up to the second FROM) that appears before the first
 * `RUN npm run build`. Line continuations are joined; flags such as
 * `--chown=` are dropped; the last argument (the destination) is dropped.
 */
function builderCopySourcesBeforeBuild(dockerfileText) {
  const logical = dockerfileText
    .replace(/\\\r?\n/g, " ")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"));

  const fromIdx = logical.map((l, i) => (/^FROM\s/i.test(l) ? i : -1)).filter((i) => i >= 0);
  assert.ok(fromIdx.length >= 1, "Dockerfile has no FROM line");
  const stage = logical.slice(fromIdx[0] + 1, fromIdx.length > 1 ? fromIdx[1] : undefined);

  const buildIdx = stage.findIndex((l) => /^RUN\s.*\bnpm run build\b/i.test(l));
  assert.ok(buildIdx >= 0, "builder stage has no `RUN npm run build` line");

  const sources = [];
  for (const line of stage.slice(0, buildIdx)) {
    const m = /^COPY\s+(.*)$/i.exec(line);
    if (!m) continue;
    let args;
    const rest = m[1].trim();
    const jsonStart = rest.replace(/^(--\S+\s+)*/, "");
    if (jsonStart.startsWith("[")) {
      args = JSON.parse(jsonStart);
    } else {
      args = rest.split(/\s+/).filter((a) => !a.startsWith("--"));
    }
    if (args.length < 2) continue;
    sources.push(...args.slice(0, -1).map(normalise));
  }
  return sources;
}

test("S1 — The builder stage copies everything `npm run build` reads", () => {
  const tsconfigPath = path.join(ROOT, "tsconfig.json");
  const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, "utf8"));
  assert.ok(Array.isArray(tsconfig.include), "tsconfig.json has no include array");

  const dirs = getTsConfigSourceDirs(tsconfigPath);
  const files = tsconfig.include
    .filter((e) => typeof e === "string" && !e.includes("/"))
    .map(normalise);

  // Sanity: guards against a broken helper import or an emptied include list
  // turning this test vacuously green.
  for (const d of ["gates", "schema", "lib"]) {
    assert.ok(dirs.includes(d), `getTsConfigSourceDirs must return '${d}'`);
  }
  assert.ok(files.includes("index.ts"), "tsconfig.json include must list index.ts");

  const required = [...dirs, ...files, POSTBUILD_SPEC];
  const copied = new Set(
    builderCopySourcesBeforeBuild(fs.readFileSync(path.join(ROOT, "Dockerfile"), "utf8")),
  );

  const missing = required.filter((r) => !copied.has(r));
  assert.deepEqual(
    missing,
    [],
    `Dockerfile builder stage does not COPY these build sources before \`RUN npm run build\`: ${missing.join(", ")}`,
  );
});
