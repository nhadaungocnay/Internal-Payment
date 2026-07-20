# Approved Requirements - 2026-07-20

## Approved Items — 2026-07-20 10:43

| # | Requirement | Priority | Approved By |
|---|-------------|----------|-------------|
| FR-1 | Local Rate Limiting (cục bộ cho API nhạy cảm như Login, Khởi tạo giao dịch) | P0 | User |
| FR-2 | Idempotency Header (ngăn chặn double-submit trên luồng thanh toán) | P0 | User |

### Acceptance Criteria
- **Rate Limiting**: Trả về HTTP 429 Too Many Requests nếu vượt ngưỡng (VD: 5req/phút). Sử dụng `@nestjs/throttler` In-Memory.
- **Idempotency**: Trả về HTTP 409 Conflict hoặc cache lại kết quả cũ (HTTP 200) nếu request gửi lại cùng một Idempotency-Key từ Client truyền qua Header. Lưu bằng In-Memory Cache.

### Decisions Made
- D-1: Rate Limiting chỉ áp dụng cục bộ cho API nhạy cảm, tránh ảnh hưởng đến các request khác.
- D-2: Client tự sinh `Idempotency-Key` (UUID) truyền qua Header.
- D-3: Sử dụng In-Memory Cache để lưu trữ trạng thái thay vì Redis để tiết kiệm resource và phù hợp với kiến trúc đơn node hiện tại.
