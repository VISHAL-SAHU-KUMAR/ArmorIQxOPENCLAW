# Claw&Shield 2026
 ## Team Name
# Deep Mind
Intent-aware autonomous agent runtime built for the ARMORIQ x OPENCLAW hackathon.

## What this project demonstrates

- Multi-step reasoning from natural-language prompt to execution plan
- Real system actions (file read/write/list + command execution)
- Structured intent validation before execution
- Deterministic policy enforcement at runtime
- Observable blocked actions with explicit reasons
- Optional bounded delegation with scope limits

## Architecture at a glance

1. `Reasoner`: converts prompt into structured intent + action plan
2. `IntentValidator`: validates schema and ambiguity/confidence rules
3. `PolicyEngine`: enforces policy constraints per action
4. `ActionExecutor`: executes only approved actions
5. `AuditLogger`: writes a trace of every decision and action
6. `OpenClawAdapter` (optional): maps approved actions to OpenClaw tool calls

## Quick start

```bash
npm run demo
```

Run policy tests:

```bash
npm test
```

This runs four scenarios:

1. Allowed execution in `module-a`
2. Blocked write to protected path
3. Blocked ambiguous instruction (`"Handle this"`)
4. Delegated run with blocked scope overreach

## Folder structure

- `src/`: runtime implementation
- `config/`: policy model
- `demo/`: runnable scenarios + sample workspace bootstrap
- `docs/`: architecture, intent model, policy model, enforcement notes
- `logs/`: runtime decision traces (generated at runtime)

## Submission docs

- `docs/SUBMISSION.md` maps hackathon requirements to code files and the demo flow.
- `docs/DEMO_SCRIPT.md` is a 3-minute narration outline.
- `docs/PROJECT_DOCUMENTATION.md` contains intent model, policy model, enforcement, and allowed/blocked explanations.

## OpenClaw integration note

The runtime is designed to plug into OpenClaw tool invocation by swapping the execution backend. This repo ships with a local-system backend for deterministic demos and includes [`src/openclaw/OpenClawAdapter.js`](src/openclaw/OpenClawAdapter.js) as the integration boundary.
