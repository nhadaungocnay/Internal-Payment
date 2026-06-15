# KẾ HOẠCH TRIỂN KHAI V5.0.0 (Core Transactions)

- **Role:** Backend Engineer
- **Mục tiêu:** Xây dựng Module Portal quản lý các giao dịch (Request, Advance, Payment), đóng vai trò Nhạc trưởng liên kết Budget, Workflow và Approval.

## Các công việc:
1. Dùng Nest CLI tạo `PortalModule`.
2. Viết `PortalService` để quản lý các hàm CRUD cơ bản cho 3 loại phiếu.
3. Code hàm `submitRequest`, `submitAdvance`, `submitPayment`:
   - Kiểm tra và gọi BudgetService để giữ chỗ (HOLD).
   - Gọi WorkflowService để chuyển trạng thái từ DRAFT sang PENDING.
   - Gọi ApprovalService để khởi tạo vòng lặp duyệt.
4. Cập nhật `PortalModule` để lắng nghe Event kết thúc luồng (APPROVED) và tự động tính toán hoàn ứng / giải ngân (SPENT).
5. Mở các REST API cho Portal.
