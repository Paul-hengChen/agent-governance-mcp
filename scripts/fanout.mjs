#!/usr/bin/env node
import { runValidate, runRender, runCheck, runOwners, usageResult } from "../dist/tools/fanout-manifest.js";

const [sub, ...rest] = process.argv.slice(2);
const routes = { validate: runValidate, render: runRender, check: runCheck, owners: runOwners };

const result =
  sub === "handoff"
    ? (await import("../dist/tools/fanout-handoff.js")).runHandoff(rest)
    : sub === "waves"
      ? (await import("../dist/tools/fanout-waves.js")).runWaves(rest)
      : Object.hasOwn(routes, sub)
        ? routes[sub](rest)
        : usageResult();

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
process.exitCode = result.exitCode;
