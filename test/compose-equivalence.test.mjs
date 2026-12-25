import { test } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), "..");
const GOLDEN_DIR = path.join(ROOT, "test", "fixtures", "compose-golden");

const { buildPromptForRole } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));

const AGC_INSTALL_STAND_IN = "<AGC_INSTALL_ROOT>";
const INSTALL_ROOTS = [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length);
function standInInstallRoot(text) {
  for (const r of INSTALL_ROOTS) text = text.split(r).join(AGC_INSTALL_STAND_IN);
  return text;
}

function readGolden(file) {
  return fs.readFileSync(path.join(GOLDEN_DIR, file), "utf-8");
}

const FEATURE = "cnso-golden-feat";
async function makeWorkspace({ design }) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "cnso-equiv-"));
  setActiveStorage(new FileHandoffStorage());
  const s = new FileHandoffStorage();
  await s.writeState(ws, FEATURE, "In_Progress", [], []);
  if (design) {
    fs.mkdirSync(path.join(ws, "design"), { recursive: true });
    fs.writeFileSync(
      path.join(ws, "design", `${FEATURE}.md`),
      `# Design\n\n## Mode\n\nfigma\n`,
    );
  }
  return ws;
}

const BUILD_SEP = "\n\n---\n\n";
function constitutionOf(promptText) {
  const i = promptText.indexOf(BUILD_SEP);
  assert.notEqual(i, -1, "no skill separator found in prompt output");
  return promptText.slice(0, i);
}

const LITE_SKILL = "skill-coordinator-lite.md";
const CHAIN_SKILL = "skill-sr-engineer.md";

const BUILD_MODES = [
  ["build-lite-nondesign.txt",    LITE_SKILL,  false, false],
  ["build-lite-design.txt",       LITE_SKILL,  true,  false],
  ["build-lite-nondesign-fd.txt", LITE_SKILL,  false, true],
  ["build-lite-design-fd.txt",    LITE_SKILL,  true,  true],
  ["build-full-nondesign.txt",    CHAIN_SKILL, false, false],
  ["build-full-design.txt",       CHAIN_SKILL, true,  false],
  ["build-full-nondesign-fd.txt", CHAIN_SKILL, false, true],
  ["build-full-design-fd.txt",    CHAIN_SKILL, true,  true],
];

for (const [file, skillFile, design, fullDetail] of BUILD_MODES) {
  test(`compose-equivalence: buildPromptForRole(${skillFile}, design=${design}, fullDetail=${fullDetail}) matches the current golden snapshot ${file}`, async () => {
    const ws = await makeWorkspace({ design });
    try {
      const text = buildPromptForRole(skillFile, "equiv-check", ws, fullDetail).messages[0].content.text;
      const actual = standInInstallRoot(constitutionOf(text));
      const golden = readGolden(file);
      assert.ok(!golden.includes("<agc install>"), `${file} holds the install-root stand-in, not the raw <agc install> placeholder (E469 S1)`);
      assert.equal(actual, golden, `current composeConstitution pipeline output must be byte-identical to ${file}`);
    } finally {
      fs.rmSync(ws, { recursive: true, force: true });
    }
  });
}

