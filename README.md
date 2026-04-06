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

## Gợi ý bước tiếp theo

Sau MVP này, phase kế tiếp nên là:
- nối OpenClaw tool layer vào các endpoint/use case này
- thêm participant + checklist + budget breakdown
- thêm validation/rules nghiệp vụ sâu hơn
- thêm tests và projection/read models rõ hơn
