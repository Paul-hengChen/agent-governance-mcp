import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync, execSync } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const PROJECT_ROOT = path.resolve(path.dirname(__filename), "..");
const AGC_INIT = path.join(PROJECT_ROOT, "bin", "agc-init.mjs");

const AGC_VERSION = JSON.parse(
  fs.readFileSync(path.join(PROJECT_ROOT, "package.json"), "utf-8"),
).version;

const ADAPTERS = [
  { rel: "CLAUDE.md", mode: "upsert" },
  { rel: "AGENTS.md", mode: "skip" },
  { rel: ".antigravityrules", mode: "skip" },
];

function mkTmp(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function runAgc(cwd, args) {
  return spawnSync(process.execPath, [AGC_INIT, ...args], {
    cwd,
    encoding: "utf-8",
  });
}

test("AC-2: agc init creates all three adapter files stamped with the installed agc version", () => {
  const ws = mkTmp("agc-adapters-ac2-");
  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  for (const { rel } of ADAPTERS) {
    const abs = path.join(ws, rel);
    assert.ok(fs.existsSync(abs), `${rel} must be created`);

    const content = fs.readFileSync(abs, "utf-8");
    assert.ok(
      content.includes(`agc-version: ${AGC_VERSION}`),
      `${rel} must contain agc-version: ${AGC_VERSION} (got: ${content.slice(0, 200)})`,
    );
    assert.ok(
      !content.includes("{{AGC_VERSION}}"),
      `${rel} must not contain raw {{AGC_VERSION}} placeholder`,
    );
  }

  assert.match(r.stdout, /CLAUDE\.md/, "stdout must mention CLAUDE.md");
  assert.match(r.stdout, /AGENTS\.md/, "stdout must mention AGENTS.md");
  assert.match(r.stdout, /\.antigravityrules/, "stdout must mention .antigravityrules");
});

test("AC-3a: agc init skips AGENTS.md and .antigravityrules when they already exist", () => {
  const ws = mkTmp("agc-adapters-ac3a-");
  const sentinel = "# custom user content — must not be clobbered\n";
  fs.writeFileSync(path.join(ws, "AGENTS.md"), sentinel);
  fs.writeFileSync(path.join(ws, ".antigravityrules"), sentinel);

  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.equal(
    fs.readFileSync(path.join(ws, "AGENTS.md"), "utf-8"),
    sentinel,
    "AGENTS.md must be byte-for-byte unchanged",
  );
  assert.equal(
    fs.readFileSync(path.join(ws, ".antigravityrules"), "utf-8"),
    sentinel,
    ".antigravityrules must be byte-for-byte unchanged",
  );
  assert.match(r.stdout, /Skipped.*AGENTS\.md/, "stdout must report AGENTS.md skipped");
  assert.match(r.stdout, /Skipped.*\.antigravityrules/, "stdout must report .antigravityrules skipped");
});

test("AC-3b: agc init upserts CLAUDE.md idempotently — BEGIN marker count stays 1, user prose preserved", () => {
  const ws = mkTmp("agc-adapters-ac3b-");

  const r1 = runAgc(ws, ["init"]);
  assert.equal(r1.status, 0, `first init failed: ${r1.stderr}`);

  const claudePath = path.join(ws, "CLAUDE.md");
  const afterFirstInit = fs.readFileSync(claudePath, "utf-8");
  const USER_PROSE = "\n## My custom section\n\nUser content preserved across re-inits.\n";
  fs.appendFileSync(claudePath, USER_PROSE);

  const r2 = runAgc(ws, ["init"]);
  assert.equal(r2.status, 0, `second init failed: ${r2.stderr}`);

  const after = fs.readFileSync(claudePath, "utf-8");

  const beginCount = (after.match(/<!-- BEGIN agc-adapter -->/g) || []).length;
  assert.equal(beginCount, 1, `CLAUDE.md must have exactly 1 BEGIN marker after 2 inits, got ${beginCount}`);

  assert.ok(
    after.includes("User content preserved across re-inits."),
    "User prose outside markers must survive a second init",
  );

  assert.ok(
    after.includes(`agc-version: ${AGC_VERSION}`),
    `CLAUDE.md must contain agc-version: ${AGC_VERSION} after re-init`,
  );
});

test("AC-4: version stamp in AGENTS.md and .antigravityrules uses # comment form", () => {
  const ws = mkTmp("agc-adapters-ac4-");
  assert.equal(runAgc(ws, ["init"]).status, 0);

  for (const rel of ["AGENTS.md", ".antigravityrules"]) {
    const lines = fs.readFileSync(path.join(ws, rel), "utf-8").split("\n");
    const stampLine = lines.find((l) => l.startsWith("# agc-version:"));
    assert.ok(stampLine, `${rel} must contain a "# agc-version:" line`);
    assert.equal(stampLine, `# agc-version: ${AGC_VERSION}`, `${rel} stamp must match installed version`);
  }
});

test("AC-4: CLAUDE.md version stamp uses HTML comment form inside the marker block", () => {
  const ws = mkTmp("agc-adapters-ac4b-");
  assert.equal(runAgc(ws, ["init"]).status, 0);

  const content = fs.readFileSync(path.join(ws, "CLAUDE.md"), "utf-8");
  assert.match(
    content,
    new RegExp(`<!-- agc-version: ${AGC_VERSION.replace(/\./g, "\\.")} -->`),
    `CLAUDE.md must contain <!-- agc-version: ${AGC_VERSION} --> inside the marker block`,
  );
});

test("AC-5: agc check exits 1 and prints stale message to stderr when adapter stamp is old", () => {
  const ws = mkTmp("agc-adapters-ac5-");

  const OLD_VERSION = "0.0.1";
  fs.writeFileSync(path.join(ws, "AGENTS.md"), `# agc-version: ${OLD_VERSION}\n# stale file\n`);
  fs.writeFileSync(path.join(ws, ".antigravityrules"), `# agc-version: ${OLD_VERSION}\n# stale file\n`);

  const r = runAgc(ws, ["check"]);
  assert.equal(r.status, 1, `exit code must be 1 when stale adapters found (stderr=${r.stderr})`);

  assert.match(
    r.stderr,
    /agc check.*stale adapter.*AGENTS\.md/,
    "stderr must identify AGENTS.md as stale",
  );
  assert.match(
    r.stderr,
    new RegExp(`stamped ${OLD_VERSION}`),
    "stderr must report the stamped version",
  );
  assert.match(
    r.stderr,
    new RegExp(`installed ${AGC_VERSION.replace(/\./g, "\\.")}`),
    "stderr must report the installed version",
  );
});

function withoutHygieneLines(stderr) {
  return stderr
    .split("\n")
    .filter((l) => !l.startsWith("agc check — hygiene"))
    .join("\n");
}

test("AC-6: agc check exits 0 with OK message when all adapters match installed version", () => {
  const ws = mkTmp("agc-adapters-ac6-");
  assert.equal(runAgc(ws, ["init"]).status, 0, "init must succeed before check");

  const r = runAgc(ws, ["check"]);
  assert.equal(r.status, 0, `exit code must be 0 when all adapters current (stderr=${r.stderr})`);
  assert.match(r.stdout, /agc check.*OK/, "stdout must contain OK message");
  assert.match(
    r.stdout,
    new RegExp(AGC_VERSION.replace(/\./g, "\\.")),
    "OK message must include the installed version",
  );
  r.stderr = withoutHygieneLines(r.stderr);
  assert.equal(r.stderr, "", "stderr must be empty when all adapters are current");
});

test("AC-7: agc check exits 0 and produces no output when no adapters are present", () => {
  const ws = mkTmp("agc-adapters-ac7-");

  const r = runAgc(ws, ["check"]);
  assert.equal(r.status, 0, `exit code must be 0 when no adapters present (stderr=${r.stderr})`);
  assert.equal(r.stdout, "", "stdout must be empty (no false alarms)");
  r.stderr = withoutHygieneLines(r.stderr);
  assert.equal(r.stderr, "", "stderr must be empty");
});

test("AC-8: no verbatim constitution line appears in any adapter template (pointer-only)", async () => {
  const { composeConstitution } = await import(path.join(PROJECT_ROOT, "dist", "prompts", "build.js"));
  const constitutionLines = new Set(
    composeConstitution({ chain: true, design: true })
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0),
  );

  const tplDir = path.join(PROJECT_ROOT, "templates", "agent-adapters");
  const tplFiles = ["claude.md", "codex.md", "antigravity.md"];

  for (const tplFile of tplFiles) {
    const tplLines = fs.readFileSync(path.join(tplDir, tplFile), "utf-8")
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    const violations = tplLines.filter((l) => constitutionLines.has(l));
    assert.equal(
      violations.length,
      0,
      `templates/agent-adapters/${tplFile} must contain 0 verbatim constitution lines.\n` +
        `Found ${violations.length}:\n${violations.slice(0, 5).join("\n")}`,
    );
  }
});

