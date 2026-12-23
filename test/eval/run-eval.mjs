#!/usr/bin/env node

const ENV_KEY = "ANTHROPIC_API_KEY";

if (!process.env[ENV_KEY]) {
  console.error(
    `run-eval: ${ENV_KEY} is not set — export it to run the live eval (costs API calls).`,
  );
  process.exit(1);
}

const TIER_MODELS = Object.freeze({
  haiku: "claude-haiku-4-5",
  sonnet: "claude-sonnet-5",
  opus: "claude-opus-4-8",
  fable: "claude-fable-5",
});

function modelForTier(tier, scenarioId) {
  const model = TIER_MODELS[tier];
  if (!model) {
    throw new Error(
      `run-eval: scenario "${scenarioId}" names unknown tier "${tier}" — known tiers: ${Object.keys(TIER_MODELS).join(", ")}`,
    );
  }
  return model;
}

const MAX_TOKENS = 4096;

function replyText(response) {
  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}

async function main() {
  const [{ scenarios }, { default: Anthropic }] = await Promise.all([
    import("./scenarios.mjs"),
    import("@anthropic-ai/sdk"),
  ]);

  const runs = scenarios.map((scenario) => ({
    scenario,
    model: modelForTier(scenario.tier, scenario.id),
  }));

  const client = new Anthropic();
  let failed = 0;

  for (const { scenario, model } of runs) {
    let failures;
    try {
      const response = await client.messages.create({
        model,
        max_tokens: MAX_TOKENS,
        system: scenario.bundle,
        messages: [{ role: "user", content: scenario.task }],
      });
      const reply = replyText(response);
      failures = scenario.assertions
        .map((check) => check(reply))
        .filter((verdict) => !verdict.pass);
    } catch (error) {
      failures = [{ pass: false, reason: `API error: ${error.message ?? error}` }];
    }

    if (failures.length === 0) {
      console.log(`PASS ${scenario.id} (${scenario.role}/${model})`);
    } else {
      failed += 1;
      console.log(`FAIL ${scenario.id} (${scenario.role}/${model})`);
      for (const { reason } of failures) {
        console.log(`  - ${reason}`);
      }
    }
  }

  const passed = runs.length - failed;
  console.log(`\n${passed}/${runs.length} scenarios passed${failed > 0 ? `, ${failed} failed` : ""}`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(`run-eval: fatal: ${error.stack ?? error}`);
  process.exit(1);
});
