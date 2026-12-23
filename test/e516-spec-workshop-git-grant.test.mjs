import { test, after } from "node:test";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf-8");

const { PROMPT_REGISTRY } = await import(path.join(ROOT, "dist", "tools", "registry.js"));
const { buildPromptForRole, composeConstitution, stripRationale, stripOriginTags } = await import(path.join(ROOT, "dist", "prompts", "build.js"));
const { setActiveStorage, FileHandoffStorage } = await import(path.join(ROOT, "dist", "tools", "storage.js"));
const { composeSkill, hostCapabilitiesFor } = await import(path.join(ROOT, "dist", "prompts", "skill-manifest.js"));
const { expandPartials } = await import(path.join(ROOT, "dist", "prompts", "partials-manifest.js"));
const { ALL_GATE_CODES } = await import(path.join(ROOT, "dist", "gates", "registry.js"));

const count = (hay, needle) => hay.split(needle).length - 1;

const SW_CLAUSE = "; `spec-workshop` shares the `docs/*` namespace on the same terms; every other role stays on the base list.";
const OLD_CLAUSE = "; every other role stays on the base list.";
const OLD_ENDING = "when the owning SOP says" + OLD_CLAUSE;
const NEW_ENDING = "when the owning SOP says" + SW_CLAUSE;
const SW_OUTPUTS_LAST = "- After the approval row is written, commit together, per the repository's commit rules, the record, the ticket files, the design file with everything exported under `design/<name>/`, and the backlog lines, so the commit can be cited; the commit holds no product code. With `\"knowledge\": \"local\"` in `.current/.config.json`, commit only the record, with one line in it saying that the ticket files, the design file, the exported files and the backlog stay in the primary checkout. Where the main branch is protected, do it without asking again — the approval is the human's consent — but only from `main` brought up to date with `git -c pull.rebase=false pull --ff-only`; on any other branch, ask the human. Then `git switch -c docs/<YYYY-MM-DD>-<topic>`, named after the record's file, commit, push and, when the pull-request host is `github` (`prHost` in `.current/.config.json`, else the origin URL), run `gh pr create` and, unless `prAutoMerge` in `.current/.config.json` is `false`, `gh pr merge --auto --merge`; when it is `false`, ask the human to merge the pull request. On any other host, or when auto-merge is unavailable, ask the human to open or merge the pull request. Then `git switch main`. At the start of a later run, after pulling `main` with the same command, delete with `git branch -d` each local `docs/*` branch named after a discussion record that is on `main`.";

const TWO_NAMESPACES = "One namespace sits beside it:";
const E610_SHARED = "`git switch <target>`, `git branch -d` (its own merged branches only), and the commands that open a pull request and arm its auto-merge on the workspace's pull-request host (`agc pr-host`), when the owning SOP says";
const BEFORE_OUTPUTS = [
  "## Outputs",
  "",
  "- **Discussion record** — the formal output; tickets carry only its conclusions. Default path `docs/discussions/<YYYY-MM-DD>-<topic>.md` unless the human names another. It holds a `## Rulings` table `| # | date | question | ruling | replaces |`, the wave table and the approval table.",
  "- **Ticket files** — written only by this role, in the ticket format: `<agc install>/docs/ticket-format.md` and `<agc install>/templates/ticket.md` (`<agc install>` = agc's install directory, not the workspace). They go in the ticket directory (`ticketDir` in `.current/.config.json`, default `docs/tickets/`). `source` = `<item number> rev <revision>`, the number only, never a link, and empty in a public repository, where the tracker map holds the item instead (*Tracker mirror*). Describe internal URLs, codenames and people by class, never by name. When the project keeps a backlog, add one index line per ticket.",
  "- **Design file** — when the work has a design source, write `design/<name>.md` in the design format `<agc install>/docs/design-format.md` once the human has ruled the baseline surfaces, and set the ticket's `design` field to it; when the human rules the design source ignorable, set the field to `ignored` and write no design file. It is committed as the last bullet of this section says.",
  "- **Exported design files** — when the work has a design source, dispatch a subagent at ticket cut to export the image of each baseline surface into `design/<name>/` (in `prototype` mode, one screenshot per state) and each asset into `design/<name>/assets/`, then fill the design file's `baseline path` column and Asset manifest from what it exported; how a design tool is fetched and exported is the workspace's own method, not this SOP's. In the allowed paths of each ticket that uses an asset, list the product path the asset will be copied to, one file per entry (by the repository's convention, for example `src/assets/<name>/logo.svg`), never a whole directory. Write no design-source link into any file: the record, the tickets and the design file name a source by its class and its `source node` ids. Downstream roles take design values and rulings only from the ticket and the design file, so every design value a ruling settles goes into one of them; a ticket's Context may cite the record as background only.",
  "- **Design change for a running lane** — when this run changes a design file whose ticket is already in a lane, tell the human how the change reaches the lane: with `\"knowledge\": \"local\"` in `.current/.config.json`, `agc feature reseed` in the lane; otherwise the integrator's *Mid-wave base fix*. Once it has arrived, the role that stopped on the defect resumes from its own `Blocked` (for example `code-reviewer:Blocked` → `code-reviewer:In_Progress`).",
  "- **Wave table** — `| wave | ticket | depends on |`, one row per ticket.",
  "- **Approval table** — `| date | decided by | content | source |`; the human's approval is a row with `decided by` = `human`, written only after the human approves in this session.",
  "- After the approval row is written, commit the record and the ticket files together per the repository's commit rules (branch and pull request where the main branch is protected), so the commit can be cited.",
  "",
];
const BEFORE_OUTPUTS_LAST = BEFORE_OUTPUTS[BEFORE_OUTPUTS.length - 2];

