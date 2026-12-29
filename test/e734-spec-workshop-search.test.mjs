import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { PROMPT_REGISTRY } from "../dist/tools/registry.js";
import { buildPromptForRole } from "../dist/prompts/build.js";
import { setActiveStorage, FileHandoffStorage } from "../dist/tools/storage.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e734-search-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const SEARCH =
  "Every case that a ticket's prose decides has a scenario (`<agc install>/docs/ticket-format.md`, *Every decided case has a scenario*). Before the ticket review, in the full steps and the short form alike, dispatch one fresh general-purpose subagent for each drafted ticket file to list the cases that no scenario covers. Give it the path of that file and the path and name of that section, and nothing from this session; it reads nothing else, goes through the prose sentence by sentence and writes no file. Answer each case with a scenario, with a corrected sentence, or with the reason why it needs none; a case that needs a new decision goes into the next question batch. Write into the record, for each ticket, how many cases were listed and how each was answered. Search each ticket once, one that is drafted during the review too; prose that changes later brings its scenario with it. On a host without subagents, go through the file yourself.";
const BEFORE = "has a role that may write it.";
const AFTER = "Before asking for approval, in the full steps and the short form alike";

const count = (hay, needle) => hay.split(needle).length - 1;

function served() {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "spec-workshop");
  assert.ok(entry, "the spec-workshop prompt is registered");
  fs.mkdirSync(path.join(TMP, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  const text = buildPromptForRole(entry.skillFile, entry.description, TMP).messages[0].content.text;
  const roots = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
  return roots.reduce((t, root) => t.split(root).join("<agc install>"), text);
}

test("S8: served spec-workshop step 5 has a fresh subagent search each drafted ticket for decided cases without a scenario, once, between the check of the roles and the ticket review", () => {
  const text = served();
  const steps = text.split("\n").filter((l) => l.startsWith("5. **Done condition**"));
  assert.equal(steps.length, 1, "one line is step 5");
  assert.ok(steps[0].includes(`${BEFORE} ${SEARCH} ${AFTER}`), "the sentences stand on the line of step 5, between their two neighbours, one space apart");
  assert.equal(count(text, SEARCH), 1, "the sentences are served once");
});
