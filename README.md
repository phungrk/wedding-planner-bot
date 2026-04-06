# wedding-planner-bot

Wedding Planner Bot là project mới được scaffold theo **target architecture** cho bài toán wedding planning dùng OpenClaw.

## Tư tưởng chính

- **OpenClaw là nơi nhận message từ user**
- **OpenClaw là orchestration/runtime layer**
- **Wedding Planner Bot là domain backend/platform**
- **Telegram chỉ là transport/identity surface, không phải business center**
- **Wedding workspace là domain center**

## Project này khác gì `wedding-planner-os`

`wedding-planner-os` hiện là MVP skeleton theo hướng webhook app trước, rồi mới refactor dần.

`wedding-planner-bot` là project mới được dựng ngay từ đầu theo target architecture, để tránh bị ràng buộc bởi current implementation cũ.

## Mục tiêu của project này

- command/query/workflow rõ ràng
- OpenClaw integration layer rõ ràng
- workspace-centric domain model
- participant model sẵn chỗ để mở rộng
- planner persona catalog data-driven
- file-based canonical state trước, tối ưu storage sau

## Runtime model

```text
Telegram/User
  -> OpenClaw
  -> planner agent/session
  -> wedding-planner-bot tool layer
  -> command/query/workflow backend
  -> canonical state + projections
```

## Giai đoạn hiện tại

Hiện repo đã có **MVP HTTP chạy được** trên file-based state local. Chưa phải production-ready bot, nhưng đã usable để demo end-to-end flow cơ bản.

MVP hiện hỗ trợ:
- tạo workspace mới
- đọc workspace snapshot
- cập nhật wedding profile
- lấy summary theo planner persona
- lấy onboarding next step
- đọc danh sách planner personas

## Chạy local

```bash
npm install
npm run dev
```

Server mặc định chạy ở `http://localhost:8791`.

## API MVP

### Health

```bash
curl http://localhost:8791/health
```

### List personas

```bash
curl http://localhost:8791/personas
```

### Create workspace

```bash
curl -X POST http://localhost:8791/workspaces \
  -H 'content-type: application/json' \
  -d '{
    "ownerUserId": "boss-001",
    "title": "Đám cưới của tụi mình"
  }'
```

### Get workspace snapshot

```bash
curl http://localhost:8791/workspaces/<workspaceId>
```

### Update wedding profile

```bash
curl -X PATCH http://localhost:8791/workspaces/<workspaceId>/profile \
  -H 'content-type: application/json' \
  -d '{
    "city": "Hà Nội",
    "eventMonth": "2026-11",
    "datePrecision": "month-only",
    "budgetTarget": 300000000,
    "budgetCurrency": "VND",
    "guestTarget": 250
  }'
```

### Get summary

```bash
curl 'http://localhost:8791/workspaces/<workspaceId>/summary?personaId=modern'
```

### Get onboarding step

```bash
curl http://localhost:8791/workspaces/<workspaceId>/onboarding
```

## OpenClaw bridge thật

Repo hiện đã có bridge HTTP để OpenClaw gọi trực tiếp như domain backend.

### Môi trường

```bash
cp .env.example .env
```

Cần set ít nhất:

```bash
OPENCLAW_SHARED_TOKEN=change-me
```

### Bridge endpoints cho OpenClaw

Tất cả endpoint bridge dùng header:

```text
x-openclaw-token: <OPENCLAW_SHARED_TOKEN>
```

Các endpoint chính:

- `GET /openclaw/health`
- `GET /openclaw/tools`
- `POST /openclaw/ensure-workspace`
- `POST /openclaw/bind-session`
- `GET /openclaw/session/:sessionKey/workspace`
- `POST /openclaw/session/update-profile`
- `POST /openclaw/session/get-summary`
- `GET /openclaw/policies/memory`
- `POST /openclaw/reminders/sync`
- `GET /openclaw/reminders`
- `GET /openclaw/personas/:personaId/prompt-policy`

### Flow tích hợp mục tiêu

```text
User
  -> OpenClaw session
  -> OpenClaw tool/http bridge
  -> wedding-planner-bot /openclaw/*
  -> canonical state (file-based)
  -> OpenClaw trả lời lại user
```

### Flow tối thiểu để dùng thật

1. OpenClaw gọi `POST /openclaw/ensure-workspace`
2. backend tạo hoặc lấy workspace đã bind với `sessionKey`
3. OpenClaw gọi `POST /openclaw/session/update-profile`
4. OpenClaw gọi `POST /openclaw/session/get-summary`
5. nếu cần reminder thì sync qua `/openclaw/reminders/sync`

### Client helper trong code

Repo có sẵn helper:

- `src/infrastructure/integrations/openclaw/http-client.ts`

Đây là client mỏng để một OpenClaw plugin/tool wrapper tương lai gọi backend này ổn định hơn.

## Gợi ý bước tiếp theo

Sau phase bridge này, phase kế tiếp nên là:
- tạo OpenClaw plugin/tool wrapper thật sự gọi `http-client.ts`
- thêm participant + checklist + budget breakdown
- thêm validation/rules nghiệp vụ sâu hơn
- thêm tests và projection/read models rõ hơn
