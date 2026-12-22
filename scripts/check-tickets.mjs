#!/usr/bin/env node
import { runCheckTicketsCli } from "../dist/tools/ticket-file.js";

const { output, exitCode, stream } = runCheckTicketsCli(process.argv.slice(2), process.cwd());
if (stream === "stderr") console.error(output);
else console.log(output);
process.exitCode = exitCode;