function namespaceLine() {
  const lines = read("content", "const-15-core-tail.md").split("\n").filter((l) => l.includes(TWO_NAMESPACES));
  assert.equal(lines.length, 1, `exactly one const-15 line holds "${TWO_NAMESPACES}"`);
  return lines[0];
}

function outputsSection() {
  const lines = read("content", "skill-spec-workshop.md").split("\n");
  const at = lines.indexOf("## Outputs");
  assert.ok(at >= 0, "the spec-workshop SOP has a `## Outputs` section");
  const end = lines.findIndex((l, i) => i > at && l.startsWith("## "));
  return lines.slice(at, end < 0 ? lines.length : end);
}

test("S1: Section 6 grants spec-workshop the docs namespace — the namespace line holds const.sw-namespace once, after the shared commands", () => {
  const line = namespaceLine();
  assert.equal(count(line, SW_CLAUSE), 1, "the line holds const.sw-namespace once");
  const sentence = line.slice(line.indexOf(TWO_NAMESPACES));
  assert.ok(sentence.endsWith(NEW_ENDING), "the clause follows the sentence's list of shared commands (`... when the owning SOP says`) and ends the line");
  assert.ok(sentence.indexOf(E610_SHARED) >= 0 && sentence.indexOf(E610_SHARED) < sentence.indexOf(SW_CLAUSE), "the clause comes after the shared-command list");
  for (const s of ["the coordinator, limited to `docs/*`", "One namespace sits beside it"]) {
    assert.equal(count(line, s), 1, `the line still holds ${s} exactly once`);
  }
});

test("S2: Every composed constitution carries the new clause — each golden holding the namespace sentence carries const.sw-namespace once and the old ending nowhere; each composed mode does too", () => {
  const dir = path.join(ROOT, "test", "fixtures", "compose-golden");
  const goldens = fs.readdirSync(dir).filter((f) => f.endsWith(".txt")).sort();
  let withSentence = 0;
  for (const f of goldens) {
    const text = fs.readFileSync(path.join(dir, f), "utf-8");
    if (!text.includes(TWO_NAMESPACES)) continue;
    withSentence += 1;
    assert.equal(count(text, TWO_NAMESPACES), 1, `${f}: one namespace sentence`);
    assert.equal(count(text, NEW_ENDING), 1, `${f}: carries const.sw-namespace once, at the end of the namespace sentence`);
    assert.equal(count(text, OLD_ENDING), 0, `${f}: no longer carries the old sentence ending`);
  }
  assert.ok(withSentence >= 10, `the goldens of every composed mode hold the namespace sentence (found ${withSentence})`);
  for (const chain of [true, false]) {
    for (const design of [true, false]) {
      const raw = composeConstitution({ chain, design });
      for (const [label, text] of [["raw", raw], ["stripped", stripRationale(stripOriginTags(raw))]]) {
        assert.equal(count(text, NEW_ENDING), 1, `composeConstitution chain=${chain} design=${design} (${label}) carries const.sw-namespace once`);
        assert.equal(count(text, OLD_ENDING), 0, `composeConstitution chain=${chain} design=${design} (${label}) drops the old ending`);
      }
    }
  }
});

