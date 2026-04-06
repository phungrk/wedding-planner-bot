# Wedding Planner Bot - Architecture

## Core principle

> OpenClaw nhận message, giữ session, reasoning và orchestration. Wedding Planner Bot giữ domain logic, canonical state, command/query/workflow contracts và projections.

## Runtime flow

```text
User/Telegram
  -> OpenClaw
  -> Planner Agent Session
  -> OpenClaw Tool Layer
  -> Wedding Planner Bot Command/Query/Workflow Layer
  -> Canonical State
```

## Key decisions

- OpenClaw là ingress chính
- Project này không lấy Telegram webhook app làm trung tâm
- `workspaceId` là domain root
- command/query/workflow phải tách bạch
- participant/persona/reminders là first-class domain concepts

## Top-level structure

- `src/application` - commands, queries, workflows
- `src/domain` - domain entities, rules, policies
- `src/projections` - derived read models
- `src/infrastructure/persistence` - file-state/repositories
- `src/infrastructure/integrations/openclaw` - OpenClaw bridge
- `src/server` - admin/internal HTTP shell (không phải primary chat ingress)
