# Requirement Discussion - 2026-07-20

## Yêu cầu ban đầu
1. **Thiết lập Rate Limiting**: Sử dụng `@nestjs/throttler` để bảo vệ API chống brute-force và spam request.
2. **Cơ chế Idempotency**: Ngăn chặn gửi trùng giao dịch (Double-submit prevention) cho luồng thanh toán.

## Quyết định (Decisions Made)
| # | Decision | Rationale | Date |
|---|----------|-----------|------|
| D-1 | Rate Limiting: Chỉ áp dụng cục bộ cho các API nhạy cảm (Login, Khởi tạo giao dịch). | Tránh ảnh hưởng lây lan và dễ kiểm soát cho các luồng quan trọng. | 2026-07-20 |
| D-2 | Idempotency: Client sinh `Idempotency-Key` gửi qua Header, Backend lưu trữ Key này. | Rõ ràng, dễ debug và giao phó việc tạo unique ID cho Frontend. | 2026-07-20 |
| D-3 | Storage: Sử dụng In-Memory Cache của Node.js (cả Throttler và Idempotency). | Hệ thống hiện tại chạy đơn node, chưa có/chưa cần thiết setup Redis để tiết kiệm resource. | 2026-07-20 |

## Functional Requirements
| # | Feature | Description | Priority | Acceptance Criteria |
|---|---------|-------------|----------|---------------------|
| FR-1 | Local Rate Limiting | Hạn chế spam request trên các API cụ thể (VD: /auth/login) | P0 | Trả về HTTP 429 Too Many Requests nếu vượt ngưỡng (VD: 5req/phút) |
| FR-2 | Idempotency Header | Chặn xử lý trùng lặp nếu API nhận được cùng một Idempotency-Key trong một khoảng thời gian | P0 | Trả về HTTP 409 Conflict hoặc cache lại kết quả cũ (HTTP 200) nếu request gửi lại |

## Non-Functional Requirements
| # | Category | Requirement |
|---|----------|-------------|
| NFR-1 | Performance | Sử dụng In-Memory, tránh ảnh hưởng đến thời gian response gốc |
| NFR-2 | Reliability | Nếu In-Memory bị reset (restart app) thì clear cache, chấp nhận rủi ro rất nhỏ vì chỉ giữ cache Idempotency trong vài phút |