test("AC-9a: no subcommand exits 1 and prints usage listing both init and check to stderr", () => {
  const ws = mkTmp("agc-adapters-ac9a-");
  const r = runAgc(ws, []);
  assert.equal(r.status, 1, "no subcommand must exit 1");
  assert.match(r.stderr, /Usage: agc <command>/, "stderr must include Usage: agc <command>");
  assert.match(r.stderr, /\binit\b/, "usage must list 'init' subcommand");
  assert.match(r.stderr, /\bcheck\b/, "usage must list 'check' subcommand");
  assert.equal(fs.existsSync(path.join(ws, ".current")), false, "no .current dir on no-subcommand");
  assert.equal(fs.existsSync(path.join(ws, "tasks.md")), false, "no tasks.md on no-subcommand");
});

test("AC-9b: bogus subcommand exits 2 and prints usage to stderr", () => {
  const ws = mkTmp("agc-adapters-ac9b-");
  const r = runAgc(ws, ["notacommand"]);
  assert.equal(r.status, 2, "bogus subcommand must exit 2");
  assert.match(r.stderr, /Usage: agc <command>/, "stderr must include usage even for bogus subcommand");
});

test("AC22: top-level usage text lists eject", () => {
  const ws = mkTmp("agc-adapters-ac22-");
  const r = runAgc(ws, []);
  assert.equal(r.status, 1, "no subcommand must still exit 1 (unchanged by adding eject)");
  assert.match(r.stderr, /Usage: agc <command>/);
  assert.match(r.stderr, /\binit\b/, "usage must still list 'init'");
  assert.match(r.stderr, /\bcheck\b/, "usage must still list 'check'");
  assert.match(r.stderr, /\bfeature\b/, "usage must still list 'feature'");
  assert.match(r.stderr, /\beject\b/, "usage must list the new 'eject' subcommand");
  assert.match(
    r.stderr,
    /eject \[--yes\] \[--purge-knowledge\]\n\s+Print \(default\) or execute \(--yes\) the removal plan for agc's own\n\s+runtime artifacts, process evidence, and host traces\. --purge-knowledge\n\s+additionally offers to remove design\/, specs\/ and docs\/backlog\.md \(never\n\s+by default\)\. Never interactive\. See docs\/install\.md in agc's repository\./,
  );

  const r2 = runAgc(ws, ["notacommand"]);
  assert.equal(r2.status, 2);
  assert.match(r2.stderr, /\beject\b/, "bogus-subcommand usage must also list 'eject'");
});

