# KẾ HOẠCH TRIỂN KHAI V4.0.0 (Approval Engine)

- **Role:** Backend Engineer
- **Mục tiêu:** Xây dựng Động cơ Phê duyệt độc lập với Workflow Engine, sử dụng kiến trúc Event-Driven (Loose Coupling).

## Các công việc:
1. Tạo module `approval` qua Nest CLI.
2. Cài đặt và cấu hình `@nestjs/event-emitter`.
3. Code logic Vòng lặp Phê duyệt (`approval.service.ts`):
   - `initApprovalTree(referenceId, approvalTreeId)`: Đổ dữ liệu từ `ApprovalTree` vào `ApprovalTransactionHistory`.
   - `approve(transactionId, notes)`: Cập nhật trạng thái duyệt, gọi người tiếp theo, hoặc bắn Event `workflow.transition.success` khi xong toàn bộ.
   - `reject(transactionId, notes)`: Hủy luồng, bắn Event `workflow.transition.rejected`.
4. Viết Endpoint trong `approval.controller.ts` để FE gọi.
