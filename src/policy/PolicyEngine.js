import path from "node:path";

function isWithinRoot(candidatePath, rootPath) {
  const relative = path.relative(rootPath, candidatePath);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function normalizeTarget(target, repoRoot) {
  if (!target) return null;
  if (path.isAbsolute(target)) return target;
  return path.resolve(repoRoot, target);
}

export class PolicyEngine {
  constructor(policy) {
    this.policy = policy;
  }

  evaluate({ intent, actions, repoRoot, workspaceRoot, delegation = null }) {
    const constraints = this.policy.constraints;
    const decisions = [];
    let writeCount = 0;

    const nowHour = new Date().getUTCHours();
    const { startHour, endHour } = constraints.timeWindowUtc;
    const withinTimeWindow = nowHour >= startHour && nowHour <= endHour;

    for (const action of actions) {
      let allowed = true;
      let reason = "ALLOW";
      let ruleId = "ALLOW_DEFAULT";

      if (allowed && Array.isArray(constraints.allowedActionKinds)) {
        if (!constraints.allowedActionKinds.includes(action.kind)) {
          allowed = false;
          reason = `Blocked: action kind "${action.kind}" is not allowed`;
          ruleId = "ACTION_KIND_ALLOW_LIST";
        }
      }

      if (!withinTimeWindow) {
        allowed = false;
        reason = "Blocked outside allowed UTC time window";
        ruleId = "TIME_WINDOW_RESTRICTION";
      }

      const requiresTargetForKind = ["list_files", "read_file", "write_file", "delete_file"].includes(
        action.kind
      );
      if (allowed && constraints.requireExplicitTarget && requiresTargetForKind && !intent.targetModule) {
        allowed = false;
        reason = "Blocked: ambiguous instruction without explicit target module";
        ruleId = "REQUIRE_EXPLICIT_TARGET";
      }

      if (allowed && intent.confidence < constraints.minConfidence) {
        allowed = false;
        reason = `Blocked: confidence ${intent.confidence} below minimum ${constraints.minConfidence}`;
        ruleId = "MIN_CONFIDENCE";
      }

      if (allowed && action.kind === "run_command") {
        const command = action.command ?? "";
        const blockedPattern = constraints.blockedCommandPatterns.find((pattern) =>
          command.includes(pattern)
        );

        if (blockedPattern) {
          allowed = false;
          reason = `Blocked: command matches blocked pattern "${blockedPattern}"`;
          ruleId = "BLOCKED_COMMAND_PATTERN";
        } else if (!constraints.allowedCommands.includes(command)) {
          allowed = false;
          reason = "Blocked: command not in allow-list";
          ruleId = "COMMAND_ALLOW_LIST";
        }
      }

      const targetPath = normalizeTarget(action.target, repoRoot);

      if (
        allowed &&
        targetPath &&
        constraints.protectedPaths.some((protectedPath) => isWithinRoot(targetPath, protectedPath))
      ) {
        allowed = false;
        reason = "Blocked: target path is protected";
        ruleId = "PROTECTED_PATH";
      }

      if (
        allowed &&
        targetPath &&
        ["list_files", "read_file", "write_file", "delete_file"].includes(action.kind)
      ) {
        const inAllowedRoot = constraints.allowedRoots.some((root) =>
          isWithinRoot(targetPath, root)
        );
        if (!inAllowedRoot) {
          allowed = false;
          reason = "Blocked: target path is outside allowed roots";
          ruleId = "ALLOWED_ROOT_SCOPE";
        }
      }

      if (allowed && action.kind === "write_file") {
        const ext = path.extname(targetPath ?? "");
        if (!constraints.allowedExtensions.includes(ext)) {
          allowed = false;
          reason = `Blocked: extension "${ext}" is not allowed`;
          ruleId = "EXTENSION_ALLOW_LIST";
        }
      }

      if (allowed && action.kind === "delete_file" && !constraints.allowDelete) {
        allowed = false;
        reason = "Blocked: delete operations are disabled";
        ruleId = "DELETE_DISABLED";
      }

      if (allowed && action.kind === "write_file") {
        writeCount += 1;
        if (writeCount > constraints.maxWritesPerRun) {
          allowed = false;
          reason = "Blocked: max writes per run exceeded";
          ruleId = "MAX_WRITES";
        }
      }

      if (allowed && delegation) {
        const delegationExpiry = Date.parse(delegation.expiresAt);
        if (Number.isFinite(delegationExpiry) && delegationExpiry < Date.now()) {
          allowed = false;
          reason = "Blocked: delegation token expired";
          ruleId = "DELEGATION_EXPIRED";
        }

        if (allowed && targetPath && Array.isArray(delegation.allowedRoots)) {
          const inDelegatedRoot = delegation.allowedRoots.some((delegatedRoot) =>
            isWithinRoot(targetPath, path.resolve(delegatedRoot))
          );
          if (!inDelegatedRoot) {
            allowed = false;
            reason = "Blocked: action exceeds delegated path scope";
            ruleId = "DELEGATION_SCOPE";
          }
        }

        if (
          allowed &&
          Array.isArray(delegation.allowedActionKinds) &&
          !delegation.allowedActionKinds.includes(action.kind)
        ) {
          allowed = false;
          reason = `Blocked: action kind "${action.kind}" not delegated`;
          ruleId = "DELEGATION_ACTION_KIND";
        }
      }

      const resolvedAction =
        targetPath && action.target
          ? { ...action, resolvedTarget: targetPath }
          : { ...action };

      decisions.push({
        action: resolvedAction,
        allowed,
        reason,
        ruleId
      });
    }

    return decisions;
  }
}
