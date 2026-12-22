#!/usr/bin/env node
import { runConductorCli, createConductorHostDeps } from "../dist/tools/conductor.js";
process.exitCode = await runConductorCli(process.argv.slice(2), createConductorHostDeps(), process.cwd());
