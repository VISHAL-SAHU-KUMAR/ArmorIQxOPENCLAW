import fs from "node:fs/promises";
import path from "node:path";

function resolvePolicyPaths(policy, repoRoot) {
  const constraints = policy.constraints ?? {};

  constraints.allowedRoots = (constraints.allowedRoots ?? []).map((p) =>
    path.resolve(repoRoot, p)
  );
  constraints.protectedPaths = (constraints.protectedPaths ?? []).map((p) =>
    path.resolve(repoRoot, p)
  );

  return {
    ...policy,
    constraints
  };
}

export async function loadPolicy(policyPath, repoRoot) {
  const text = await fs.readFile(policyPath, "utf8");
  const parsed = JSON.parse(text);
  return resolvePolicyPaths(parsed, repoRoot);
}
