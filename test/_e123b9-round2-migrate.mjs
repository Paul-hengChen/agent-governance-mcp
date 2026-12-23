import { readHandoffState } from "../dist/tools/handoff-parse.js";

const [, , workspacePath] = process.argv;
const json = readHandoffState(workspacePath);
process.stdout.write(json);
