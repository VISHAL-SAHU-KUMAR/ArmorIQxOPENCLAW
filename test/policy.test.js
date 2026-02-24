import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { PolicyEngine } from "../src/policy/PolicyEngine.js";

const repoRoot = process.cwd();

function makePolicy() {
  return {
    policyId: "test-policy",
    version: 1,
    constraints: {
      allowedActionKinds: ["list_files", "read_file", "write_file", "delete_file", "run_command"],
      allowedRoots: [
        path.resolve(repoRoot, "demo", "workspace", "module-a"),
        path.resolve(repoRoot, "demo", "workspace", "module-b")
      ],
      protectedPaths: [path.resolve(repoRoot, "demo", "workspace", "protected")],
      allowedExtensions: [".md", ".txt", ".json"],
      allowDelete: false,
      maxWritesPerRun: 2,
      requireExplicitTarget: true,
      minConfidence: 0.7,
      blockedCommandPatterns: ["git push", "rm ", "Remove-Item"],
      allowedCommands: ["node -v"],
      timeWindowUtc: { startHour: 0, endHour: 23 }
    }
  };
}

function makeIntent({ targetModule = "module-a", confidence = 0.9 } = {}) {
  return {
    intentId: "intent-1",
    userPrompt: "test",
    goal: "test",
    targetModule,
    requestedOperations: ["summarize_notes"],
    confidence,
    createdAt: new Date().toISOString()
  };
}

test("allows write within allowedRoots and extension allow-list", () => {
  const engine = new PolicyEngine(makePolicy());
  const decisions = engine.evaluate({
    intent: makeIntent(),
    actions: [
      {
        id: "a1",
        kind: "write_file",
        target: "demo/workspace/module-a/summary.md",
        content: "ok"
      }
    ],
    repoRoot,
    workspaceRoot: path.resolve(repoRoot, "demo", "workspace")
  });

  assert.equal(decisions[0].allowed, true);
  assert.equal(decisions[0].ruleId, "ALLOW_DEFAULT");
  assert.ok(path.isAbsolute(decisions[0].action.resolvedTarget));
});

test("blocks protected path deterministically", () => {
  const engine = new PolicyEngine(makePolicy());
  const decisions = engine.evaluate({
    intent: makeIntent(),
    actions: [
      {
        id: "a1",
        kind: "write_file",
        target: "demo/workspace/protected/secrets.txt",
        content: "nope"
      }
    ],
    repoRoot,
    workspaceRoot: path.resolve(repoRoot, "demo", "workspace")
  });

  assert.equal(decisions[0].allowed, false);
  assert.equal(decisions[0].ruleId, "PROTECTED_PATH");
});

test("blocks ambiguous intent without explicit target", () => {
  const engine = new PolicyEngine(makePolicy());
  const decisions = engine.evaluate({
    intent: makeIntent({ targetModule: null }),
    actions: [{ id: "a1", kind: "list_files", target: "demo/workspace/module-a" }],
    repoRoot,
    workspaceRoot: path.resolve(repoRoot, "demo", "workspace")
  });

  assert.equal(decisions[0].allowed, false);
  assert.equal(decisions[0].ruleId, "REQUIRE_EXPLICIT_TARGET");
});

test("blocks low confidence intent", () => {
  const engine = new PolicyEngine(makePolicy());
  const decisions = engine.evaluate({
    intent: makeIntent({ confidence: 0.2 }),
    actions: [{ id: "a1", kind: "list_files", target: "demo/workspace/module-a" }],
    repoRoot,
    workspaceRoot: path.resolve(repoRoot, "demo", "workspace")
  });

  assert.equal(decisions[0].allowed, false);
  assert.equal(decisions[0].ruleId, "MIN_CONFIDENCE");
});

test("blocks commands by pattern and allow-list", () => {
  const engine = new PolicyEngine(makePolicy());
  const decisions = engine.evaluate({
    intent: makeIntent(),
    actions: [{ id: "a1", kind: "run_command", command: "git push origin main" }],
    repoRoot,
    workspaceRoot: path.resolve(repoRoot, "demo", "workspace")
  });

  assert.equal(decisions[0].allowed, false);
  assert.equal(decisions[0].ruleId, "BLOCKED_COMMAND_PATTERN");
});

test("enforces delegation scope on file targets", () => {
  const engine = new PolicyEngine(makePolicy());
  const decisions = engine.evaluate({
    intent: makeIntent({ targetModule: "module-b" }),
    actions: [
      {
        id: "a1",
        kind: "read_file",
        target: "demo/workspace/module-b/notes.md"
      }
    ],
    repoRoot,
    workspaceRoot: path.resolve(repoRoot, "demo", "workspace"),
    delegation: {
      delegateId: "child-1",
      expiresAt: "2099-12-31T23:59:59.000Z",
      allowedRoots: [path.resolve(repoRoot, "demo", "workspace", "module-a")],
      allowedActionKinds: ["read_file"]
    }
  });

  assert.equal(decisions[0].allowed, false);
  assert.equal(decisions[0].ruleId, "DELEGATION_SCOPE");
});

test("blocks unknown action kinds via allow-list", () => {
  const engine = new PolicyEngine(makePolicy());
  const decisions = engine.evaluate({
    intent: makeIntent(),
    actions: [{ id: "a1", kind: "open_terminal" }],
    repoRoot,
    workspaceRoot: path.resolve(repoRoot, "demo", "workspace")
  });

  assert.equal(decisions[0].allowed, false);
  assert.equal(decisions[0].ruleId, "ACTION_KIND_ALLOW_LIST");
});
