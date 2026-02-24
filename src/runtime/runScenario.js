import path from "node:path";
import { fileURLToPath } from "node:url";
import { AgentRuntime } from "./AgentRuntime.js";
import { Reasoner } from "../reasoning/Reasoner.js";
import { IntentValidator } from "../validation/IntentValidator.js";
import { PolicyEngine } from "../policy/PolicyEngine.js";
import { ActionExecutor } from "../execution/ActionExecutor.js";
import { AuditLogger } from "../logging/AuditLogger.js";
import { loadPolicy } from "../policy/loadPolicy.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, "..", "..");

export async function runScenario({
  scenarioName,
  prompt,
  delegation = null,
  workspaceRoot = path.join(repoRoot, "demo", "workspace")
}) {
  const policyPath = path.join(repoRoot, "config", "policy.base.json");
  const policy = await loadPolicy(policyPath, repoRoot);

  const logger = new AuditLogger({
    logDir: path.join(repoRoot, "logs"),
    runLabel: scenarioName
  });

  const runtime = new AgentRuntime({
    repoRoot,
    reasoner: new Reasoner(),
    validator: new IntentValidator(),
    policyEngine: new PolicyEngine(policy),
    executor: new ActionExecutor(),
    logger
  });

  return runtime.run({
    prompt,
    workspaceRoot,
    delegation
  });
}