test("E711 S7: the help names both cases that pick CLAUDE.local.md and says whose docs/install.md it means", () => {
  const r = runAgc(mkTmp("agc-adapters-e711-s7-"), ["init", "--help"]);
  assert.equal(r.status, 0, r.stderr);
  const help = r.stdout.replace(/\s+/g, " ");
  assert.match(help, /local is picked on a first install into a tracked CLAUDE\.md with local artifacts, or with --knowledge=local /);
  const guides = help.match(/docs\/install\.md(?: in agc's repository)?/g) ?? [];
  assert.notEqual(guides.length, 0, "the help names the install guide");
  assert.deepEqual([...new Set(guides)], ["docs/install.md in agc's repository"]);
});

test("T-LABEL-FIX: agc init reports CLAUDE.md under Updated when file exists without an agc block", () => {
  const ws = mkTmp("agc-label-fix-update-");

  const PRIOR_PROSE = "# My Project\n\nPre-existing user content — must survive agc init.\n";
  fs.writeFileSync(path.join(ws, "CLAUDE.md"), PRIOR_PROSE);

  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.match(r.stdout, /Updated:.*CLAUDE\.md/, "stdout must report CLAUDE.md under Updated:");
  assert.doesNotMatch(
    r.stdout,
    /Created:.*CLAUDE\.md/,
    "stdout must NOT report CLAUDE.md under Created: when file pre-existed",
  );

  const after = fs.readFileSync(path.join(ws, "CLAUDE.md"), "utf-8");

  assert.ok(
    after.includes("Pre-existing user content — must survive agc init."),
    "pre-existing user prose must be preserved after init",
  );

  const beginCount = (after.match(/<!-- BEGIN agc-adapter -->/g) || []).length;
  assert.equal(beginCount, 1, `CLAUDE.md must have exactly 1 BEGIN agc-adapter block, got ${beginCount}`);
});

test("T-LABEL-FIX complement: agc init reports CLAUDE.md under Created in a truly-fresh dir (over-correction guard)", () => {
  const ws = mkTmp("agc-label-fix-create-");

  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  assert.match(r.stdout, /Created:.*CLAUDE\.md/, "stdout must report CLAUDE.md under Created: for a fresh dir");
  assert.doesNotMatch(
    r.stdout,
    /Updated:.*CLAUDE\.md/,
    "stdout must NOT report CLAUDE.md under Updated: for a fresh dir",
  );
});

test("version-poison: stamp and check use the agc package version, not the target workspace's package.json", () => {
  const ws = mkTmp("agc-adapters-version-poison-");

  fs.writeFileSync(
    path.join(ws, "package.json"),
    JSON.stringify({ name: "fake-project", version: "9.9.9" }),
  );

  assert.equal(runAgc(ws, ["init"]).status, 0, "init must succeed");

  for (const { rel } of ADAPTERS) {
    const content = fs.readFileSync(path.join(ws, rel), "utf-8");
    assert.ok(
      content.includes(`agc-version: ${AGC_VERSION}`),
      `${rel} must be stamped with agc version ${AGC_VERSION}, not the workspace's 9.9.9`,
    );
    assert.ok(
      !content.includes("agc-version: 9.9.9"),
      `${rel} must NOT be stamped with the workspace's fake version 9.9.9`,
    );
  }

  const r = runAgc(ws, ["check"]);
  assert.equal(r.status, 0, `check must exit 0 (all adapters at agc version ${AGC_VERSION})`);
  assert.match(r.stdout, /agc check.*OK/, "check must print OK, not a stale warning");
});

function readConfig(ws) {
  return fs.readFileSync(path.join(ws, ".current", ".config.json"), "utf-8");
}

function seedConfig(ws, content) {
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  fs.writeFileSync(path.join(ws, ".current", ".config.json"), content);
}

function findTmpFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".tmp"));
}

test("E100 config class (1): fresh agc init writes host:\"claude-code\" into a brand-new .current/.config.json", () => {
  const ws = mkTmp("e100-cfg-fresh-");
  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  const cfg = JSON.parse(readConfig(ws));
  assert.deepEqual(cfg, { schema_version: 2, host: "claude-code", artifacts: "local" });
  assert.match(r.stdout, /Created:.*\.current\/\.config\.json/, "fresh config must be reported under Created:");
});

test("E100 config class (2): an EXISTING host-less .config.json gains \"host\" on re-run, with schema_version and every other key preserved, and stays valid JSON", () => {
  const ws = mkTmp("e100-cfg-existing-nohost-");
  seedConfig(
    ws,
    JSON.stringify({ schema_version: 1, cutApprovalAutoTier: { "T1": "auto" }, driftBaselineIds: ["a", "b", "c"] }, null, 2) + "\n",
  );
  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  assert.match(r.stdout, /Updated:.*\.current\/\.config\.json/, "must be reported under Updated:, not Skipped");

  const raw = readConfig(ws);
  const cfg = JSON.parse(raw);
  assert.deepEqual(cfg, {
    schema_version: 1,
    cutApprovalAutoTier: { "T1": "auto" },
    driftBaselineIds: ["a", "b", "c"],
    host: "claude-code",
    artifacts: "local",
  });
});

