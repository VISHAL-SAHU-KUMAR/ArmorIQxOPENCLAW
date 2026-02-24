import crypto from "node:crypto";

export class AgentRuntime {
  constructor({ repoRoot, reasoner, validator, policyEngine, executor, logger }) {
    this.repoRoot = repoRoot;
    this.reasoner = reasoner;
    this.validator = validator;
    this.policyEngine = policyEngine;
    this.executor = executor;
    this.logger = logger;
  }

  async run({ prompt, workspaceRoot, delegation = null }) {
    const runId = crypto.randomUUID();
    await this.logger.log("run_started", { runId, prompt, delegation });

    const reasoning = this.reasoner.buildPlan({ prompt, runId });
    await this.logger.log("reasoning_completed", {
      runId,
      intent: reasoning.intent,
      proposedActions: reasoning.actions
    });

    const validation = this.validator.validate(reasoning.intent);
    await this.logger.log("intent_validation_completed", {
      runId,
      validation
    });

    if (!validation.valid) {
      const summary = {
        runId,
        status: "blocked",
        blockedReason: "INTENT_INVALID",
        validationErrors: validation.errors,
        executed: [],
        blocked: []
      };
      await this.logger.log("run_completed", summary);
      return { summary };
    }

    const decisions = this.policyEngine.evaluate({
      intent: reasoning.intent,
      actions: reasoning.actions,
      repoRoot: this.repoRoot,
      workspaceRoot,
      delegation
    });
    await this.logger.log("policy_evaluation_completed", {
      runId,
      decisions
    });

    const executionResults = [];
    const blocked = [];
    for (const decision of decisions) {
      if (!decision.allowed) {
        blocked.push(decision);
        await this.logger.log("action_blocked", { runId, decision });
        continue;
      }

      const result = await this.executor.execute(decision.action);
      executionResults.push({
        actionId: decision.action.id,
        kind: decision.action.kind,
        target: decision.action.target ?? null,
        output: result
      });

      await this.logger.log("action_executed", {
        runId,
        actionId: decision.action.id,
        kind: decision.action.kind,
        target: decision.action.target ?? null
      });
    }

    const summary = {
      runId,
      status:
        executionResults.length === 0 && blocked.length > 0
          ? "blocked"
          : blocked.length > 0
            ? "partial"
            : "success",
      intent: reasoning.intent,
      totals: {
        proposed: reasoning.actions.length,
        executed: executionResults.length,
        blocked: blocked.length
      },
      executed: executionResults,
      blocked
    };

    await this.logger.log("run_completed", summary);
    return { summary };
  }
}
