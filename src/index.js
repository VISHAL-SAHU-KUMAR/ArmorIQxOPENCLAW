import { runScenario } from "./runtime/runScenario.js";

const prompt = process.argv.slice(2).join(" ").trim();

if (!prompt) {
  console.error("Usage: npm start -- \"summarize module-a notes\"");
  process.exit(1);
}

const result = await runScenario({
  scenarioName: "ad-hoc",
  prompt
});

console.log(JSON.stringify(result.summary, null, 2));