async function captureHookNow(env) {
  const ws = await makeWorkspace({ design: false });
  try {
    const out = execFileSync(
      "node",
      [path.join(ROOT, "bin", "agent-governance-context.mjs")],
      {
        env: {
          ...process.env,
          CLAUDE_PROJECT_DIR: ws,
          AGC_SERVER_ROOT: ROOT,
          ...env,
        },
        encoding: "utf-8",
      },
    );
    const ctx = JSON.parse(out).hookSpecificOutput.additionalContext;
    const parts = ctx.split("\n---\n");
    assert.ok(parts.length >= 4, "unexpected hook body shape (expected >= 4 \\n---\\n-delimited parts)");
    return parts[1];
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
}

test("compose-equivalence: SessionStart hook (lite/default env) matches the current golden snapshot hook-lite.txt", async () => {
  const actual = standInInstallRoot(await captureHookNow({}));
  const golden = readGolden("hook-lite.txt");
  assert.ok(!golden.includes("<agc install>"), "hook-lite.txt holds no raw <agc install> placeholder (E617 S2)");
  assert.equal(actual, golden, "hook lite-mode constitution output must be byte-identical to hook-lite.txt");
});

test("compose-equivalence: SessionStart hook (AGC_DEFAULT_SKILL=full) matches the current golden snapshot hook-full.txt", async () => {
  const actual = standInInstallRoot(await captureHookNow({ AGC_DEFAULT_SKILL: "full" }));
  const golden = readGolden("hook-full.txt");
  assert.ok(!golden.includes("<agc install>"), "hook-full.txt holds no raw <agc install> placeholder (E617 S2)");
  assert.equal(golden.split(AGC_INSTALL_STAND_IN).length - 1, 1, "hook-full.txt holds <AGC_INSTALL_ROOT> exactly once (E617 S2)");
  assert.equal(actual, golden, "hook full-mode constitution output must be byte-identical to hook-full.txt");
});

test("compose-equivalence: every 'Constitution §X' reference in constitution-rationale.md resolves to a heading present in exactly one fragment", () => {
  const rationale = fs.readFileSync(path.join(ROOT, "content", "constitution-rationale.md"), "utf-8");
  const refs = [...rationale.matchAll(/see Constitution §([0-9]+(?:\.[0-9]+)?)/gi)].map((m) => m[1]);
  assert.ok(refs.length > 0, "rationale doc must contain at least one 'see Constitution §X' reference to check");

  const fragmentFiles = fs.readdirSync(path.join(ROOT, "content")).filter((f) => /^const-\d\d-/.test(f));
  const headingOwners = new Map();
  for (const f of fragmentFiles) {
    const text = fs.readFileSync(path.join(ROOT, "content", f), "utf-8");
    for (const m of text.matchAll(/^#{2,3}\s+(\d+(?:\.\d+)?)[.\s]/gm)) {
      const id = m[1];
      if (!headingOwners.has(id)) headingOwners.set(id, []);
      headingOwners.get(id).push(f);
    }
  }

  for (const ref of refs) {
    const owners = headingOwners.get(ref) || [];
    assert.equal(owners.length, 1, `Constitution §${ref} (referenced from constitution-rationale.md) must resolve to exactly one fragment heading, found in: ${JSON.stringify(owners)}`);
  }
});

test("compose-equivalence: constitution-rationale.md is referenced back FROM the constitution (const-08/const-11 forward-pointer sentences survive the split)", () => {
  const const08 = fs.readFileSync(path.join(ROOT, "content", "const-08-chain-31-mid.md"), "utf-8");
  const const11 = fs.readFileSync(path.join(ROOT, "content", "const-11-design-chain-32.md"), "utf-8");
  assert.ok(
    const08.includes("constitution-rationale.md") || const11.includes("constitution-rationale.md"),
    "at least one of the §3.1/§3.2 fragments must retain its forward-mention of content/constitution-rationale.md",
  );
});

test("compose-equivalence: the head of constitution-rationale.md names the one constitution bullet that points back to it", () => {
  const dir = path.join(ROOT, "content");
  const holders = fs
    .readdirSync(dir)
    .filter((f) => /^const-\d\d-/.test(f))
    .flatMap((f) => fs.readFileSync(path.join(dir, f), "utf-8").split("\n"))
    .filter((l) => l.includes("constitution-rationale.md"))
    .map((l) => /^\s*- \*\*([^*<]+)/.exec(l)?.[1].trim());
  assert.equal(holders.length, 1, `one constitution line names the rationale file, found: ${JSON.stringify(holders)}`);
  const head = fs.readFileSync(path.join(dir, "constitution-rationale.md"), "utf-8").split("\n---\n")[0].replace(/\n> ?/g, " ");
  assert.ok(head.includes(`*${holders[0]}* bullet`), `the head names the ${holders[0]} bullet`);
  assert.ok(!/one-way|does not reference back/.test(head), "the head does not say that the constitution never points back");
});

test("compose-equivalence: constitution-rationale.md's declared scope (§1, §3.1, §3.2, §5, §7) all have a live heading in the fragment set", () => {
  const fragmentFiles = fs.readdirSync(path.join(ROOT, "content")).filter((f) => /^const-\d\d-/.test(f));
  const allFragmentText = fragmentFiles
    .map((f) => fs.readFileSync(path.join(ROOT, "content", f), "utf-8"))
    .join("\n");
  for (const [needle, label] of [
    ["## 1. Output Directives", "§1"],
    ["### 3.1 Server-enforced chain", "§3.1"],
    ["### 3.2 Visual Verdict Authority", "§3.2"],
    ["## 5. Anti-Loop Circuit Breaker", "§5"],
    ["## 7. Cognitive Discipline", "§7"],
  ]) {
    assert.ok(allFragmentText.includes(needle), `rationale's declared scope ${label} must have a live heading ("${needle}") somewhere in the fragment set`);
  }
});
