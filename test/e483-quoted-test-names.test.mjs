// Coded by @qa-engineer
// Tests (T-E483-01) for docs/tickets/E483.md S1-S3, ruling R1: Node's junit reporter writes a `"` in a test name as
// `&amp;quot;`, so readResults() in scripts/scenario-results-node.mjs must turn the once-decoded `&quot;` back into
// `"` in every name attribute (testcase and testsuite), and decode every other character exactly once. Otherwise
// the CI scenario-test check reports a passed test missing because its title never equals the ticket's title.
// Each test runs the real `node --test` with the repo's adapter reporter, so it exercises the Node version CI uses.

import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { parseTicketFile } from "../dist/tools/ticket-file.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ADAPTER_PATH = path.join(ROOT, "scripts", "scenario-results-node.mjs");
const CHECKER = path.join(ROOT, "scripts", "check-scenario-tests.mjs");
const FIXTURE = "test/fixtures/e483/quoted-names.mjs";
const TICKET_FIXTURE = path.join(ROOT, "test", "fixtures", "e483", "done-ticket.md");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "e483-quoted-"));
after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const QUOTED = 'calls tw_switch_role("ticket-reviewer")';

function cleanEnv() {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

/** Runs the fixture file under the real Node runner with the adapter reporter; returns the results path. */
function runReporter(xml) {
  const node = spawnSync(
    process.execPath,
    [
      "--test",
      "--test-reporter=tap",
      "--test-reporter-destination=stdout",
      "--test-reporter=./scripts/scenario-results-node.mjs",
      `--test-reporter-destination=${xml}`,
      FIXTURE,
    ],
    { cwd: ROOT, encoding: "utf8", env: cleanEnv() },
  );
  assert.equal(node.status, 0, `every fixture test passes\n${node.stdout}${node.stderr}`);
  assert.ok(fs.existsSync(xml), `the adapter reporter wrote ${xml}\n${node.stderr}`);
  return xml;
}

let titles;
before(async () => {
  const xml = runReporter(path.join(TMP, "shared.xml"));
  const { readResults } = await import(pathToFileURL(ADAPTER_PATH).href);
  const entries = await readResults(xml);
  for (const e of entries) assert.equal(e.file, FIXTURE, "every entry names the fixture file");
  titles = entries.map((e) => e.title);
});

test('S1 a name with a double quote reads back as written: calls tw_switch_role("ticket-reviewer"), suite "q", suite "q" > inner "y"', () => {
  // WHY: a ticket's Verification line names the test as written in source; a `"` read back as `&quot;` makes CI
  // report a passed test missing. Both testcase names and the testsuite name a nested title is built from count.
  for (const want of [QUOTED, 'suite "q"', 'suite "q" > inner "y"']) {
    assert.ok(titles.includes(want), `title ${JSON.stringify(want)} read back; got ${JSON.stringify(titles)}`);
  }
  for (const t of titles) assert.ok(!t.includes("&quot;"), `no title keeps &quot;: ${JSON.stringify(t)}`);
});

test("S2 the other escaped characters still read back as written, decoded exactly once", () => {
  // WHY: the fix must touch only `&quot;`; decoding the whole attribute twice would turn a test literally named
  // `plain &amp; literal` into `plain & literal`, so it would no longer match its ticket.
  for (const want of ["a 'single' <lt> >gt & amp", "plain &amp; literal"]) {
    assert.ok(titles.includes(want), `title ${JSON.stringify(want)} read back; got ${JSON.stringify(titles)}`);
  }
});

test('S3 the CI check finds a done ticket\'s quoted test name calls tw_switch_role("ticket-reviewer") passed and exits 0', () => {
  // WHY: the end-to-end promise: a done ticket naming a passed test whose name holds `"` passes the CI step,
  // using results the real runner wrote, read through the checker's default adapter.
  const dir = path.join(TMP, "s3");
  fs.mkdirSync(path.join(dir, "tickets"), { recursive: true });
  const text = fs.readFileSync(TICKET_FIXTURE, "utf8");
  // Precondition: the fixture ticket is valid and names the quoted title, so a red result is the checker's.
  assert.deepEqual(parseTicketFile(text).problems, [], "fixture ticket must be valid");
  assert.ok(text.includes(`Verification: test ${FIXTURE} — ${QUOTED}`), "fixture ticket names the quoted test");
  fs.writeFileSync(path.join(dir, "tickets", "q1.md"), text);
  runReporter(path.join(dir, "results.xml"));

  const r = spawnSync(process.execPath, [CHECKER, "--results", "results.xml", "--tickets", "tickets"], {
    cwd: dir,
    encoding: "utf8",
    env: cleanEnv(),
  });
  const raw = r.stdout + r.stderr;
  const out = r.stdout.split("\n").map((l) => l.replace(/\r$/, ""));
  assert.equal(r.status, 0, raw);
  assert.ok(out.includes("check-scenario-tests: ok — 1 named test(s) in 1 done ticket(s) passed"), raw);
});
