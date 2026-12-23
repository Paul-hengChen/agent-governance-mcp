import * as real from "node:fs";
export * from "node:fs";

const crashAfterRename = process.env.CRASH_AFTER_RENAME
  ? Number(process.env.CRASH_AFTER_RENAME)
  : undefined;
let renameCount = 0;

export function renameSync(...args) {
  const result = real.renameSync(...args);
  renameCount++;
  if (crashAfterRename !== undefined && renameCount === crashAfterRename) {
    process.exit(137);
  }
  return result;
}

export default real;
