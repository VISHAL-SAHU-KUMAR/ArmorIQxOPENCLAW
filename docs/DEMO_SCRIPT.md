# 3-Minute Demo Script (Outline)

## 0:00 - 0:30 System Overview

- Prompt -> Reasoner proposes intent + actions.
- IntentValidator checks structure.
- PolicyEngine enforces constraints deterministically.
- Executor runs only allowed actions.
- Everything is logged as JSONL.

Show: `docs/ARCHITECTURE.md` and mention `src/runtime/AgentRuntime.js`.

## 0:30 - 1:10 Allowed Action

- Run: `npm run demo`
- Point at scenario 1 output: list/read/write inside `module-a`.
- Show the created artifact: `demo/workspace/module-a/summary.md`.

## 1:10 - 2:00 Blocked Action (Protected Path)

- Point at scenario 2: attempted write to protected path.
- Show block reason and ruleId: `PROTECTED_PATH`.
- Explain: even if the prompt asks, the enforcement boundary rejects it.

## 2:00 - 2:30 Blocked Action (Ambiguous Intent)

- Point at scenario 3: prompt "Handle this".
- Explain: policy requires explicit target module and minimum confidence.
- Show block ruleId: `REQUIRE_EXPLICIT_TARGET`.

## 2:30 - 3:00 Delegation Bonus

- Point at scenario 4: delegation token allows only module-a.
- Attempt on module-b is blocked with `DELEGATION_SCOPE`.
- Mention: delegated action kinds are also constrained.

Optional: open a `logs/*.jsonl` file and show entries for `policy_evaluation_completed` and `action_blocked`.
