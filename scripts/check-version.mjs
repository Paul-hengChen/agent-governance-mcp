#!/usr/bin/env node
import { readFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf-8"));
const indexSrc = readFileSync(path.join(root, "index.ts"), "utf-8");

const m = indexSrc.match(/name:\s*"agent-governance-mcp",\s*version:\s*"([^"]+)"/);
if (!m) {
  console.error("check:version — could not find Server() version literal in index.ts");
  process.exit(1);
}

if (m[1] !== pkg.version) {
  console.error(
    `check:version — version mismatch: package.json=${pkg.version} index.ts=${m[1]}.\n` +
      "Update both to the same value before building."
  );
  process.exit(1);
}

const distPath = path.join(root, "dist", "index.js");
if (existsSync(distPath)) {
  const distSrc = readFileSync(distPath, "utf-8");
  const dm = distSrc.match(/name:\s*"agent-governance-mcp",\s*version:\s*"([^"]+)"/);
  if (!dm) {
    console.error(
      "check:version — could not find dist version literal: no Server() version literal in dist/index.js.\n" +
        "The compiled artifact exists but is unparseable — run `npm run build`."
    );
    process.exit(1);
  }
  if (dm[1] !== pkg.version) {
    console.error(
      `check:version — dist version mismatch: package.json=${pkg.version} dist/index.js=${dm[1]}.\n` +
        "Rebuild (`npm run build`) so the shipped artifact matches before tagging."
    );
    process.exit(1);
  }
  console.log(`check:version — dist/index.js parity OK (${dm[1]})`);
} else {
  console.log(
    "check:version — note: dist/index.js not present (unbuilt checkout). " +
      "Skipping dist parity check; run `npm run build` before publishing."
  );
}

const lockPath = path.join(root, "package-lock.json");
if (existsSync(lockPath)) {
  let lock;
  try {
    lock = JSON.parse(readFileSync(lockPath, "utf-8"));
  } catch {
    console.error(
      "check:version — could not parse package-lock.json: invalid JSON.\n" +
        "The lockfile exists but is unparseable — regenerate it with `npm install --package-lock-only`."
    );
    process.exit(1);
  }
  if (lock === null || typeof lock !== "object") {
    console.error(
      "check:version — could not find lockfile version fields: package-lock.json is missing " +
        `root "version" and/or packages[""].version (observed root=${lock}, packages[""]=undefined).\n` +
        "The lockfile exists but is not in the expected shape — regenerate it with `npm install --package-lock-only`."
    );
    process.exit(1);
  }
  const lockRootVersion = lock.version;
  const lockPackagesRootVersion =
    lock.packages && lock.packages[""] && lock.packages[""].version;
  if (lockRootVersion === undefined || lockPackagesRootVersion === undefined) {
    console.error(
      "check:version — could not find lockfile version fields: package-lock.json is missing " +
        `root "version" and/or packages[""].version (observed root=${lockRootVersion}, packages[""]=${lockPackagesRootVersion}).\n` +
        "The lockfile exists but is not in the expected shape — regenerate it with `npm install --package-lock-only`."
    );
    process.exit(1);
  }
  if (lockRootVersion !== pkg.version || lockPackagesRootVersion !== pkg.version) {
    console.error(
      `check:version — lockfile version mismatch: package.json=${pkg.version} ` +
        `package-lock.json root version=${lockRootVersion} packages[""].version=${lockPackagesRootVersion}.\n` +
        "Run `npm install --package-lock-only` to refresh the lockfile before building."
    );
    process.exit(1);
  }
  console.log(`check:version — package-lock.json parity OK (${lockRootVersion})`);
} else {
  console.log(
    "check:version — note: package-lock.json not present. Skipping lockfile parity check."
  );
}

try {
  const changelog = readFileSync(path.join(root, "CHANGELOG.md"), "utf-8");
  const versions = [...changelog.matchAll(/^##\s+\[(\d+\.\d+\.\d+)\]/gm)].map((x) => x[1]);
  if (versions.length > 0 && versions[0] !== pkg.version) {
    console.error(
      `check:version — CHANGELOG.md latest release is ${versions[0]} but package.json is ${pkg.version}.\n` +
        "Add a new CHANGELOG entry before bumping the package version."
    );
    process.exit(1);
  }
} catch {
}

try {
  execSync("git rev-parse --git-dir", { cwd: root, stdio: "ignore" });
  const tagName = `v${pkg.version}`;
  try {
    execSync(`git rev-parse --verify --quiet refs/tags/${tagName}`, {
      cwd: root,
      stdio: "ignore",
    });
    const head = execSync("git rev-parse HEAD", { cwd: root }).toString().trim();
    const tagged = execSync(`git rev-list -n 1 ${tagName}`, { cwd: root }).toString().trim();
    if (head !== tagged) {
      console.log(
        `check:version — note: HEAD (${head.slice(0, 7)}) is past tag ${tagName} (${tagged.slice(0, 7)}). ` +
          "Bump version + add CHANGELOG entry before tagging next release."
      );
    }
  } catch {
    console.log(`check:version — note: no git tag ${tagName} yet. Tag before publishing.`);
  }
} catch {
}

console.log(`check:version — OK (${pkg.version})`);
