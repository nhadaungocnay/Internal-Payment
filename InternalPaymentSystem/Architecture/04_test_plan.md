# 4. Test Plan (Kế Hoạch Kiểm Thử)

## 4.1. Mục Tiêu (Objectives)
Đảm bảo toàn bộ các module Giao dịch, Quy trình phê duyệt (Workflow), Ngân sách (Budget) hoạt động trơn tru. Bất kể dữ liệu Frontend gửi lên có chứa chuỗi rỗng (`""`), null, undefined thì Backend vẫn phải bắt lỗi hoặc tự động xử lý thành `null` chuẩn xác trên PostgreSQL.

## 4.2. Các Kịch Bản Kiểm Thử Cốt Lõi (Core Test Cases)

### A. Test Tương Tác Workflow
- **[TC-WF-01]:** Tạo Tờ trình (Request) mới. Xác minh RequestID sinh ra hợp lệ.
- **[TC-WF-02]:** Kích hoạt luồng duyệt (Submit). Đảm bảo WorkflowEngine tìm đúng node đầu tiên trong ApprovalTree.
- **[TC-WF-03]:** Phê duyệt/Từ chối. Kiểm tra trạng thái Status cập nhật thành `APPROVED` / `REJECTED`.
- **[TC-WF-04]:** Kiểm tra Delegation (Ủy quyền). Nếu user đang nghỉ phép, hệ thống trỏ sang người được ủy quyền.

### B. Test Ngân Sách (Budget Validation)
- **[TC-BD-01]:** Budget Hold: Tờ trình chờ duyệt sẽ kích hoạt Hold ngân sách. Kiểm tra `EncumberedAmount` tăng.
- **[TC-BD-02]:** Budget Commit: Tờ trình duyệt xong, chuyển `EncumberedAmount` thành `ExpendedAmount`.
- **[TC-BD-03]:** Over-budget: Vượt quá ngân sách, kiểm tra Policy `HARD_BLOCK` bắn ra lỗi BadRequest.

### C. Test UUID Sanitization (Bảo Mật TypeORM)
- **[TC-UUID-01]:** Gửi payload tạo Request với `DepartmentID: ""` (chuỗi rỗng). Kì vọng: Trả về thành công, lưu DB dạng `null` thay vì văng lỗi type uuid.
- **[TC-UUID-02]:** Gửi payload tạo BudgetTransfer với `SourceBudgetPeriodID: ""`. Kì vọng: Tự động convert thành `null`.

## 4.3. Phương Pháp Thực Hiện (Execution)
- **Unit Test:** `npm run test` (Sử dụng Jest).
- **Integration Test:** `npm run test:e2e` (Kiểm tra API end-to-end với Supertest).
- **Manual Test:** Thao tác tay qua giao diện React/Next.js.
