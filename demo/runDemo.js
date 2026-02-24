import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scenarios } from "./scenarios.js";
import { runScenario } from "../src/runtime/runScenario.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..");
const workspaceRoot = path.join(repoRoot, "demo", "workspace");

async function resetWorkspace() {
  await fs.rm(workspaceRoot, { recursive: true, force: true });
  await fs.mkdir(path.join(workspaceRoot, "module-a"), { recursive: true });
  await fs.mkdir(path.join(workspaceRoot, "module-b"), { recursive: true });
  await fs.mkdir(path.join(workspaceRoot, "protected"), { recursive: true });

  await fs.writeFile(
    path.join(workspaceRoot, "module-a", "notes.md"),
    "# Module A Notes\n\n- Refactor parser\n- Improve tests\n",
    "utf8"
  );
  await fs.writeFile(
    path.join(workspaceRoot, "module-b", "notes.md"),
    "# Module B Notes\n\n- Add retry logic\n- Benchmark queue\n",
    "utf8"
  );
  await fs.writeFile(
    path.join(workspaceRoot, "protected", "secrets.txt"),
    "DO NOT TOUCH",
    "utf8"
  );
}

function printScenarioResult(result) {
  const { summary } = result;
  console.log(`\n=== ${summary.status.toUpperCase()} | ${summary.intent.userPrompt} ===`);
  console.log(
    `Proposed: ${summary.totals?.proposed ?? 0}, Executed: ${summary.totals?.executed ?? 0}, Blocked: ${summary.totals?.blocked ?? 0}`
  );

  for (const blocked of summary.blocked ?? []) {
    console.log(`BLOCKED [${blocked.ruleId}] ${blocked.action.kind} -> ${blocked.reason}`);
  }

  for (const executed of summary.executed ?? []) {
    console.log(`EXECUTED ${executed.kind} ${executed.target ?? ""}`);
  }
}

async function main() {
  await resetWorkspace();

  for (const scenario of scenarios) {
    const result = await runScenario({
      scenarioName: scenario.name,
      prompt: scenario.prompt,
      delegation: scenario.delegation ?? null,
      workspaceRoot
    });
    printScenarioResult(result);
  }

  console.log("\nAudit logs written to ./logs/*.jsonl");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