test("S3: The spec-workshop SOP names the commit, branch and pull-request steps — the last Outputs bullet is sop.sw-outputs-last and the rest of the section is unchanged", () => {
  const section = outputsSection();
  const bullets = section.filter((l) => l.startsWith("- "));
  assert.equal(bullets[bullets.length - 1], SW_OUTPUTS_LAST, "the last Outputs bullet is sop.sw-outputs-last, byte for byte");
  assert.equal(count(read("content", "skill-spec-workshop.md"), SW_OUTPUTS_LAST), 1, "the bullet occurs once in the SOP");
  assert.equal(count(read("content", "skill-spec-workshop.md"), BEFORE_OUTPUTS_LAST), 0, "the old bullet is gone");
  const swapped = section.map((l) => (l === SW_OUTPUTS_LAST ? BEFORE_OUTPUTS_LAST : l));
  assert.deepEqual(swapped, BEFORE_OUTPUTS, "the Outputs section is the pre-ticket section with only its last bullet replaced");
});

const made = [];
after(() => {
  for (const d of made) fs.rmSync(d, { recursive: true, force: true });
});

const REPO_ONLY = [
  /(?<![\w<>/-])specs\/(?!<)/,
  /(?<![\w<>/-])research\//,
  /docs\/discussion-/,
  /docs\/backlog\.md/,
  /(?<!<agc install>\/)(?<![\w/-])(?:tools|gates)\/[\w-]+\.ts/,
  /(?<!<agc install>\/)(?<![\w/-])scripts\/[\w-]+\.mjs/,
  /(?<!<agc install>\/)docs\/ticket-format\.md/,
  /(?<!<agc install>\/)templates\/ticket\.md/,
  /\bE\d{3}\b/,
];
const BARE_TICKET_ID = /\bE\d{2,}[a-z]?\b/;

test("S4: The served SOP stays safe for other workspaces — the spec-workshop prompt carries the new bullet and its SOP cites no bare ticket id, gate code or repository-only path", () => {
  const entry = PROMPT_REGISTRY.find((p) => p.name === "spec-workshop");
  assert.ok(entry, "the spec-workshop prompt is registered");
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), "e516-s4-"));
  made.push(ws);
  fs.mkdirSync(path.join(ws, ".current"), { recursive: true });
  setActiveStorage(new FileHandoffStorage());
  const served = buildPromptForRole(entry.skillFile, entry.description, ws).messages[0].content.text;
  assert.equal(count(served, SW_OUTPUTS_LAST), 1, "the served prompt carries sop.sw-outputs-last once");
  const at = served.indexOf("# Skill: spec-workshop");
  assert.ok(at >= 0, "the served prompt carries the spec-workshop SOP");
  let sop = served.slice(at);
  for (const r of [...new Set([ROOT, fs.realpathSync(ROOT)])].sort((a, b) => b.length - a.length)) sop = sop.split(r).join("<agc install>");
  const sopLines = sop.split("\n");
  const bulletLines = sopLines.filter((l) => l.includes(SW_OUTPUTS_LAST));
  assert.equal(bulletLines.length, 1, "the new bullet sits on one served line");
  for (const l of sopLines) {
    for (const re of REPO_ONLY) assert.ok(!re.test(l), `served SOP: ${re} matched: ${l.slice(0, 120)}`);
    assert.ok(!BARE_TICKET_ID.test(l), `served SOP cites a bare ticket id: ${l.slice(0, 120)}`);
    for (const code of ALL_GATE_CODES) assert.ok(!l.includes(code), `served SOP cites gate code ${code}: ${l.slice(0, 120)}`);
  }
  assert.ok(!/\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+){1,}\b/.test(bulletLines[0]), "the new bullet holds no SCREAMING_SNAKE code");
});

const approxTokens = (t) => Math.ceil(t.length / 4);
const SEP = "\n\n---\n\n";
const stripFrontmatter = (s) => (s.startsWith("---") ? s.slice(s.indexOf("---", 3) + 3).trimStart() : s);
const readContent = (f) => read("content", f);