test("E100 config class (3): an existing \"host\": \"cursor\" is preserved (over-correction guard); artifacts is independently upserted since none was declared", () => {
  const ws = mkTmp("e100-cfg-cursor-");
  const before = JSON.stringify({ schema_version: 1, host: "cursor" }, null, 2) + "\n";
  seedConfig(ws, before);
  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  const cfg = JSON.parse(readConfig(ws));
  assert.equal(cfg.host, "cursor", "a deliberate non-Claude-Code host declaration must never be overwritten");
  assert.deepEqual(cfg, { schema_version: 1, host: "cursor", artifacts: "local" });
  assert.match(
    r.stdout,
    /Updated:.*\.current\/\.config\.json/,
    "artifacts was newly added (host itself untouched), so the whole-file report is Updated, not Skipped",
  );
});

test("E100 config class (4): malformed/unparseable .config.json is never clobbered — exit 0, byte-identical, reported under 'Not updated'", () => {
  const ws = mkTmp("e100-cfg-malformed-");
  const before = "{schema_version: 1,}";
  seedConfig(ws, before);
  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, "a pre-existing broken config must not hard-fail agc init");
  assert.equal(readConfig(ws), before, "malformed config must be left byte-identical");
  assert.match(
    r.stdout,
    /Not updated \(rejected, see warnings\):.*\.current\/\.config\.json/,
    "malformed config must be reported in its own bucket, not lumped into Skipped",
  );
  assert.match(r.stderr, /could not add "host"/, "the specific reason must be on stderr");
});

test("E100: falsy host values (\"\", null, false, 0) are all treated as absent and repaired to \"claude-code\", not silently left declared", () => {
  for (const falsy of ["", null, false, 0]) {
    const ws = mkTmp("e100-falsy-");
    const before = { schema_version: 1, host: falsy, driftBaselineIds: ["x"] };
    seedConfig(ws, JSON.stringify(before));
    const r = runAgc(ws, ["init"]);
    assert.equal(r.status, 0, `exit code for host=${JSON.stringify(falsy)} (stderr=${r.stderr})`);
    assert.match(
      r.stdout,
      /Updated:.*\.current\/\.config\.json/,
      `host=${JSON.stringify(falsy)} must be repaired (reported Updated), not treated as a deliberate declaration`,
    );
    const cfg = JSON.parse(readConfig(ws));
    assert.deepEqual(
      cfg,
      { schema_version: 1, host: "claude-code", driftBaselineIds: ["x"], artifacts: "local" },
      `host=${JSON.stringify(falsy)} must repair to "claude-code" with every other key preserved`,
    );
  }
});

test("E100 reparse-guard proof: truthy-but-unusable host shapes a plain !host check would miss are still repaired or safely rejected", () => {
  const wsNum = mkTmp("e100-guard-number-");
  seedConfig(wsNum, JSON.stringify({ schema_version: 1, host: 42 }));
  const rNum = runAgc(wsNum, ["init"]);
  assert.equal(rNum.status, 0);
  assert.deepEqual(JSON.parse(readConfig(wsNum)), { schema_version: 1, host: "claude-code", artifacts: "local" });
  assert.match(rNum.stdout, /Updated:.*\.current\/\.config\.json/);
});

test("E100 reparse-guard proof: a wrong-occurrence splice never proceeds — nested \"host\" sorting before a falsy top-level \"host\" leaves the file byte-identical", () => {
  const ws = mkTmp("e100-guard-shadowed-");
  const before = JSON.stringify({ host: { a: 1 }, n: { host: "x" } });
  seedConfig(ws, before);
  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);
  const cfg = JSON.parse(readConfig(ws));
  assert.deepEqual(cfg.host, { a: 1 }, "host must never be splice-corrupted by the wrong-occurrence match");
  assert.deepEqual(cfg.n, { host: "x" }, "the nested shadow key must be untouched");
  assert.equal(cfg.artifacts, "local", "artifacts is independently upserted (no shadow-key ambiguity for this key)");
  assert.match(
    r.stderr,
    /could not add "host"/,
    "the shadowed-key class must still be rejected for host specifically, never falsely reported as fixed",
  );
});

test("E100 formatting preservation: CRLF line endings, tab indentation, single-line, and {} are each preserved except for the one spliced line", () => {
  const cases = [
    { name: "CRLF", content: '{\r\n  "schema_version": 1,\r\n  "driftBaselineIds": ["a","b"]\r\n}\r\n' },
    { name: "tab-indent", content: '{\n\t"schema_version": 1\n}\n' },
    { name: "single-line", content: '{"schema_version":1,"driftBaselineIds":["a","b","c"]}' },
    { name: "empty-object", content: "{}" },
  ];
  for (const { name, content } of cases) {
    const ws = mkTmp(`e100-fmt-${name}-`);
    seedConfig(ws, content);
    const r = runAgc(ws, ["init"]);
    assert.equal(r.status, 0, `${name}: exit code (stderr=${r.stderr})`);
    const after = readConfig(ws);
    const parsed = JSON.parse(after);
    assert.equal(parsed.host, "claude-code", `${name}: host must be present`);
    if (content.includes("\r\n")) {
      assert.ok(after.includes("\r\n"), `${name}: CRLF line endings must be preserved`);
    }
    if (content.includes("\t")) {
      assert.ok(after.includes("\t"), `${name}: tab indentation must be preserved`);
    }
    if (!content.includes("\n") && name === "single-line") {
      assert.equal(after.split("\n").length, 1, `${name}: must stay single-line`);
    }
  }
});

