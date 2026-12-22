#!/usr/bin/env node
import { runMergeInvariantsCli } from "../dist/tools/merge-invariants.js";

const result = runMergeInvariantsCli(process.argv.slice(2), process.cwd());
if (result.code === "PASS" || result.code === "FAIL") console.log(result.report);
else console.error(result.report);
process.exit(result.exitCode);
