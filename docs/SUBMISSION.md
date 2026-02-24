# Hackathon Submission Notes

## How To Run

```bash
npm run demo
npm test
```

Artifacts:

- Audit logs: `logs/*.jsonl` (reasoning, validation, policy decisions, execution)
- Demo workspace is created fresh each demo run: `demo/workspace/`

## Requirement Mapping

### 1) OpenClaw-based autonomous agent

- Core runtime: `src/runtime/AgentRuntime.js`
- Reasoning -> plan: `src/reasoning/Reasoner.js`
- OpenClaw adapter boundary: `src/openclaw/OpenClawAdapter.js`

### 2) Real execution of actions within a system

- Local backend executor (file + command): `src/execution/ActionExecutor.js`
- Demo exercises real filesystem reads/writes: `demo/runDemo.js`

### 3) Intent validation layer before execution

- Intent schema checks: `src/validation/IntentValidator.js`
- Ambiguity and confidence gating enforced in policy: `src/policy/PolicyEngine.js`

### 4) Policy-based runtime enforcement

- Policy model: `config/policy.base.json`
- Deterministic enforcement engine: `src/policy/PolicyEngine.js`

### Architectural clarity: reasoning vs execution separation

- Reasoner proposes actions only: `src/reasoning/Reasoner.js`
- Enforcement boundary: `src/policy/PolicyEngine.js`
- Executor runs only pre-approved actions: `src/execution/ActionExecutor.js`

### Logging / traceability

- JSONL audit trail: `src/logging/AuditLogger.js`
- Example logs after running demo: `logs/*.jsonl`

## Demo Checklist (Allowed + Blocked)

The demo runner is `demo/runDemo.js` and runs 4 scenarios:

1. Allowed: writes `demo/workspace/module-a/summary.md`
2. Blocked: attempt to write `demo/workspace/protected/secrets.txt` blocked by `PROTECTED_PATH`
3. Blocked: ambiguous prompt "Handle this" blocked by `REQUIRE_EXPLICIT_TARGET`
4. Delegation bonus: child scope limited to module-a; module-b attempt blocked by `DELEGATION_SCOPE`