test("E100 formatting preservation: a large real-shaped driftBaselineIds array is left byte-identical apart from the inserted host + artifacts lines", () => {
  const bigArray = Array.from({ length: 200 }, (_, i) => `T${i}`);
  const ws = mkTmp("e100-fmt-large-array-");
  const before = JSON.stringify({ schema_version: 1, driftBaselineIds: bigArray }, null, 2) + "\n";
  seedConfig(ws, before);
  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0);
  const after = readConfig(ws);
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");
  assert.equal(afterLines.length, beforeLines.length + 2, "exactly two lines must be added (artifacts + host)");
  const beforeArrayLines = beforeLines.filter((l) => l.trim().startsWith('"T'));
  const afterArrayLines = afterLines.filter((l) => l.trim().startsWith('"T'));
  assert.deepEqual(afterArrayLines, beforeArrayLines, "driftBaselineIds array lines must be byte-identical");
});

test("E100: no *.tmp residue is left in .current/ after any config mutation (updated, falsy-repair, or rejected malformed)", () => {
  const scenarios = [
    { name: "updated", content: JSON.stringify({ schema_version: 1 }) },
    { name: "falsy-repair", content: JSON.stringify({ schema_version: 1, host: "" }) },
    { name: "cursor-skip", content: JSON.stringify({ schema_version: 1, host: "cursor" }) },
    { name: "malformed", content: "{not json" },
  ];
  for (const { name, content } of scenarios) {
    const ws = mkTmp(`e100-tmp-residue-${name}-`);
    seedConfig(ws, content);
    const r = runAgc(ws, ["init"]);
    assert.equal(r.status, 0, `${name}: exit code (stderr=${r.stderr})`);
    const residue = findTmpFiles(path.join(ws, ".current"));
    assert.deepEqual(residue, [], `${name}: no .tmp file may remain in .current/, found: ${residue.join(", ")}`);
  }
});

test("T-E100-03: CLAUDE.md adopter prose survives the atomic write on BOTH mutating branches (\"updated\" and \"appended\"), and no CLAUDE.md.*.tmp remains", () => {
  const wsAppended = mkTmp("e100-claude-appended-");
  const proseAppended = "# Adopter project\n\nSome custom prose above.\n\nMore custom prose below.\n";
  fs.writeFileSync(path.join(wsAppended, "CLAUDE.md"), proseAppended);
  const rA = runAgc(wsAppended, ["init"]);
  assert.equal(rA.status, 0);
  const afterAppended = fs.readFileSync(path.join(wsAppended, "CLAUDE.md"), "utf-8");
  assert.ok(afterAppended.includes("Some custom prose above."), "appended: prose above must survive");
  assert.ok(afterAppended.includes("More custom prose below."), "appended: prose below must survive");
  assert.equal(findTmpFiles(wsAppended).length, 0, "appended: no CLAUDE.md.*.tmp residue in workspace root");

  const wsUpdated = mkTmp("e100-claude-updated-");
  const first = runAgc(wsUpdated, ["init"]);
  assert.equal(first.status, 0);
  const claudePath = path.join(wsUpdated, "CLAUDE.md");
  const seeded = fs.readFileSync(claudePath, "utf-8");
  fs.writeFileSync(
    claudePath,
    "# Adopter project\n\nProse above the block.\n\n" + seeded + "\n\nProse below the block.\n",
  );
  const rU = runAgc(wsUpdated, ["init"]);
  assert.equal(rU.status, 0);
  const afterUpdated = fs.readFileSync(claudePath, "utf-8");
  assert.ok(afterUpdated.includes("Prose above the block."), "updated: prose above must survive");
  assert.ok(afterUpdated.includes("Prose below the block."), "updated: prose below must survive");
  const beginCount = (afterUpdated.match(/<!-- BEGIN agc-adapter -->/g) || []).length;
  assert.equal(beginCount, 1, "updated: exactly one BEGIN marker must remain");
  assert.equal(findTmpFiles(wsUpdated).length, 0, "updated: no CLAUDE.md.*.tmp residue in workspace root");
});

test("E102/R3-A: a symlinked CLAUDE.md is written through the link (fs.realpathSync resolves target before deriving tmpPath) — link, prose, and mode all survive", () => {
  const ws = mkTmp("e102-symlink-through-");
  fs.mkdirSync(path.join(ws, "dotfiles"), { recursive: true });
  const canonical = path.join(ws, "dotfiles", "CLAUDE.md");
  fs.writeFileSync(
    canonical,
    "# Canonical\nprose above\n\n<!-- BEGIN agc-adapter -->\nold block\n<!-- END agc-adapter -->\n\nprose below\n",
  );
  fs.chmodSync(canonical, 0o600);
  const link = path.join(ws, "CLAUDE.md");
  fs.symlinkSync(path.join("dotfiles", "CLAUDE.md"), link);

  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  const linkIsSymlink = fs.lstatSync(link).isSymbolicLink();
  assert.equal(linkIsSymlink, true, "the CLAUDE.md symlink must survive as a symlink, not be replaced by a regular file");

  const canonicalContent = fs.readFileSync(canonical, "utf-8");
  assert.ok(!canonicalContent.includes("old block"), "the canonical symlink target must receive the NEW agc block, not keep the stale one");
  assert.ok(canonicalContent.includes("prose above"), "adopter prose above the markers must survive the write-through");
  assert.ok(canonicalContent.includes("prose below"), "adopter prose below the markers must survive the write-through");
  const beginCount = (canonicalContent.match(/<!-- BEGIN agc-adapter -->/g) || []).length;
  assert.equal(beginCount, 1, "exactly one BEGIN marker must remain in the canonical file");

  const mode = fs.statSync(canonical).mode & 0o777;
  assert.equal(mode, 0o600, "R3-C: a deliberately-restricted 0600 canonical file must not silently widen to 0644 on write-through");

  assert.equal(findTmpFiles(path.join(ws, "dotfiles")).length, 0, "no CLAUDE.md.*.tmp residue beside the resolved (canonical) target");
  assert.equal(findTmpFiles(ws).length, 0, "no CLAUDE.md.*.tmp residue in the workspace root either");

  const check = spawnSync(process.execPath, [AGC_INIT, "check"], { cwd: ws, encoding: "utf-8" });
  assert.equal(check.status, 0, `agc check (stderr=${check.stderr})`);
});