const CAPS = [
  {
    label: "AC2 lean always-on",
    title: /^test\("AC2: lean always-on bundle/m,
    variable: "lean",
    measure: () => approxTokens(composeConstitution({ chain: false, design: true }).replace(/\n{3,}/g, "\n\n") + SEP + readContent("skill-coordinator-lite.md")),
  },
  {
    label: "AC21 spec-workshop",
    title: /^test\("AC21 \(spec-workshop\)/m,
    variable: "toks",
    measure: () => approxTokens(stripRationale(stripOriginTags(expandPartials(stripFrontmatter(readContent("skill-spec-workshop.md")), readContent)))),
  },
  {
    label: "AC8 design-arm constitution",
    title: /^test\("AC8\/AC-P2-7: rationale-stripped \(design-arm\) constitution/m,
    variable: "stripped",
    measure: () => approxTokens(stripRationale(stripOriginTags(composeConstitution({ chain: true, design: true })))),
  },
  {
    label: "AC8 teamwork bundle",
    title: /^test\("AC8\/AC-P2-7: teamwork coordinator bundle/m,
    variable: "bundle",
    measure: () => {
      const body = stripFrontmatter(composeSkill("skill-coordinator.md", hostCapabilitiesFor("claude-code"), readContent));
      return approxTokens(stripRationale(stripOriginTags(composeConstitution({ chain: true, design: true }))) + SEP + stripRationale(stripOriginTags(body)));
    },
  },
  {
    label: "AC8 non-design constitution",
    title: /^test\("AC8\/AC-P2-7: non-design \(design-only \+ rationale stripped\) constitution/m,
    variable: "nonDesign",
    measure: () => approxTokens(stripRationale(stripOriginTags(composeConstitution({ chain: true, design: false })))),
  },
];

function childEnv() {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  return env;
}

function capOf(budget, { label, title, variable }) {
  const m = title.exec(budget);
  assert.ok(m, `${label}: its test is in test/context-budget.test.mjs`);
  const next = budget.indexOf("\ntest(", m.index + 1);
  const body = budget.slice(m.index, next < 0 ? budget.length : next);
  const caps = [...body.matchAll(new RegExp(`assert\\.ok\\(${variable} <= (\\d+),`, "g"))].map((x) => Number(x[1]));
  assert.equal(caps.length, 1, `${label}: one \`${variable} <= N\` cap assertion`);
  const titleCap = /(?:<=|≤)\s*(\d+)/.exec(body.split("\n")[0]);
  assert.ok(titleCap, `${label}: the test title names its cap`);
  assert.equal(Number(titleCap[1]), caps[0], `${label}: the title and the assertion name the same cap`);
  return caps[0];
}

test("S5: The context caps move by the measured amount only — the five caps this ticket moves equal their re-measured size (zero headroom) and the context-budget suite passes", () => {
  const budget = read("test", "context-budget.test.mjs");
  for (const cap of CAPS) {
    const measured = cap.measure();
    assert.equal(capOf(budget, cap), measured, `${cap.label}: the cap is the re-measured size (${measured} ~tok), zero headroom`);
  }
  let out;
  try {
    out = execFileSync(process.execPath, ["--test", path.join("test", "context-budget.test.mjs")], { cwd: ROOT, encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"], env: childEnv() });
  } catch (err) {
    assert.fail(`test/context-budget.test.mjs failed:\n${String(err.stdout ?? "").split("\n").filter((l) => /^not ok|error:/.test(l)).join("\n")}`);
  }
  assert.match(out, /^# fail 0$/m, "test/context-budget.test.mjs reports no failure");
});

const E574_TRIAL = "To try an edit and discard it, use `agc trial`, which runs a command in an edited scratch copy and then removes the copy.";
const E574_PREV_LAST = "never a local branch or the working tree).";
const E574_BULLET = /- \*\*Sanctioned git operations \(ALL roles\)\*\*:.*$/m;

test("E574 S1: The served constitution names the way to try an edit — in every dispatch mode the one-line Sanctioned git operations bullet ends with const15.trial, after its existing sentences, and that sentence names no git stash", () => {
  assert.ok(E574_TRIAL.includes("`agc trial`"), "const15.trial names agc trial");
  assert.ok(!/git stash/.test(E574_TRIAL), "const15.trial names no git stash");
  const sources = [["content/const-15-core-tail.md", read("content", "const-15-core-tail.md")]];
  for (const chain of [true, false]) {
    for (const design of [true, false]) {
      const raw = composeConstitution({ chain, design });
      sources.push([`composeConstitution chain=${chain} design=${design} (raw)`, raw]);
      sources.push([`composeConstitution chain=${chain} design=${design} (stripped)`, stripRationale(stripOriginTags(raw))]);
    }
  }
  for (const [label, text] of sources) {
    assert.equal(count(text, "- **Sanctioned git operations (ALL roles)**:"), 1, `${label}: one Sanctioned git operations bullet`);
    const m = E574_BULLET.exec(text);
    assert.ok(m, `${label}: the bullet is found by the single-line regex`);
    const bullet = m[0];
    assert.ok(bullet.endsWith(" " + E574_TRIAL), `${label}: the bullet ends with const15.trial, one space after the previous sentence`);
    assert.equal(count(bullet, E574_TRIAL), 1, `${label}: const15.trial appears once in the bullet`);
    const at = bullet.indexOf(E574_TRIAL);
    assert.ok(bullet.slice(0, at).trimEnd().endsWith(E574_PREV_LAST), `${label}: const15.trial follows the bullet's existing last sentence`);
    assert.ok(bullet.indexOf("`git checkout -- <file>`") >= 0 && bullet.indexOf("`git checkout -- <file>`") < at, `${label}: the existing sentences precede const15.trial`);
  }
});
