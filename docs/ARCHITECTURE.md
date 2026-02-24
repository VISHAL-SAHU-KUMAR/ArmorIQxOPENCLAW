# Architecture Diagram

```mermaid
flowchart LR
    U[User Prompt] --> R[Reasoner]
    R --> I[Structured Intent + Proposed Actions]
    I --> V[Intent Validator]
    V --> P[Policy Engine]
    P -->|Allowed| E[Action Executor]
    P -->|Blocked| B[Block Record]
    E --> S[System Effects]
    B --> L[Audit Logger]
    E --> L
    R --> L
    V --> L
    P --> L
```

## Separation of concerns

- `Reasoner` proposes intent and actions but does not execute
- `PolicyEngine` is the enforcement boundary
- `ActionExecutor` can only run actions pre-approved by policy decisions
- `AuditLogger` records all reasoning and enforcement decisions

## Why this is trustworthy-by-design

- Ambiguous prompts are blocked by confidence and explicit-target rules
- All action classes have deterministic policy checks
- Protected paths and blocked commands cannot be bypassed by prompt wording