test("E102/backlog-0f: agc init against a DANGLING CLAUDE.md symlink repairs it — exit 0, link preserved, canonical target created with the block (bin/agc-init.mjs:88-89)", () => {
  const ws = mkTmp("e102-dangling-");
  fs.mkdirSync(path.join(ws, "dotfiles"), { recursive: true });
  const link = path.join(ws, "CLAUDE.md");
  fs.symlinkSync(path.join("dotfiles", "CLAUDE.md"), link);

  const r = runAgc(ws, ["init"]);
  assert.equal(r.status, 0, `exit code (stderr=${r.stderr})`);

  const linkStat = fs.lstatSync(link);
  assert.ok(linkStat.isSymbolicLink(), "the dangling CLAUDE.md path must still be a symlink after agc init, not replaced");

  const canonicalPath = path.join(ws, "dotfiles", "CLAUDE.md");
  assert.ok(fs.existsSync(canonicalPath), "the symlink's target must now exist — agc init repairs the dangling link rather than refusing");
  const canonicalContent = fs.readFileSync(canonicalPath, "utf-8");
  assert.match(canonicalContent, /<!-- BEGIN agc-adapter -->/, "the newly-created canonical file must contain the agc adapter block");
  assert.match(canonicalContent, /<!-- END agc-adapter -->/, "the newly-created canonical file must contain the agc adapter block");
});

test("E102/R3-C: a failed write (read-only canonical directory) propagates the error and strands no .tmp, leaving the canonical file and the symlink untouched", () => {
  const ws = mkTmp("e102-failed-write-");
  fs.mkdirSync(path.join(ws, "dotfiles"), { recursive: true });
  const canonical = path.join(ws, "dotfiles", "CLAUDE.md");
  const before = "# Canonical\nprose above\n\n<!-- BEGIN agc-adapter -->\nold block\n<!-- END agc-adapter -->\n\nprose below\n";
  fs.writeFileSync(canonical, before);
  const link = path.join(ws, "CLAUDE.md");
  fs.symlinkSync(path.join("dotfiles", "CLAUDE.md"), link);

  const dotfilesDir = path.join(ws, "dotfiles");
  fs.chmodSync(dotfilesDir, 0o500);
  try {
    const r = runAgc(ws, ["init"]);
    assert.notEqual(r.status, 0, "a write that cannot even create its tmp file must propagate as a failure, not report success");
    assert.match(r.stderr, /EACCES|permission denied/i, `stderr (${r.stderr}) should surface the permission failure`);

    assert.equal(findTmpFiles(dotfilesDir).length, 0, "no CLAUDE.md.*.tmp may be stranded when the write never got the chance to create one");
    const canonicalContent = fs.readFileSync(canonical, "utf-8");
    assert.equal(canonicalContent, before, "the canonical file must be byte-identical to before the failed write");
    assert.ok(fs.lstatSync(link).isSymbolicLink(), "the symlink must remain intact after a failed write");
  } finally {
    fs.chmodSync(dotfilesDir, 0o755);
  }
});

test("E101: codex.md and antigravity.md do NOT carry the standing request", () => {
  const tplDir = path.join(PROJECT_ROOT, "templates", "agent-adapters");
  const codexTpl = fs.readFileSync(path.join(tplDir, "codex.md"), "utf-8");
  const antigravityTpl = fs.readFileSync(path.join(tplDir, "antigravity.md"), "utf-8");

  for (const [name, tpl] of [["codex.md", codexTpl], ["antigravity.md", antigravityTpl]]) {
    assert.doesNotMatch(
      tpl,
      /standing request/i,
      `${name} must NOT carry the judge-dispatch obligation — asserting a Task-tool capability neither host reliably has would be a false promise`,
    );
  }
});

test("E101 (E435): claude.md's judge-dispatch sentence names code-reviewer as the in-context judge and qa-engineer as the test author (Copy)", () => {
  const claudeTpl = fs.readFileSync(path.join(PROJECT_ROOT, "templates", "agent-adapters", "claude.md"), "utf-8");
  const sentence =
    "`code-reviewer` and `qa-engineer` MUST be dispatched via `Task` (agc's shorthand for Claude Code's `Agent` subagent tool): code-reviewer judging in-context, or qa-engineer writing the tests in the builder's context, voids Constitution §3 builder != judge, and the downgrade is invisible to every gate in `GATE_REGISTRY`.";
  assert.equal(claudeTpl.split(sentence).length - 1, 1, "claude.md carries the Copy sentence exactly once");
  assert.ok(!claudeTpl.includes("subagent tool): judging in-context voids"), "the old clause naming no judge is gone");
});

