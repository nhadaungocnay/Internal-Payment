# Kế hoạch Triển khai Giao diện (Phase 5 - UI Integration)
*Phiên bản: 13.0.0*
*Ngày: 17/06/2026*

## I. Tình trạng hiện tại
Backend đã hoàn thiện Phase 3 & 4 bao gồm:
1. Workflow Engine xử lý logic (Duyệt, Từ chối).
2. Interceptor chặn ngân sách.
3. Cấn trừ hoàn ứng tự động sinh TransactionLink.
4. Hệ thống Audit Log toàn cục.
5. Server-Sent Events (SSE) cho Realtime Notifications.
6. CronJob tự động khoá BudgetPeriod.

## II. Mục tiêu của Phase 5 (Giao diện Frontend)
Frontend hiện đang sử dụng Dynamic UI (`TreeList`, `FormBuilder`). Cần kết nối các UI component tĩnh hoặc bổ sung UI Action để tương tác với các tính năng mới của Backend.

### Kế hoạch Chi tiết:
- **Step 5.1 (Realtime Notifications):** Tích hợp SSE Client vào `GlobalLayout.tsx`. Thêm icon cái chuông (Bell) và hiển thị Popup/Toast/Badge khi có thông báo luồng duyệt mới.
- **Step 5.2 (Workflow Actions):** Thêm nút (Buttons) vào `FormBuilder.tsx` hoặc tạo component riêng cho màn hình Chi tiết (Detail View) để người dùng có thể bấm "Submit", "Approve", "Reject".
- **Step 5.3 (Cấn trừ Tạm ứng):** Trên form tạo `Payment`, khi người dùng tích chọn "Hoàn ứng", hiển thị thêm danh sách các `Advance` khả dụng để họ chọn và nhập số tiền cấn trừ. Gửi request gọi endpoint `POST /payment/:id/clear-advance`.
- **Step 5.4 (UI Audit & Scheduler Status):** Cấu hình màn hình `TreeList` để hiển thị `AuditLog` cho Admin. Hiển thị trạng thái khoá của `BudgetPeriod` bằng tag màu.

## III. Nguồn lực phân bổ
- **Frontend Engineer:** Triển khai các Component React, tích hợp SSE và Form State.
- **UI/UX Designer:** Cải thiện trải nghiệm thao tác với các Notification Toast và Workflow Button.

*Tài liệu được lập bởi Antigravity BA & Frontend Engineer.*
