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

Hiện project mới đang là **architectural scaffold**, chưa phải feature-complete bot.

Nó tồn tại để:
- chốt đúng cấu trúc
- tách đúng boundary với OpenClaw
- tạo nền cho các phase implementation tiếp theo

# wedding-planner-bot
