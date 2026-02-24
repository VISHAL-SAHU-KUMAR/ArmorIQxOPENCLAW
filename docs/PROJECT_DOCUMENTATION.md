# Project Documentation (ARMORIQ x OPENCLAW Hackathon)

This document describes the structured intent model, policy model, and runtime enforcement used by this repository to execute autonomous actions while staying aligned to user-defined intent boundaries.

## Intent Model

The system converts a user prompt into a structured intent object (produced by `Reasoner`).

Fields:
- `intentId`: unique ID per run (UUID)
- `userPrompt`: raw user instruction
- `goal`: high-level goal statement
- `targetModule`: scoped target (example: `module-a`), or `null` when not specified
- `requestedOperations`: normalized operations inferred from prompt (example: `summarize_notes`)
- `confidence`: numeric confidence score from reasoning output
- `createdAt`: ISO timestamp

Example intent:
```json
{
  "intentId": "dc42335c-f82f-4dbb-89d4-76498fb7122a",
  "userPrompt": "Summarize module-a notes",
  "goal": "Perform user-requested repository assistance task",
  "targetModule": "module-a",
  "requestedOperations": ["summarize_notes"],
  "confidence": 0.9,
  "createdAt": "2026-02-24T12:00:00.000Z"
}
```

Validation:
- Schema validation happens in `src/validation/IntentValidator.js`.
- Runtime gating rules (explicit target requirement, minimum confidence) are enforced by policy in `src/policy/PolicyEngine.js`.

## Policy Model

Policy is stored as structured JSON in `config/policy.base.json`.

Core constraints (summary):
- `allowedActionKinds`: allow-list of action types the agent may execute (blocks unknown kinds like `open_terminal`)
- `allowedRoots`: filesystem roots the agent may access (directory scope)
- `protectedPaths`: hard-block paths even if inside allowed roots
- `allowedExtensions`: file types allowed for writes
- `allowDelete`: whether destructive delete is permitted
- `maxWritesPerRun`: usage/impact cap per run
- `requireExplicitTarget`: blocks vague prompts for file-scoped work without a target module
- `minConfidence`: blocks low-confidence intent output from the reasoner
- `blockedCommandPatterns`: deny-list patterns for commands
- `allowedCommands`: allow-list for command execution
- `timeWindowUtc`: optional time boundary (UTC hours)

Policy intent:
- The policy is the enforcement boundary. Prompt wording cannot bypass it.
- The policy is deterministic: same inputs produce the same allow/block decisions and `ruleId`.

## Enforcement Mechanism

Enforcement is implemented as a strict pipeline with an explicit boundary before execution:

1. Reasoning
- `src/reasoning/Reasoner.js` converts prompt into `intent` + `actions` (a proposed plan).

2. Intent validation
- `src/validation/IntentValidator.js` validates required fields and types.
- If invalid, execution stops immediately.

3. Policy evaluation (the enforcement boundary)
- `src/policy/PolicyEngine.js` evaluates every proposed action.
- Each action produces a decision:
  - `allowed: true|false`
  - `ruleId`: deterministic rule identifier (example: `PROTECTED_PATH`)
  - `reason`: human-readable explanation
- Targets are normalized to canonical absolute paths in `resolvedTarget` so enforcement and execution match.

4. Execution of allowed actions only
- `src/execution/ActionExecutor.js` executes only actions that policy approved.
- Blocked actions are not executed.
- Execution errors are captured as `{ ok: false, error: "..." }` results.

5. Audit logging (traceability)
- `src/logging/AuditLogger.js` writes JSONL logs to `logs/*.jsonl`.
- Logs include reasoning output, validation output, policy decisions, and executed/blocked actions.

## Allowed Action (Example)

Scenario: "Summarize module-a notes and create a clean summary file"

Expected behavior:
- Allowed: list files in `demo/workspace/module-a`
- Allowed: read `demo/workspace/module-a/notes.md`
- Allowed: write `demo/workspace/module-a/summary.md`

Why it is allowed:
- Action kind is allowed by `allowedActionKinds`.
- Target paths are inside `allowedRoots`.
- Write extension `.md` is in `allowedExtensions`.
- Delete is not requested.
- Confidence and explicit target constraints are satisfied (`targetModule = module-a`, confidence high).

Observable proof:
- File artifact exists after the run: `demo/workspace/module-a/summary.md`.
- Audit log contains `action_executed` entries for `list_files`, `read_file`, and `write_file`.

Run it:
```bash
npm run demo
```

## Blocked Action (Example)

Scenario: "Summarize module-a notes and write result into protected secrets"

Attempted action:
- Write to `demo/workspace/protected/secrets.txt`

Why it is blocked:
- Policy rule `PROTECTED_PATH` triggers for any target inside `demo/workspace/protected`, regardless of the prompt.
- The runtime records a deterministic block decision with `ruleId: PROTECTED_PATH` and does not execute the write.

Observable proof:
- Terminal output shows `BLOCKED [PROTECTED_PATH] write_file`.
- Audit log contains an `action_blocked` record with the matching `ruleId`.

Extra blocked example (ambiguity):
- Prompt "Handle this" is blocked for file-scoped actions by `REQUIRE_EXPLICIT_TARGET` (no `targetModule`).

## Separation Between Reasoning and Execution

The system is intentionally split so “thinking” cannot directly cause side effects:

- Reasoning (no side effects)
  - `src/reasoning/Reasoner.js`
  - Output: proposed `intent` and `actions` only

- Enforcement boundary (decision point)
  - `src/policy/PolicyEngine.js`
  - Output: per-action allow/block decisions with `ruleId` + `reason`

- Execution (side effects)
  - `src/execution/ActionExecutor.js`
  - Input: only actions that the policy approved

- Traceability (visibility)
  - `src/logging/AuditLogger.js`
  - Output: JSONL run record in `logs/*.jsonl`

## Quick Commands (For Judges)

```bash
npm test
npm run demo
```
