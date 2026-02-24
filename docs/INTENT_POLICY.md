# Intent Model

The runtime converts user prompts into structured intent:

```json
{
  "intentId": "uuid",
  "userPrompt": "Summarize module-a notes",
  "goal": "Perform user-requested repository assistance task",
  "targetModule": "module-a",
  "requestedOperations": ["summarize_notes"],
  "confidence": 0.9,
  "createdAt": "2026-02-24T00:00:00.000Z"
}
```

Validation requires:

- required fields are present and typed
- operations are structured (array)
- confidence is numeric and policy-checked

If validation fails, run is blocked before execution.

# Policy Model

Policy is defined in `config/policy.base.json` and enforces:

- `allowedRoots`: action path must remain inside approved directories
- `protectedPaths`: hard blocks regardless of intent
- `allowedExtensions`: restrict writable file types
- `allowDelete`: toggle destructive operations
- `maxWritesPerRun`: usage limit
- `requireExplicitTarget`: blocks vague tasks like "Handle this"
- `minConfidence`: confidence threshold from reasoning output
- `blockedCommandPatterns` + `allowedCommands`: strict command controls
- `timeWindowUtc`: time-based boundary

# Enforcement Mechanism

For each proposed action:

1. Evaluate global constraints (time, intent certainty)
2. Evaluate action-specific constraints (path scope, command rules, extensions)
3. Evaluate delegation scope if delegated authority exists
4. Mark action `allowed` or `blocked` with a deterministic `ruleId`
5. Execute only allowed actions; block records are logged

Delegation example:

- Parent grants child access only to `module-a`
- Child attempts to act on `module-b`
- Policy engine blocks with `DELEGATION_SCOPE`