test("E100 dogfood payoff: agc-init-written host:\"claude-code\" flows through to hostCapabilitiesFor().taskTool === true via the real loadConfig() pipeline", async () => {
  const { loadConfig } = await import(path.join(PROJECT_ROOT, "dist", "tools", "config.js"));
  const { hostCapabilitiesFor, composeSkill } = await import(
    path.join(PROJECT_ROOT, "dist", "prompts", "skill-manifest.js")
  );

  const wsFresh = mkTmp("e100-payoff-fresh-");
  assert.equal(runAgc(wsFresh, ["init"]).status, 0);
  const capsFresh = hostCapabilitiesFor(loadConfig(wsFresh).host);
  assert.equal(capsFresh.taskTool, true, "a fresh agc-init workspace must resolve taskTool: true");

  const wsMigrated = mkTmp("e100-payoff-migrated-");
  seedConfig(wsMigrated, JSON.stringify({ schema_version: 1 }));
  const capsBefore = hostCapabilitiesFor(loadConfig(wsMigrated).host);
  assert.equal(capsBefore.taskTool, false, "sanity: pre-migration workspace must resolve taskTool: false");
  assert.equal(runAgc(wsMigrated, ["init"]).status, 0);
  const capsAfter = hostCapabilitiesFor(loadConfig(wsMigrated).host);
  assert.equal(capsAfter.taskTool, true, "post-migration (re-run agc init) workspace must resolve taskTool: true");

  const readContent = (f) => fs.readFileSync(path.join(PROJECT_ROOT, "content", f), "utf-8");
  const composedWithHost = composeSkill("skill-coordinator.md", capsAfter, readContent);
  const composedWithoutHost = composeSkill("skill-coordinator.md", capsBefore, readContent);
  assert.ok(
    composedWithHost.length > composedWithoutHost.length,
    "composed coordinator skill must be strictly larger once agc-init-written host resolves to taskTool: true",
  );
  assert.notEqual(composedWithHost, composedWithoutHost, "host-tagged fragment content must actually differ, not just be present/absent as a flag");
});

test("E104(i): agc check warns on tracked binaries under research/, INCLUDING a non-ASCII (CJK) filename, and stays silent on a text decoy and on a nested out-of-pathspec binary", () => {
  const ws = mkTmp("e104-research-binaries-");
  execSync("git init -q", { cwd: ws });
  execSync("git config user.email a@b.c && git config user.name t", { cwd: ws });

  fs.mkdirSync(path.join(ws, "research", "assets"), { recursive: true });
  fs.mkdirSync(path.join(ws, "sub", "research"), { recursive: true });

  const asciiBinary = path.join(ws, "research", "assets", "leak.png");
  const cjkBinary = path.join(ws, "research", "assets", "螢幕截圖.png");
  const textDecoy = path.join(ws, "research", "notes.md");
  const nestedBinary = path.join(ws, "sub", "research", "deep.png");

  fs.writeFileSync(asciiBinary, "not-really-a-png-but-extension-is-what-matters");
  fs.writeFileSync(cjkBinary, "not-really-a-png-but-extension-is-what-matters");
  fs.writeFileSync(textDecoy, "# just prose, not a tracked binary");
  fs.writeFileSync(nestedBinary, "outside the research/ pathspec anchored at cwd");

  execSync("git add -A", { cwd: ws });
  execSync('git commit -q -m "fixture"', { cwd: ws });

  const r = runAgc(ws, ["check"]);
  assert.equal(r.status, 0, `exit code must stay 0 — advisory only (stderr=${r.stderr})`);

  assert.match(
    r.stderr,
    /tracked binary under research\/: research\/assets\/leak\.png/,
    "must warn on the ASCII-named tracked binary",
  );
  assert.match(
    r.stderr,
    /tracked binary under research\/: research\/assets\/螢幕截圖\.png/,
    "must warn on the CJK-named tracked binary — this is the exact case Round 1's non--z git ls-files silently missed under core.quotePath=true",
  );
  assert.doesNotMatch(
    r.stderr,
    /research\/notes\.md/,
    "must stay silent on a tracked text file — extension allowlist, not content-sniff",
  );
  assert.doesNotMatch(
    r.stderr,
    /sub\/research\/deep\.png/,
    "must stay silent on a binary nested under sub/research/ — the pathspec is cwd-anchored to top-level research/ only",
  );
});

function mkWorktreeFixture(prefix) {
  const primary = mkTmp(`${prefix}primary-`);
  execSync("git init -q", { cwd: primary });
  execSync("git config user.email a@b.c && git config user.name t", { cwd: primary });
  fs.writeFileSync(path.join(primary, "README.md"), "primary checkout\n");
  execSync("git add -A && git commit -q -m init", { cwd: primary });

  const worktree = mkTmp(`${prefix}wt-`);
  fs.rmdirSync(worktree);
  execSync(`git worktree add -q -b ${prefix.replace(/[^a-zA-Z0-9-]/g, "")}branch ${JSON.stringify(worktree)}`, {
    cwd: primary,
  });
  return { primary, worktree };
}

test("E111(i) re-pinned by E385: agc check stays SILENT on a plain untracked real evidence dir (W1) and on a gitignored dir holding a force-added tracked .gitkeep beside untracked evidence (W3) — real dirs are the expected shape, finish harvests them", () => {
  const { worktree } = mkWorktreeFixture("e111-w1w3-");

  fs.mkdirSync(path.join(worktree, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(worktree, "qa_reports", "review_T1.md"), "evidence\n");

  fs.writeFileSync(path.join(worktree, ".gitignore"), "review_reports/\n");
  fs.mkdirSync(path.join(worktree, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(worktree, "review_reports", ".gitkeep"), "");
  execSync("git add -f .gitignore review_reports/.gitkeep", { cwd: worktree });
  execSync('git commit -q -m "gitignore + forced .gitkeep"', { cwd: worktree });
  fs.writeFileSync(path.join(worktree, "review_reports", "review_T2.md"), "evidence\n");

  const r = runAgc(worktree, ["check"]);
  assert.equal(r.status, 0, `advisory must never affect the exit code (stderr=${r.stderr})`);
  assert.doesNotMatch(r.stderr, /qa_reports\//, "W1: plain untracked real dir must be silent");
  assert.doesNotMatch(r.stderr, /review_reports\//, "W3: gitignored dir with a tracked .gitkeep + untracked evidence must be silent");
});

test("E111(ii) re-pinned by E385: agc check WARNS (worktree-evidence.outside-link) when an evidence dir is a symlink resolving OUTSIDE the worktree (S1) — a session isolated to the worktree cannot write through it; exit code stays 0", () => {
  const { primary, worktree } = mkWorktreeFixture("e111-s1-");
  const target = path.join(primary, "qa_reports");
  fs.mkdirSync(target, { recursive: true });
  fs.symlinkSync(target, path.join(worktree, "qa_reports"), "dir");

  const r = runAgc(worktree, ["check"]);
  assert.equal(r.status, 0, `advisory must never affect the exit code (stderr=${r.stderr})`);
  assert.match(r.stderr, /qa_reports\/ is a symlink that resolves outside this linked git worktree/);
});

test("E111(iii): agc check stays silent on every tracked-evidence shape — fully tracked and clean (W6), tracked content plus an untracked straggler which is THIS REPO's own shape (W5), and tracked content with a locally modified tracked file (W7)", () => {
  const { worktree } = mkWorktreeFixture("e111-w5w6w7-");

  fs.mkdirSync(path.join(worktree, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(worktree, "qa_reports", "review_T1.md"), "tracked\n");

  fs.mkdirSync(path.join(worktree, "review_reports"), { recursive: true });
  fs.writeFileSync(path.join(worktree, "review_reports", "review_T2.md"), "tracked\n");

  fs.mkdirSync(path.join(worktree, "specs"), { recursive: true });
  fs.writeFileSync(path.join(worktree, "specs", "feature.md"), "tracked v1\n");

  execSync("git add qa_reports review_reports specs", { cwd: worktree });
  execSync('git commit -q -m "tracked evidence baseline"', { cwd: worktree });

  fs.writeFileSync(path.join(worktree, "review_reports", "review_T3_wip.md"), "uncommitted\n");
  fs.writeFileSync(path.join(worktree, "specs", "feature.md"), "tracked v2 — modified, uncommitted\n");

  const r = runAgc(worktree, ["check"]);
  assert.equal(r.status, 0, `advisory must never affect the exit code (stderr=${r.stderr})`);
  assert.doesNotMatch(r.stderr, /qa_reports\//, "W6: fully tracked and clean must be silent");
  assert.doesNotMatch(
    r.stderr,
    /review_reports\//,
    "W5: tracked dir + untracked straggler must be silent — the remedy is 'commit it', not symlinking the whole directory away",
  );
  assert.doesNotMatch(r.stderr, /specs\//, "W7: tracked content with a locally modified tracked file must be silent");
});

test("E111(iv): agc check stays silent from a PRIMARY checkout regardless of evidence-dir state (P1) — .git is a directory there, not a worktree gitfile, so the whole advisory is a no-op by construction", () => {
  const primary = mkTmp("e111-p1-primary-");
  execSync("git init -q", { cwd: primary });
  execSync("git config user.email a@b.c && git config user.name t", { cwd: primary });
  fs.writeFileSync(path.join(primary, "README.md"), "primary\n");
  execSync("git add -A && git commit -q -m init", { cwd: primary });

  fs.mkdirSync(path.join(primary, "qa_reports"), { recursive: true });
  fs.writeFileSync(path.join(primary, "qa_reports", "review_T1.md"), "real, untracked, in a primary checkout\n");

  const r = runAgc(primary, ["check"]);
  assert.equal(r.status, 0, `advisory must never affect the exit code (stderr=${r.stderr})`);
  r.stderr = withoutHygieneLines(r.stderr);
  assert.equal(r.stderr, "", "a primary checkout must produce zero worktree-evidence warnings regardless of directory state");
});

test("E111 R1 guard re-pinned by E385: a freshly bootstrapped, completely empty evidence dir in a linked worktree is now SILENT (W4) — the real dir is the expected shape", () => {
  const { worktree } = mkWorktreeFixture("e111-w4-");
  fs.mkdirSync(path.join(worktree, "qa_reports"));
  fs.mkdirSync(path.join(worktree, "review_reports"));
  fs.mkdirSync(path.join(worktree, "specs"));

  const r = runAgc(worktree, ["check"]);
  assert.equal(r.status, 0, `advisory must never affect the exit code (stderr=${r.stderr})`);
  for (const rel of ["qa_reports", "review_reports", "specs"]) {
    assert.doesNotMatch(r.stderr, new RegExp(`${rel}\\/`), `${rel}/ empty real dir must be silent`);
  }
});

test("E111: the advisory never changes the exit code — the pre-existing stale-adapter exit-1 path fires independently alongside an outside-link worktree-evidence warning", () => {
  const { primary, worktree } = mkWorktreeFixture("e111-exit-");
  const target = path.join(primary, "qa_reports");
  fs.mkdirSync(target, { recursive: true });
  fs.symlinkSync(target, path.join(worktree, "qa_reports"), "dir");

  const OLD_VERSION = "0.0.1";
  fs.writeFileSync(path.join(worktree, "AGENTS.md"), `# agc-version: ${OLD_VERSION}\n# stale file\n`);

  const r = runAgc(worktree, ["check"]);
  assert.equal(
    r.status,
    1,
    "the stale-adapter gate must still exit 1 even when a worktree-evidence warning also fires — the advisory never suppresses the real gate",
  );
  assert.match(
    r.stderr,
    /qa_reports\/ is a symlink that resolves outside this linked git worktree/,
    "the advisory warning must still be present alongside the stale-adapter message",
  );
  assert.match(r.stderr, /stale adapter.*AGENTS\.md/, "the pre-existing stale-adapter path must be untouched");
});
